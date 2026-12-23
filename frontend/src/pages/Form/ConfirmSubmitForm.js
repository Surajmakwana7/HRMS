import React from "react";
import CheckIcon from "@mui/icons-material/Check";
import ConfirmLayout, { ConfirmIcon } from "components/common-component/ConfirmLayout";

const ConfirmSubmitForm = ({ handleClose, open, handeleSubmit = () => {}, loading }) => (
  <ConfirmLayout
    open={open}
    onCancel={() => handleClose()}
    onConfirm={() => handeleSubmit()}
    icon={<ConfirmIcon icon={CheckIcon} tone="green" />}
    title="Submit your details?"
    text="Please check them first. You can't edit them after you submit."
    confirmLabel="Submit"
    loading={loading}
  />
);

export default ConfirmSubmitForm;
