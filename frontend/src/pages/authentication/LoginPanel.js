import { CheckOutlined } from "@ant-design/icons";
import { ReactComponent as Logo } from "assets/surhrms-logo.svg";
import { BRAND } from "config/brand";

const HexPattern = () => (
  <svg aria-hidden="true" className="absolute inset-0 h-full w-full text-on-panel opacity-[0.14]">
    <defs>
      <pattern id="login-hex" width="56" height="97" patternUnits="userSpaceOnUse">
        <path
          d="M28 0v16.2L56 32.3v32.4L28 80.8V97M28 16.2L0 32.3v32.4l28 16.1"
          fill="none"
          stroke="currentColor"
        />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#login-hex)" />
  </svg>
);

export default function LoginPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-panel text-on-panel lg:block">
      <HexPattern />
      <div className="relative flex min-h-full items-center justify-center p-12">
        <div className="w-full max-w-lg">
          <div className="inline-flex rounded-xl bg-surface px-3">
            <Logo role="img" aria-label={BRAND.name} />
          </div>
          <h1 className="m-0 mt-7 text-balance text-[2.75rem] font-bold leading-[1.12] tracking-tight">
            {BRAND.headline}
          </h1>
          <p className="m-0 mt-5 text-lg">{BRAND.tagline}</p>
          <ul className="m-0 mt-9 list-none space-y-5 p-0">
            {BRAND.features.map(({ title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-on-panel text-xs text-panel">
                  <CheckOutlined />
                </span>
                <div>
                  <p className="m-0 text-base font-semibold leading-6">{title}</p>
                  <p className="m-0 text-sm leading-6">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
