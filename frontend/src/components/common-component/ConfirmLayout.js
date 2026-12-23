import React from "react";
import { Dialog, DialogActions, DialogContent, IconButton, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "./Button";

const TONES = {
  red: "bg-[rgb(var(--color-tone-red-soft))] text-[rgb(var(--color-tone-red))]",
  green: "bg-[rgb(var(--color-tone-green-soft))] text-[rgb(var(--color-tone-green))]",
  primary: "bg-primary-soft text-link",
};

/** Small round icon at the top of a confirm dialog. */
export const ConfirmIcon = ({ icon: Icon, tone = "primary" }) => (
  <span className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${TONES[tone]}`}>
    <Icon fontSize="large" />
  </span>
);

/** The one look for every "are you sure?" dialog: icon, question, Cancel and confirm. */
export default function ConfirmLayout({
  open,
  onCancel,
  onConfirm,
  icon,
  title,
  text,
  confirmLabel,
  loading = false,
  disabled = false,
  children,
}) {
  const id = React.useId();
  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onCancel}
      aria-labelledby={title || text ? id : undefined}
      PaperProps={{ sx: { width: 440, maxWidth: "calc(100% - 32px)", m: 2 } }}
    >
      <IconButton
        aria-label="close"
        onClick={onCancel}
        disabled={loading}
        sx={{ position: "absolute", right: 8, top: 8, color: "rgb(var(--color-muted))" }}
      >
        <CloseIcon />
      </IconButton>
      <DialogContent sx={{ pt: 5, px: 3, pb: 1, textAlign: "center" }}>
        {icon && <div className="mb-4 flex justify-center">{icon}</div>}
        {title && <Typography id={id} variant="h4">{title}</Typography>}
        {text && (
          <Typography
            id={title ? undefined : id}
            sx={title ? { mt: 1, color: "rgb(var(--color-muted))" } : { fontSize: 16, fontWeight: 500 }}
          >
            {text}
          </Typography>
        )}
        {children}
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center", gap: 1, px: 3, pt: 2, pb: 3 }}>
        <CommonButton variant="outlined" onClick={onCancel} disabled={loading}>
          Cancel
        </CommonButton>
        <CommonButton loading={loading} disabled={disabled} onClick={onConfirm}>
          {confirmLabel}
        </CommonButton>
      </DialogActions>
    </Dialog>
  );
}
