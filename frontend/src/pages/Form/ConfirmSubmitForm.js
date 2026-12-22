import React from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
} from "@mui/material";
import CommonButton from "components/common-component/Button";
import DialogContentText from "@mui/material/DialogContentText";
import CloseIcon from "@mui/icons-material/Close";
import { ReactComponent as ApproveIcon } from "assets/images/icons/approve.svg";
import { makeStyles } from "@mui/styles";
import { Typography } from "@mui/material";

const useStyle = makeStyles((theme) => ({
  dialog: {
    [theme.breakpoints.down("md")]: {
      width: "50%",
    },
    width: "30%",
  },
  dialogContent: {
    display: "flex",
    gap: "10px",
    justifyContent: "center",
    textAlign : "center"
  },
  dialogContentText: {
    color: "#000",
    marginTop: 15,
    justifyContent: "center",
  },
  dialogTitle: {
    marginBottom: 10,
  },
  hrDiloagAction:{
    justifyContent: "center"
  },
  hrCloseIcon:{
    position: "absolute",
    right: 0,
    top: 3,
    color:theme.palette.grey[500],
  },
  hrApproveIcon:{
    textAlign: "center"
  }
}));

const ConfirmSubmitForm = ({
  handleClose,
  open,
  handeleSubmit = () => {},
  loading,
}) => {
  const classes = useStyle();
  return (
    <Dialog
      open={open}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
      classes={{ paper: classes.dialog }}
    >
      <DialogTitle className={classes.dialogTitle}>
        <IconButton
          aria-label="close"
          onClick={() => handleClose()}
          className={classes.hrCloseIcon}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <Grid className={classes.hrApproveIcon} >
          <ApproveIcon width="150px" height="150px" />
        </Grid>
        <Grid className={classes.dialogContent}>
          <DialogContentText className={classes.DialogContentText}>
            <Typography variant="h5">Please confirm your details before submit</Typography>
            <Typography variant="h6">You can't edit details after submit</Typography>
          </DialogContentText>
        </Grid>
      </DialogContent>
      <Divider />
      <DialogActions className={classes.hrDiloagAction} >
        <CommonButton
          loading={loading}
          variant="contained"
          onClick={() => handeleSubmit()}
        >
          Confirm
        </CommonButton>
        <CommonButton variant="outlined" onClick={() => handleClose()}>
          Cancel
        </CommonButton>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmSubmitForm;
