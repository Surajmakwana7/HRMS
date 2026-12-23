import * as React from "react";
import RowActions from "components/common-component/RowActions";
import InterviewEmailStatus from "pages/Interview/InterviewEmailStatus";
import PropTypes from "prop-types";
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Paper,
  Checkbox,
  DialogContent,
  Dialog,
  DialogTitle,
  Divider,
} from "@mui/material";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import {
  Button,
  Typography,
  Grid,
  TableSortLabel,
  IconButton,
  DialogActions,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import { ReactComponent as ApprovedIcon } from "assets/images/icons/ApprovedIcon.svg";
import { ReactComponent as ViewLogs } from "assets/images/icons/ActionViewLogIcon.svg";
import { ReactComponent as RejectIcon } from "assets/images/icons/RejectIcon.svg";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import Loadable from "components/Loadable";
import CommonToolTip from "components/common-component/Tooltip";
import { Switch } from "../../../node_modules/@mui/material/index";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import ShowLeaveDates from "pages/Emplyoee/Leave/ShowLeaveDates";
import moment from "../../../node_modules/moment/moment";
import RuleIcon from "@mui/icons-material/Rule";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";
import CommonTexField from "components/common-component/textField";
import AddSlackIdDialog from "pages/Emplyoee/EmployeeDetail/AddSlackIdDialog";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import { AI_sendNotificationToEmployee } from "APIs/employee";

const LEAVE_STATUS = {
  approved: ["Approved", "success"],
  reject: ["Rejected", "error"],
  request: ["Requested", "info"],
};

// "22 Dec 2026", "22 Dec – 24 Dec 2026", or both years when they differ.
const formatDateRange = (from, to) => {
  const start = moment(from);
  const end = moment(to ?? from);
  if (start.isSame(end, "day")) return end.format("DD MMM YYYY");
  const startFormat = start.isSame(end, "year") ? "DD MMM" : "DD MMM YYYY";
  return `${start.format(startFormat)} – ${end.format("DD MMM YYYY")}`;
};

const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
);

const useStyle = makeStyles((theme) => ({
  placing: {
    paddingTop: "0px",
    width: "500px",
    paddingBottom: "10px",
  },
  employee: {
    position: "relative",
    width: 300,
    margin: "10px",
  },
  icon: {
    position: "absolute",
    display: "flex",
    alignItems: "flex-end",
    marginLeft: "79%",
  },
  title: {
    paddingTop: "0px",
    width: "100px",
    paddingBottom: "10px",
  },
  borderWidth: {
    borderWidth: "0px",
  },
  margin: {
    position: "absolute",
    marginTop: "-80px",
    marginLeft: "300px",
    borderWidth: "0px",
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "15px 0px",
  },
  tableCellStyle: {
    maxWidth: "200px",
    wordWrap: "break-word",
  },
  hrBtnAlign: {
    display: "inline-flex",
  },
  hrlocation: {
    "&>path": {
      fill: "rgb(var(--color-text))",
    },
  },
  hrSortingIcon: {
    minWidth: "140px",
  },
  hrActionRow: {
    textAlign: "right",
    paddingRight: "30px !important",
    [theme.breakpoints.down("sm")]: { position: "static !important" },
    position: "sticky",
    right: 0,
    background: "rgb(var(--color-page))",
    zIndex: 1,
  },
  hrTable: {
    minWidth: 750,
    // Collapsed borders vanish under pinned columns while scrolling.
    borderCollapse: "separate",
  },
  hrViewBtn: {
    cursor: "pointer",
    width: "5%",
  },
  // hrActionBtnForNotApproved: {
  hrActionBtnForNotApproved: {
    cursor: "pointer",
    // width: "5%",
    // backgroundColor:'rgb(var(--color-primary))'
    // "& button": {
    color: "rgb(var(--color-link))",
    // },
    "& button:hover": {
      color: "rgb(var(--color-link))",
    },
  },

  hrActionBtnForApproved: {
    cursor: "pointer",
    // width: "5%",
    // backgroundColor:'rgb(var(--color-primary))'
    // "& button": {
    color: "rgb(var(--color-tone-red))",
    // },
    "& button:hover": {
      color: "rgb(var(--color-tone-red))",
    },
  },

  hrActionBtnForDeleted: {
    // cursor: "pointer",
    width: "5%",
    // backgroundColor:'rgb(var(--color-primary))'
    "& button": {
      // backgroundColor:'#ad282f'
      backgroundColor: "rgb(var(--color-border))",
    },
    "& button:hover": {
      backgroundColor: "rgb(var(--color-border))",
    },
  },

  hrMap: {
    textAlign: "right",
    paddingRight: "26px",
    whiteSpace: "nowrap",
    [theme.breakpoints.down("sm")]: { position: "static !important" },
    position: "sticky",
    right: 0,
    background: "inherit",
    zIndex: 1,
  },
  chip: {
    borderRadius: "27px",
  },
  dialog: {
    [theme.breakpoints.down("md")]: {
      width: "80%",
    },
    width: "40%",
  },
  error: {
    marginTop: "-15px",
    color: "rgb(var(--color-danger))",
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
  dialogTitle: {
    display: "flex",
    gap: "10px",
  },
  closeIconButton: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  leaveIcon: {
    marginRight: "10px",
    marginBottom: "-5px",
  },
  editContainer: {
    display: "flex",
    justifyContent: "end",
    gap: "10px",
    marginTop: "10px",
  },
  partialApproveButton: {
    display: "flex",
    justifyContent: "end",
  },
  cancelButton: {
    display: "flex",
    justifyContent: "end",
    gap: "10px",
    margin: "10px 0px",
  },
  chip: {
    borderRadius: "27px",
  },
  hrTitle: {
    textAlign: "left",
  },
  hrRadiobtn: {
    display: "grid",
  },
  hrRejectRadio: {
    color: "rgb(var(--color-tone-red))",
    "&.Mui-checked": {
      color: "rgb(var(--color-tone-red))",
    },
  },
  loading: {
    // display: "flex",
    // justifyContent: "center",
    // width: "280%",
    height: "100px",
    textAlign: "center",
    // alignItems: "center",
    // margin: "15px 0px",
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
    color: "rgb(var(--color-danger))",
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
  timeAgo: {
    fontSize: "small",
    color: "rgb(var(--color-muted))",
    margin: "0px",
  },
  actionViewLogs:{
    marginTop:"12px",
    }
}));
// Header component
function EnhancedTableHead(props) {
  const {
    onSelectAllClick,
    headCells,
    checkedValue,
    row,
    projectTab,
    removeAction,
    handleOrdering,
    order,
    orderBy,
    parentCount,
    view,
    loginEmployee
  } = props;
  const classes = useStyle();

  return (
    <TableHead>
      <TableRow>
        {row === "" || projectTab || (
          <TableCell
            padding="checkbox"
            style={{
              position: "sticky",
              left: 0,
              background: "rgb(var(--color-page))",
              zIndex: 10,
            }}
          >
            <Checkbox
              color="primary"
             checked={
                view === "technicalEmpView"
                  ? checkedValue?.length !==0 && loginEmployee?.length && checkedValue?.length  === loginEmployee?.length
                  : row?.length !== 0 && row?.length === checkedValue?.length
              }
              onChange={(event) => row?.length !== 0 && onSelectAllClick(event)}
            />
          </TableCell>
        )}
        {headCells.map((headCell, i) => (
          <TableCell
            key={headCell.id}
            className={classes.hrSortingIcon}
            style={
              i == 0
                ? {
                    position: "sticky",
                    left: row === "" || projectTab ? 0 : 65,
                    background: "rgb(var(--color-page))",
                    zIndex: 1,
                  }
                : {}
            }
          >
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
        {/* <TableCell /> */}
        {!removeAction && (
          <TableCell className={classes.hrActionRow}>Action</TableCell>
        )}
      </TableRow>
    </TableHead>
  );
}

EnhancedTableHead.propTypes = {
  onSelectAllClick: PropTypes.func.isRequired,
};

export default function CommonTable({
  rows = [],
  headCells,
  handleDelete,
  handleLeaveApproveReject,
  handleisEditChange,
  handleEdit,
  handleViewOnly,
  handleCheckboxClick,
  handleSelectAllClick,
  checked,
  map,
  projectTab,
  expand,
  tabOpen,
  handleExpand,
  editHandle,
  addHandle,
  loading,
  pagination,
  removeAction,
  adminLeave,
  handleCorrect,
  handleWrong,
  handleView,
  page,
  setPage,
  rowsPerPage,
  setRowsPerPage,
  count,
  handleOrderingField,
  ordering,
  setOrdering,
  handleClone,
  isAdmin,
  getPendingLeaveList,
  handleRedirect,
  parentCount,
  view,
  loginEmployee,
  handleSelectedRow,
  setLogIconClick
}) {
  const classes = useStyle();
  const [order, setOrder] = React.useState(ordering?.sort_by ?? "desc");
  const [orderBy, setOrderBy] = React.useState(
    ordering?.order_by ?? "createdAt"
  );
  const [openTechnicalEmployeeAction, setOpenTechnicalEmployeeAction] =
    React.useState(null);

  const handleOrdering = (e, data) => {
    const isAsc = orderBy === data && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(data);
  };

  const handleClick = (row) => {
    if (handleRedirect) {
      handleRedirect(row.employee_id, row.type, row);
    }
  };

  // for pagination
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };
  const getUserData = useInstance(AI_getUserData);
  // Set data for ordering field
  React.useEffect(() => {
    setOrdering({
      sort_by: order,
      order_by: orderBy,
    });
  }, [order, orderBy]);

  // for changing page size
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(
      event.target.value !== "All"
        ? parseInt(event.target.value, 10)
        : parseInt(count, 10)
    );
    setPage(0);
  };

  const [open, setOpen] = React.useState({
    status: false,
    id: null,
    type: "",
  });

  const [openStatusLeaveInfo, setOpenStatusLeaveInfo] = React.useState({
    status: false,
    id: null,
  });

  const [leaveInfoData, setLeaveInfoData] = React.useState(null);
  const [rowData,setRowData] = React.useState({});
  
  const handleClose = () => {
    setOpen((prevState) => ({
      ...prevState,
      status: false,
    }));
  };
  const handleOpenDialog = (id, data, col) => {
    var newData = rows.filter((row) => {
      return row.id === id;
    });

    setLeaveInfoData(newData);

    setOpenStatusLeaveInfo({
      id: id,
      status: true,
    });
    if (col?.clickEvent) {
      handleEdit(data);
    }
  };

  const handleCloseDialog = () => {
    setOpenStatusLeaveInfo((prevState) => ({
      ...prevState,
      status: false,
    }));
  };

  const fetchLeaveData = () => {
    getPendingLeaveList();
  };

  const istoday = (data) => {
    if (moment(data).isSame(moment(), "day")) {
      return true;
    } else {
      return false;
    }
  };

  const countLeaves = (leaveDates) => {
    let leaveCount = 0;
    leaveDates?.forEach((leave) => {
      // Requested Leaves
      if (leave?.approved_leave_type === null) {
        if (leave?.requested_leave_type === "fullday") {
          leaveCount = leaveCount + 1;
        } else if (leave?.requested_leave_type === "secondHalf") {
          leaveCount = leaveCount + 0.5;
        } else if (leave?.requested_leave_type === "firstHalf") {
          leaveCount = leaveCount + 0.5;
        }
        // Approved Leaves
      } else {
        if (leave?.approved_leave_type === "fullday") {
          leaveCount = leaveCount + 1;
        } else if (leave?.approved_leave_type === "secondHalf") {
          leaveCount = leaveCount + 0.5;
        } else if (leave?.approved_leave_type === "firstHalf") {
          leaveCount = leaveCount + 0.5;
        }
      }
    });
    return leaveCount;
  };

  React.useEffect(() => {
    if (rowData) {
      if (typeof handleSelectedRow === "function" && view === "technicalEmpView") {
        handleSelectedRow(rowData);
      } else {
        console.warn("handleSelectedRow is missing or not a function!");
      }
    }
  }, [rowData, handleSelectedRow]);

  
  const handleLogsView = (data) =>
  {
    setLogIconClick(true)
    if(data){
      setRowData({ ...data });
    }
  }

  return (
    <Box sx={{ width: "100%" }}>
      <Paper sx={{ width: "100%", mb: 2 }}>
        <TableContainer>
          <Table className={classes.hrTable} aria-labelledby="tableTitle">
            {/* Header component */}
            <EnhancedTableHead
              onSelectAllClick={(event) => handleSelectAllClick(event)}
              headCells={headCells}
              checkedValue={checked}
              row={rows}
              projectTab={projectTab}
              removeAction={removeAction}
              setOrdering={setOrdering}
              handleOrdering={handleOrdering}
              order={order}
              orderBy={orderBy}
              parentCount={parentCount}
              view={view}
              loginEmployee={loginEmployee}
              rowData={rowData}
              setLogIconClick={setLogIconClick}
            />
            {/* Table row */}
            <TableBody>
              {loading ? (
                // <TableCell>
                // <Typography variant="h6" className={classes.loading}>
                //   Fetching data...
                // </Typography>
                // <TableCell>
                <TableCell colspan={"100%"} className={classes.loading}>
                  Fetching data...
                </TableCell>
              ) : (
                // </TableCell>
                rows.map((row, index) => {
                  return (
                    <TableRow
                      key={row.id}
                      onClick={() => handleClick(row)}
                      hover
                      sx={{ cursor: "pointer", bgcolor: "background.paper" }}
                    >
                      {projectTab || (
                        <TableCell
                          padding="checkbox"
                          style={{
                            position: "sticky",
                            left: 0,
                            background: "inherit",
                          }}
                        >
                          <Checkbox
                            disabled={view === "technicalEmpView" && (!row?.punch_in || row.punch_in === "is_absent" )}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCheckboxClick(row.id);
                            }}
                            color="primary"
                            checked={checked?.includes(row?.id)}
                          />
                        </TableCell>
                      )}
                      {headCells.map((col, i) =>
                        col.type === "date" ? (
                          <TableCell
                            key={col.id}
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                  }
                                : {}
                            }
                          >
                            {moment(row[col.id]).format("DD MMM yyyy")}
                          </TableCell>
                        ) : col.type === "dateRange" ? (
                          <TableCell
                            key={col.id}
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                  }
                                : {}
                            }
                          >
                            {formatDateRange(row[col.id], row.to_date)}
                            {row?.is_sandwich == "1" && col?.tag && col?.tag}
                          </TableCell>
                        ) : col.type === "number" ? (
                          <TableCell
                            key={col.id}
                          >
                            {row[col.id] === null
                              ? countLeaves(row.leavedates)
                              : row[col.id]}
                          </TableCell>
                        ) : col.type === "time" ? (
                          <TableCell
                            key={col.id}
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                  }
                                : {}
                            }
                          >
                          {
                            (() => {
                              const value = row[col.id];
                              if (!value) return "-";
                              const m = moment(value);
                              return m.isValid() && (m.hour() !== 0 || m.minute() !== 0 || value.includes(":"))
                                ? m.format("HH:mm")
                                : view === "technicalEmpView" && row?.is_absent !== null ? "Absent" : "-"
                            })()
                          }
                          </TableCell>
                        ) : col.type === "datetime" ? (
                          <TableCell
                            key={col.id}
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                  }
                                : {}
                            }
                          >
                            {moment(row[col.id]).format(
                              "DD MMM yyyy,  h:mm:ss a"
                            )}
                            {col?.showFromNowDiff && (
                              <p className={classes.timeAgo}>
                                {moment(row[col.id]).fromNow()}
                              </p>
                            )}
                          </TableCell>
                        ) : col.type === "child" ? (
                          <TableCell
                            key={col.id}
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                  }
                                : {}
                            }
                          >
                            {row[col.id] !== null && row[col.id] !== undefined
                              ? `${row[col.id]?.[col.child_name]} ${
                                  row[col.id]?.[col.child_last]
                                    ? row[col.id]?.[col.child_last]
                                    : ""
                                }`
                              : `${"-"}`}
                          </TableCell>
                        ) : col.type === "grandChild" ? (
                          <TableCell
                            key={col.id}
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                  }
                                : {}
                            }
                          >
                            {row[col.id] !== null && row[col.id] !== undefined
                              ? `${
                                  row[col.id]?.[col.child_name.split(".")[0]][
                                    col.child_name.split(".")[1]
                                  ]
                                } ${
                                  row[col.id]?.[col.child_last]
                                    ? row[col.id]?.[col.child_last]
                                    : ""
                                }`
                              : `${"-"}`}
                          </TableCell>
                        ) : col.type === "chip" ? (
                          <TableCell key={col.id}>
                            {row[col.id].length > 0 ? (
                              row[col.id].map((data, index) => (
                                <span key={index}>
                                  {data}
                                  {index !== row[col.id].length - 1 ? ", " : ""}
                                </span>
                              ))
                            ) : (
                              <>No {col.label} </>
                            )}
                          </TableCell>
                        ) : col.type === "CHIP" ? (
                          <TableCell key={col.id}>
                            <StatusPill
                              label={LEAVE_STATUS[row[col.id]]?.[0] ?? "Approved with changes"}
                              color={LEAVE_STATUS[row[col.id]]?.[1] ?? "warning"}
                            />
                          </TableCell>
                        ) : col.type === "interview_email" ? (
                          <TableCell key={col.id}>
                            <InterviewEmailStatus row={row} canSend={col.canSend} />
                          </TableCell>
                        ) : col.type === "switch" ? (
                          <TableCell key={col.id}>
                            <Switch
                              checked={row[col.id]}
                              onClick={() => col.toggleSwitch(row.id)}
                            />
                          </TableCell>
                        ) : col.type === "arrayOfObject" ? (
                          <TableCell key={col.id}>
                            {row[col.id]
                              .map((i) => i[col.child_name])
                              .join(", ")}
                          </TableCell>
                        ) : col.type === "action" ? (
                          <>
                            {row.is_deleted === "1" ? (
                              <TableCell
                                className={classes.hrActionBtnForDeleted}
                              >
                                <CommonButton disable> DELETED </CommonButton>
                              </TableCell>
                            ) : (
                              <TableCell
                                // className={classes.hrActionBtn}
                                className={
                                  row.leave_status === "request"
                                    ? classes.hrActionBtnForNotApproved
                                    : classes.hrActionBtnForApproved
                                }
                              >
                                <div>
                                  <CommonButton
                                    onClick={() =>
                                      setOpen({
                                        status: true,
                                        id: row.id,
                                        type: row.type,
                                      })
                                    }
                                  >
                                    Action
                                  </CommonButton>
                                </div>
                              </TableCell>
                            )}
                          </>
                        ) : col.type === "technical_employee_action" ? (
                          <>
                            <TableCell>
                              <IconButton
                                color="info"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenTechnicalEmployeeAction(row);
                                }}
                              >
                                <EditIcon
                                  color="primary"
                                  height={20}
                                  width={20}
                                />
                              </IconButton>
                              {!row?.punch_in && (
                                <CommonToolTip title="Send Reminder to employee">
                                  <IconButton
                                    onClick={() => {
                                      AI_sendNotificationToEmployee.call({
                                        params: {
                                          employee_id: [row],
                                        },
                                      });
                                    }}
                                    color="primary"
                                  >
                                    <NotificationsActiveIcon />
                                  </IconButton>
                                </CommonToolTip>
                              )}
                            </TableCell>
                          </>
                        ) 
                        :
                          col.type === "technical_emp_logs" ?(
                            <>
                            <TableCell className={classes.actionViewLogs}>
                            <ViewLogs 
                            disabled={row}
                            onClick={()=>handleLogsView(row)}
                            width="20px" height="20px" fill="rgb(var(--color-primary))" cursor="pointer"/>

                            </TableCell>
                            </>
                          )
                          :
                        (
                          <TableCell
                            className={
                              row[col.id] ? classes.tableCellStyle : undefined
                            }
                            style={
                              i == 0
                                ? {
                                    position: "sticky",
                                    left: row === "" || projectTab ? 0 : 65,
                                    background: "inherit",
                                    zIndex: 1,
                                    ...(view === "technicalEmpView" && { whiteSpace: "nowrap" }),
                                    ...col.style,
                                    cursor: isAdmin
                                      ? "pointer"
                                      : col?.style?.cursor
                                      ? col?.style?.cursor
                                      : "pointer",
                                  }
                                : { ...col.style }
                            }
                            key={col.id}
                            onClick={() => handleOpenDialog(row.id, row, col)}
                          >
                            {/* {col.id === "createdAt"
                              ? format(new Date(row[col.id]), "dd MMMM yyyy")
                              : row[col.id]
                              ? `${row[col.id]}`
                              : "-"} */}
                            {col.id === "employee"
                              ? `${row?.employee?.first_name} ${row?.employee?.last_name}`
                              : col.id === "createdAt" ||
                                col.id === "interview_date"
                              ? moment(row[col.id]).format("DD MMM yyyy")
                              : row[col.id]
                              ? `${row[col.id]}`
                              : "-"}
                            {i === 0 && view === "technicalEmpView" && row?.is_absent !== null && (
                              <Box component="span" sx={{ ml: 1 }}>
                                <StatusPill label="Absent" color="error" />
                              </Box>
                            )}
                            {istoday(row?.interview_date) &&
                              col?.tag &&
                              col?.tag}
                          </TableCell>
                        )
                      )}

                      {removeAction || (
                        <>
                          <TableCell className={classes.hrMap}>
                            <Box className={classes.hrBtnAlign}>
                              <RowActions
                                name={row.title || row.name}
                                actions={[
                                  map && {
                                    label: "Map link",
                                    icon: <LocationOnIcon fontSize="small" />,
                                    onClick: () =>
                                      window.open(row.row.google_map_link, "_blank"),
                                  },
                                  handleLeaveApproveReject && {
                                    label: "Leave Action",
                                    icon: <RuleIcon fontSize="small" />,
                                    onClick: () =>
                                      setOpen({ status: true, id: row.id, type: row.type }),
                                  },
                                  handleViewOnly && {
                                    label: "View",
                                    icon: <ViewIcon height={20} width={20} />,
                                    onClick: () => handleViewOnly(row),
                                  },
                                  handleEdit && {
                                    label: "Edit",
                                    icon: <EditIcon height={20} width={20} />,
                                    onClick: () => handleEdit(row),
                                  },
                                  handleClone && {
                                    label: "Clone",
                                    icon: <ContentCopyOutlinedIcon fontSize="small" />,
                                    onClick: () => handleClone(row),
                                  },
                                  handleDelete && {
                                    label: "Delete",
                                    icon: <DeleteIcon height={20} width={20} />,
                                    onClick: () => handleDelete(row.id),
                                    danger: true,
                                  },
                                ]}
                              />
                              {(getUserData?.data?.user?.is_admin ||
                                getUserData?.data?.user
                                  ?.is_access_to_interview) &&
                                handleisEditChange && (
                                  <CommonToolTip title="Grant access to edit employee data">
                                    <Switch
                                      defaultValue={false}
                                      onChange={(e, newValue) => {
                                        e.stopPropagation();
                                        handleisEditChange(newValue, row.id);
                                      }}
                                      key={row?.is_edit}
                                      checked={row?.is_edit}
                                    />
                                  </CommonToolTip>
                                )}
                            </Box>
                          </TableCell>
                        </>
                      )}
                      {adminLeave && (
                        <>
                          <TableCell className={classes.hrViewBtn}>
                            <CommonToolTip title="View">
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleView(row);
                                }}
                                variant="outlined"
                                color="info"
                                startIcon={<ViewIcon width={20} height={20} />}
                              >
                                View
                              </Button>
                            </CommonToolTip>
                          </TableCell>
                          <TableCell className={classes.hrViewBtn}>
                            <CommonToolTip title="Approved">
                              <Button
                                variant="outlined"
                                color="success"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCorrect(row.id, "approved");
                                }}
                                disabled={
                                  row.leave_status === "Approved"
                                    ? true
                                    : false || moment() > moment(row.to_date)
                                }
                                startIcon={
                                  <ApprovedIcon width={30} height={25} />
                                }
                              >
                                Approve
                              </Button>
                            </CommonToolTip>
                          </TableCell>
                          <TableCell className={classes.hrViewBtn}>
                            <CommonToolTip title="Reject">
                              <Button
                                variant="outlined"
                                color="error"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleWrong(row.id, "reject");
                                }}
                                disabled={
                                  row.leave_status === "Reject"
                                    ? true
                                    : false || moment() > moment(row.to_date)
                                }
                                startIcon={
                                  <RejectIcon width={20} height={20} />
                                }
                              >
                                Reject
                              </Button>
                            </CommonToolTip>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  );
                  //  })
                  // )}
                })
              )}
              {open && (
                <ShowLeaveDates
                  openStatus={open.status}
                  type={open.type}
                  handleClose={handleClose}
                  leaveId={open.id}
                  approverView
                  fetchLeaveData={fetchLeaveData}
                />
              )}
              {Boolean(openTechnicalEmployeeAction) && (
                <AddSlackIdDialog
                  open={Boolean(openTechnicalEmployeeAction)}
                  handleClose={() => setOpenTechnicalEmployeeAction(null)}
                  data={openTechnicalEmployeeAction}
                />
              )}
              {isAdmin && leaveInfoData ? (
                <Dialog
                  key={openStatusLeaveInfo.id}
                  open={openStatusLeaveInfo.status}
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
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCloseDialog();
                      }}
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
                        Start Date :{" "}
                        {`${moment(leaveInfoData[0]?.leave_date).format(
                          "DD-MM-YY"
                        )}`}
                        <Typography variant="title" color="inherit" noWrap>
                          &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;
                        </Typography>
                        To Date :{" "}
                        {`${moment(leaveInfoData[0]?.to_date).format(
                          "DD-MM-YY"
                        )}`}
                      </Typography>
                    </div>
                  </Grid>
                  <div className={classes.radioAndTotalLeaveBox}>
                    {leaveInfoData[0]?.is_deleted === "1" ? null : (
                      <Grid className={classes.hrRadioLeaveLeaveDetails}>
                        {leaveInfoData[0]?.type === "leave" ? (
                          <>
                            <p>
                              Total Full-day Leaves:{" "}
                              {leaveInfoData[0]?.total_FullDay_Leaves}
                            </p>
                            <p>
                              Total Half-day Leaves:{" "}
                              {leaveInfoData[0]?.total_HalfDay_Leaves}
                            </p>
                          </>
                        ) : (
                          <>
                            <p>
                              Total Extra Full-day Leaves:{" "}
                              {leaveInfoData[0]?.total_Extra_FullDay}
                            </p>
                            <p>
                              Total Extra Half-day Leaves:{" "}
                              {leaveInfoData[0]?.total_Extra_HalfDay}
                            </p>
                          </>
                        )}
                      </Grid>
                    )}
                  </div>
                  <DialogContent>
                    <Grid className={classes.dialogContent}>
                      <CommonTexField
                        className={classes.textField}
                        required
                        value={leaveInfoData[0]?.reason}
                        name="reason"
                        label="Reason"
                        placeholder="Reason"
                      />
                      <CommonTexField
                        className={classes.textField}
                        value={leaveInfoData[0]?.description}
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
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCloseDialog();
                        }}
                      >
                        Cancel
                      </Button>
                    </>
                  </DialogActions>
                </Dialog>
              ) : null}
            </TableBody>
          </Table>
          {!loading && rows?.length === 0 && <NoDataFound />}
        </TableContainer>
        {/* pagination component */}
        {pagination || (
          <TablePagination
            sx={{ marginTop: loading ? 5 : 0 }}
            rowsPerPageOptions={[10, 20, 50, 100, "All"]}
            component="div"
            count={count === undefined ? 0 : count}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        )}
      </Paper>
    </Box>
  );
}
