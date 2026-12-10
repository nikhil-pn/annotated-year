import type { CSSProperties } from "react";
import { PALETTES } from "../shared/types";

export type Palette = (typeof PALETTES)[number];

/** accent = the one edition colour; paper = cover stock; ink = text; soft = accent at low strength. */
export const PALETTE: Record<Palette, { name: string; accent: string; paper: string; ink: string; soft: string }> = {
  ink: { name: "Iron gall", accent: "#23305a", paper: "#efe9dc", ink: "#16161a", soft: "#c9cbd6" },
  oxblood: { name: "Oxblood", accent: "#8a2318", paper: "#f2e9da", ink: "#1d1512", soft: "#e2c3b4" },
  sea: { name: "Sea glass", accent: "#17606a", paper: "#e8ede6", ink: "#10201f", soft: "#b9d0cc" },
  moss: { name: "Moss", accent: "#4d6326", paper: "#edeadb", ink: "#1a1c12", soft: "#cdd3b2" },
  saffron: { name: "Saffron", accent: "#b7660b", paper: "#f6eddb", ink: "#1f160b", soft: "#ecd1a4" },
  plum: { name: "Plum", accent: "#5d2550", paper: "#f0e6e7", ink: "#1b1219", soft: "#d8bfd0" },
  graphite: { name: "Graphite", accent: "#2f3337", paper: "#e9e7e2", ink: "#121314", soft: "#c4c4c0" },
  rose: { name: "Madder rose", accent: "#b23a52", paper: "#f6e8e4", ink: "#231417", soft: "#eabfc4" },
};

export function paletteOf(p: string | undefined) {
  return PALETTE[(p as Palette) in PALETTE ? (p as Palette) : "ink"];
}

/** CSS custom properties for an edition. */
export function paletteVars(p: string | undefined): CSSProperties {
  const c = paletteOf(p);
  return {
    ["--accent" as string]: c.accent,
    ["--cover-paper" as string]: c.paper,
    ["--cover-ink" as string]: c.ink,
    ["--accent-soft" as string]: c.soft,
  } as CSSProperties;
}
