import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  Link,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import moment from "moment";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  attachKnowledgeTransferFile,
  cancelKnowledgeTransfer,
  completeKnowledgeTransfer,
  respondToKnowledgeTransfer,
} from "APIs/knowledgeTransfer";

const nameOf = (employee) =>
  employee?.name ||
  `${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() ||
  "—";

function Section({ title, children }) {
  if (!children) return null;
  return (
    <Box>
      <Typography variant="overline" color="text.secondary">
        {title}
      </Typography>
      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap", mt: 0.5 }}>
        {children}
      </Typography>
    </Box>
  );
}

export default function KnowledgeTransferDrawer({ transfer, onClose, onChanged }) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const open = Boolean(transfer);

  if (!open) return null;

  const run = async (action) => {
    setBusy(true);
    try {
      const result = await action();
      onChanged?.(result.knowledge_transfer);
      setNote("");
    } catch {
      // Already toasted.
    } finally {
      setBusy(false);
    }
  };

  const attach = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await run(() => attachKnowledgeTransferFile(transfer.id, file));
  };

  const isReceiver = transfer.direction === "received";
  const isSender = transfer.direction === "sent";
  const { status } = transfer;

  return (
    <Drawer anchor="right" open={open} onClose={onClose}
      PaperProps={{ sx: { width: { xs: "100%", sm: 560 }, p: 3 } }}>
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
        <Box>
          <Chip
            size="small"
            label={STATUS_LABELS[status] || status}
            color={STATUS_COLORS[status] || "default"}
          />
          <Typography variant="h4" sx={{ mt: 1 }}>
            {transfer.title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {nameOf(transfer.from_employee)} → {nameOf(transfer.to_employee)}
            {transfer.topic ? ` · ${transfer.topic}` : ""}
            {transfer.project_title ? ` · ${transfer.project_title}` : ""}
          </Typography>
        </Box>
        <IconButton onClick={onClose} aria-label="Close">
          <CloseIcon />
        </IconButton>
      </Stack>

      <Divider sx={{ my: 2 }} />

      <Stack spacing={2.5}>
        <Section title="What they need to know">{transfer.summary}</Section>
        {transfer.code_explanation ? (
          <Box>
            <Typography variant="overline" color="text.secondary">
              Code explanation
            </Typography>
            <Box
              component="pre"
              sx={{
                mt: 0.5, p: 1.5, borderRadius: 1, bgcolor: "#F7F7F8",
                fontSize: 13, whiteSpace: "pre-wrap", fontFamily: "monospace",
              }}
            >
              {transfer.code_explanation}
            </Box>
          </Box>
        ) : null}
        <Section title="Reference links">{transfer.reference_links}</Section>

        <Box>
          <Typography variant="overline" color="text.secondary">
            Documents ({transfer.files?.length || 0})
          </Typography>
          <Stack spacing={1} sx={{ mt: 0.5 }}>
            {(transfer.files || []).map((file) => (
              <Stack key={file.id} direction="row" spacing={1} alignItems="center">
                <DescriptionOutlinedIcon fontSize="small" color="action" />
                <Link href={file.file_url} target="_blank" rel="noopener" variant="body2">
                  {file.original_name}
                </Link>
              </Stack>
            ))}
            {!transfer.files?.length ? (
              <Typography variant="body2" color="text.secondary">
                No documents attached.
              </Typography>
            ) : null}
          </Stack>
          {isSender && ["requested", "accepted"].includes(status) ? (
            <Button
              component="label"
              size="small"
              startIcon={<AttachFileIcon />}
              sx={{ mt: 1 }}
              disabled={busy}
            >
              Add a document
              <input hidden type="file" onChange={attach} />
            </Button>
          ) : null}
        </Box>

        {transfer.response_note ? (
          <Section title="Note from the receiver">{transfer.response_note}</Section>
        ) : null}

        <Box>
          <Typography variant="overline" color="text.secondary">
            Timeline
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Requested {moment(transfer.createdAt).format("DD MMM YYYY, HH:mm")}
            {transfer.responded_at
              ? ` · Answered ${moment(transfer.responded_at).format("DD MMM YYYY, HH:mm")}`
              : ""}
            {transfer.completed_at
              ? ` · Completed ${moment(transfer.completed_at).format("DD MMM YYYY, HH:mm")}`
              : ""}
          </Typography>
        </Box>
      </Stack>

      <Box sx={{ flexGrow: 1 }} />
      <Divider sx={{ my: 2 }} />

      {isReceiver && status === "requested" ? (
        <Stack spacing={1.5}>
          <TextField
            size="small"
            label="Note (optional)"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            fullWidth
          />
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              disabled={busy}
              onClick={() => run(() => respondToKnowledgeTransfer(transfer.id, "accept", note))}
            >
              Accept transfer
            </Button>
            <Button
              color="error"
              disabled={busy}
              onClick={() => run(() => respondToKnowledgeTransfer(transfer.id, "decline", note))}
            >
              Decline
            </Button>
          </Stack>
        </Stack>
      ) : null}

      {isReceiver && status === "accepted" ? (
        <Stack spacing={1.5}>
          <TextField
            size="small"
            label="How did the handover go?"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            fullWidth
          />
          <Button
            variant="contained"
            color="success"
            disabled={busy}
            onClick={() => run(() => completeKnowledgeTransfer(transfer.id, note))}
          >
            I have the knowledge — mark complete
          </Button>
          <Typography variant="caption" color="text.secondary">
            Only you can close this. The person sharing cannot sign it off for you.
          </Typography>
        </Stack>
      ) : null}

      {isSender && ["requested", "accepted"].includes(status) ? (
        <Button
          color="error"
          disabled={busy}
          onClick={() => run(() => cancelKnowledgeTransfer(transfer.id))}
        >
          Cancel this transfer
        </Button>
      ) : null}
    </Drawer>
  );
}
