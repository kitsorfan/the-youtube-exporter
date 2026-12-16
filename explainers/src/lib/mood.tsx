import React, { createContext, useContext } from "react";

// The episode's mood (`"mood"` in the episode JSON). "bright" (for a lighter, less gloomy video) keeps
// the terminal look but lifts it: softer scanlines and vignette, photos
// and clips in their own colours unless a beat asks for the tint. Without a provider (thumbnails, dev
// sheets) the mood is the default, dark one.

export type Mood = "dark" | "bright";

const Ctx = createContext<Mood>("dark");

export const MoodProvider: React.FC<{ value: Mood | undefined; children: React.ReactNode }> = ({ value, children }) => <Ctx.Provider value={value ?? "dark"}>{children}</Ctx.Provider>;

export const useMood = (): Mood => useContext(Ctx);
