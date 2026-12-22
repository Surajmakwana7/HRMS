import * as React from "react";
import CommonToolTip from "components/common-component/Tooltip";
import {
  Box,
  Checkbox,
  Grid,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TablePagination,
  Chip,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Divider,
  Typography,
  Button,
} from "@mui/material";
import CommonTexField from "components/common-component/textField";
import CloseIcon from "@mui/icons-material/Close";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import { makeStyles } from "@mui/styles";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import { useInstance } from "easy-redux-http-call";
import { AI_getLeaveList } from "APIs/leave";
import ShowLeaveDates from "./ShowLeaveDates";
import NoDataFound from "components/common-component/NoDataFound";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import { useSelector } from "react-redux";
import moment from "../../../../node_modules/moment/moment";

import VisibilitySharpIcon from "@mui/icons-material/VisibilitySharp";
import Loadable from "components/Loadable";
const LeaveAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Leave/LeaveAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  icon: {
    justifyContent: "end",
    padding: "0px 40px",
    cursor: "pointer",
  },
  TitleGrid: {
    display: "flex",
    justifyContent: "space-between",
    margin: "10px",
  },
  ProjectGrid: {
    display: "flex",
    width: "100%",
    justifyContent: "space-between",
  },
  typography: {
    fontWeight: 700,
    margin: "20px 5px 10px 5px",
  },
  typographyDisplayInfo: {
    fontWeight: 700,
    margin: "0px 5px",
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "15px 0px",
  },
  childTable: {
    border: "1px solid rgb(var(--color-border))",
    marginTop: "10px",
    "& .MuiTableCell-root": {
      borderColor: "rgb(var(--color-border))",
      padding: "10px 12px",
    },
  },
  chip: {
    borderRadius: "27px",
  },
  hrtable: {
    minWidth: 750,
  },
  hrAction: {
    textAlign: "right",
    paddingRight: "50px",
  },
  hrEditIcon: {
    textAlign: "right",
  },

  hrLeaveinfoIcon: {
    height: "30px",
    width: "30px",
    fill: "rgb(var(--color-primary-strong))",
  },
  hrLeaveinfoIconBtn: {
    height: "30px",
    width: "45px",
  },

  // Leave request details dailog styles
  dialogLeaveDetails: {
    [theme.breakpoints.down("md")]: {
      width: "80%",
    },
    width: "30%",
  },
  error: {
    marginTop: "-15px",
    color: "#ff4d4f",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  dateRangePicker: {
    "&>div": {
      width: "100%",
      "&>div": {
        width: "100%",
        "&>div": {
          width: "100%",
          margin: 0,
          padding: "10px",
        },
      },
    },
  },
  psAdvanceDateRangeSelector: {
    width: "90%",
    padding: "16px 10px",
    borderRadius: 4,
    border: `1px solid ${theme.palette.grey[300]}`,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    "&>p": {
      paddingRight: 10,
    },
    "&>svg": {
      width: 20,
      height: 20,
    },
  },
  dialogTitleLeaveDetails: {
    display: "flex",
    gap: "10px",
  },
  closeIconButtonLeaveDetails: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  dialogContentLeaveDetails: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "20px",
    marginTop: "20px",
  },
  hrDialogTitleLeaveDetails: {
    textAlign: "left",
  },
  hrRadioLeaveLeaveDetails: {
    display: "grid",
  },
  radioAndTotalLeaveBox: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "18px",
  },
  cursorLeaveDetails: {
    cursor: "pointer",
  },
}));
const LeaveShowTable = ({
  checked,
  setCheckedIds,
  handleCheckboxClick,
  handleSelectAllClick,
  confirmDeleteLeaveAction,
  deleteHandle,
  deleteRecordData,
  setDeleteRecordData,
  leaveDays,
  isAdmin,
  page,
  setPage,
  rowsPerPage,
  setRowsPerPage,
  count,
  setOrdering,
}) => {
  const classes = useStyle();
  let loading = false;

  const [open, setOpen] = React.useState(false);

  const leaveId = useSelector((state) => state.menu.openLeaveModuele);

  const handleOpen = () => {
    setOpen(!open);
  };

  const [orderBy, setOrderBy] = React.useState("createdAt");
  const [order, setOrder] = React.useState("desc");
  const [datePopUp, setDatePopUp] = React.useState({
    open: false,
    type: null,
  });
  const [openStatusLeaveInfo, setOpenStatusLeaveInfo] = React.useState({});
  const [selectedDialogId, setSelectedDialogId] = React.useState(null);

  const handleOrdering = (e, data) => {
    const isAsc = orderBy === data && order === "asc";
    const newOrder = isAsc ? "desc" : "asc";
    setOrder(newOrder);
    setOrderBy(data);
    setOrdering({ sort_by: newOrder, order_by: data });
  };
  const leaveReduxState = useInstance(AI_getLeaveList);

  const handleOpenDatePopUp = (id, type) => {
    setDatePopUp({
      open: true,
      type: type,
      id: id,
    });
  };

  React.useEffect(() => {
    if (leaveId?.open) {
      handleOpenDatePopUp(leaveId.id, leaveId.type);
    }
  }, [leaveId]);
  const handleCloseDatePopUp = () => {
    setDatePopUp({
      open: false,
      type: null,
    });
  };

  const [leaveData, setLeaveData] = React.useState(
    leaveReduxState?.data?.rows || []
  );
  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });

  const handleCloseAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
  };

  const editLeaveAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  const [leaveDayes, setLeaveDayes] = React.useState({
    fullDay: 0,
    halfDay: 0,
  });

  const updateLeaveDays = (newLeaveDays) => {
    setLeaveDayes(newLeaveDays);
  };
  React.useEffect(() => {
    if (leaveReduxState?.data?.rows) {
      const updatedData = leaveReduxState.data.rows.map((data) => {
        const leaveStatus = data.leave_status
          ? data.leave_status
              .split("_")
              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
              .join(" ")
          : "";
        return {
          ...data,
          leave_status: leaveStatus,
        };
      });
      setLeaveData(updatedData);
    }
  }, [leaveReduxState?.data?.rows]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const headCells = [
    {
      id: "leave_date",
      label: "From",
      type: "date",
    },
    {
      id: "to_date",
      label: "To",
      type: "date",
    },
    {
      id: "leaveCount",
      label: "Leave Count",
    },
    {
      id: "reason",
      label: "Reason",
    },
    {
      id: "type",
      label: "Type",
    },
    {
      id: "leave_status",
      label: "Status",
    },
    {
      id: "action_by",
      label: "Action By",
    },
  ];

  const handleOpenDialog = (id) => {
    setSelectedDialogId(id);
    setOpenStatusLeaveInfo((prevState) => ({
      ...prevState,
      [id]: true,
    }));
  };

  const handleCloseDialog = (id) => {
    setSelectedDialogId(null);
    setOpenStatusLeaveInfo((prevState) => ({
      ...prevState,
      [id]: false,
    }));
  };
  const handleOpenEdit = (data) => {
    editLeaveAction(data);
  };
  return (
    <Box sx={{ width: "100%" }}>
      <Paper sx={{ width: "100%", mb: 2 }}>
        <TableContainer>
          <Table className={classes.hrtable} aria-labelledby="tableTitle">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    color="primary"
                    checked={leaveData?.length === checked?.length}
                    onClick={(event) => handleSelectAllClick(event)}
                  />
                </TableCell>
                {headCells.map((headCell) => (
                  <TableCell key={headCell.id}>
                    {headCell.isSortable === false ? (
                      headCell.label
                    ) : (
                      <TableSortLabel
                        active={orderBy === headCell.id}
                        direction={orderBy === headCell.id ? order : "asc"}
                        onClick={(event) => {
                          handleOrdering(event, headCell.id);
                        }}
                      >
                        {headCell.label}
                      </TableSortLabel>
                    )}
                  </TableCell>
                ))}
                <TableCell className={classes.hrAction}>Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leaveReduxState.loading ? (
                <Grid>
                  <Typography variant="h6" className={classes.loading}>
                    Fetching data...
                  </Typography>
                </Grid>
              ) : (
                leaveData.map((data) => (
                  <React.Fragment key={data.id}>
                    <TableRow>
                      <TableCell>
                        <Checkbox
                          // hover
                          onClick={() => handleCheckboxClick(data.id)}
                          color="primary"
                          checked={checked?.includes(data?.id)}
                        />
                      </TableCell>
                      <TableCell>
                        {moment(data.leave_date).format("DD MMMM yyyy")}&nbsp;
                        {data?.is_sandwich == "1" && (
                          <Chip
                            label="Sandwich"
                            color="error"
                            size="small"
                            className={classes.chip}
                          />
                        )}
                      </TableCell>
                      <TableCell>
                        {moment(data.to_date).format("DD MMMM yyyy")}
                      </TableCell>
                      <TableCell>{data.leaveCount}</TableCell>
                      <TableCell>{data.reason}</TableCell>
                      <TableCell>
                        {data.type === "leave" ? "Leave" : "Extra day"}
                      </TableCell>
                      <TableCell>
                        <Chip
                          className={classes.chip}
                          label={data.leave_status}
                          color={
                            data.leave_status === "Approved"
                              ? "success"
                              : data.leave_status === "Reject"
                              ? "error"
                              : data.leave_status === "Request"
                              ? "info"
                              : "warning"
                          }
                          variant="contained"
                        />
                      </TableCell>
                      <TableCell>
                        {data.action_by ? data.action_by : "-"}
                      </TableCell>
                      <TableCell className={classes.hrEditIcon}>
                        <IconButton
                          className={classes.hrLeaveinfoIconBtn}
                          onClick={() => handleOpenDialog(data.id)}
                        >
                          <VisibilitySharpIcon
                            className={classes.hrLeaveinfoIcon}
                          ></VisibilitySharpIcon>
                        </IconButton>
                        {isAdmin && (
                          <>
                            <CommonToolTip title="Edit">
                              <IconButton
                                onClick={() =>
                                  // handleOpenDatePopUp(data.id, data.type)
                                  handleOpenEdit(data)
                                }
                                color="info"
                              >
                                <EditIcon
                                  height={18}
                                  width={18}
                                  color="primary"
                                />
                              </IconButton>
                            </CommonToolTip>
                            <CommonToolTip title="Delete">
                              <IconButton
                                onClick={() => deleteHandle(data.id)}
                                color="error"
                              >
                                <DeleteIcon
                                  height={18}
                                  width={18}
                                  htmlcolor="red"
                                />
                              </IconButton>
                            </CommonToolTip>
                          </>
                        )}
                        {data.leave_status === "Request" && !isAdmin && (
                          <>
                            <CommonToolTip title="Edit">
                              <IconButton
                                onClick={() =>
                                  handleOpenDatePopUp(data.id, data.type)
                                }
                                color="info"
                              >
                                <EditIcon
                                  height={18}
                                  width={18}
                                  color="primary"
                                />
                              </IconButton>
                            </CommonToolTip>
                            <CommonToolTip title="Delete">
                              <IconButton
                                onClick={() => deleteHandle(data.id)}
                                color="error"
                              >
                                <DeleteIcon
                                  height={18}
                                  width={18}
                                  htmlcolor="red"
                                />
                              </IconButton>
                            </CommonToolTip>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                    <TableRow></TableRow>
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
          {!leaveReduxState.loading && leaveData?.length === 0 && (
            <NoDataFound />
          )}
        </TableContainer>
        <TablePagination
          sx={{ marginTop: loading ? 5 : 0 }}
          rowsPerPageOptions={[10, 15, 20, 25]}
          component="div"
          count={count || 0}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
        <ConfirmDeleteDialog
          openStatus={deleteRecordData.deletePopupStatus}
          confirmAction={confirmDeleteLeaveAction}
          confirmText={"Are you sure you want to delete this Leave?"}
        />
        {datePopUp.open && (
          <ShowLeaveDates
            openStatus={datePopUp.open}
            type={datePopUp.type}
            handleClose={handleCloseDatePopUp}
            leaveId={datePopUp.id}
          />
        )}
        {editRecordData.popupStatus && (
          <LeaveAddandEditPopup
            openStatus={editRecordData.popupStatus}
            handleCloseAction={handleCloseAction}
            actionType={editRecordData.actionType}
            editData={editRecordData.editRecord}
            updateLeaveDays={updateLeaveDays}
            // admin={isAdmin}
          />
        )}
      </Paper>
      {/* Leave Request Details dailog */}
      {leaveData.map((data) => (
        <Dialog
          key={data.id}
          open={openStatusLeaveInfo[data.id]}
          classes={{ paper: classes.dialogLeaveDetails }}
          fullWidth
        >
          <DialogTitle>
            <div className={classes.dialogTitleLeaveDetails}>
              <ContentPasteGoContainedIcon width={24} height={24} />
              <Typography
                variant="h4"
                className={classes.hrDialogTitleLeaveDetails}
              >
                Leave Request Details
              </Typography>
            </div>
            <IconButton
              aria-label="close"
              onClick={() => handleCloseDialog(data.id)}
              className={classes.closeIconButtonLeaveDetails}
              color="error"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <Divider />

          <Grid className={classes.dialogContentLeaveDetails}>
            <div className={classes.psAdvanceDateRangeSelector}>
              <Typography>
                Start Date : {`${moment(data?.leave_date).format("DD-MM-YY")}`}
                <Typography variant="title" color="inherit" noWrap>
                  &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;
                </Typography>
                To Date : {`${moment(data?.to_date).format("DD-MM-YY")}`}
              </Typography>
            </div>
          </Grid>
          <div className={classes.radioAndTotalLeaveBox}>
            <Grid className={classes.hrRadioLeaveLeaveDetails}>
              {/* DONT DELETE BELOW COMMENT */}
              {/* {data?.type ==="leave" ?
        <>
          <p>Total Full-day Leaves: {
              data?.total_FullDay_Leaves
              // data?.leaveDates?.filter(leave => leave?.requested_leave_type === "fullday").length
          }
          </p>
          <p>Total Half-day Leaves: {
              data?.total_HalfDay_Leaves
              // data?.leaveDates?.filter(leave => leave?.requested_leave_type === "halfday").length
          }
          </p> 
        </>
         :  
         <>
          <p>Total Extra Full-day Leaves: {
              data?.total_Extra_FullDay
              // data?.leaveDates?.filter(leave => leave?.requested_leave_type === "fullday").length
            }
          </p>
          <p>Total Extra Half-day Leaves: {
                data?.total_Extra_HalfDay
                // data?.leaveDates?.filter(leave => leave?.requested_leave_type === "halfday").length
            }
          </p>
       </>
       }*/}
              {leaveDays.fullDay == 0 && leaveDays.halfDay == 0 ? (
                data?.type === "leave" ? (
                  <>
                    <p>Total Full-day Leaves: {data?.total_FullDay_Leaves}</p>
                    <p>Total Half-day Leaves: {data?.total_HalfDay_Leaves}</p>
                  </>
                ) : (
                  <>
                    <p>
                      Total Extra Full-day Leaves: {data?.total_Extra_FullDay}
                    </p>
                    <p>
                      Total Extra Half-day Leaves: {data?.total_Extra_HalfDay}
                    </p>
                  </>
                )
              ) : (
                <>
                  <p>
                    Total{" "}
                    {data?.type === "leave"
                      ? "Full-day Leaves"
                      : "Full-extra days"}
                    : {leaveDays.fullDay}
                  </p>
                  <p>
                    Total{" "}
                    {data?.type === "leave"
                      ? "Half-day Leaves"
                      : "Half-extra days"}
                    : {leaveDays.halfDay}
                  </p>
                </>
              )}
            </Grid>
          </div>
          <DialogContent>
            <Grid className={classes.dialogContent}>
              <CommonTexField
                className={classes.textField}
                required
                value={data?.reason}
                name="reason"
                label="Reason"
                placeholder="Reason"
              />
              <CommonTexField
                className={classes.textField}
                value={data?.description}
                name="description"
                label="Leave Description"
                placeholder="Leave Description"
                multiline
                rows={5}
              />
            </Grid>
          </DialogContent>
          <DialogActions>
            <>
              <Button
                variant="outlined"
                onClick={() => handleCloseDialog(data.id)}
              >
                Cancel
              </Button>
            </>
          </DialogActions>
        </Dialog>
      ))}
    </Box>
  );
};

export default LeaveShowTable;
