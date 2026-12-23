// Knowledge transfer talks to the API directly rather than through
// `apiBase.createInstance`. The screen is a two-sided workflow with its own
// local state (tabs, a drawer, an upload queue), so routing it through redux
// would add a reducer per verb and buy nothing. `APIs/assistant.js` does the
// same for the same reason.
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

export async function request(path, { method = "GET", body, form, quiet } = {}) {
  const options = { method, headers: { ...authHeader() } };
  if (form) {
    // No Content-Type: the browser sets the multipart boundary itself.
    options.body = form;
  } else if (body !== undefined) {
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

export const listKnowledgeTransfers = (params) =>
  request(`/knowledge-transfer/?${qs(params)}`, { quiet: true });

export const getKnowledgeTransfer = (id) =>
  request(`/knowledge-transfer/${id}`, { quiet: true });

export const knowledgeTransferSummary = () =>
  request("/knowledge-transfer-summary", { quiet: true });

export function requestKnowledgeTransfer({ files = [], ...fields }) {
  // Multipart so the form and its documents arrive together — a transfer
  // created without its files would notify the receiver about nothing.
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      form.append(key, value);
    }
  });
  files.forEach((file) => form.append("kt_file", file));
  return request("/knowledge-transfer", { method: "POST", form });
}

export const updateKnowledgeTransfer = (id, body) =>
  request(`/knowledge-transfer/${id}`, { method: "PUT", body });

export const deleteKnowledgeTransfer = (id) =>
  request("/knowledge-transfer", { method: "DELETE", body: { id } });

export const respondToKnowledgeTransfer = (id, action, note) =>
  request(`/knowledge-transfer-respond/${id}`, {
    method: "PUT",
    body: { action, note },
  });

export const completeKnowledgeTransfer = (id, note) =>
  request(`/knowledge-transfer-complete/${id}`, { method: "PUT", body: { note } });

export const cancelKnowledgeTransfer = (id) =>
  request(`/knowledge-transfer-cancel/${id}`, { method: "PUT" });

export function attachKnowledgeTransferFile(id, file) {
  const form = new FormData();
  form.append("file", file);
  return request(`/knowledge-transfer-file/${id}`, { method: "POST", form });
}

export const removeKnowledgeTransferFile = (fileId) =>
  request(`/knowledge-transfer-file-detail/${fileId}`, { method: "DELETE" });

export const STATUS_LABELS = {
  requested: "Awaiting acceptance",
  accepted: "In progress",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};

export const STATUS_COLORS = {
  requested: "warning",
  accepted: "info",
  completed: "success",
  declined: "error",
  cancelled: "default",
};
