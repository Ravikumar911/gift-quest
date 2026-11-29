/**
 * Where a clip is stored. The phone picks the whole name, random part
 * included, before the upload starts, so the name is known even if the
 * server's reply to the final step never arrives.
 */
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{12}\.[a-z0-9]{1,5}$/;

export function isUploadPath(questId: string, pathname: string): boolean {
  const prefix = `videos/${questId}/`;
  return pathname.startsWith(prefix) && NAME.test(pathname.slice(prefix.length));
}

export function makeUploadPath(questId: string, fileName: string, random: string): string {
  const dot = fileName.lastIndexOf(".");
  const ext = (dot > 0 ? fileName.slice(dot + 1) : "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4";
  const stem = (dot > 0 ? fileName.slice(0, dot) : fileName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "") || "clip";
  return `videos/${questId}/${stem}-${random}.${ext}`;
}
