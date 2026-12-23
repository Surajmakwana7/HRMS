// The documents EVA answers policy questions from. HR only; the API enforces it.
import { request } from "APIs/knowledgeTransfer";

export const listPolicies = () => request("/policy-documents", { quiet: true });

export const policySections = (id) =>
  request(`/policy-document/sections?id=${id}`, { quiet: true });

export function uploadPolicy({ file, title, version, replaces }) {
  const form = new FormData();
  form.append("file", file);
  form.append("title", title);
  if (version) form.append("version", version);
  if (replaces) form.append("id", replaces);
  return request("/policy-document/upload", { method: "POST", form });
}

export const setPolicyActive = (id, isActive) =>
  request("/policy-document/set-active", {
    method: "POST",
    body: { id, is_active: isActive },
  });

export const deletePolicy = (id) =>
  request("/policy-document/delete", { method: "POST", body: { id } });
