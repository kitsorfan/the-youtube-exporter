import React, { useEffect, useMemo } from "react";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { pop } from "../lib/anim";
import { auditLog, measure } from "../lib/audit";
import { wordIndexAt } from "../lib/timing";
import { alpha, C, fonts, fontsReady, mix, T } from "../theme";
import type { WordTiming } from "../types";

// Burned-in captions: below the stage floor, max 2 lines, current word highlighted.

const FONT_SIZE = 40; // landscape default; a vertical Short passes its own (src/lib/layout.tsx)

/** Dialogue speakers: the name chip over the caption box (the narrator has none). Any other speaker
 * gets their id, capitalized, in grey. */
export const SPEAKERS: Record<string, { name: string; color: string }> = {
  priya: { name: "Priya", color: C.orange },
  sam: { name: "Sam", color: "#1E9E8E" },
  parrot: { name: "The parrot", color: "#2FA84F" },
  greg: { name: "Greg", color: C.red },
  kevin: { name: "Kevin", color: C.green },
  brenda: { name: "Brenda", color: C.pink },
  leon: { name: "Leon", color: C.gold },
  dave: { name: "Dave", color: C.grey },
  coach: { name: "The coach", color: C.orange },
  you: { name: "You", color: C.blue },
  owl: { name: "The consultant", color: C.grey },
  it: { name: "IT", color: C.blue },
  guard: { name: "The guard", color: C.grey },
  bot: { name: "The bot", color: "#1E9E8E" },
  vp: { name: "The VP", color: C.red },
  founder: { name: "The founder", color: C.gold },
  diplomat: { name: "The diplomat", color: C.blue },
  soldier: { name: "The soldier", color: C.green },
};
const LINE_HEIGHT = 1.28;

type Page = { from: number; to: number; lines: number[][] }; // word indexes per line

// Rough Inter-800 advance widths (em) so pagination never overflows the box.
const charWidth = (c: string) => {
  if (/[ilI.,;:!'|]/.test(c)) return 0.3;
  if (/[mwMW]/.test(c)) return 0.92;
  if (/[A-Z0-9$%]/.test(c)) return 0.7;
  if (/[\-–—…"?]/.test(c)) return 0.5;
  return 0.6;
};
const textWidth = (s: string, size: number) => [...s].reduce((a, c) => a + charWidth(c), 0) * size;

/**
 * Pages follow sentences: a sentence that fits in two lines is one page; longer sentences are
 * split into balanced chunks (preferring breaks after commas); very short pages are merged
 * with a neighbour so nothing flashes by.
 */
export const paginate = (words: WordTiming[], maxWidth: number, fontSize = FONT_SIZE): Page[] => {
  if (!words.length) return [];
  const space = 0.3 * fontSize;
  const pad = 14; // highlight padding per word
  const width = words.map((w) => textWidth(w.word, fontSize) + pad);

  const wrap = (ids: number[]): number[][] => {
    const lines: number[][] = [[]];
    let lw = 0;
    for (const id of ids) {
      const cur = lines[lines.length - 1];
      const add = (cur.length ? space : 0) + width[id];
      if (cur.length && lw + add > maxWidth) {
        lines.push([id]);
        lw = width[id];
      } else {
        cur.push(id);
        lw += add;
      }
    }
    return lines;
  };
  const fits = (ids: number[]) => wrap(ids).length <= 2;
  const dur = (ids: number[]) => words[ids[ids.length - 1]].end - words[ids[0]].start;

  // 1. sentences (also split at long pauses)
  const sentences: number[][] = [];
  let cur: number[] = [];
  words.forEach((w, i) => {
    cur.push(i);
    const end = /[.!?…]["”')]*$/.test(w.word) || (i < words.length - 1 && (words[i + 1].start - w.end > 0.5 || words[i + 1].who !== w.who));
    if (end) {
      sentences.push(cur);
      cur = [];
    }
  });
  if (cur.length) sentences.push(cur);

  // 2. split long sentences into k balanced parts
  const split = (s: number[], k: number): number[][] => {
    const cum: number[] = [];
    let acc = 0;
    for (const id of s) cum.push((acc += width[id] + space));
    const total = acc;
    const cuts: number[] = [];
    for (let j = 1; j < k; j++) {
      const target = (total * j) / k;
      let best = -1;
      let bestScore = Infinity;
      for (let p = (cuts[cuts.length - 1] ?? -1) + 1; p < s.length - 1; p++) {
        const comma = /[,;:—–]$/.test(words[s[p]].word) ? total * 0.12 : 0;
        const score = Math.abs(cum[p] - target) - comma;
        if (score < bestScore) {
          bestScore = score;
          best = p;
        }
      }
      cuts.push(best);
    }
    const parts: number[][] = [];
    let start = 0;
    for (const c of cuts) {
      parts.push(s.slice(start, c + 1));
      start = c + 1;
    }
    parts.push(s.slice(start));
    return parts.filter((p) => p.length);
  };
  const chunks: number[][] = [];
  for (const s of sentences) {
    if (fits(s)) {
      chunks.push(s);
      continue;
    }
    let placed = false;
    for (let k = 2; k <= s.length && !placed; k++) {
      const parts = split(s, k);
      if (parts.every(fits)) {
        chunks.push(...parts);
        placed = true;
      }
    }
    if (!placed) {
      // Never drop words: fall back to plain two-line chunks of the greedy wrap.
      const lines = wrap(s);
      for (let i = 0; i < lines.length; i += 2) chunks.push(lines.slice(i, i + 2).flat());
    }
  }

  // 3. merge tiny pages into the previous one when they fit together
  const pages: number[][] = [];
  for (const c of chunks) {
    const last = pages[pages.length - 1];
    const sameSpeaker = last && words[last[0]].who === words[c[0]].who;
    if (last && sameSpeaker && (dur(c) < 0.9 || dur(last) < 0.9) && fits([...last, ...c])) last.push(...c);
    else pages.push([...c]);
  }
  return pages.map((ids) => ({ from: words[ids[0]].start, to: words[ids[ids.length - 1]].end, lines: wrap(ids) }));
};

const BOX_CHROME = 2 * 26 + 2 * 5; // horizontal padding + border of the caption box

export const Captions: React.FC<{
  words: WordTiming[];
  audioFrom: number;
  cx: number;
  maxWidth: number;
  audit?: { sceneId: string } | null;
  terminal?: boolean;
  fontSize?: number;
  /** Anchor the box's top edge here instead of its bottom edge 22 px above the frame's bottom. */
  top?: number;
}> = ({ words, audioFrom, cx, maxWidth, audit, terminal = false, fontSize = FONT_SIZE, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inner = maxWidth - BOX_CHROME;
  const pages = useMemo(() => paginate(words, inner, fontSize), [words, inner, fontSize]);

  // Audit: measure every caption line with the real font.
  useEffect(() => {
    if (!audit) return;
    const handle = delayRender("caption audit");
    fontsReady()
      .then(() => {
        let worst = 0;
        for (const p of pages) {
          for (const line of p.lines) {
            const w =
              line.reduce((a, i) => a + measure(words[i].word, fonts.body, fontSize, 800) + 14, 0) + 0.3 * fontSize * (line.length - 1);
            worst = Math.max(worst, w / inner);
            if (w > inner) {
              auditLog("caption-overflow", audit.sceneId, `"${line.map((i) => words[i].word).join(" ")}" is ${Math.round(w)}px, room ${inner}px`);
            }
          }
        }
        auditLog("caption-fill", audit.sceneId, `${pages.length} pages, widest line uses ${Math.round(worst * 100)}% of the box`);
      })
      .finally(() => continueRender(handle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audit?.sceneId]);
  const t = (frame - audioFrom) / fps;

  const pi = pages.findIndex((p, i) => t >= p.from - 0.12 && t < (pages[i + 1] ? pages[i + 1].from - 0.12 : p.to + 0.5));
  if (pi < 0) return null;
  const page = pages[pi];
  const current = wordIndexAt(words, t);
  const appear = pop(frame, audioFrom + Math.round((page.from - 0.12) * fps), fps, 260, 18);
  const who = words[page.lines[0][0]]?.who;
  const speaker = who ? (SPEAKERS[who] ?? { name: who[0].toUpperCase() + who.slice(1), color: C.grey }) : null;

  return (
    <div
      style={{
        position: "absolute",
        left: cx - maxWidth / 2,
        width: maxWidth,
        ...(top !== undefined ? { top } : { bottom: 22 }),
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: terminal ? alpha(T.bg, 0.82) : "#FFFFFF",
          border: terminal ? `1.5px solid ${alpha(T.line, 0.55)}` : `5px solid #1D1D22`,
          borderRadius: terminal ? 6 : 22,
          boxShadow: terminal ? "0 12px 40px rgba(0,0,0,0.45)" : `0 7px 0 rgba(0,0,0,0.25)`,
          padding: "10px 26px 12px",
          maxWidth,
          boxSizing: "border-box",
          transform: `translateY(${(1 - appear) * 16}px) scale(${0.96 + 0.04 * appear})`,
          opacity: Math.min(1, appear * 2),
          position: "relative",
          ...(speaker ? { borderColor: speaker.color } : {}),
        }}
      >
        {speaker && (
          <div
            style={{
              position: "absolute",
              left: 22,
              top: -27,
              background: speaker.color,
              color: "#fff",
              border: terminal ? `2px solid ${T.bg}` : "4px solid #1D1D22",
              borderRadius: terminal ? 4 : 14,
              padding: "1px 16px 3px",
              fontFamily: fonts.body,
              fontWeight: 900,
              fontSize: 27,
              lineHeight: 1.2,
              letterSpacing: 0.5,
              whiteSpace: "nowrap",
            }}
          >
            {speaker.name}
          </div>
        )}
        {page.lines.map((line, li) => (
          <div
            key={li}
            style={{
              display: "flex",
              justifyContent: "center",
              flexWrap: "nowrap",
              gap: `0 ${0.3 * fontSize}px`,
              fontFamily: fonts.body,
              fontWeight: terminal ? 700 : 800,
              fontSize,
              lineHeight: LINE_HEIGHT,
              color: terminal ? T.text : "#1D1D22",
              whiteSpace: "nowrap",
            }}
          >
            {line.map((i) => {
              const active = i === current && t < words[i].end + 0.15;
              const past = i < current || (i === current && !active);
              return (
                <span
                  key={i}
                  style={{
                    padding: "0 7px",
                    borderRadius: 12,
                    background: active ? (terminal ? "transparent" : C.yellow) : "transparent",
                    color: terminal ? (active ? T.accent : past ? T.text : mix(T.muted, T.bg, 0.12)) : active ? "#1D1D22" : past ? "#1D1D22" : "#6B6F7A",
                  }}
                >
                  {words[i].word}
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
