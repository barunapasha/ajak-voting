// Per-event colour, shared by /voting cards and the arena.
// ink per band keeps text ≥4.5:1
export type Accent = { bg: string; ink: string; glow: string };

export const ACCENTS: Accent[] = [
  { bg: "#ffd23f", ink: "#141414", glow: "#ffd23f" },
  { bg: "#7ee0b5", ink: "#141414", glow: "#7ee0b5" },
  { bg: "#ff8fc7", ink: "#141414", glow: "#ff8fc7" },
  { bg: "#2a64f0", ink: "#ffffff", glow: "#2f6bff" }, // a shade darker than sticker blue: white text 5.0:1
  { bg: "#d9381c", ink: "#ffffff", glow: "#d9381c" },
];
export const MUTED: Accent = { bg: "#ece5d6", ink: "#141414", glow: "#8a8378" };

// hash of slug, so an event's colour never changes
export const accentFor = (slug: string) =>
  ACCENTS[
    [...slug].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) %
      ACCENTS.length
  ];
