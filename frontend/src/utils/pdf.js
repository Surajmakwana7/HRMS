import { MODES } from "themes/colors";
import { buildCssVariables } from "themes/cssVariables";

/** html2canvas `onclone`: PDFs are always dark text on white, even in dark mode. */
export const printInLight = (doc) => {
  Object.entries(buildCssVariables("light")).forEach(([name, value]) =>
    doc.documentElement.style.setProperty(name, value)
  );
  if (localStorage.getItem("themeMode") !== "dark") return;
  const style = doc.createElement("style");
  style.textContent = `.html2pdf__container * { color: ${MODES.light.text} !important; background-color: transparent !important; border-color: ${MODES.light.border} !important; }`;
  doc.head.appendChild(style);
};
