// project import
import { ReactComponent as Logo } from "assets/ehr-logo.svg";
import ModeToggle from "components/ModeToggle";
import { BRAND } from "config/brand";
import AuthLogin from "./auth-forms/AuthLogin";
import LoginPanel from "./LoginPanel";

// ================================|| LOGIN ||================================ //

const Login = () => (
  <div className="grid min-h-screen bg-page text-text lg:grid-cols-2">
    <LoginPanel />
    <main className="flex flex-col px-4 py-5 sm:px-8">
      <div className="flex justify-end">
        <ModeToggle />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center py-8">
        <div className="box-border w-full max-w-[460px] card-soft p-6 sm:p-10">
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
);

export default Login;
