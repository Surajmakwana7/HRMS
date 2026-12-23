import * as React from "react";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import ConfirmLayout, { ConfirmIcon } from "./ConfirmLayout";

/** common edit dialog component */
export default function ConfirmEditDialog({
  openStatus,
  confirmAction,
  confirmText = "Are you sure you want to update?",
  btnLable = "Update",
  icon = <ConfirmIcon icon={EditOutlinedIcon} />,
  loading = false,
  contentJSX,
}) {
  return (
    <ConfirmLayout
      open={openStatus}
      onCancel={() => confirmAction(false)}
      onConfirm={() => confirmAction(true)}
      icon={icon}
      text={confirmText}
      confirmLabel={btnLable}
      loading={loading}
    >
      {contentJSX}
    </ConfirmLayout>
  );
}
