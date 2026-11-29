#!/usr/bin/env node
// Local stand-in for the Vercel Blob API, for proof runs only. It is never deployed.
//
// The real @vercel/blob SDK (browser and server) talks to it through the SDK's
// own override: VERCEL_BLOB_API_URL / NEXT_PUBLIC_VERCEL_BLOB_API_URL. It
// implements what this app uses: put, multipart (create/upload/complete),
// list, head, delete, signed-token, object reads (Bearer or presigned), and the
// onUploadCompleted webhook. Client tokens are verified the same way the
// SDK signs them (HMAC with the read-write token); expiry, max size and content
// type are enforced.
//
// env:  PORT (default 3999), BLOB_READ_WRITE_TOKEN (vercel_blob_rw_<store>_<secret>),
//       FAKE_BLOB_DIR (default .fake-blob)
// Fault injection for retry tests: POST /__fault {"failParts": n, "stallParts": n}
//   failParts  -> the next n part uploads answer 500
//   stallParts -> the next n part uploads hang without answering
//   loseCompleteResponse -> the next n completes succeed, then the connection drops

import { createServer } from "node:http";
import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync, createWriteStream, createReadStream, statSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";

const PORT = Number(process.env.PORT || 3999);
const RW = process.env.BLOB_READ_WRITE_TOKEN;
if (!RW?.startsWith("vercel_blob_rw_")) throw new Error("set BLOB_READ_WRITE_TOKEN=vercel_blob_rw_<store>_<secret>");
const STORE = RW.split("_")[3];
const DIR = process.env.FAKE_BLOB_DIR || ".fake-blob";
const META = join(DIR, "meta.json");
mkdirSync(join(DIR, "objects"), { recursive: true });
mkdirSync(join(DIR, "mpu"), { recursive: true });
const meta = existsSync(META) ? JSON.parse(readFileSync(META, "utf8")) : {};
const saveMeta = () => writeFileSync(META, JSON.stringify(meta, null, 1));
const mpus = new Map();
const fault = { failParts: 0, stallParts: 0, loseCompleteResponse: 0 };
const log = (...a) => console.log(new Date().toISOString().slice(11, 23), ...a);

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,PUT,POST,DELETE,OPTIONS,HEAD",
  "access-control-allow-headers": "*",
  "access-control-expose-headers": "*",
};
function send(res, status, body, headers = {}) {
  res.writeHead(status, { "content-type": "application/json", ...cors, ...headers });
  res.end(body === undefined ? "" : JSON.stringify(body));
}
const err = (res, status, code, message) => send(res, status, { error: { code, message } });
async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

function auth(req) {
  const h = req.headers.authorization || "";
  const tok = h.replace(/^Bearer /, "");
  if (tok === RW) return { kind: "rw" };
  if (tok.startsWith("vercel_blob_client_")) {
    const [, , , store, b64] = tok.split("_");
    if (store !== STORE) return null;
    const [key, payload] = Buffer.from(b64, "base64").toString().split(".");
    const expect = createHmac("sha256", RW).update(payload).digest("hex");
    if (key !== expect) return null;
    return { kind: "client", claims: JSON.parse(Buffer.from(payload, "base64").toString()) };
  }
  return null;
}

function checkClient(a, pathname, contentType, size) {
  if (a.kind !== "client") return null;
  const c = a.claims;
  if (c.validUntil && Date.now() > c.validUntil) return ["forbidden", "Token expired"];
  if (c.pathname !== pathname) return ["forbidden", `"pathname" does not match the token payload`];
  if (c.allowedContentTypes && contentType) {
    const ok = c.allowedContentTypes.some((t) => t === contentType || (t.endsWith("/*") && contentType.startsWith(t.slice(0, -1))));
    if (!ok) return ["forbidden", `contentType ${contentType} is not allowed`];
  }
  if (c.maximumSizeInBytes && size > c.maximumSizeInBytes) return ["forbidden", `the file length cannot be greater than ${c.maximumSizeInBytes}`];
  return null;
}

function finalPathname(pathname, headers, claims) {
  const suffix = headers["x-add-random-suffix"] === "1" || claims?.addRandomSuffix;
  if (!suffix) return pathname;
  const dot = pathname.lastIndexOf(".");
  const r = randomBytes(15).toString("base64url").replace(/[-_]/g, "x").slice(0, 21);
  return dot > pathname.lastIndexOf("/") ? `${pathname.slice(0, dot)}-${r}${pathname.slice(dot)}` : `${pathname}-${r}`;
}

const base = (req) => `http://${req.headers.host}`;
function blobResult(req, m) {
  const url = `${base(req)}/${m.pathname}`;
  return { url, downloadUrl: `${url}?download=1`, pathname: m.pathname, size: m.size, contentType: m.contentType,
    contentDisposition: `inline; filename="${m.pathname.split("/").pop()}"`, uploadedAt: m.uploadedAt, etag: m.etag };
}

function commit(req, pathname, contentType, access, claims) {
  const size = statSync(objPath(pathname)).size;
  const m = { pathname, size, contentType: contentType || "application/octet-stream", access,
    uploadedAt: new Date().toISOString(), etag: `"${randomBytes(8).toString("hex")}"` };
  meta[pathname] = m;
  saveMeta();
  const result = blobResult(req, m);
  // onUploadCompleted webhook, signed like Vercel does (HMAC-SHA256 of the body with the RW token).
  const cb = claims?.onUploadCompleted;
  if (cb?.callbackUrl) {
    const body = JSON.stringify({ type: "blob.upload-completed", payload: { blob: result, tokenPayload: cb.tokenPayload } });
    const sig = createHmac("sha256", RW).update(body).digest("hex");
    setTimeout(() => {
      fetch(cb.callbackUrl, { method: "POST", body, headers: { "content-type": "application/json", "x-vercel-signature": sig } })
        .then((r) => log("webhook", cb.callbackUrl, r.status))
        .catch((e) => log("webhook failed", e.message));
    }, 300);
  }
  return result;
}

const objPath = (p) => join(DIR, "objects", p);

const server = createServer(async (req, res) => {
  try {
    if (req.method === "OPTIONS") return send(res, 204);
    const u = new URL(req.url, base(req));
    const p = u.pathname;

    if (p === "/__fault" && req.method === "POST") {
      Object.assign(fault, JSON.parse((await readBody(req)).toString() || "{}"));
      log("fault set", fault);
      return send(res, 200, fault);
    }

    // ---- object reads: GET /<pathname> with Bearer RW token or presigned params
    if (req.method === "GET" && p !== "/" && !p.startsWith("/mpu")) {
      const pathname = decodeURIComponent(p.slice(1));
      const m = meta[pathname];
      if (!m) return err(res, 404, "not_found", "not found");
      const a = auth(req);
      const deleg = u.searchParams.get("vercel-blob-delegation");
      let ok = m.access === "public" || a?.kind === "rw";
      if (!ok && deleg && u.searchParams.get("vercel-blob-signature")) {
        const scope = JSON.parse(Buffer.from(deleg.split(".")[0], "base64url").toString());
        const until = Number(u.searchParams.get("vercel-blob-valid-until") || scope.validUntil);
        ok = scope.storeId.replace(/^store_/, "") === STORE && Date.now() < until && (scope.pathname === "*" || scope.pathname === pathname) && scope.operations?.includes("get");
        if (!ok) return err(res, 403, "forbidden", "presigned URL expired or invalid");
      }
      if (!ok) return err(res, 403, "forbidden", "private blob: auth required");
      const file = objPath(pathname);
      const range = req.headers.range?.match(/bytes=(\d+)-(\d*)/);
      const headers = { ...cors, "content-type": m.contentType, etag: m.etag, "last-modified": new Date(m.uploadedAt).toUTCString(), "accept-ranges": "bytes" };
      if (range) {
        const start = Number(range[1]);
        const end = range[2] ? Number(range[2]) : m.size - 1;
        res.writeHead(206, { ...headers, "content-length": end - start + 1, "content-range": `bytes ${start}-${end}/${m.size}` });
        return createReadStream(file, { start, end }).pipe(res);
      }
      res.writeHead(200, { ...headers, "content-length": m.size });
      return createReadStream(file).pipe(res);
    }

    const a = auth(req);
    if (!a) return err(res, 403, "forbidden", "Access denied, please provide a valid token for this resource.");

    // ---- signed-token (server only)
    if (p === "/signed-token" && req.method === "POST") {
      if (a.kind !== "rw") return err(res, 403, "client_token_not_allowed", "client tokens cannot issue signed tokens");
      const b = JSON.parse((await readBody(req)).toString() || "{}");
      const scope = { storeId: `store_${STORE}`, pathname: b.pathname ?? "*", operations: b.operations ?? ["get"], validUntil: b.validUntil ?? Date.now() + 3600e3 };
      const seg = Buffer.from(JSON.stringify(scope)).toString("base64url");
      const delegationToken = `${seg}.${createHmac("sha256", RW).update(seg).digest("base64url")}`;
      const clientSigningToken = createHmac("sha256", RW).update(delegationToken).digest("base64url");
      return send(res, 200, { delegationToken, clientSigningToken, validUntil: scope.validUntil });
    }

    // ---- delete
    if (p === "/delete" && req.method === "POST") {
      const { urls } = JSON.parse((await readBody(req)).toString());
      for (const x of urls) {
        const pn = x.startsWith("http") ? new URL(x).pathname.slice(1) : x;
        delete meta[pn];
        rmSync(objPath(pn), { force: true });
      }
      saveMeta();
      return send(res, 200, {});
    }

    // ---- list / head
    if (p === "/" && req.method === "GET") {
      const target = u.searchParams.get("url");
      if (target) {
        const pn = target.startsWith("http") ? decodeURIComponent(new URL(target).pathname.slice(1)) : target;
        const m = meta[pn];
        if (!m) return err(res, 404, "not_found", "The requested blob does not exist");
        return send(res, 200, { ...blobResult(req, m), cacheControl: "public, max-age=0" });
      }
      const prefix = u.searchParams.get("prefix") || "";
      const limit = Number(u.searchParams.get("limit") || 1000);
      const offset = Number(u.searchParams.get("cursor") || 0);
      const all = Object.values(meta).filter((m) => m.pathname.startsWith(prefix)).sort((x, y) => x.pathname.localeCompare(y.pathname));
      const page = all.slice(offset, offset + limit);
      const hasMore = offset + limit < all.length;
      return send(res, 200, { blobs: page.map((m) => blobResult(req, m)), hasMore, cursor: hasMore ? String(offset + limit) : undefined });
    }

    // ---- single put
    if (p === "/" && req.method === "PUT") {
      const pathname = u.searchParams.get("pathname");
      const ct = req.headers["x-content-type"];
      const len = Number(req.headers["x-content-length"] || req.headers["content-length"] || 0);
      const bad = checkClient(a, pathname, ct, len);
      if (bad) return err(res, 403, ...bad);
      const fin = finalPathname(pathname, req.headers, a.claims);
      if (meta[fin] && req.headers["x-allow-overwrite"] !== "1" && !a.claims?.allowOverwrite)
        return err(res, 400, "bad_request", "This blob already exists");
      mkdirSync(dirname(objPath(fin)), { recursive: true });
      await pipeline(req, createWriteStream(objPath(fin)));
      log("put", fin, statSync(objPath(fin)).size);
      return send(res, 200, commit(req, fin, ct, req.headers["x-vercel-blob-access"], a.claims));
    }

    // ---- multipart
    if (p === "/mpu" && req.method === "POST") {
      const action = req.headers["x-mpu-action"];
      const pathname = u.searchParams.get("pathname");
      const ct = req.headers["x-content-type"];
      const bad = checkClient(a, pathname, ct, 0);
      if (bad) return err(res, 403, ...bad);

      if (action === "create") {
        const uploadId = randomBytes(12).toString("hex");
        const key = finalPathname(pathname, req.headers, a.claims);
        mkdirSync(join(DIR, "mpu", uploadId), { recursive: true });
        mpus.set(uploadId, { key, pathname, contentType: ct, access: req.headers["x-vercel-blob-access"], claims: a.claims });
        log("mpu create", key);
        return send(res, 200, { key, uploadId });
      }
      const uploadId = req.headers["x-mpu-upload-id"];
      const up = mpus.get(uploadId);
      if (!up) return err(res, 404, "not_found", "unknown upload");

      if (action === "upload") {
        const n = Number(req.headers["x-mpu-part-number"]);
        if (fault.stallParts > 0) {
          fault.stallParts--;
          log("FAULT stall part", n);
          req.resume();
          return; // never answer
        }
        if (fault.failParts > 0) {
          fault.failParts--;
          await readBody(req);
          log("FAULT 500 part", n);
          return err(res, 500, "internal_server_error", "injected failure");
        }
        const file = join(DIR, "mpu", uploadId, String(n));
        await pipeline(req, createWriteStream(file));
        const size = statSync(file).size;
        const max = up.claims?.maximumSizeInBytes;
        const total = readdirSync(join(DIR, "mpu", uploadId)).reduce((s, f) => s + statSync(join(DIR, "mpu", uploadId, f)).size, 0);
        if (max && total > max) return err(res, 403, "forbidden", `the file length cannot be greater than ${max}`);
        const etag = `"${createHmac("md5", "x").update(`${uploadId}:${n}:${size}`).digest("hex")}"`;
        log("mpu part", n, size);
        return send(res, 200, { etag, partNumber: n });
      }

      if (action === "complete") {
        const parts = JSON.parse((await readBody(req)).toString()).sort((x, y) => x.partNumber - y.partNumber);
        parts.forEach((pt, i) => { if (pt.partNumber !== i + 1) throw new Error(`missing part ${i + 1}`); });
        const out = objPath(up.key);
        mkdirSync(dirname(out), { recursive: true });
        const ws = createWriteStream(out);
        for (const pt of parts) {
          await new Promise((ok, ko) => {
            const rs = createReadStream(join(DIR, "mpu", uploadId, String(pt.partNumber)));
            rs.on("end", ok).on("error", ko).pipe(ws, { end: false });
          });
        }
        await new Promise((ok) => ws.end(ok));
        rmSync(join(DIR, "mpu", uploadId), { recursive: true, force: true });
        mpus.delete(uploadId);
        log("mpu complete", up.key, parts.length, "parts", statSync(out).size, "bytes");
        const done = commit(req, up.key, up.contentType, up.access, up.claims);
        if (fault.loseCompleteResponse > 0) {
          fault.loseCompleteResponse--;
          log("FAULT complete succeeded, response dropped");
          return res.destroy();
        }
        return send(res, 200, done);
      }
      return err(res, 400, "bad_request", `unknown mpu action ${action}`);
    }

    return err(res, 404, "not_found", `no route ${req.method} ${p}`);
  } catch (e) {
    log("error", e);
    if (!res.headersSent) err(res, 500, "unknown_error", String(e.message));
  }
});
server.requestTimeout = 0;
server.listen(PORT, () => log(`fake blob api on http://localhost:${PORT} store=${STORE} dir=${DIR}`));
