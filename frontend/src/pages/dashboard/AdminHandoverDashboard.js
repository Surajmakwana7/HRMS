import React, { useEffect, useState } from "react";
import { useInstance } from "easy-redux-http-call";
import { AI_getAllHandoverList } from "APIs/handoverEmployee";
import { AI_getAllUserList } from "APIs/user";
import { AI_getProjectList } from "APIs/project";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Chip,
  IconButton,
  Box,
  Autocomplete,
  TextField,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import CloseIcon from "@mui/icons-material/Close";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import NotesIcon from "@mui/icons-material/Notes";
import { makeStyles } from "@mui/styles";
import ProjectNotes from "pages/Project/ProjectNotes";

const useStyles = makeStyles(() => ({
  loader: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    backgroundColor: "rgb(var(--color-primary))",
    margin: "0 4px",
    display: "inline-block",
    animation: "bounce 1.2s infinite ease-in-out",
  },
  accordianInnertabelCell:{
    "&>div":{
      "&>div":{
        height: "auto !important",
      }
    }
  }
}));

const AdminHandoverDashboard = () => {
  const classes = useStyles();

  const getAllHandoverList = useInstance(AI_getAllHandoverList);
  const getAllProjects = useInstance(AI_getProjectList);
  const getAllUsers = useInstance(AI_getAllUserList);

  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
    const [readOnlyNotes, setReadOnlyNotes] = useState(false);
    const handleClearEmployee = () => setSelectedEmployee(null);
  const handleClearProject = () => setSelectedProject(null);
  const [allProjects, setAllProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [groupedData, setGroupedData] = useState({});
  const [openHandNotes, setOpenHandNotes] = useState({
    open: false,
    id: null,
    notes: null,
    title: null,
  });
  useEffect(() => {
    AI_getAllHandoverList.call({
      params: {
        emp_id: selectedEmployee ? selectedEmployee.id : null,
        project_id: selectedProject ? selectedProject.id : null,
      },
    });
  }, [selectedEmployee, selectedProject]);

  useEffect(() => {
    AI_getProjectList.call({ params: { q: "", page: 1000 } });
    AI_getAllUserList.call();
  }, []);
  useEffect(() => {
    if (getAllHandoverList?.error?.data?.rows) {
      const users = getAllHandoverList?.error?.data?.rows
        ?.filter((element) => element?.handoverEmployee !== null)
        ?.map((element) => ({
          id: element?.handoverEmployee?.id,
          name: `${
            element?.handoverEmployee?.first_name || "User Not Available!"
          } ${element?.handoverEmployee?.last_name || ""}`.trim(),
        }));
      const uniqueUsers = Array.from(
        new Map(users.map((item) => [item.name, item])).values()
      )
      setAllUsers(uniqueUsers);
    }

    if (getAllHandoverList?.error?.data?.rows) {
      const projects = getAllHandoverList?.error?.data?.rows.map((element) => ({
        id: element?.project?.id,
        name: element?.project?.title,
      }));
      const uniqueProjects = Array.from(
        new Map(projects.map((item) => [item.name, item])).values()
      )
      setAllProjects(uniqueProjects);
    }
  }, [getAllHandoverList]);

  useEffect(() => {
    if (getAllHandoverList?.error?.data?.rows?.length) {
      const grouped = getAllHandoverList?.error?.data?.rows?.reduce((acc, row) => {
        if(!row?.noticeEmployee?.notice_period_start_date && !row?.noticeEmployee?.notice_period_end_date ) return acc;
        const noticeEmployee =
          `${row?.noticeEmployee?.first_name} ${row?.noticeEmployee?.last_name}` ||
          "Unknown Employee";

        if (!acc[noticeEmployee]) {
          acc[noticeEmployee] = {};
        }

        const projectTitle = row.project?.title || "Unknown Project";

        if (!acc[noticeEmployee][projectTitle]) {
          acc[noticeEmployee][projectTitle] = [];
        }

        if (row.handoverEmployee) {
          acc[noticeEmployee][projectTitle].push(row);
        }

        return acc;
      }, {});

      // getAllHandoverList.error.data.rows.forEach((row) => {
      //   const noticeEmployee =
      //     `${row.noticeEmployee?.first_name} ${row.noticeEmployee?.last_name}` ||
      //     "Unknown Employee";

      //   const projectTitle = row.project?.title || "Unknown Project";

      //   if (!grouped[noticeEmployee][projectTitle]) {
      //     grouped[noticeEmployee][projectTitle] = [];
      //   }
      // });

      setGroupedData(grouped);
    }
  }, [getAllHandoverList]);

  const handleClear = (e) => {
    const field = e.currentTarget.dataset.field;
    if (field === "emp") setSelectedEmployee(null);
    if (field === "project") setSelectedProject(null);
  };

  return (
    <div>
      <Typography variant="h5" gutterBottom>
        🛡️ Admin Handover Dashboard
      </Typography>

      <Box display="flex" gap={2} mb={2}>
        {/* Employee Select */}
        <Autocomplete
        sx={{width:300}}
        options={allUsers}
        getOptionLabel={(option) => option.name}
        value={selectedEmployee}
        onChange={(event, newValue) => setSelectedEmployee(newValue)}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Handover Employee"
            variant="outlined"
            fullWidth
            sx={{
              "& .MuiInputLabel-root": {
                lineHeight:"1.8em"
              },
            }}
            InputProps={{
              ...params.InputProps,
              endAdornment: selectedEmployee ? (
                <IconButton onClick={handleClearEmployee} edge="end">
                  <CloseIcon />
                </IconButton>
              ) : null,
            }}
          />
        )}
      />

      {/* Project AutoComplete */}
      <Autocomplete
        sx={{ width: 300 }}
        options={allProjects}
        getOptionLabel={(option) => option.name}
        value={selectedProject}
        onChange={(event, newValue) => setSelectedProject(newValue)}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Project"
            variant="outlined"
            fullWidth
            sx={{
              "& .MuiInputLabel-root": {
                lineHeight:"1.8em"
              },
            }}
            InputProps={{
              ...params.InputProps,
              endAdornment: selectedProject ? (
                <IconButton onClick={handleClearProject} edge="end">
                  <CloseIcon />
                </IconButton>
              ) : null,
            }}
          />
        )}
      />
      </Box>
      <TableContainer component={Paper}>
        <Table>
          <TableHead sx={{ background: "rgb(var(--color-page))" }}>
            <TableRow>
              <TableCell>
                <strong>Notice Employee</strong>
              </TableCell>
              <TableCell>
                <strong>Details</strong>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {Object.keys(groupedData).length === 0 ? (
              <TableRow>
                <TableCell colSpan={2} align="center">
                  <ErrorOutlineIcon sx={{ fontSize: 40, color: "#FB8C00" }} />
                  <Typography
                    variant="subtitle1"
                    sx={{ color: "#FB8C00", fontWeight: 600 }}
                  >
                    Oops! No Record Found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              Object.entries(groupedData).map(([noticeEmployee, projects]) => (
                <TableRow key={noticeEmployee}>
                  <TableCell>{noticeEmployee}</TableCell>
                  <TableCell>
                    {Object.entries(projects).map(([projectName, rows]) => {
                      const totalUsers = rows.length;
                      const acceptedUsers = rows.filter(
                        (row) => row.ack_by_handover_emp === "Accept"
                      ).length;
                      const rejectedUsers = rows.filter(
                        (row) => row.ack_by_handover_emp === "Reject"
                      ).length;
                      const pendingUsers =
                        totalUsers - (acceptedUsers + rejectedUsers);
                      const acceptancePercentage =
                        totalUsers > 0
                          ? ((acceptedUsers / totalUsers) * 100).toFixed(2)
                          : 0;

                      return (
                        <Accordion className={classes.accordianInnertabelCell} key={projectName}>
                          <AccordionSummary className={classes.accordianInnertabelCell} expandIcon={<ExpandMoreIcon />}>
                            <Box
                              sx={{
                                display: "flex",
                                justifyContent: "space-between",
                                width: "100%",
                              }}
                            >
                              <Typography>
                                <strong>{projectName}</strong>
                              </Typography>
                              {totalUsers > 0 ? (
                                <Typography>
                                  Out of <strong>{totalUsers}</strong> users,{" "}
                                  <span style={{ color: "green" }}>
                                    {acceptedUsers} Accepted
                                  </span>
                                  ,{" "}
                                  <span style={{ color: "red" }}>
                                    {rejectedUsers} Rejected
                                  </span>{" "}
                                  and{" "}
                                  <span style={{ color: "rgb(var(--color-muted))" }}>
                                    {pendingUsers} Pending
                                  </span>
                                  . <br />
                                  Acceptance Percentage:{" "}
                                  <span
                                    style={{
                                      color: "blue",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    {acceptancePercentage}%
                                  </span>
                                </Typography>
                              ) : (
                                <Typography
                                  sx={{
                                    color: "rgb(var(--color-muted))",
                                    fontStyle: "italic",
                                  }}
                                >
                                  No handover assigned yet.
                                </Typography>
                              )}
                            </Box>
                          </AccordionSummary>

                          <AccordionDetails>
                            {rows.length > 0 ? (
                              rows.map((row, index) => (
                                <Box
                                  key={index}
                                  display="flex"
                                  flexDirection="row"
                                  alignItems="center"
                                  justifyContent="space-between"
                                  mb={1}
                                >
                                  <Typography>
                                    🔹{" "}
                                    <strong>
                                      {row.handoverEmployee?.first_name}{" "}
                                      {row.handoverEmployee?.last_name}
                                    </strong>{" "}
                                    {row.is_deleted === true && (
                                      <Chip label={`Deleted by ${row.noticeEmployee?.first_name} ${row.noticeEmployee?.last_name}`} color="error" size="small" sx={{ ml: 1 }} />
                                    )}
                                  </Typography>

                                  <Box
                                    display="flex"
                                    alignItems="center"
                                    style={{ width: "200px" }}
                                  >
                                    Note:
                                    <IconButton
                                      style={{ marginRight: "8px" }}
                                      onClick={() =>
                                        setOpenHandNotes({
                                          open: true,
                                          id: row.id,
                                          notes: row.notes,
                                          item: row,
                                          title: row?.project?.title,
                                        })
                                      }
                                      aria-label="View Notes"
                                    >
                                      <NotesIcon />
                                    </IconButton>
                                    Status:
                                    <Typography
                                      sx={{
                                        color:
                                          row.ack_by_handover_emp === "Accept"
                                            ? "green"
                                            : row.ack_by_handover_emp ===
                                              "Reject"
                                            ? "red"
                                            : "rgb(var(--color-muted))",
                                        fontWeight: 600,
                                        marginLeft: "8px",
                                      }}
                                    >
                                      {row.ack_by_handover_emp === "Accept"
                                        ? "Accepted"
                                        : row.ack_by_handover_emp === "Reject"
                                        ? "Rejected"
                                        : "Pending.."}
                                    </Typography>
                                  </Box>
                                </Box>
                              ))
                            ) : (
                              <Typography
                                sx={{ color: "rgb(var(--color-muted))", fontStyle: "italic" }}
                              >
                                No handover employees assigned for this project.
                              </Typography>
                            )}
                          </AccordionDetails>
                        </Accordion>
                      );
                    })}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {openHandNotes.open && (
        <ProjectNotes
        display={false}
          readOnly={true}
          browseFile={true}
          setIsreadOnly={(e) => setReadOnlyNotes((prev) => !prev)}
          openStatus={openHandNotes}
          handleCloseAction={() =>
            setOpenHandNotes({
              open: false,
              id: null,
              notes: null,
              title: null,
            })
          }
        />
      )}
    </div>
  );
};

export default AdminHandoverDashboard;
