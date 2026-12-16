import { measureText } from "@remotion/layout-utils";
import { useEffect } from "react";
import { continueRender, delayRender } from "remotion";
import { fontsReady } from "../theme";

// Audit mode (inputProps.audit = true, used by `npm run episode:audit`): scenes log problems to the browser
// console as "[audit] <kind> <sceneId>: <message>"; scripts/audit.mjs collects them.

export const auditLog = (kind: string, sceneId: string, msg: string) => {
  // eslint-disable-next-line no-console
  console.log(`[audit] ${kind} ${sceneId}: ${msg}`);
};

export type TextCheck = {
  label: string;
  text: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  maxWidth: number;
  /** Allowed wrapped lines (default 1 = must fit on one line). */
  maxLines?: number;
  letterSpacing?: number;
};

export const measure = (text: string, fontFamily: string, fontSize: number, fontWeight: number, letterSpacing = 0) =>
  measureText({ text, fontFamily, fontSize, fontWeight, letterSpacing: `${letterSpacing}px`, validateFontIsLoaded: false }).width;

/** Approximate wrapped line count (greedy by words) with real font metrics. */
export const wrappedLines = (c: TextCheck) => {
  const space = measure(" ", c.fontFamily, c.fontSize, c.fontWeight, c.letterSpacing);
  let lines = 1;
  let w = 0;
  for (const word of c.text.split(/\s+/).filter(Boolean)) {
    const ww = measure(word, c.fontFamily, c.fontSize, c.fontWeight, c.letterSpacing);
    if (ww > c.maxWidth) return Infinity; // a single word that cannot fit
    if (w && w + space + ww > c.maxWidth) {
      lines++;
      w = ww;
    } else w += (w ? space : 0) + ww;
  }
  return lines;
};

/** Run text-fit checks once fonts are loaded (only in audit mode). */
export const useTextAudit = (enabled: boolean, sceneId: string, checks: TextCheck[]) => {
  useEffect(() => {
    if (!enabled) return;
    const handle = delayRender("text audit");
    fontsReady()
      .then(() => {
        for (const c of checks) {
          const max = c.maxLines ?? 1;
          if (max === 1) {
            const w = measure(c.text, c.fontFamily, c.fontSize, c.fontWeight, c.letterSpacing);
            if (w > c.maxWidth) auditLog("text-overflow", sceneId, `${c.label}: "${c.text}" is ${Math.round(w)}px, room ${c.maxWidth}px`);
          } else {
            const n = wrappedLines(c);
            if (n > max) auditLog("text-overflow", sceneId, `${c.label}: "${c.text}" needs ${n} lines, room for ${max}`);
          }
        }
      })
      .finally(() => continueRender(handle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);
};
