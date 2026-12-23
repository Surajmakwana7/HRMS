import { darken, decomposeColor, getContrastRatio, hexToRgb, lighten } from "@mui/material/styles";
import { BARS, BASE, EVA, GRADIENT, MODES, PRIMARY, SIDEBAR, SIDEBAR_LABEL, TILES, TONES } from "./colors";

// "#6531D1" -> "101 49 209", so callers can add opacity: rgb(var(--x) / 0.5)
const channels = (color) =>
  decomposeColor(color.startsWith("#") ? hexToRgb(color) : color)
    .values.slice(0, 3)
    .map(Math.round)
    .join(" ");

/** White, unless the brand colour is too light for white text to be readable. */
export const textOn = (color) =>
  getContrastRatio(color, BASE.white) >= 4.5 ? BASE.white : BASE.ink;

/** The brand orange is too light for text on white, so text and links use a darker shade. */
const readable = (color) => {
  let shade = color;
  while (getContrastRatio(shade, BASE.white) < 5) shade = darken(shade, 0.05);
  return shade;
};

const gradient = (angle, [from, to]) => `linear-gradient(${angle}, ${from} 0%, ${to} 100%)`;

/** Pass another `primary` to recolour one part of the screen, as EVA does. */
export const buildCssVariables = (mode, primary = PRIMARY) => {
  const neutral = MODES[mode];
  const dark = mode === "dark";
  const panel = dark ? darken(primary, 0.55) : primary;

  const tokens = {
    ...neutral,
    primary,
    "primary-strong": darken(primary, 0.2),
    "primary-soft": dark ? darken(primary, 0.6) : lighten(primary, 0.92),
    "on-primary": textOn(primary),
    link: dark ? lighten(primary, 0.5) : readable(primary),
    panel,
    "on-panel": dark ? BASE.white : textOn(primary),
    accent: GRADIENT[1],
    sidebar: SIDEBAR[0],
    "sidebar-label": SIDEBAR_LABEL,
    white: BASE.white,
    black: BASE.black,
  };

  Object.entries(TONES).forEach(([name, { text, soft }]) => {
    tokens[`tone-${name}`] = dark ? lighten(text, 0.6) : text;
    tokens[`tone-${name}-soft`] = dark ? darken(text, 0.65) : soft;
  });

  Object.entries(TILES).forEach(([name, [from]]) => {
    tokens[`tile-${name}`] = from; // icon and glow; the fill is --tile-* below
  });

  return {
    ...Object.fromEntries(
      Object.entries(tokens).map(([name, color]) => [`--color-${name}`, channels(color)])
    ),
    ...Object.fromEntries(Object.entries(TILES).map(([name, ends]) => [`--tile-${name}`, gradient("135deg", ends)])),
    ...Object.fromEntries(BARS.map((ends, index) => [`--bar-${index}`, gradient("90deg", ends)])),
    "--gradient-brand": gradient("90deg", GRADIENT),
    "--gradient-sidebar": gradient("180deg", SIDEBAR),
    "--gradient-eva": gradient("180deg", EVA),
    "--card-shadow": `0 8px 28px rgb(${channels(dark ? BASE.black : PRIMARY)} / ${dark ? 0.35 : 0.14})`,
    "--card-radius": "20px",
  };
};
