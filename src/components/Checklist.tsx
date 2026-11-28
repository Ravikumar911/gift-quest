"use client";

import { useEffect, useRef } from "react";
import { celebrate } from "@/lib/celebrate";
import { toggleStep, useLearn } from "@/lib/learn-progress";

export type ChecklistItem = { id: string; label: string; how?: string };

/** Tickable steps, saved on this phone. Confetti the moment the last one is ticked. */
export function Checklist({ items, title, doneText }: { items: ChecklistItem[]; title: string; doneText: string }) {
  const { ticked } = useLearn();
  const done = items.filter((i) => ticked[i.id]).length;
  const all = done === items.length;
  const wasAll = useRef<boolean | null>(null);
  useEffect(() => {
    if (wasAll.current === false && all) void celebrate(false);
    wasAll.current = all;
  }, [all]);
  return (
    <section className="checklist" aria-label={title}>
      <div className="checklist-head">
        <h3>{title}</h3>
        <span className={all ? "pill pill-done" : "pill"}>{done}/{items.length}</span>
      </div>
      <div className="mini-bar" aria-hidden><div style={{ width: `${(done / items.length) * 100}%` }} /></div>
      <ol className="check-items">
        {items.map((it) => (
          <li key={it.id} className={ticked[it.id] ? "is-ticked" : ""}>
            <label>
              <input type="checkbox" checked={!!ticked[it.id]} onChange={() => toggleStep(it.id)} />
              <span className="tick" aria-hidden>{ticked[it.id] ? "✓" : ""}</span>
              <span className="check-text">
                <strong>{it.label}</strong>
                {it.how && <span>{it.how}</span>}
              </span>
            </label>
          </li>
        ))}
      </ol>
      {all && <p className="check-done" role="status">{doneText}</p>}
    </section>
  );
}
