import { useEffect, useState } from "react";
import { Alert, Snackbar } from "@mui/material";
import { useSelector } from "react-redux";

export default function Notification() {
  const notification = useSelector((state) => state.notificationReducer);

  const [openNotification, setOpenNotification] = useState(notification.open);

  // Own timer, not `autoHideDuration`: MUI pauses that one while the mouse is
  // over the message or the window is unfocused, and does not restart it when a
  // new message replaces an open one.
  useEffect(() => {
    setOpenNotification(notification.open);
    if (!notification.open) return undefined;
    const timer = setTimeout(
      () => setOpenNotification(false),
      notification.duration || 2000
    );
    return () => clearTimeout(timer);
  }, [notification]);
  const handleClose = () => setOpenNotification(false);
  return (
    <Snackbar
      anchorOrigin={{ vertical: "top", horizontal: "right" }}
      open={openNotification}
      onClose={() => handleClose()}
    >
      <Alert
        onClose={handleClose}
        severity={notification.variant==="success"?"success":"error"}
        sx={{ width: "100%" }}
      >
        {notification.message}
      </Alert>
    </Snackbar>
  );
}
