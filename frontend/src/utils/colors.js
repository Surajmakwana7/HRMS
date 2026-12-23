import { getContrastRatio } from "@mui/material/styles";
import { AVATARS, BASE } from "themes/colors";

/** True when dark text reads better than white on this colour. */
export const isLightColor = (color) => {
  try {
    return getContrastRatio(color, BASE.white) < 4.5;
  } catch {
    return false; // empty, or a format MUI cannot parse
  }
};

/** The same person always gets the same avatar colour. */
export const getColorFromId = (id) => {
  const bgColor = AVATARS[String(id).charCodeAt(0) % AVATARS.length];
  return { bgColor, textColor: isLightColor(bgColor) ? BASE.black : BASE.white };
};
