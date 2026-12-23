import { CheckOutlined } from "@ant-design/icons";
import { BRAND } from "config/brand";

const ICON_TONES = ["card-blue", "card-pink", "card-orange", "card-green"];

/** The pale corner circles of the dashboard tiles, at panel size. */
const Circles = () => (
  <div aria-hidden="true">
    <span className="absolute -bottom-40 -right-32 h-[420px] w-[420px] rounded-full bg-white/[0.07]" />
    <span className="absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-white/[0.07]" />
    <span className="absolute -left-24 -top-24 h-64 w-64 rounded-full bg-white/[0.05]" />
  </div>
);

export default function LoginPanel() {
  return (
    <aside className="relative hidden overflow-hidden rounded-r-[32px] bg-sidebar text-white lg:block">
      <Circles />
      <div className="relative flex min-h-full items-center justify-center p-12">
        <div className="w-full max-w-3xl">
          {/* Sized to span the panel; the vh limit keeps the list on short screens. */}
          <p className="m-0 -ml-[0.04em] whitespace-nowrap text-[min(21vw,36vh,25rem)] font-extrabold leading-[0.8] tracking-[-0.04em]">
            {BRAND.name}
          </p>
          <h1 className="m-0 mt-10 whitespace-nowrap text-[clamp(1.15rem,2.05vw,2.75rem)] font-bold leading-tight tracking-tight">
            {BRAND.headline}
          </h1>
          <p className="m-0 mt-5 text-lg">{BRAND.tagline}</p>
          <ul className="m-0 mt-9 list-none space-y-5 p-0">
            {BRAND.features.map(({ title, text }, index) => (
              <li key={title} className="flex gap-4">
                <span className={`tile-icon ${ICON_TONES[index % ICON_TONES.length]} grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm`}>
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
