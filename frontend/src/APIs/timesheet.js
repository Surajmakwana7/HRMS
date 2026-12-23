// The timesheet screen talks to the API directly rather than through
// `apiBase.createInstance`, for the reason `APIs/knowledgeTransfer.js` gives:
// it is one screen with its own local state (a month, a day-wise table, a
// dialog), and a reducer per verb would buy nothing.
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";

const BASE = process.env.REACT_APP_API;

function toast(message, variant = "success") {
  if (!message) return;
  store.dispatch({ type: SEND_NOTIFICATION, payload: { message, variant } });
}

function authHeader() {
  // The bare token, no `Bearer` — see HANDOVER/docs/BACKEND_CONTRACT.md.
  return { Authorization: localStorage.getItem("token") };
}

async function request(path, { method = "GET", body, quiet } = {}) {
  const options = { method, headers: { ...authHeader() } };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));

  // A business failure comes back as HTTP 200 with `status: false`; only a
  // real auth failure is a 401, which the app treats as a dead session.
  if (data?.status === false || !res.ok) {
    const message =
      data?.error?.message || data?.message || "Something went wrong.";
    if (!quiet) toast(message, "error");
    throw new Error(message);
  }
  if (!quiet && data?.message) toast(data.message);
  return data;
}

const qs = (params) =>
  Object.entries(params || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");

export const listTimesheets = (params) =>
  request(`/timesheet/?${qs(params)}`, { quiet: true });

export const getTimesheet = (id) => request(`/timesheet/${id}`, { quiet: true });

export const timesheetSummary = () =>
  request("/timesheet-summary", { quiet: true });

export const createTimesheet = (year, month) =>
  request("/timesheet", { method: "POST", body: { year, month } });

export const deleteTimesheet = (id) =>
  request("/timesheet", { method: "DELETE", body: { id } });

// `return: "sheet"` asks for the whole month back, so the day-wise table can
// re-render from one response instead of refetching after every line.
export const addTimesheetEntry = (entry) =>
  request("/timesheet-entry", { method: "POST", body: { ...entry, return: "sheet" } });

export const updateTimesheetEntry = (id, entry) =>
  request(`/timesheet-entry/${id}`, { method: "PUT", body: entry });

export const deleteTimesheetEntry = (id) =>
  request(`/timesheet-entry/${id}`, { method: "DELETE" });

export const submitTimesheet = (id) =>
  request(`/timesheet-submit/${id}`, { method: "PUT" });

export const reviewTimesheet = (id, action, note) =>
  request(`/timesheet-review/${id}`, { method: "PUT", body: { action, note } });

export const reopenTimesheet = (id) =>
  request(`/timesheet-reopen/${id}`, { method: "PUT" });

// The export is a file, not a JSON body, so it goes through fetch-and-save
// rather than `request`. An <a href> cannot carry the auth header.
export async function exportTimesheetCsv(id, filename) {
  const res = await fetch(`${BASE}/timesheet-export/${id}`, {
    headers: { ...authHeader() },
  });
  if (!res.ok) {
    toast("Could not export that month.", "error");
    return;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || `timesheet-${id}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast("Timesheet exported.");
}

export const STATUS_LABELS = {
  draft: "Draft",
  submitted: "Awaiting approval",
  approved: "Approved",
  rejected: "Sent back",
};

export const STATUS_COLORS = {
  draft: "default",
  submitted: "warning",
  approved: "success",
  rejected: "error",
};

export const WORK_TYPES = [
  "Development",
  "Review",
  "Testing",
  "Meeting",
  "Support",
  "Documentation",
  "Research",
  "Other",
];

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
