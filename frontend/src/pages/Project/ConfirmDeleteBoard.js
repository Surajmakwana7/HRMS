import React, { useState } from "react";
import { Button, Typography } from "@mui/material";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";

import {
  Checkbox,
  Divider,
  FormControl,
  FormControlLabel,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  DialogTitle,
  Grid,
  IconButton,
} from "@mui/material";
import CommonToolTip from "components/common-component/Tooltip";
// 
import CloseIcon from "@mui/icons-material/Close";
import { makeStyles } from "@mui/styles";
import CommonButton from "components/common-component/Button";

// import EditNoteIcon from '@mui/icons-material/EditNote';
import {ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 200,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  hrClose: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  hrText: {
    color: "#000",
    marginTop: 25,
    textAlign: "center",
  },
  hrMargin: {
    marginBottom: 20,
  },
  hrButton: {
    marginBottom: "15px",
    justifyContent: "center",
  },
  hrMainText: {
    display: "content",
    gap: "10px",
    textAlign: "center",
  },
  hrIcon: {
    display: "flex",
    justifyContent: "center", // Center the content horizontally
    alignItems: "center",
    textAlign: "center",
    color: "rgb(var(--color-primary))",
    "& svg": {
      fontSize: "8rem",
      height: "6.5rem",
      // textAlign: "center",
    },
    "& path": {
      // fill:" rgb(var(--color-primary))"
    },
  },
  hrmsProjectEmployeeTable: {
    maxHeight: "250px",
    overflowY: "auto",
    width: "100%",
    "&::-webkit-scrollbar": {
      width: "10px",
    },
    "&::-webkit-scrollbar-thumb": {
      backgroundColor: "#ff7f50",
      borderRadius: "5px",
    },
    "&::-webkit-scrollbar-thumb:active": {
      backgroundColor: "#ff5733",
    },
  },
}));
/** common edit dialog component */
export default function ConfirmDeleteBoard(props) {
  const {
    openStatus,
    confirmAction,
    confirmText = "",
    btnLable = "Submit",
    icon = <DeleteIcon style={{height:"10vh" ,width:"10vw"}} />,
    loading = false,
    contentJSX,
    iconColor,
    BoardTitles,
    board_id,
    selectedBoardId,
    setSelectedBoardId,
    taskCount,
  } = props;
  const classes = useStyle();

  // const [selectedBoardId, setSelectedBoardId] = useState(null);

  return (
    <Dialog
      open={openStatus}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
      classes={{ paper: classes.dialog }}
    >
      <DialogTitle className={classes.hrMargin}>
        <IconButton
          aria-label="close"
          onClick={() => confirmAction(false)}
          className={classes.hrClose}
          color="error"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Grid
          className={classes.hrIcon}
          style={{
            color: iconColor ? iconColor : "rgb(var(--color-primary))",
          }}
        >
          {icon}
        </Grid>
        {contentJSX}
        <Grid className={classes.hrMainText}>
          <DialogContentText className={classes.hrText}>
            <Typography variant="h6">{confirmText}</Typography>
          </DialogContentText>
        </Grid>
      </DialogContent>

      {taskCount > 0 ? (
        <>
          <Divider />{" "}
          <Grid className={classes.hrmsProjectEmployeeTable}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell
                    style={{ display: "flex", justifyContent: "center" }}
                  >
                    Choose a Board to move the tasks
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {/* {!projectDetails?.data?.rows?.length && projectDetails.loading && (
                  <Typography variant="h6" className={classes.loading}>
                    Fetching data...
                  </Typography>
                )} */}
                {BoardTitles &&
                  BoardTitles.map((board) =>
                    board.id !== board_id ? (
                      <TableCell style={{ display: "grid" }} key={board.id}>
                        <FormControl style={{ paddingLeft: "30px" }}>
                          {/* <FormLabel>Current Working Project</FormLabel> */}
                          <FormControlLabel
                            // value={employee?.project?.title}
                            control={
                              <Checkbox
                                checked={selectedBoardId === board.id}
                                onChange={() => setSelectedBoardId(board.id)}
                                // disabled={handleDisableComplete(employee)}
                              />
                            }
                            label={board.title}
                          />
                        </FormControl>
                      </TableCell>
                    ) : null
                  )}

                {/* Archive */}
                <TableCell style={{ display: "grid" }}>
                  <FormControl style={{ paddingLeft: "30px" }}>
                    {/* <FormLabel>Current Working Project</FormLabel> */}
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={selectedBoardId === "archive"}
                          onChange={() => setSelectedBoardId("archive")}
                          // disabled={handleDisableComplete(employee)}
                        />
                      }
                      label={
                        <Typography style={{ fontWeight: "400" }}>
                          Archive
                          <Typography
                            component="span"
                            style={{
                              //  color:"rgb(var(--color-primary))",
                              fontWeight: "600",
                            }}
                          >
                            {" "}
                            (Delete all tasks along with the board)
                          </Typography>
                        </Typography>
                      }
                    />
                  </FormControl>
                </TableCell>
              </TableBody>
            </Table>
          </Grid>{" "}
        </>
      ) : null}

      <DialogActions className={classes.hrButton}>
        <Button variant="outlined" onClick={() => confirmAction(false)}>
          Cancel
        </Button>
        <CommonButton
          loading={loading}
          variant="contained"
          onClick={() => {
            taskCount > 0
              ? confirmAction(true, "")
              : confirmAction(true, "no_tasks");
          }}
        >
          {btnLable}
        </CommonButton>
      </DialogActions>
    </Dialog>
  );
}
