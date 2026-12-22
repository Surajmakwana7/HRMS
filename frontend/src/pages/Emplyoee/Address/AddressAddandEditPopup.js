import * as React from "react";
import { Dialog } from "@mui/material";
import { makeStyles } from "@mui/styles";
import AddressForm from "pages/Form/AddressForm";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
}));

export default function AddressAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
  } = props;

  return (
    <Dialog open={openStatus} classes={{ paper: classes.dialog }} fullWidth>
      <AddressForm
        handleCloseAction={handleCloseAction}
        actionType={actionType}
        editData={editData}
      />
    </Dialog>
  );
}
