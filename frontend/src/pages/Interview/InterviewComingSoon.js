import React from "react";
import { Link } from "react-router-dom";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useStorePageName } from "utils/CustomHook";

// Shown while the module is locked. To unlock: point the "interview" route in
// MainRoutes back to InterviewTabs, drop `locked` from the two menu items, and
// restore the is_access_to_interview check in utils/CustomHook.js.
export default function InterviewComingSoon() {
  useStorePageName({ data: "Interviews" });

  return (
    <section className="flex flex-col items-center justify-center card-soft px-6 py-20 text-center text-text">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-primary-soft text-link">
        <LockOutlinedIcon fontSize="large" />
      </span>
      <h1 className="m-0 mt-5 text-2xl font-bold">Interviews are coming soon</h1>
      <p className="m-0 mt-2 max-w-md text-muted">
        We&apos;re building a better way to schedule and track interviews. This
        page will unlock when it&apos;s ready.
      </p>
      <Link to="/" className="mt-6 font-semibold text-link no-underline hover:underline">
        Back to dashboard
      </Link>
    </section>
  );
}
