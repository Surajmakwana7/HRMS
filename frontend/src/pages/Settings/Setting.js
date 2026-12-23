import React from "react";
import { Link } from "react-router-dom";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import { useStorePageName } from "utils/CustomHook";

// The old "User can login from anywhere" box is gone: the backend never stored
// it and login does not check the office IP. Bring it back with that support.
export default function Settings() {
  useStorePageName({ data: "Settings" });

  return (
    <section className="flex flex-col items-center justify-center card-soft px-6 py-20 text-center text-text">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-primary-soft text-link">
        <SettingsOutlinedIcon fontSize="large" />
      </span>
      <h1 className="m-0 mt-5 text-2xl font-bold">We&apos;re working on Settings</h1>
      <p className="m-0 mt-2 max-w-md text-muted">
        Soon you&apos;ll be able to choose where employees can log in from. For
        now, everyone can log in from anywhere.
      </p>
      <p className="m-0 mt-2 max-w-md text-muted">
        General Attendance and the other pages under Settings in the menu work as usual.
      </p>
      <Link to="/" className="mt-6 font-semibold text-link no-underline hover:underline">
        Back to dashboard
      </Link>
    </section>
  );
}
