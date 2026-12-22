// project import
import { ReactComponent as Logo } from "assets/surhrms-logo.svg";
import ThemeSwitcher from "components/ThemeSwitcher";
import { BRAND } from "config/brand";
import AuthLogin from "./auth-forms/AuthLogin";
import LoginPanel from "./LoginPanel";

// ================================|| LOGIN ||================================ //

// The body never scrolls (see public/index.html), so this page scrolls itself.
const Login = () => (
  <div className="h-screen overflow-y-auto bg-page text-text">
    <div className="grid min-h-screen lg:grid-cols-2">
      <LoginPanel />
      <main className="flex flex-col px-4 py-5 sm:px-8">
        <div className="flex justify-end">
          <ThemeSwitcher />
        </div>
        <div className="flex flex-1 flex-col items-center justify-center py-8">
          <div className="box-border w-full max-w-[460px] rounded-3xl bg-surface p-6 shadow-[0_24px_60px_-24px_rgb(0_0_0/0.25)] sm:p-10">
            <Logo role="img" aria-label={BRAND.name} className="-ml-1 mb-3 lg:hidden" />
            <h2 className="m-0 text-3xl font-bold tracking-tight">Welcome back</h2>
            <p className="m-0 mt-2 text-base text-muted">Sign in with your work email or username.</p>
            <AuthLogin />
          </div>
          <p className="m-0 mt-7 text-sm text-muted">
            © {new Date().getFullYear()} {BRAND.name}
          </p>
        </div>
      </main>
    </div>
  </div>
);

export default Login;
