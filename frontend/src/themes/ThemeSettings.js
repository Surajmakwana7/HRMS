import PropTypes from "prop-types";
import { createContext, useContext, useMemo, useState } from "react";
import { DEFAULT_MODE, MODES } from "./colors";

const ThemeSettingsContext = createContext(null);

// A saved name may no longer exist in colors.js, so check before using it.
const readSaved = (key, options, fallback) => {
  const saved = localStorage.getItem(key);
  return saved && Object.keys(options).includes(saved) ? saved : fallback;
};

export function ThemeSettingsProvider({ children }) {
  const [mode, setModeState] = useState(() => readSaved("themeMode", MODES, DEFAULT_MODE));

  const value = useMemo(
    () => ({
      mode,
      setMode: (next) => {
        localStorage.setItem("themeMode", next);
        setModeState(next);
      },
    }),
    [mode]
  );

  return <ThemeSettingsContext.Provider value={value}>{children}</ThemeSettingsContext.Provider>;
}

ThemeSettingsProvider.propTypes = { children: PropTypes.node };

export const useThemeSettings = () => useContext(ThemeSettingsContext);
