import * as React from "react";
import { Dialog } from "@mui/material";
import { makeStyles } from "@mui/styles";
import EducationForm from "pages/Form/EducationForm";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
}));

export default function EducationAddandEditPopup(props) {
  const classes = useStyle();
  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
  } = props;

  return (
    <Dialog open={openStatus} classes={{ paper: classes.dialog }} fullWidth>
      <EducationForm
        handleCloseAction={handleCloseAction}
        actionType={actionType}
        editData={editData}
      />
    </Dialog>
  );
}
