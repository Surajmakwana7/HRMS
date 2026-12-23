import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import moment from "moment";
import { Link } from "react-router-dom";
import AccessTimeIcon from "@mui/icons-material/AccessTime";

const pad = (value) => String(value).padStart(2, "0");

/** Time since the punch-in, and the project it counts towards. */
const WorkClock = ({ since, project }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(Math.floor((now - new Date(since).getTime()) / 1000), 0);
  const elapsed = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60]
    .map(pad)
    .join(":");

  return (
    <Link
      to="/timesheet"
      title={`${project || "No project selected"}, punched in at ${moment(since).format("h:mm A")}`}
      className="mr-2 mt-[5px] flex h-9 shrink-0 items-center gap-2 rounded-lg bg-primary-soft px-2.5 text-sm font-semibold text-link no-underline"
    >
      <AccessTimeIcon sx={{ fontSize: 18 }} />
      <span className="hidden max-w-[160px] truncate md:inline">{project || "Select project"}</span>
      <span className="tabular-nums">{elapsed}</span>
    </Link>
  );
};

WorkClock.propTypes = { since: PropTypes.string.isRequired, project: PropTypes.string };

export default WorkClock;
