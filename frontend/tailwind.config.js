// Colours come from src/themes/colors.js through CSS variables. Add or change
// values there; this file only gives them class names (bg-primary, text-muted…).
const token = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;
const names = [
  "page", "surface", "text", "muted", "border", "danger",
  "primary", "primary-strong", "primary-soft", "on-primary",
  "link", "panel", "on-panel",
];

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx}"],
  // MUI's CssBaseline is already the reset; a second one would restyle old pages.
  corePlugins: { preflight: false },
  theme: {
    extend: { colors: Object.fromEntries(names.map((name) => [name, token(name)])) },
  },
};
