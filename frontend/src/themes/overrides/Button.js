// ==============================|| OVERRIDES - BUTTON ||============================== //

import { lighten } from "@mui/material/styles";

// The brand colour itself is too dim for text on a dark surface.
const textColor = (theme, color = "primary") =>
  theme.palette.mode === "dark"
    ? lighten(theme.palette[color].main, 0.5)
    : theme.palette[color].dark;

export default function Button(theme) {
  return {
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          fontWeight: 500,
          borderRadius: 999,
        },
        containedPrimary: {
          backgroundImage: "var(--gradient-brand)",
          color: theme.palette.common.white,
          "&:hover": { filter: "brightness(1.1)" },
          "&.Mui-disabled": { backgroundImage: "none" },
        },
        outlined: {
          backgroundColor: theme.palette.primary.lighter,
          borderColor: `${theme.palette.primary.main}`,
          color: theme.palette.primary.darker,
          "&:hover": {
            backgroundColor: theme.palette.primary[100],
          },
        },
      },
      variants: [
        {
          props: { variant: "text", color: "primary" },
          style: ({ theme }) =>
            theme.palette.mode === "dark" ? { color: textColor(theme) } : {},
        },
        {
          props: {  variant:"outlined" },
          style: ({theme,ownerState})=> (  {
            color: textColor(theme, ownerState?.color),
            backgroundColor: theme.palette[ownerState?.color || "primary"].lighter,
            borderColor: `${theme.palette[ownerState?.color || "primary"].main}`,
            "&:hover": {
              backgroundColor: theme.palette[ownerState?.color || "primary"][100],
            },
          }),
        },
      ],
    },
  };
}
