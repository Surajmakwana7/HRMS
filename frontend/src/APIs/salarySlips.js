// Salary slips, straight to the API for the same reason as the timesheet and
// knowledge-transfer screens: one page, its own local state, no reducer worth
// writing.
//
// The one thing to know here: a slip's bytes are NOT at a media URL. They
// come back through an authenticated API route, so the download has to carry
// the token — see `downloadSalarySlip` at the bottom.
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";

const BASE = process.env.REACT_APP_API;

function toast(message, variant = "success") {
  if (!message) return;
  store.dispatch({ type: SEND_NOTIFICATION, payload: { message, variant } });
}

function authHeader() {
  return { Authorization: localStorage.getItem("token") };
}

async function request(path, { method = "GET", body, form, quiet } = {}) {
  const options = { method, headers: { ...authHeader() } };
  if (form) {
    options.body = form;
  } else if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));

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

export const listSalarySlips = (params) =>
  request(`/salary-slip/?${qs(params)}`, { quiet: true });

export const salarySlipSummary = () =>
  request("/salary-slip-summary", { quiet: true });

export function publishSalarySlip({ file, ...fields }) {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      form.append(key, value);
    }
  });
  if (file) form.append("salary_slip", file);
  return request("/salary-slip", { method: "POST", form });
}

export const withdrawSalarySlip = (id) =>
  request("/salary-slip", { method: "DELETE", body: { id } });

export const acknowledgeSalarySlip = (id) =>
  request(`/salary-slip-acknowledge/${id}`, { method: "PUT" });

// A plain <a href> would reach the route without the token and get a 401,
// so the file is fetched with the header and handed to the browser as a blob.
export async function downloadSalarySlip(slip) {
  const res = await fetch(`${BASE}/salary-slip-download/${slip.id}`, {
    headers: { ...authHeader() },
  });
  if (!res.ok) {
    toast("Could not open that slip.", "error");
    return;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = slip.original_name || `${slip.period_label}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const money = (value) =>
  value === null || value === undefined || value === ""
    ? "—"
    : Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      });
