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

// Server-sent events, read off the body stream. `onEvent` is called with
// each decoded event as it lands: plan, step, done.
export async function streamAskHR({ messages, conversationId, attachmentId, onEvent, signal }) {
  const res = await fetch(`${BASE}/assistant/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: localStorage.getItem("token"),
    },
    body: JSON.stringify({
      messages,
      ...(conversationId ? { conversation_id: conversationId } : {}),
      ...(attachmentId ? { attachment_id: attachmentId } : {}),
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.error?.message || body?.message || "AskHR is unavailable.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let done = null;

  // Events are separated by a blank line, and an event can be split across
  // two chunks, so the tail stays in the buffer until its separator arrives.
  for (;;) {
    const { value, done: finished } = await reader.read();
    if (finished) break;
    buffer += decoder.decode(value, { stream: true });

    let split;
    while ((split = buffer.indexOf("\n\n")) !== -1) {
      const frame = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      const line = frame.split("\n").find((l) => l.startsWith("data: "));
      if (!line) continue;

      let event;
      try {
        event = JSON.parse(line.slice(6));
      } catch {
        continue;                       // a half-written frame; skip it
      }
      if (event.type === "error") throw new Error(event.message);
      if (event.type === "done") done = event;
      onEvent?.(event);
    }
  }

  if (!done) throw new Error("AskHR stopped before it finished answering.");
  return {
    reply: done.reply || "",
    citations: done.citations || [],
    actions: done.actions || [],
    conversationId: done.conversation_id,
    latencyMs: done.latency_ms,
  };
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
