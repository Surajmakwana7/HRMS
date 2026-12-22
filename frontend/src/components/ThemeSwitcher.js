import PropTypes from "prop-types";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { THEMES } from "themes/colors";
import { useThemeSettings } from "themes/ThemeSettings";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

export function ColorSwatches({ ringOffset = "ring-offset-page" }) {
  const { themeName, setThemeName } = useThemeSettings();

  return (
    <div role="group" aria-label="Theme colour" className="flex items-center">
      {Object.entries(THEMES).map(([name, { label, primary }]) => (
        <button
          key={name}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={name === themeName}
          onClick={() => setThemeName(name)}
          className={`m-0 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 ${focusRing}`}
        >
          <span
            style={{ backgroundColor: primary }}
            className={`h-4 w-4 rounded-full ring-offset-2 ${ringOffset} ${
              name === themeName ? "ring-2 ring-text" : ""
            }`}
          />
        </button>
      ))}
    </div>
  );
}

ColorSwatches.propTypes = { ringOffset: PropTypes.string };

export function ModeToggle() {
  const { mode, setMode } = useThemeSettings();
  const nextMode = mode === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      aria-label={`Switch to ${nextMode} mode`}
      title={`Switch to ${nextMode} mode`}
      onClick={() => setMode(nextMode)}
      className={`m-0 grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-solid border-border bg-surface p-0 text-lg text-text hover:border-link ${focusRing}`}
    >
      {mode === "dark" ? <SunOutlined /> : <MoonOutlined />}
    </button>
  );
}

export default function ThemeSwitcher() {
  return (
    <div className="flex items-center gap-3">
      <ColorSwatches />
      <ModeToggle />
    </div>
  );
}
