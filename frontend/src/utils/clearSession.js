const KEEP = ["themeMode"];

/** Forget the signed-in user but keep the light/dark mode they chose on this device. */
export const clearSession = () => {
  Object.keys(localStorage)
    .filter((key) => !KEEP.includes(key))
    .forEach((key) => localStorage.removeItem(key));
};
