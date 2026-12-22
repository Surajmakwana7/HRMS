import PropTypes from "prop-types";
import { createContext, useContext, useMemo, useState } from "react";
import { DEFAULT_MODE, DEFAULT_THEME, MODES, THEMES } from "./colors";

const ThemeSettingsContext = createContext(null);

// A saved name may no longer exist in colors.js, so check before using it.
const readSaved = (key, options, fallback) => {
  const saved = localStorage.getItem(key);
  return saved && Object.keys(options).includes(saved) ? saved : fallback;
};

export function ThemeSettingsProvider({ children }) {
  const [mode, setModeState] = useState(() => readSaved("themeMode", MODES, DEFAULT_MODE));
  const [themeName, setThemeState] = useState(() => readSaved("themeName", THEMES, DEFAULT_THEME));

  const value = useMemo(
    () => ({
      mode,
      themeName,
      setMode: (next) => {
        localStorage.setItem("themeMode", next);
        setModeState(next);
      },
      setThemeName: (next) => {
        localStorage.setItem("themeName", next);
        setThemeState(next);
      },
    }),
    [mode, themeName]
  );

  return <ThemeSettingsContext.Provider value={value}>{children}</ThemeSettingsContext.Provider>;
}

ThemeSettingsProvider.propTypes = { children: PropTypes.node };

export const useThemeSettings = () => useContext(ThemeSettingsContext);
