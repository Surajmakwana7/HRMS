import React, { useState, useEffect } from "react";
import RowActions from "components/common-component/RowActions";
import {
  Button,
  Table,
  TableCell,
  TableRow,
  TableHead,
  TableBody,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Snackbar,
  Alert,
  Typography,
  TableContainer,
  Paper,
  IconButton,
  Dialog,
  DialogContent,
  DialogTitle,
  Chip,
  Grid,
} from "@mui/material";
import { AI_getEmployeeList } from "APIs/employee";
import { useInstance } from "easy-redux-http-call";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { AI_getUserData } from "APIs/user";
import {
  AI_addHandover,
  AI_getHandoverEmpList,
  AI_updateHandover,
} from "APIs/handoverEmployee";
import NotesIcon from "@mui/icons-material/Notes";
import { makeStyles } from "../../../node_modules/@mui/styles/index";
import ProjectNotes from "pages/Project/ProjectNotes";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import CommonButton from "components/common-component/Button";
import AttachmentViewer from "components/Kanban/Card/CardDetails/AttachmentViewer";

const projects = [
  { id: 1, title: "eHR tasks" },
  { id: 2, title: "DataDynasty" },
  { id: 3, title: "TechPulse Innovations" },
];

const useStyle = makeStyles((theme) => ({
  loader: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: "rgb(var(--color-primary))",
    margin: "0 4px",
    display: "inline-block",
    animation: "bounce 1.2s infinite ease-in-out",
  },
}));
const NoticePeriodHandover = () => {
  const classes = useStyle();
  const [readOnlyNotes, setReadOnlyNotes] = useState(false);
  const [deleteNote, setDeleteNote] = useState(null);
  const [itemId, setItemId] = useState(null);
  const [items, setItems] = useState(null);
  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
  const [handoverType, setHandoverType] = React.useState(null);
  const [kType, setKType] = useState(false);
  const [selectedUser, setSelectedUser] = useState({});
  const [handoverNotes, setHandoverNotes] = useState({});
  const [noticeData, setNoticeData] = useState(null);
  const [message, setMessage] = useState(null);
  const [severity, setSeverity] = useState("success");
  const [apiCAll, setApiCall] = useState(false);
  const getAllUserList = useInstance(AI_getEmployeeList);
  const getUserData = useInstance(AI_getUserData);
  const employeeProjectList = useInstance(AI_showProjectEmployeeList);
  const noticeEmpNotes = useInstance(AI_getHandoverEmpList);
  const addHanover = useInstance(AI_addHandover);
  const updateHanover = useInstance(AI_updateHandover);
  const [users, setUsers] = useState([]);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(false);
  const [flag, setFlag] = useState(false);
  const [handoverData, setHanoverData] = useState({});
  const [key, setKey] = useState(0);
  const [value, setValue] = useState(0);
  const handleClose = (event, reason) => {
    if (reason === "clickaway") return;
    setOpen(false);
  };
  useEffect(()=>{
    const newObj = Object.entries(selectedUser)
    newObj.forEach(([key,value])=>{
    const projectId = Number(key)
    const userId = Number(value)
    setKey(projectId)
    setValue(userId)
  })
},[selectedUser])

useEffect(()=>{
    if(noticeEmpNotes?.data?.rows?.length > 0){
      const exist = noticeEmpNotes?.data?.rows?.some((data)=>(data.handover_employee_id === value && data.project_id === key && data.is_submit === true))
      setHanoverData(exist ? "exist" : false);
    }else{
      setHanoverData(false);
    }
},[key,value,handoverData,selectedUser,getAllUserList,noticeEmpNotes])


useEffect(() => {
  if (
    getAllUserList?.event === "success" &&
    getAllUserList?.data?.rows?.length
  ) {
    const handoverEmpList = getAllUserList.data.rows.filter((hand_id) => hand_id?.id !== getUserData?.data?.user.id)
    if(handoverEmpList){
      setUsers(handoverEmpList);
    }else{
      setUsers([])
    }
  }
}, [getAllUserList]);
useEffect(() => {
  AI_getUserData.call();
  AI_getEmployeeList.call({ params: { q: "" } });
}, []);

  useEffect(() => {
    AI_getUserData.call();
    AI_getEmployeeList.call({ params: { q: "" } });
  }, []);

  useEffect(() => {
    if (getUserData?.data?.user?.employee_id) {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData.data.user.employee_id },
      });
      AI_getHandoverEmpList.call({
        urlParams: { id: getUserData.data.user.employee_id },
        params: { in_notice: true },
      });
    }
  }, [getUserData]);

  useEffect(() => {
    if (open && apiCAll) {
      if (getUserData && getUserData?.data?.user?.employee_id) {
        AI_getHandoverEmpList.call({
          urlParams: { id: getUserData?.data?.user?.employee_id },
          params: {
            in_notice: true,
          },
        });
      }
    }
  }, [open, apiCAll]);

  const handleUserSelect = (projectId, userId) => {
    setSelectedUser((prev) => ({
      // ...prev,
      [projectId]: userId,
    }));
  };

  const handleNoteChange = (projectId, note) => {
    setHandoverNotes((prev) => ({
      ...prev,
      [projectId]: note,
    }));
  };

  const [openNotes, setOpenNotes] = useState({
    open: false,
    id: null,
    notes: null,
    item: null,
    title: null,
  });
  const confirmAction = (status) => {
    if (status === true && deleteNote) {
      AI_updateHandover.call({
        urlParams: { id: deleteNote?.id },
        params: {
          is_submit: false,
          ack_by_handover_emp:null,
          is_deleted:true,
        },
      });
      setOpen(true);
      setSeverity("success");
      setMessage("Handover deleted successfully!");
      setShowConfirmDialog(false);
      setHandoverType("update");
    } else if (status === false) {
      setShowConfirmDialog(false);
    } else {
      setShowConfirmDialog(false);
    }
  };

  const handleDeleteNotes = (e, item, status) => {
    setStatus(status)
    setShowConfirmDialog(true);
    setDeleteNote(item);
  };
  const handleUpdateHandover = (e, item, type) => {
    
    setKType(type);
    setItemId(item.id)
    if(item){
      setOpenNotes({
        open: true,
        id: item.id,
        notes: item.notes,
        item: item,
        title: item?.project?.title,
      });
    }else{
      setOpenNotes({
        open: false,
        id: null,
        notes: null,
        item: null,
        title: null,
      });
      
    }
  };

  const handleAddHandover = (e, type) => {
    if (!selectedUser[Object.keys(selectedUser)[0]]) {
      setSeverity("warning");
      setMessage("First select a user!");
      setOpen(true);
      return;
    }
    setKType(type);
    const [projectID, userID] = Object.entries(selectedUser)[0];
    setNoticeData({ projectId: projectID, userId: userID });
    setOpenNotes({
      title: null,
      open: true,
      assignedUser: selectedUser,
    });
  };
  const handleSelctUserAreaClick = () => {
    if (Object.keys(selectedUser).length === 0) {
      setSeverity("warning");
      setMessage("First select a project!");
      setOpen(true);
    }
  };
const handleCloseNotes = () => {
  setOpenNotes({
        open: false,
        id: null,
        notes: null,
        item: null,
        title: null,
      })
  AI_getHandoverEmpList.call({
            urlParams: { id: getUserData.data.user.employee_id },
            params: { in_notice: true },
          });
}
  useEffect(() => {
    if (handoverType === null) {
      return;
    } else if (showConfirmDialog === true || handoverType === "update") {
      AI_getHandoverEmpList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
        params: {
          in_notice: true,
        },
      });
      setHandoverType(null);
    } else {
      setHandoverNotes(null);
    }
  }, [handoverType, showConfirmDialog]);

  const handleActionCall = () => {
    AI_getHandoverEmpList.call({
      urlParams: { id: getUserData.data.user.employee_id },
      params: { in_notice: true },
    });
  }
  useEffect(()=>{
    if(updateHanover?.loading === true && getUserData?.data?.user?.employee_id){
      AI_getHandoverEmpList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
        params: {
          in_notice: true,
        },
      });
    }
  },[updateHanover])
  return (
    <Box sx={{ padding: 3 }}>
      <Typography variant="h4" gutterBottom>
        📝 Knowledge Sharing Assignment
      </Typography>

      <Paper sx={{ p: 3, mb: 4 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Project Dropdown */}
          <Grid item xs={12} md={3}>
            <FormControl
              fullWidth
              sx={{ "& .MuiInputLabel-root": { paddingTop: "2px",paddingBottom:"2px" } }}
            >
              <InputLabel>Select Project</InputLabel>
              <Select
                value={Object.keys(selectedUser)[0] || ""}
                label="Select Project"
                onChange={(e) =>
                  handleUserSelect(
                    e.target.value,
                    selectedUser[e.target.value] || ""
                  )
                }
              >
                {employeeProjectList?.data?.rows?.map((project) => (
                  <MenuItem key={project?.project_id} value={project?.project_id}>
                    {project?.project?.title}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* User Dropdown */}
          <Grid item xs={12} md={3}>
            <FormControl
              fullWidth
              sx={{ "& .MuiInputLabel-root": { paddingTop: "1px" , paddingBottom:"2px" } , "& .MuiOutlinedInput-root": {
                alignItems: "center", 
              },
              }}
              disabled={!Object.keys(selectedUser)[0]}
            >
              <InputLabel>Select Employee</InputLabel>
              <Select
                MenuProps={{
                  PaperProps: {
                    sx: {
                      maxHeight: "250px",
                      borderRadius: "8px",
                      mt: 1,
                      maxWidth: "250px",
                    },
                  },
                }}
                value={selectedUser[Object.keys(selectedUser)[0]] || ""}
                label="Select User"
                onChange={(e) =>
                  handleUserSelect(Object.keys(selectedUser)[0], e.target.value)
                }
                onClick={() => handleSelctUserAreaClick()}
              >
                {users.map((user) => (
                  <MenuItem
                    sx={{ maxHeight: "250px" }}
                    key={user.employee_code}
                    value={user.id}
                  >
                    {user.first_name} {user.last_name || ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Handover Notes */}
          <Grid item xs={12} md={4}>
            <CommonButton
              startIcon={<NotesIcon />}
              style={{
                display: "flex",
                alignItems: "center",
                flexDirection: "row",
              }}
              disabled={handoverData === "exist"}
              onClick={(e) => handleAddHandover(e, "Add")}
              aria-label="View Notes"
            >
              {handoverData === "exist" ? "Note Already exists !" : "Handover Note"}
            </CommonButton>
          </Grid>

          <Grid item xs={12} md={2} textAlign="right"></Grid>
        </Grid>
      </Paper>
      <Snackbar
        open={open}
        autoHideDuration={2000} disableWindowBlurListener
        onClose={handleClose}
        anchorOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Alert onClose={handleClose} severity={severity || "success"} style={{backgroundColor:"rgb(var(--color-tone-green-soft))",color:"rgb(var(--color-tone-green))"}}  variant="filled">
          {message}
        </Alert>
      </Snackbar>

      {noticeEmpNotes.loading ? (
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              marginTop: "16px",
            }}
          >
            <span
              className={classes.loader}
              style={{ animationDelay: "0s" }}
            ></span>
            <span
              className={classes.loader}
              style={{ animationDelay: "0.2s" }}
            ></span>
            <span
              className={classes.loader}
              style={{ animationDelay: "0.4s" }}
            ></span>

            <style>
              {`
          @keyframes bounce {
            0%, 80%, 100% { transform: scale(0); }
            40% { transform: scale(1); }
          }
        `}
            </style>
          </div>
        </>
      ) : (
        <>
          <Box sx={{ mt: 4 }}>
            <Typography variant="h5" gutterBottom>
              {noticeEmpNotes && noticeEmpNotes?.data?.rows?.length > 0 ? (
                "Handover Notes Listing"
              ) : (
                <Box
                  sx={{
                    border: "1px solid rgb(var(--color-border))",
                    borderRadius: "12px",
                    p: 3,
                    textAlign: "center",
                    backgroundColor: "rgb(var(--color-page))",
                  }}
                >
                  <Typography variant="h6" color="textSecondary" gutterBottom>
                    🚫 No Handover Available
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Please give notes to someone. The list will be shown
                    afterward.
                  </Typography>
                </Box>
              )}
            </Typography>

            {noticeEmpNotes && noticeEmpNotes?.data?.rows?.length > 0 && (
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow sx={{ backgroundColor: "rgb(var(--color-page))" }}>
                      <TableCell sx={{ fontWeight: "bold" }}>Project</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>
                        Notice Employee
                      </TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>
                        Handover Employee
                      </TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Notes</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: "bold" }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {noticeEmpNotes &&
                      noticeEmpNotes?.data?.rows.map((item, index) => {
                        let status;
                        // setItems(item)
                        if (!item.is_submit) {
                          status = "Handover Deleted";
                          return;
                        } else if (item.ack_by_handover_emp) {
                          status = `${item.ack_by_handover_emp}ed`;
                        } else {
                          status = "Pending ...";
                        }

                        const statusColor =
                          {
                            accepted: "rgb(var(--color-tone-green))",
                            rejected: "rgb(var(--color-tone-red))",
                            pending: "rgb(var(--color-tone-yellow))",
                            "not submitted": "rgb(var(--color-muted))",
                          }[status.toLowerCase()] || "rgb(var(--color-muted))";

                        return (
                          <TableRow key={index}>
                            <TableCell>
                              {item.project?.title || "N/A"}
                            </TableCell>
                            <TableCell>
                              {item.noticeEmployee?.first_name}{" "}
                              {item.noticeEmployee?.last_name}
                            </TableCell>
                            <TableCell>
                              {item.handoverEmployee?.first_name}{" "}
                              {item.handoverEmployee?.last_name}
                            </TableCell>
                            <TableCell>
                              <IconButton
                                onClick={(e) =>
                                  handleUpdateHandover(e, item, "Edit")
                                }
                                aria-label="View Notes"
                              >
                                <NotesIcon />
                              </IconButton>
                            </TableCell>
                            <TableCell sx={{ width: 120, textAlign: "center" }}>
                              <Chip
                                label={
                                  status.charAt(0).toUpperCase() +
                                  status.slice(1)
                                } // Capitalizes first letter
                                size="small"
                                sx={{
                                  backgroundColor: statusColor,
                                  color: "rgb(var(--color-surface))",
                                  width: "100%",
                                  justifyContent: "center",
                                }}
                              />
                            </TableCell>

                            <TableCell sx={{ color: statusColor }}>
                              <RowActions
                                name={item.project?.title}
                                actions={[
                                  {
                                    label: "Delete",
                                    icon: <DeleteIcon fontSize="small" />,
                                    onClick: () => handleDeleteNotes(null, item, "deleteNote"),
                                    danger: true,
                                  },
                                ]}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </Box>
          {openNotes && (
            <ProjectNotes
              status={status}
              readOnly={readOnlyNotes}
              openStatus={openNotes}
              noticeEmpNotes={kType}
              noticeData={noticeData}
              browseFile={true}
              handleActionCall={()=>handleActionCall()}
              // usersId={usersId}
              handleOpenStatus={() =>
                setOpenNotes({
                  open: false,
                  id: null,
                  notes: null,
                  item: null,
                  title: null,
                })
              }                           
              handleCloseAction={() =>
                handleCloseNotes()
              }
              setIsreadOnly={(e) => setReadOnlyNotes((prev) => !prev)}
            />
          )}
        </>
      )}
      <ConfirmDeleteDialog
        openStatus={showConfirmDialog}
        confirmAction={(status) => confirmAction(status)}
        confirmText={"Are you sure you want to delete this note?"}
      />
    
    </Box>
  );
};

export default NoticePeriodHandover;
