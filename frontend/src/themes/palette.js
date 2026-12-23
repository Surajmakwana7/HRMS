import { createTheme } from "@mui/material/styles";
import { generate } from "@ant-design/colors";

import { BASE, GREY, GREY_ACCENT, MODES, PRIMARY, STATUS } from "./colors";
import { textOn } from "./cssVariables";
import ThemeOption from "./theme";

// ==============================|| DEFAULT THEME - PALETTE  ||============================== //

const Palette = (mode) => {
  const neutral = MODES[mode];
  const dark = mode === "dark";
  const shades = (hex) =>
    generate(hex, dark ? { theme: "dark", backgroundColor: neutral.page } : undefined);

  const paletteColor = ThemeOption({
    primary: shades(PRIMARY),
    primaryMain: PRIMARY,
    onPrimary: textOn(PRIMARY),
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
      common: { black: BASE.black, white: BASE.white },
      ...paletteColor,
      text: { primary: neutral.text, secondary: neutral.muted },
      divider: neutral.border,
      background: { paper: neutral.surface, default: neutral.page },
    },
  });
};

export default Palette;
