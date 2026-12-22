import { darken, decomposeColor, getContrastRatio, hexToRgb, lighten } from "@mui/material/styles";
import { MODES, THEMES } from "./colors";

// "#2F6AAF" -> "47 106 175", so callers can add opacity: rgb(var(--x) / 0.5)
const channels = (color) =>
  decomposeColor(color.startsWith("#") ? hexToRgb(color) : color)
    .values.slice(0, 3)
    .map(Math.round)
    .join(" ");

/** White, unless the brand colour is too light for white text to be readable. */
export const textOn = (color) =>
  getContrastRatio(color, "#FFFFFF") >= 4.5 ? "#FFFFFF" : "#141414";

export const buildCssVariables = (themeName, mode) => {
  const { primary } = THEMES[themeName];
  const neutral = MODES[mode];
  const dark = mode === "dark";
  const panel = dark ? darken(primary, 0.55) : primary;

  const tokens = {
    ...neutral,
    primary,
    "primary-strong": darken(primary, 0.2),
    "primary-soft": dark ? darken(primary, 0.6) : lighten(primary, 0.86),
    "on-primary": textOn(primary),
    link: dark ? lighten(primary, 0.5) : darken(primary, 0.2),
    panel,
    "on-panel": dark ? "#FFFFFF" : textOn(primary),
  };

  return Object.fromEntries(
    Object.entries(tokens).map(([name, color]) => [`--color-${name}`, channels(color)])
  );
};
