// The AskHR widget: a button bottom-right that opens a chat drawer.
import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Avatar, Box, Chip, Divider, Drawer, Fab, IconButton,
  Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";
import CloseIcon from "@mui/icons-material/Close";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import SendIcon from "@mui/icons-material/Send";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";

import { streamAskHR, uploadAttachment } from "APIs/assistant";
import TaskSteps from "./TaskSteps";
import DoneCard from "./DoneCard";
import { useVoice } from "./useVoice";

const ORANGE = "#E27534";

const STARTERS = [
  "What's my leave balance?",
  "Apply leave for 28–29 Dec",
  "What's the WFH policy?",
  "Punch me in",
];

const GREETING = {
  role: "assistant",
  content:
    "Hello — I'm AskHR. Ask me about your leave, attendance or company policy, "
    + "and I can apply for leave or punch you in. Anything personal I'll pass to a person.",
};

export default function AskHR() {
  const navigate = useNavigate();
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState([GREETING]);
  const [draft, setDraft] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [speakReplies, setSpeakReplies] = React.useState(false);
  // A staged file waits here until the employee says what it is.
  const [attached, setAttached] = React.useState(null);
  // The live plan for the turn in flight; null when nothing is running.
  const [steps, setSteps] = React.useState(null);
  const stepsRef = React.useRef(null);
  stepsRef.current = steps;
  const fileRef = React.useRef(null);
  const conversationId = React.useRef(null);
  const endRef = React.useRef(null);
  const speakRef = React.useRef(speakReplies);
  speakRef.current = speakReplies;

  const send = React.useCallback(async (text) => {
    const question = (text || "").trim();
    if (!question || busy) return;

    setError("");
    setDraft("");
    const history = [...messages, { role: "user", content: question }];
    setMessages(history);
    setBusy(true);
    setSteps([]);

    try {
      const result = await streamAskHR({
        // The greeting is ours, not the model's — don't send it back.
        messages: history.filter((m) => m !== GREETING)
          .map(({ role, content }) => ({ role, content })),
        conversationId: conversationId.current,
        attachmentId: attached?.attachmentId,
        onEvent: (event) => {
          if (event.type === "plan") {
            // Later iterations add steps rather than replacing the list.
            setSteps((prev) => [...(prev || []), ...event.steps]);
          } else if (event.type === "step") {
            setSteps((prev) => (prev || []).map((s) =>
              s.index === event.index
                ? { ...s, state: event.state, label: event.label }
                : s));
          }
        },
      });
      conversationId.current = result.conversationId;
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: result.reply,
        citations: result.citations,
        actions: result.actions,
        steps: stepsRef.current,
      }]);
      if (speakRef.current) voice.speak(result.reply);
      setAttached(null);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setBusy(false);
      setSteps(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, busy, attached]);

  const pickFile = React.useCallback(async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";          // so the same file can be picked twice
    if (!file) return;
    setError("");
    try {
      setAttached(await uploadAttachment(file));
    } catch (err) {
      setError(err.message || "That file could not be attached.");
    }
  }, []);

  // Dictation sends as soon as a phrase lands, so talking feels like talking.
  const voice = useVoice({ onFinalTranscript: (text) => send(text) });

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const close = () => { voice.stop(); voice.hush(); setOpen(false); };

  return (
    <>
      <Tooltip title="AskHR" placement="left">
        <Fab
          onClick={() => setOpen(true)}
          sx={{
            position: "fixed", bottom: 24, right: 24, zIndex: 1200,
            bgcolor: ORANGE, color: "#fff", "&:hover": { bgcolor: "#c45f27" },
          }}
          aria-label="Open AskHR"
        >
          <SmartToyOutlinedIcon />
        </Fab>
      </Tooltip>

      <Drawer anchor="right" open={open} onClose={close}
              PaperProps={{ sx: { width: { xs: "100%", sm: 420 }, display: "flex" } }}>
        <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1,
                   borderBottom: "1px solid #eee" }}>
          <Avatar sx={{ bgcolor: ORANGE, width: 32, height: 32 }}>
            <SmartToyOutlinedIcon fontSize="small" />
          </Avatar>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="subtitle1" fontWeight={600}>AskHR</Typography>
            <Typography variant="caption" color="text.secondary">
              Leave, attendance and policy
            </Typography>
          </Box>
          {voice.canSpeak && (
            <Tooltip title={speakReplies ? "Stop reading replies" : "Read replies aloud"}>
              <IconButton onClick={() => {
                if (speakReplies) voice.hush();
                setSpeakReplies(!speakReplies);
              }}>
                {speakReplies ? <VolumeUpIcon color="primary" /> : <VolumeOffIcon />}
              </IconButton>
            </Tooltip>
          )}
          <IconButton onClick={close} aria-label="Close AskHR"><CloseIcon /></IconButton>
        </Box>

        <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2, bgcolor: "#fafafa" }}>
          <Stack spacing={1.5}>
            {messages.map((message, index) => (
              <React.Fragment key={index}>
                {/* The plan stays above the answer it produced. */}
                {message.steps?.length > 0 && (
                  <TaskSteps steps={message.steps} finished />
                )}
                <Bubble message={message} navigate={navigate} />
              </React.Fragment>
            ))}
            {voice.interim && (
              <Box sx={{ alignSelf: "flex-end", maxWidth: "85%" }}>
                <Typography variant="body2" sx={{
                  p: 1.25, borderRadius: 2, bgcolor: "#f1e3d8",
                  color: "text.secondary", fontStyle: "italic" }}>
                  {voice.interim}…
                </Typography>
              </Box>
            )}
            {busy && <TaskSteps steps={steps} />}
            {error && <Typography variant="caption" color="error">{error}</Typography>}
            <div ref={endRef} />
          </Stack>
        </Box>

        {messages.length <= 1 && (
          <Box sx={{ px: 2, pb: 1 }}>
            <Stack direction="row" flexWrap="wrap" gap={0.75}>
              {STARTERS.map((text) => (
                <Chip key={text} label={text} size="small" variant="outlined"
                      onClick={() => send(text)}
                      sx={{ borderColor: ORANGE, color: ORANGE, cursor: "pointer" }} />
              ))}
            </Stack>
          </Box>
        )}

        <Divider />
        {attached && (
          <Box sx={{ px: 1.5, pt: 1.5 }}>
            <Chip
              size="small"
              icon={<AttachFileIcon sx={{ fontSize: 16 }} />}
              label={`${attached.filename} — say what this is`}
              onDelete={() => setAttached(null)}
              sx={{ maxWidth: "100%", bgcolor: "#fff3e8", color: "#8a4b12" }}
            />
          </Box>
        )}
        <Box sx={{ p: 1.5, display: "flex", gap: 1, alignItems: "flex-end" }}>
          <input
            ref={fileRef} type="file" hidden onChange={pickFile}
            accept=".pdf,image/png,image/jpeg,image/webp"
          />
          <Tooltip title="Attach a document">
            <span>
              <IconButton onClick={() => fileRef.current?.click()} disabled={busy}
                          aria-label="Attach a document">
                <AttachFileIcon />
              </IconButton>
            </span>
          </Tooltip>
          <TextField
            fullWidth size="small" multiline maxRows={4}
            placeholder={voice.listening ? "Listening…" : "Ask about leave, attendance or policy"}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft); }
            }}
            disabled={busy}
          />
          {!voice.supported && voice.unavailableBecause === "insecure" && (
            <Tooltip title={"Voice needs a secure page. Open this app at "
                            + "https://" + window.location.hostname + ":3443 "
                            + "or at http://localhost:3100 on the server."}>
              <span>
                <IconButton disabled aria-label="Voice unavailable on this address">
                  <MicOffIcon />
                </IconButton>
              </span>
            </Tooltip>
          )}
          {voice.supported && (
            <Tooltip title={voice.listening ? "Stop listening" : "Speak"}>
              <span>
                <IconButton
                  onClick={() => (voice.listening ? voice.stop() : voice.start())}
                  disabled={busy}
                  sx={{ color: voice.listening ? ORANGE : "inherit" }}
                >
                  {voice.listening ? <MicIcon /> : <MicOffIcon />}
                </IconButton>
              </span>
            </Tooltip>
          )}
          <IconButton onClick={() => send(draft)} disabled={busy || !draft.trim()}
                      sx={{ color: ORANGE }} aria-label="Send">
            <SendIcon />
          </IconButton>
        </Box>
      </Drawer>
    </>
  );
}

function Bubble({ message, navigate }) {
  const mine = message.role === "user";
  return (
    <Box sx={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "88%" }}>
      <Typography
        variant="body2"
        sx={{
          p: 1.25, borderRadius: 2, whiteSpace: "pre-wrap",
          bgcolor: mine ? ORANGE : "#fff",
          color: mine ? "#fff" : "text.primary",
          border: mine ? "none" : "1px solid #eee",
        }}
      >
        {strip(message.content)}
      </Typography>

      {!!message.citations?.length && (
        <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
          {message.citations.map((citation) => (
            <Chip key={citation} label={citation} size="small"
                  sx={{ height: 20, fontSize: 11, bgcolor: "#f1e3d8", color: "#8a4b1f" }} />
          ))}
        </Stack>
      )}

      {message.actions?.map((action, index) => (
        <DoneCard key={index} action={action} navigate={navigate} />
      ))}
    </Box>
  );
}

// The model writes a little markdown; render it as plain text rather than
// pulling in a markdown dependency for bold and bullets.
function strip(text) {
  return (text || "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/^[-*]\s+/gm, "• ");
}
