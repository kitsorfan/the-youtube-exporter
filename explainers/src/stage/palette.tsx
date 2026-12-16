import React, { createContext, useContext } from "react";
import { light, type Palette } from "../theme";

const Ctx = createContext<Palette>(light);

export const PaletteProvider: React.FC<{ value: Palette; children: React.ReactNode }> = ({ value, children }) => (
  <Ctx.Provider value={value}>{children}</Ctx.Provider>
);

export const usePalette = () => useContext(Ctx);
