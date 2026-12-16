import React, { createContext, useContext } from "react";

// Frame layout: the landscape briefing (1920x1080), a vertical Short (1080x1920) or a vertical
// Instagram video (1080x1920). Components of the terminal look read it with useLayout(); without a
// provider (channel art, thumbnails, dev sheets) everything stays landscape.

export type Format = "video" | "short" | "instagram";

export type Layout = {
  W: number;
  H: number;
  vertical: boolean;
  /** Where it is published: the end card asks a YouTube viewer to subscribe, an Instagram one to follow. */
  platform: "youtube" | "instagram";
  /** Where widgets sit. In a Short this keeps clear of the platform UI: the top bar, the title and
   * channel line at the bottom, and the like/comment buttons on the right. */
  stage: { x: number; y: number; w: number; h: number };
  /** Top-left corner of the header chip on maps, globes and feeds. */
  head: { x: number; y: number };
  /** Caption box: centre x, width, font size, and its top or bottom edge. */
  captions: { cx: number; maxWidth: number; fontSize: number; top?: number; bottom?: number };
};

export const LANDSCAPE: Layout = {
  W: 1920,
  H: 1080,
  vertical: false,
  platform: "youtube",
  stage: { x: 0, y: 0, w: 1920, h: 1080 },
  head: { x: 56, y: 44 },
  captions: { cx: 960, maxWidth: 1500, fontSize: 40, bottom: 22 },
};

/** YouTube Shorts, 1080x1920. Safe area roughly x 60-1020, y 240-1440: widgets in 250-1210,
 * captions from 1250, the bottom 470 px left to the title and channel line. */
export const VERTICAL: Layout = {
  W: 1080,
  H: 1920,
  vertical: true,
  platform: "youtube",
  stage: { x: 60, y: 250, w: 960, h: 960 },
  head: { x: 60, y: 150 },
  captions: { cx: 540, maxWidth: 920, fontSize: 54, top: 1250 },
};

/** An Instagram video, 1080x1920 like a Short. Instagram's like, comment and
 * share buttons run down the right edge over the lower half, so the captions keep 140 px clear there
 * (x 100-940). The rest is the Short's frame: widgets in y 250-1210 also sit inside the 3:4 crop
 * (y 240-1680) that the profile grid shows of the cover. */
export const INSTAGRAM: Layout = {
  ...VERTICAL,
  platform: "instagram",
  captions: { ...VERTICAL.captions, cx: 520, maxWidth: 840 },
};

export const layoutFor = (format: Format | undefined): Layout => (format === "short" ? VERTICAL : format === "instagram" ? INSTAGRAM : LANDSCAPE);

const Ctx = createContext<Layout>(LANDSCAPE);

export const LayoutProvider: React.FC<{ value: Layout; children: React.ReactNode }> = ({ value, children }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;

export const useLayout = (): Layout => useContext(Ctx);
