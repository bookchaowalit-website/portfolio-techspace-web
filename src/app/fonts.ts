import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// Font variables sit on <html>: the tokens live on :root and read them from there.
/** Headings and the brand. */
export const spaceMono = {
  variable: "ff-space-mono",
  preload: ["/fonts/space-mono-latin-700.271ed97e.woff2"],
};

/** Reading text. */
export const plexSans = {
  variable: "ff-ibm-plex-sans",
  preload: ["/fonts/ibm-plex-sans-latin-400.62cffcfe.woff2"],
};

/** Silkscreen labels: tags, chips, counts, nav and buttons. */
export const jetbrainsMono = {
  variable: "ff-jetbrains-mono",
  preload: ["/fonts/jetbrains-mono-latin.71994b58.woff2"],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
