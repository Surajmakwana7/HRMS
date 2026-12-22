import { createTheme } from "@mui/material/styles";
import { generate } from "@ant-design/colors";

import { MODES, STATUS, THEMES } from "./colors";
import { textOn } from "./cssVariables";
import ThemeOption from "./theme";

// ==============================|| DEFAULT THEME - PALETTE  ||============================== //

const GREY = ["#ffffff", "#fafafa", "#f5f5f5", "#f0f0f0", "#d9d9d9", "#bfbfbf", "#8c8c8c", "#595959", "#262626", "#141414", "#000000"];
const GREY_ACCENT = ["#fafafa", "#bfbfbf", "#434343", "#1f1f1f"];

const Palette = (mode, themeName) => {
  const neutral = MODES[mode];
  const dark = mode === "dark";
  const shades = (hex) =>
    generate(hex, dark ? { theme: "dark", backgroundColor: neutral.page } : undefined);
  const { primary } = THEMES[themeName];

  const paletteColor = ThemeOption({
    primary: shades(primary),
    primaryMain: primary,
    onPrimary: textOn(primary),
    red: shades(STATUS.error),
    gold: shades(STATUS.warning),
    cyan: shades(STATUS.info),
    green: shades(STATUS.success),
    // Dark mode runs the grey scale backwards so grey[100] stays "near the page".
    grey: [
      ...(dark ? [...GREY].reverse() : GREY),
      ...(dark ? [...GREY_ACCENT].reverse() : GREY_ACCENT),
      neutral.page,
      neutral.border,
    ],
  });

  return createTheme({
    palette: {
      mode,
      common: { black: "#000", white: "#fff" },
      ...paletteColor,
      text: { primary: neutral.text, secondary: neutral.muted },
      divider: dark ? neutral.border : paletteColor.grey[200],
      background: { paper: neutral.surface, default: neutral.page },
    },
  });
};

export default Palette;
