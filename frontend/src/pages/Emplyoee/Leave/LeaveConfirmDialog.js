import React from "react";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import ConfirmLayout, { ConfirmIcon } from "components/common-component/ConfirmLayout";

const LeaveConfirmDialog = ({ handleClose, open, handeleSubmit = () => {}, approved, loading }) => {
  const approve = approved === "approved";
  return (
    <ConfirmLayout
      open={open}
      onCancel={() => handleClose()}
      onConfirm={() => handeleSubmit(approved)}
      icon={<ConfirmIcon icon={approve ? CheckIcon : CloseIcon} tone={approve ? "green" : "red"} />}
      title={approve ? "Approve all leave?" : "Reject all leave?"}
      text={`Every date in this request will be ${approve ? "approved" : "rejected"}.`}
      confirmLabel={approve ? "Approve all" : "Reject all"}
      loading={loading}
    />
  );
};

export default LeaveConfirmDialog;
