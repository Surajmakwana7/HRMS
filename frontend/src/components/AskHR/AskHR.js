// The AskHR widget: a button bottom-right that opens a chat drawer.
import React from "react";
import { useNavigate } from "react-router-dom";
import {
  Avatar, Box, Chip, Divider, Drawer, Fab, IconButton,
  Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import SendIcon from "@mui/icons-material/Send";
import MicIcon from "@mui/icons-material/Mic";
import MicNoneIcon from "@mui/icons-material/MicNone";
import MicOffIcon from "@mui/icons-material/MicOff";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";

import { streamAskHR, uploadAttachment } from "APIs/assistant";
import { AI_getUserData } from "APIs/user";
import TaskSteps from "./TaskSteps";
import DoneCard from "./DoneCard";
import WelcomeCard from "./WelcomeCard";
import { useVoice } from "./useVoice";
import { EVA } from "themes/colors";
import { buildCssVariables } from "themes/cssVariables";
import evaFace from "assets/images/eva-face.webp";

// Header buttons sit on the brand colour, so they take its text colour.
const onPanelButton = {
  color: "inherit",
  "&:hover": { bgcolor: "rgb(var(--color-white) / 0.16)", color: "inherit" },
};

// Decorative: EVA's name is always next to it, or on the button around it.
const EvaAvatar = ({ size, sx }) => (
  <Avatar src={evaFace} alt="" sx={{ width: size, height: size, flexShrink: 0,
                                     bgcolor: "rgb(var(--color-primary-soft))", ...sx }} />
);

export default function AskHR() {
  const navigate = useNavigate();
  const { mode } = useTheme().palette;
  // EVA has its own colour: everything inside the panel reads these instead of the brand colour.
  const evaColors = React.useMemo(() => buildCssVariables(mode, EVA[0]), [mode]);
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState([]);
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
        messages: history.map(({ role, content }) => ({ role, content })),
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
      // The header shows the punch button and clock from the user record.
      if (result.actions?.some((action) => action.kind === "punch")) AI_getUserData.call();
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

  // The panel covers the page, so get it out of the way of what it opened.
  const goTo = (href) => { close(); navigate(href); };

  return (
    <>
      <Tooltip title="EVA" placement="left">
        <Fab
          onClick={() => setOpen(true)}
          sx={{
            position: "fixed", zIndex: 1050,
            bottom: { xs: 16, sm: 24 }, right: { xs: 16, sm: 24 },
            width: { xs: 48, sm: 56 }, height: { xs: 48, sm: 56 },
            backgroundImage: "var(--gradient-eva)", color: "common.white", boxShadow: "var(--card-shadow)",
            "&:hover": { filter: "brightness(1.1)" },
          }}
          aria-label="Open EVA"
        >
          <EvaAvatar size="100%" sx={{ border: "2px solid rgb(var(--color-white))", boxSizing: "border-box" }} />
        </Fab>
      </Tooltip>

      <Drawer anchor="right" open={open} onClose={close}
              PaperProps={{ style: evaColors, sx: { width: { xs: "100%", sm: 420 }, display: "flex" } }}>
        <Box sx={{ p: 2, display: "flex", alignItems: "center", gap: 1.25,
                   background: "var(--gradient-eva)", color: "common.white" }}>
          <EvaAvatar size={44} sx={{ border: "2px solid rgb(var(--color-white))" }} />
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="subtitle1" fontWeight={600}>EVA</Typography>
            <Typography variant="caption" color="inherit">
              Leave, attendance and policy
            </Typography>
          </Box>
          {voice.canSpeak && (
            <Tooltip title={speakReplies ? "Stop reading replies" : "Read replies aloud"}>
              <IconButton sx={onPanelButton} aria-label={speakReplies ? "Stop reading replies" : "Read replies aloud"} onClick={() => {
                if (speakReplies) voice.hush();
                setSpeakReplies(!speakReplies);
              }}>
                {speakReplies ? <VolumeUpIcon /> : <VolumeOffIcon />}
              </IconButton>
            </Tooltip>
          )}
          <IconButton onClick={close} aria-label="Close EVA" sx={onPanelButton}><CloseIcon /></IconButton>
        </Box>

        <Box sx={{ flexGrow: 1, overflowY: "auto", p: 2, bgcolor: "background.default" }}>
          <Stack spacing={1.5}>
            {messages.length === 0 && <WelcomeCard onAsk={send} />}
            {messages.map((message, index) => (
              <React.Fragment key={index}>
                {/* The plan stays above the answer it produced. */}
                {message.steps?.length > 0 && (
                  <TaskSteps steps={message.steps} finished />
                )}
                <Bubble message={message} navigate={goTo} />
              </React.Fragment>
            ))}
            {voice.interim && (
              <Box sx={{ alignSelf: "flex-end", maxWidth: "85%" }}>
                <Typography variant="body2" sx={{
                  p: 1.25, borderRadius: 2, bgcolor: "rgb(var(--color-primary-soft))",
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

        <Divider />
        {attached && (
          <Box sx={{ px: 1.5, pt: 1.5 }}>
            <Chip
              size="small"
              icon={<AttachFileIcon sx={{ fontSize: 16 }} />}
              label={`${attached.filename} — say what this is`}
              onDelete={() => setAttached(null)}
              sx={{ maxWidth: "100%", bgcolor: "rgb(var(--color-primary-soft))", color: "rgb(var(--color-link))" }}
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
            sx={{
              "& .MuiOutlinedInput-root.Mui-focused": { boxShadow: "0 0 0 2px rgb(var(--color-primary) / 0.2)" },
              "& .MuiOutlinedInput-root:hover fieldset, & .MuiOutlinedInput-root.Mui-focused fieldset": {
                borderColor: "rgb(var(--color-primary))",
              },
            }}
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
                  aria-label={voice.listening ? "Stop listening" : "Speak"}
                  sx={{ color: voice.listening ? "error.main" : "inherit" }}
                >
                  {voice.listening ? <MicIcon /> : <MicNoneIcon />}
                </IconButton>
              </span>
            </Tooltip>
          )}
          <IconButton onClick={() => send(draft)} disabled={busy || !draft.trim()}
                      sx={{ color: "rgb(var(--color-link))" }} aria-label="Send">
            <SendIcon />
          </IconButton>
        </Box>
      </Drawer>
    </>
  );
}

function Bubble({ message, navigate }) {
  const mine = message.role === "user";
  const body = (
    <Box sx={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "88%", minWidth: 0 }}>
      <Typography
        variant="body2"
        sx={{
          p: 1.25, borderRadius: 2, whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          bgcolor: mine ? "rgb(var(--color-primary))" : "background.paper",
          color: mine ? "rgb(var(--color-on-primary))" : "text.primary",
          border: "1px solid", borderColor: mine ? "rgb(var(--color-primary))" : "divider",
        }}
      >
        {strip(message.content)}
      </Typography>

      {!!message.citations?.length && (
        <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
          {message.citations.map((citation) => (
            <Chip key={citation} label={citation} size="small"
                  sx={{ height: 20, fontSize: 11, bgcolor: "rgb(var(--color-primary-soft))", color: "rgb(var(--color-link))" }} />
          ))}
        </Stack>
      )}

      {message.actions?.map((action, index) => (
        <DoneCard key={index} action={action} navigate={navigate} />
      ))}
    </Box>
  );
  if (mine) return body;
  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
      <EvaAvatar size={32} />
      {body}
    </Box>
  );
}

// The model writes a little markdown; render it as plain text rather than
// pulling in a markdown dependency for bold and bullets.
function strip(text) {
  return (text || "").replace(/\*\*(.*?)\*\*/g, "$1").replace(/^[-*]\s+/gm, "• ");
}
