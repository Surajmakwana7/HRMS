import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import * as Yup from "yup";
import { useFormik } from "formik";
import { EyeOutlined, EyeInvisibleOutlined } from "@ant-design/icons";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";
import { AI_login } from "APIs/login";
import { AI_getUserData } from "APIs/user";
import { DEMO_ACCOUNTS } from "config/brand";

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

const validationSchema = Yup.object({
  email: Yup.string().trim().required("Enter your email or username."),
  password: Yup.string().max(255).required("Enter your password."),
});

const Field = ({ label, name, formik, action, ...inputProps }) => {
  const error = formik.touched[name] && formik.errors[name];
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-semibold">
        {label}
      </label>
      <div
        className={`flex items-center border-0 border-b-2 border-solid transition-colors ${
          error ? "border-danger" : "border-border focus-within:border-link"
        }`}
      >
        <input
          id={name}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          className="field-input h-12 min-w-0 flex-1 border-0 bg-transparent p-0 font-[inherit] text-base text-text outline-none"
          {...formik.getFieldProps(name)}
          {...inputProps}
        />
        {action}
      </div>
      {error && (
        <p id={`${name}-error`} className="m-0 mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

Field.propTypes = {
  label: PropTypes.string,
  name: PropTypes.string,
  formik: PropTypes.object,
  action: PropTypes.node,
};

const AuthLogin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const navigate = useNavigate();
  const loginData = useInstance(AI_login);
  const userData = useInstance(AI_getUserData);

  useAIEventHandler(AI_login, {
    onSuccess: (response) => {
      if (response?.event === "success") {
        localStorage.setItem("token", response?.data?.token);
        localStorage.setItem("refreshToken", response?.data?.refreshToken);
        navigate("/");
      }
    },
    onError: (response) => {
      // The API body {status, error: {message}} arrives inside `error`.
      setFormError(response?.error?.error?.message || "Sign-in failed. Check your connection and try again.");
    },
  });

  useEffect(() => {
    if (userData?.data?.status) {
      navigate(userData?.data?.user?.is_submit ? "/" : "/form");
    }
  }, [userData]);

  const formik = useFormik({
    initialValues: { email: "", password: "" },
    validationSchema,
    onSubmit: ({ email, password }) => {
      setFormError("");
      AI_login.call({ params: { loginOremail: email.trim(), password: password.trim() } });
    },
  });

  const { email, password } = formik.values;
  useEffect(() => setFormError(""), [email, password]);

  return (
    <form noValidate onSubmit={formik.handleSubmit} className="mt-6 space-y-6">
      {DEMO_ACCOUNTS.length > 0 && (
        <div role="group" aria-label="Use a demo account" className="flex flex-wrap items-center gap-2">
          <span className="w-full text-sm text-muted">Use a demo account</span>
          {DEMO_ACCOUNTS.map((account) => {
            const selected = email === account.username;
            return (
              <button
                key={account.username}
                type="button"
                aria-pressed={selected}
                onClick={() => formik.setValues({ email: account.username, password: account.password })}
                className={`m-0 h-8 cursor-pointer rounded-full border border-solid px-3 py-0 font-[inherit] text-sm font-semibold ${focusRing} ${
                  selected
                    ? "border-link bg-primary-soft text-link"
                    : "border-border bg-transparent text-text hover:border-link"
                }`}
              >
                {account.label}
              </button>
            );
          })}
        </div>
      )}

      <Field label="Work email or username" name="email" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} formik={formik} />
      <Field
        label="Password"
        name="password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        formik={formik}
        action={
          <button
            type="button"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((shown) => !shown)}
            className={`m-0 flex h-10 w-10 cursor-pointer items-center justify-center rounded border-0 bg-transparent p-0 text-xl text-muted hover:text-link ${focusRing}`}
          >
            {showPassword ? <EyeOutlined /> : <EyeInvisibleOutlined />}
          </button>
        }
      />

      <div className="text-right">
        <Link to="/forgot-password" className={`rounded text-sm font-semibold text-link no-underline hover:underline ${focusRing}`}>
          Forgot password?
        </Link>
      </div>

      {formError && (
        <p role="alert" className="m-0 rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={loginData.loading}
        className={`m-0 h-[52px] w-full cursor-pointer rounded-full border-0 bg-brand font-[inherit] text-base font-semibold text-white hover:brightness-110 disabled:cursor-wait disabled:opacity-70 ${focusRing}`}
      >
        {loginData.loading ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
};

export default AuthLogin;
