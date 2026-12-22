import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import moment from "moment";
import { Link } from "react-router-dom";
import { useInstance } from "easy-redux-http-call";
import CakeOutlinedIcon from "@mui/icons-material/CakeOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { AI_dashboard } from "APIs/user";
import { AI_getAbsentees, AI_getPendingLeaveList } from "APIs/leave";
import { AI_getEmployeeList } from "APIs/employee";
import { AI_getHolidaysList } from "APIs/holidays";
import { AI_getDepartmentList } from "APIs/department";
import { AI_interviewList } from "APIs/interview";
import ShowLeaveDates from "pages/Emplyoee/Leave/ShowLeaveDates";

const Panel = ({ title, subtitle, to, linkLabel = "View all", children }) => (
  <section className="flex h-full flex-col rounded-xl border border-solid border-border/60 bg-surface text-text">
    <header className="flex items-center justify-between gap-3 border-0 border-b border-solid border-border/60 px-5 py-4">
      <div>
        <h2 className="m-0 text-lg font-bold leading-6">{title}</h2>
        {subtitle && <p className="m-0 mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {to && (
        <Link to={to} className="shrink-0 text-sm font-semibold text-link no-underline hover:underline">
          {linkLabel}
        </Link>
      )}
    </header>
    <div className="flex-1 px-5 py-4">{children}</div>
  </section>
);

Panel.propTypes = {
  title: PropTypes.string,
  subtitle: PropTypes.string,
  to: PropTypes.string,
  linkLabel: PropTypes.string,
  children: PropTypes.node,
};

const Empty = ({ children }) => <p className="m-0 py-6 text-center text-sm text-muted">{children}</p>;
Empty.propTypes = { children: PropTypes.node };

export const Initials = ({ name = "", className = "h-10 w-10 rounded-lg text-sm" }) => (
  <span className={`grid shrink-0 place-items-center bg-primary-soft font-bold text-link ${className}`}>
    {name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("")}
  </span>
);
Initials.propTypes = { name: PropTypes.string, className: PropTypes.string };

export const AttendancePanel = ({ employeeCount = 0 }) => {
  const today = useInstance(AI_getAbsentees)?.data?.AbsenteeNames;
  const absent = today?.fullDayAbsenteeNames?.length ?? 0;
  const halfDay = today?.halfDayAbsenteeNames?.length ?? 0;
  const present = Math.max(employeeCount - absent, 0);
  const share = employeeCount ? (present / employeeCount) * 100 : 0;
  const rows = [
    ["Present", present, "bg-link"],
    ["Of which half-day leave", halfDay, "bg-link/50"],
    ["Absent or on leave", absent, "bg-border"],
  ];

  return (
    <Panel title="Today's attendance" subtitle={moment().format("dddd, D MMMM")} to="/live-attendance" linkLabel="Who is in now">
      {!today ? (
        <Empty>Loading attendance…</Empty>
      ) : (
        <div className="flex flex-wrap items-center gap-8">
          <div className="relative grid h-36 w-36 shrink-0 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" className="stroke-border/60" />
              <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3" pathLength="100" strokeDasharray={`${share} 100`} className="stroke-link" />
            </svg>
            <div className="text-center">
              <span className="block text-2xl font-bold leading-7">{present}/{employeeCount}</span>
              <span className="text-sm text-muted">Present</span>
            </div>
          </div>
          <ul className="m-0 min-w-[220px] flex-1 list-none p-0">
            {rows.map(([label, value, dot]) => (
              <li key={label} className="flex items-center gap-3 border-0 border-b border-solid border-border/60 py-3 last:border-b-0">
                <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                <span className="flex-1">{label}</span>
                <strong>{value}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
};
AttendancePanel.propTypes = { employeeCount: PropTypes.number };

const leaveDates = ({ leave_date, to_date }) =>
  !to_date || leave_date === to_date
    ? moment(leave_date).format("D MMM")
    : `${moment(leave_date).format("D MMM")} – ${moment(to_date).format("D MMM")}`;

export const RequestsPanel = ({ canReview }) => {
  const requests = useInstance(AI_getPendingLeaveList);
  const [type, setType] = useState("leave");
  const [reviewing, setReviewing] = useState(null);

  useEffect(() => {
    AI_getPendingLeaveList.call();
  }, []);

  const all = requests?.data?.rows ?? [];
  const rows = all.filter((row) => row.type === type);

  const closeReview = () => {
    setReviewing(null);
    AI_getPendingLeaveList.call();
    AI_dashboard.refetchAction();
  };

  return (
    <Panel title="Requests" subtitle={`${all.length} waiting for a decision`} to="/leave-request-details">
      <div className="flex gap-2">
        {[["leave", "Leave"], ["extra", "Extra days"]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={type === key}
            onClick={() => setType(key)}
            className={`m-0 h-8 cursor-pointer rounded-full border border-solid px-3 py-0 font-[inherit] text-sm font-semibold ${
              type === key ? "border-link bg-primary-soft text-link" : "border-border bg-transparent text-text"
            }`}
          >
            {label} ({all.filter((row) => row.type === key).length})
          </button>
        ))}
      </div>
      {rows.length === 0 && <Empty>No requests waiting.</Empty>}
      <ul className="m-0 mt-2 list-none p-0">
        {rows.slice(0, 5).map((row) => {
          const name = `${row.employee?.first_name ?? ""} ${row.employee?.last_name ?? ""}`.trim();
          return (
            <li key={row.id} className="flex items-center gap-3 border-0 border-b border-solid border-border/60 py-3 last:border-b-0">
              <Initials name={name} />
              <div className="min-w-0 flex-1">
                <p className="m-0 font-semibold">{name}</p>
                <p className="m-0 truncate text-sm text-muted">{leaveDates(row)}{row.reason ? `, ${row.reason}` : ""}</p>
              </div>
              {canReview && (
                <button
                  type="button"
                  onClick={() => setReviewing(row)}
                  className="m-0 h-9 cursor-pointer rounded-md border border-solid border-link bg-transparent px-4 py-0 font-[inherit] text-sm font-semibold text-link hover:bg-primary-soft"
                >
                  Review
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {reviewing && (
        <ShowLeaveDates openStatus type={reviewing.type} handleClose={closeReview} leaveId={reviewing.id} approverView />
      )}
    </Panel>
  );
};
RequestsPanel.propTypes = { canReview: PropTypes.bool };

export const TeamPanel = () => {
  const employees = useInstance(AI_getEmployeeList)?.data?.rows ?? [];
  const departments = useInstance(AI_getDepartmentList)?.data?.rows ?? [];

  useEffect(() => {
    AI_getEmployeeList.call({ params: { page: 0, limit: 1000 } });
    AI_getDepartmentList.call({ params: { page: 0, limit: 1000 } });
  }, []);

  const teams = departments
    .map(({ id, name }) => ({ id, name, count: employees.filter((e) => e.department_id === id && e.is_active).length }))
    .sort((a, b) => b.count - a.count);
  const largest = Math.max(...teams.map((team) => team.count), 1);

  return (
    <Panel title="Team by department" to="/departments">
      {teams.length === 0 && <Empty>No departments yet.</Empty>}
      <ul className="m-0 list-none space-y-4 p-0">
        {teams.slice(0, 7).map(({ id, name, count }) => (
          <li key={id}>
            <div className="flex justify-between"><span>{name}</span><strong>{count}</strong></div>
            <div className="mt-1.5 h-1.5 rounded-full bg-border/50">
              <div className="h-full rounded-full bg-link" style={{ width: `${(count / largest) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
};

// Birthdays and joining dates come with their original year; move them to the next one.
const nextOccurrence = (date) => {
  const today = moment().startOf("day");
  const next = moment(date).year(today.year());
  return next.isBefore(today) ? next.add(1, "year") : next;
};

export const UpcomingPanel = ({ birthdays = [], anniversaries = [] }) => {
  const holidays = useInstance(AI_getHolidaysList)?.data?.rows ?? [];
  const interviews = useInstance(AI_interviewList)?.data?.rows ?? [];

  useEffect(() => {
    AI_getHolidaysList.call();
    AI_interviewList.call();
  }, []);

  const today = moment().startOf("day");
  const items = [
    ...birthdays.map((e) => ({ key: `b${e.id}`, icon: <CakeOutlinedIcon />, title: e.display_name, tag: "Birthday", date: nextOccurrence(e.date_of_birth) })),
    ...anniversaries.map((e) => ({ key: `a${e.id}`, icon: <WorkspacePremiumOutlinedIcon />, title: e.display_name, tag: "Work anniversary", date: nextOccurrence(e.date_of_joining) })),
    ...holidays.map((h) => ({ key: `h${h.id}`, icon: <StarBorderIcon />, title: h.name, tag: "Holiday", date: moment(h.date) })),
    ...interviews
      .filter((i) => i.status !== "Cancel")
      .map((i) => ({ key: `i${i.id}`, icon: <EventOutlinedIcon />, title: i.name || i.candidate_name || "Interview", tag: "Interview", date: moment(i.interview_date) })),
  ]
    .filter(({ date }) => date.isSameOrAfter(today))
    .sort((a, b) => a.date - b.date)
    .slice(0, 5);

  return (
    <Panel title="Upcoming" to="/holidays" linkLabel="Holidays">
      {items.length === 0 && <Empty>Nothing coming up.</Empty>}
      <ul className="m-0 list-none p-0">
        {items.map(({ key, icon, title, tag, date }) => (
          <li key={key} className="flex items-center gap-3 border-0 border-b border-solid border-border/60 py-3 last:border-b-0">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary-soft text-link">{icon}</span>
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate font-semibold">{title}</p>
              <p className="m-0 text-sm text-muted">{date.isSame(today, "day") ? "Today" : date.format("ddd, D MMM")}</p>
            </div>
            <span className="rounded bg-primary-soft px-2 py-1 text-xs font-semibold text-link">{tag}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
};
UpcomingPanel.propTypes = { birthdays: PropTypes.array, anniversaries: PropTypes.array };
