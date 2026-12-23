import React from "react";
import { Link } from "react-router-dom";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { useStorePageName } from "utils/CustomHook";

/** Shown instead of a page the visitor cannot open. */
export default function LockedPage({ pageName, title, text }) {
  useStorePageName({ data: pageName });

  return (
    <section className="flex flex-col items-center justify-center card-soft px-6 py-20 text-center text-text">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-primary-soft text-link">
        <LockOutlinedIcon fontSize="large" />
      </span>
      <h1 className="m-0 mt-5 text-2xl font-bold">{title}</h1>
      <p className="m-0 mt-2 max-w-md text-muted">{text}</p>
      <Link to="/" className="mt-6 font-semibold text-link no-underline hover:underline">
        Back to dashboard
      </Link>
    </section>
  );
}

/**
 * Projects and boards are for managers and HR; employees see a lock.
 * To unlock: drop this wrapper in MainRoutes and `locked` in menu-items/employeeType.js.
 */
export function EmployeeProjectLock({ children }) {
  const user = useInstance(AI_getUserData)?.data?.user;
  if (!user) return null;
  if (!user.only_employee_view) return children;
  return (
    <LockedPage
      pageName="Projects"
      title="Projects are locked"
      text="Only managers and HR can open projects and boards. You can still choose your project when you punch in."
    />
  );
}
