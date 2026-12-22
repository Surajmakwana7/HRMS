// AskHR talks to one endpoint. Deliberately a plain fetch rather than an
// `apiBase` redux instance: a chat owns its own message list, and the redux
// list helpers (listPath, updateAction, deleteAction) have nothing to add.
// Same conventions as the rest of the client — flat body, bare token.

const BASE = process.env.REACT_APP_API;

export async function uploadAttachment(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${BASE}/assistant/attachment`, {
    method: "POST",
    // No Content-Type: the browser has to set the multipart boundary itself.
    headers: { Authorization: localStorage.getItem("token") },
    body: form,
  });
  const body = await res.json().catch(() => ({}));
  if (body?.status === false) {
    throw new Error(body?.error?.message || body?.message || "That file could not be attached.");
  }
  if (!res.ok) throw new Error("That file could not be attached.");
  return { attachmentId: body.attachment_id, filename: body.filename, size: body.size };
}

export async function askHR({ messages, conversationId, attachmentId, signal }) {
  const res = await fetch(`${BASE}/assistant/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: localStorage.getItem("token"),
    },
    body: JSON.stringify({
      messages,
      ...(conversationId ? { conversation_id: conversationId } : {}),
      ...(attachmentId ? { attachment_id: attachmentId } : {}),
    }),
    signal,
  });

  const body = await res.json().catch(() => ({}));

  // Business failures come back 200 with `status: false` — a 401 here would
  // mean the session died, not that the question was bad.
  if (body?.status === false) {
    throw new Error(body?.error?.message || body?.message || "AskHR could not answer.");
  }
  if (!res.ok) {
    throw new Error("AskHR is unavailable at the moment.");
  }

  return {
    reply: body.reply || "",
    citations: body.citations || [],
    actions: body.actions || [],
    conversationId: body.conversation_id,
    latencyMs: body.latency_ms,
  };
}
