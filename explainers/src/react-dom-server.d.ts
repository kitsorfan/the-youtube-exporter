// The one function used from react-dom/server (src/widgets/TerminalWidgets.tsx turns a flag into an SVG
// data URL for the letters of a `flagword`). The package ships without types.
declare module "react-dom/server" {
  import type { ReactElement } from "react";
  export function renderToStaticMarkup(element: ReactElement): string;
}
