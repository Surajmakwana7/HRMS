const KEEP = ["themeMode", "themeName"];

/** Forget the signed-in user but keep the theme they chose on this device. */
export const clearSession = () => {
  Object.keys(localStorage)
    .filter((key) => !KEEP.includes(key))
    .forEach((key) => localStorage.removeItem(key));
};
