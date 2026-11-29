"use client";

import { useState } from "react";
import type { Video } from "@/lib/content";

const youtubeUrl = (v: Video) => `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ""}`;
const fmtStart = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** A light YouTube card: a thumbnail until tapped, then the real player. */
export function VideoCard({ v }: { v: Video }) {
  const [playing, setPlaying] = useState(false);
  const label = `${v.title}${v.start ? `, from ${fmtStart(v.start)}` : ""}`;
  return (
    <figure className="video">
      <div className="video-frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&playsinline=1&rel=0${v.start ? `&start=${v.start}` : ""}`}
            title={label}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button className="video-poster" onClick={() => setPlaying(true)} aria-label={`Play: ${label}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
            <span className="video-title" aria-hidden>{v.title}</span>
            <span className="video-play" aria-hidden>▶</span>
            {v.start ? <span className="video-chip">from {fmtStart(v.start)}</span> : null}
          </button>
        )}
      </div>
      <figcaption>
        <strong>{v.note ?? v.title}</strong>
        <span className="video-by">by {v.by}</span>
        <a href={youtubeUrl(v)} target="_blank" rel="noreferrer">Open in YouTube ↗</a>
      </figcaption>
    </figure>
  );
}
