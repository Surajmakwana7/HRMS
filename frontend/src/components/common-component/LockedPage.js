import React from "react";
import { Link } from "react-router-dom";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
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

/** To unlock: drop `locked` from the PMS item in menu-items/employeeType.js; it then opens the last project's board. */
export function PmsLocked() {
  return (
    <LockedPage
      pageName="PMS"
      title="PMS is locked"
      text="You can still open your projects and their boards from My Projects."
    />
  );
}
