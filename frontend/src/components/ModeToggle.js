import { MoonOutlined, SunOutlined } from "@ant-design/icons";
import { useThemeSettings } from "themes/ThemeSettings";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

export default function ModeToggle() {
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
