/**
 * Every colour in the app starts here. Change a value and rebuild: MUI
 * (palette.js), Tailwind (tailwind.config.js) and the older page styles all
 * follow, because they read the CSS variables built from this file.
 */

export const DEFAULT_THEME = "blue"; // a key of THEMES
export const DEFAULT_MODE = "light"; // "light" or "dark"

/** Brand colours. One hex per theme; lighter and darker shades are derived. */
export const THEMES = {
  blue: { label: "Blue", primary: "#2F6AAF" },
  orange: { label: "Orange", primary: "#C2541A" },
  green: { label: "Green", primary: "#1F7A4D" },
  purple: { label: "Purple", primary: "#6D4BB5" },
  rose: { label: "Rose", primary: "#B83262" },
};

/** Neutral colours for each mode. */
export const MODES = {
  light: {
    page: "#F5F7FA",
    surface: "#FFFFFF",
    text: "#262626",
    muted: "#5B6472",
    border: "#D5DAE1",
    danger: "#C62828",
  },
  dark: {
    page: "#10151D",
    surface: "#1A212C",
    text: "#EDF1F6",
    muted: "#A3AEBD",
    border: "#3A4554",
    danger: "#FF8A80",
  },
};

/** Status colours; shades are derived the same way as the brand colour. */
export const STATUS = {
  error: "#F5222D",
  warning: "#FAAD14",
  info: "#13C2C2",
  success: "#52C41A",
};
