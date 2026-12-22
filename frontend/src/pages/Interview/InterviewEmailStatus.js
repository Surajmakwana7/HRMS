import React, { useState } from "react";
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Tooltip,
} from "@mui/material";
import SendOutlinedIcon from "@mui/icons-material/SendOutlined";
import moment from "moment";
import { useInstance } from "easy-redux-http-call";
import { AI_sendInterviewEmail } from "APIs/interview";

const formatSentAt = (value) => (value ? moment(value).format("DD MMM YYYY, h:mm A") : null);

// Shows whether the candidate / interviewer emails were sent, and lets HR send or resend them.
// variant "cell" is the compact table version; "full" is used inside the edit modal.
const InterviewEmailStatus = ({ row, variant = "cell", canSend = true }) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const sendState = useInstance(AI_sendInterviewEmail);

  const candidateSentAt = row?.candidate_email_sent_at;
  const employeeSentAt = row?.employee_email_sent_at;
  const sentCount = [candidateSentAt, employeeSentAt].filter(Boolean).length;

  const statusLabel = sentCount === 2 ? "Email sent" : sentCount === 1 ? "Partially sent" : "Not sent";
  const statusColor = sentCount === 2 ? "success" : sentCount === 1 ? "warning" : "default";
  const tooltip = [
    `Candidate: ${formatSentAt(candidateSentAt) || "not sent"}`,
    `Interviewer: ${formatSentAt(employeeSentAt) || "not sent"}`,
  ].join(" | ");

  const handleSend = () => {
    setConfirmOpen(false);
    AI_sendInterviewEmail.call({ urlParams: { id: row.id } });
  };

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }} onClick={(e) => e.stopPropagation()}>
        <Tooltip title={tooltip}>
          <Chip size="small" label={statusLabel} color={statusColor} variant={sentCount ? "filled" : "outlined"} />
        </Tooltip>
        {canSend && variant === "cell" && (
          <Tooltip title={sentCount ? "Resend email" : "Send email"}>
            <span>
              <IconButton size="small" color="primary" disabled={sendState?.loading} onClick={() => setConfirmOpen(true)}>
                <SendOutlinedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        )}
        {canSend && variant === "full" && (
          <Button size="small" variant="outlined" disabled={sendState?.loading} onClick={() => setConfirmOpen(true)}>
            {sentCount ? "Resend email" : "Send email"}
          </Button>
        )}
      </div>
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} onClick={(e) => e.stopPropagation()}>
        <DialogTitle>{sentCount ? "Resend interview email?" : "Send interview email?"}</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The interview details and a Google Calendar link will be emailed to the candidate ({row?.email}) and the
            interviewer, with HR in CC.
            {sentCount > 0 && " The emails have already been sent once; this will send them again."}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSend}>
            {sentCount ? "Resend" : "Send"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default InterviewEmailStatus;
