/**
 * Every colour in the app starts here. Change a value and rebuild: MUI
 * (palette.js), Tailwind (tailwind.config.js) and the older page styles all
 * follow, because they read the CSS variables built from this file.
 */

export const DEFAULT_MODE = "light"; // "light" or "dark"

/** The one brand colour, for light and dark mode. Other shades are derived. */
export const PRIMARY = "#E27534";

/** Main buttons, initials and the chat button run between these two, left to right. */
export const GRADIENT = ["#C45E1A", "#A84E14"];

/**
 * The sidebar, login panel and leave table headers, top to bottom, in both modes.
 * White text must stay readable on both ends.
 */
export const SIDEBAR = ["#C45E1A", "#A84E14"]; // orange
/** EVA's button and panel: its own colour, not the sidebar's. */
export const EVA = ["#C4501C", "#AE2D24"]; // orange-red
export const SIDEBAR_LABEL = "#FFFFFF";

/** Number tiles, by the `card-*` class that uses them. White text must stay readable on both ends. */
export const TILES = {
  purple: ["#7442E3", "#472390"],
  blue: ["#3565E2", "#2F7290"],
  pink: ["#CB3B76", "#8F2450"],
  orange: ["#CF5620", "#AE2D24"],
  green: ["#27805A", "#1E5F5A"],
  yellow: ["#A86100", "#7A4300"],
  red: ["#C93A3A", "#8B2340"],
};

/** Progress bars take these in turn. */
export const BARS = [["#E27534", "#C4501C"], ["#3565E2", "#4EB2D1"], ["#CB3B76", "#EC7B34"]];

/** Neutral colours for each mode. */
export const MODES = {
  light: {
    page: "#FAFAFB",
    logo: "#0A1A3C", // the "eHR" lettering
    surface: "#FFFFFF",
    track: "#FFEEE2", // unfilled part of rings and bars
    text: "#262626",
    muted: "#595959",
    border: "#E6EBF1",
    danger: "#C62828",
  },
  dark: {
    page: "#14110F",
    logo: "#F0EEF7",
    surface: "#211C19",
    track: "#3A322D",
    text: "#F0EEF7",
    muted: "#ACA7BF",
    border: "#4A403A",
    danger: "#FF8A80",
  },
};

/**
 * Badge and label colours by hue: `text` on `soft` in light mode. Dark mode
 * derives a light text and a dim background from the same two values.
 * Used as rgb(var(--color-tone-green)) and rgb(var(--color-tone-green-soft)).
 */
export const TONES = {
  green: { text: "#2E7D32", soft: "#E8F5E9" },
  blue: { text: "#1565C0", soft: "#E3F2FD" },
  purple: { text: "#6A1B9A", soft: "#F3E5F5" },
  orange: { text: "#BF4400", soft: "#FFF3E0" },
  yellow: { text: "#8A5A00", soft: "#FFF8E1" },
  red: { text: "#C62828", soft: "#FFEBEE" },
};

/** Status colours; shades are derived the same way as the brand colour. */
export const STATUS = {
  error: "#FF4D4F",
  warning: "#FAAD14",
  info: "#13C2C2",
  success: "#52C41A",
};

/** Fixed ends of the scale: shadows, dark overlays and the text on them. */
export const BASE = { white: "#FFFFFF", black: "#000000", ink: "#141414" };

/** Grey steps, light to dark. Dark mode reads them backwards. */
export const GREY = ["#ffffff", "#fafafa", "#f5f5f5", "#f0f0f0", "#d9d9d9", "#bfbfbf", "#8c8c8c", "#595959", "#262626", "#141414", "#000000"];
export const GREY_ACCENT = ["#fafafa", "#bfbfbf", "#434343", "#1f1f1f"];

/** Backgrounds for people without a photo. Text on them is chosen for contrast. */
export const AVATARS = ["#CDE8E5", "#7AB2B2", "#4D869C", "#5BBCFF", "#7EA1FF", "#CAF4FF", "#A0DEFF", "#5AB2FF"];

/** Colours offered for a new task tag. A saved tag keeps its colour in the database. */
export const TAGS = ["#A3ED94", "#6BD1A7", "#FFED65", "#FCCA85", "#FFA79B", "#E3A3FB", "#9CC5FF"];

/** Task priorities by id. The database holds the same values for its own rows. */
export const PRIORITIES = {
  1: { priority: "Low", color: "#74ABA4" },
  2: { priority: "Medium", color: "#FFD873" },
  3: { priority: "High", color: "#FF5555" },
  4: { priority: "Critical", color: "#AB2E2E" },
};
