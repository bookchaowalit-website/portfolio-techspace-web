import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Font variables sit on <html>: the Reader shell tokens live on :root and read them from there.
export const geistSans = {
  variable: "ff-geist-sans",
  preload: ["/fonts/geist-latin.9b6f5ff4.woff2"],
};

export const geistMono = {
  variable: "ff-geist-mono",
  preload: ["/fonts/geist-mono-latin.5f3d6ad6.woff2"],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
