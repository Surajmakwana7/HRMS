import * as React from "react";
import RowActions from "components/common-component/RowActions";
import Typography from "@mui/material/Typography";
import { Grid } from "@mui/material/index";
import { makeStyles } from "@mui/styles";
import {
  Button,
  Table,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  TableContainer,
  Collapse,
  Box,
  Paper,
  TablePagination,
  Checkbox,
  TableSortLabel,
  Avatar,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import Loadable from "components/Loadable";
import NotesIcon from "@mui/icons-material/Notes";
import ProjectNotes from "pages/Project/ProjectNotes";
import { AI_getUserData } from "APIs/user";
import { useInstance } from "easy-redux-http-call";
import ViewKanbanOutlinedIcon from "@mui/icons-material/ViewKanbanOutlined";
import { useNavigate } from "react-router-dom";
import StatusPill from "pages/KnowledgeTransfer/StatusPill";
const PROJECT_STATUS_COLORS = {
  Completed: "success",
  "In Progress": "info",
  Live: "success",
};

const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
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
  hrProfile: {
    width: 32,
    height: 32,
  },
  active: {
    backgroundColor: "rgb(var(--color-tone-blue))",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  inActive: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  addEmployeeButton: {
    marginTop: "3px",
    marginRight: "10px",
    "& > button": {
      borderRadius: "25px",
      color: "rgb(var(--color-on-primary))",
      backgroundColor: "rgb(var(--color-primary-strong))",
      border: "1px solid rgb(var(--color-text))",
      "&:hover": {
        color: "rgb(var(--color-primary))",
      },
    },
    "& > button > span > svg": {
      fill: "rgb(var(--color-on-primary))",
      height: "20px",
      width: "25px",
    },
    "& > button:hover > span > svg": {
      fill: "rgb(var(--color-primary))",
    },
  },
  accordianInnertabelCell: {
    "&>div": {
      height: "auto !important",
    },
  },
}));

export default function CommonAccordion({
  projectDetails,
  handleEdit,
  handleDelete,
  handleAddEmployee,
  handleUpdateEmployee,
  handleDeleteEmployee,
  loading,
  handleCheckboxClick,
  handleSelectAllClick,
  checkedIds,
  setOrdering,
  page,
  setPage,
  rowsPerPage,
  setRowsPerPage,
  count,
  isAddProject = false,
  user,
}) {
  const classes = useStyle();
  const [expanded, setExpanded] = React.useState(null);
  const [order, setOrder] = React.useState("desc");
  const [orderBy, setOrderBy] = React.useState("createdAt");
  const getUserData = useInstance(AI_getUserData);
  const navigate = useNavigate();
  const canManage = (project) =>
    project?.employee_id === user?.employee_id ||
    user?.is_admin ||
    user?.is_admin_role ||
    user?.is_super_role;
  const openTasks = (project) => {
    localStorage.setItem("projectId", project.id);
    navigate(`/projects/${project.id}/detail`);
  };
  const handleOrdering = (e, data) => {
    const isAsc = orderBy === data && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(data);
  };

  const [openNotes, setOpenNotes] = React.useState({
    open: false,
    id: null,
    notes: null,
  });

  // Set data for ordering field
  React.useEffect(() => {
    setOrdering({
      sort_by: order,
      order_by: orderBy,
    });
  }, [order, orderBy]);

  const handleChange = (e, id) => {
    setExpanded(id === expanded ? false : id);
  };

  React.useEffect(() => {
    if (isAddProject) {
      setExpanded(false);
    }
  }, [isAddProject]);

  // for pagination
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  // for changing page size
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  const headCell = [
    {
      id: "title",
      label: "Project Name",
    },
    {
      id: "status",
      label: "Status",
    },
    {
      id: "created_by",
      label: "Created By",
    },
    // {
    //   id: "created_by",
    //   label: "Developers",
    //   isSortable: false,
    // },
    // {
    //   id: "length",
    //   label: "No. of Developers",
    //   isSortable: false
    // },
  ];
  if (getUserData?.data?.user?.is_admin) {
    headCell.push(
      {
        id: "developers",
        label: "Developers",
        isSortable: false,
      },
      {
        id: "length",
        label: "No. of Developers",
        isSortable: false,
      }
    );
  }

  return (
    <Box sx={{ width: "100%" }}>
      <Paper sx={{ width: "100%", mb: 2 }}>
        {/* Orange BG */}
        <TableContainer sx={{ width: "100%", mb: 2 }}>
          <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  {getUserData?.data?.user?.is_admin && (
                    <Checkbox
                      color="primary"
                      checked={
                        checkedIds?.length !== 0 &&
                        projectDetails?.length === checkedIds?.length
                      }
                      onChange={(event) => handleSelectAllClick(event)}
                    />
                  )}
                </TableCell>
                {headCell.map((headCell) => (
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
                <TableCell sx={{ textAlign: "right", paddingRight: "50px" }}>
                  {/* Action */}
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <Grid>
                  <Typography variant="h6" className={classes.loading}>
                    Fetching data...
                  </Typography>
                </Grid>
              ) : (
                projectDetails?.map((project) => (
                  <React.Fragment key={project.id}>
                    <TableRow hover>
                      <TableCell>
                        <Checkbox
                          // hover
                          onClick={() => handleCheckboxClick(project.id)}
                          color="primary"
                          checked={checkedIds?.includes(project?.id)}
                          disabled={
                            !getUserData?.data?.user?.is_super_role &&
                            getUserData?.data?.user?.employee_id !==
                              project.employee_id &&
                            !getUserData?.data?.user?.is_admin
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Grid style={{ display: "flex" }}>
                          <Avatar
                            alt="profile user"
                            src={project.logo_url}
                            className={classes.hrProfile}
                          />
                          <span
                            style={{ marginLeft: "10px", marginTop: "5px" }}
                          >
                            {project.title}
                          </span>
                        </Grid>
                      </TableCell>
                      <TableCell>
                        <StatusPill
                          label={project.status}
                          color={PROJECT_STATUS_COLORS[project.status]}
                        />
                      </TableCell>
                      <TableCell>{project.created_by}</TableCell>
                      {getUserData?.data?.user?.is_admin && (
                        <>
                          <TableCell
                            sx={{
                              maxWidth: "200px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {project.projectemployees.length > 0
                              ? project.projectemployees
                                  .map(
                                    (emp) =>
                                      `${emp.employee.first_name} ${emp.employee.last_name}`
                                  )
                                  .join(", ")
                              : "-"}
                          </TableCell>
                          <TableCell>
                            {project.projectemployees.length}
                          </TableCell>
                        </>
                      )}
                      <TableCell sx={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <RowActions
                          name={project.title}
                          actions={[
                            canManage(project) && {
                              label: "Tasks",
                              icon: <ViewKanbanOutlinedIcon fontSize="small" />,
                              onClick: () => openTasks(project),
                            },
                            canManage(project) && {
                              label: "Edit",
                              icon: <EditIcon height={20} width={20} />,
                              onClick: () => handleEdit(project),
                            },
                            canManage(project) && {
                              label: "Delete",
                              icon: <DeleteIcon height={20} width={20} />,
                              onClick: () => handleDelete(project.id),
                              danger: true,
                            },
                            {
                              label: expanded === project.id ? "Show Less" : "Show More",
                              icon:
                                expanded === project.id ? (
                                  <KeyboardArrowUpIcon fontSize="small" />
                                ) : (
                                  <KeyboardArrowDownIcon fontSize="small" />
                                ),
                              onClick: () => handleChange(null, project.id),
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        style={{ paddingBottom: 0, paddingTop: 0 }}
                        colSpan={7}
                      >
                        <Collapse
                          className={classes.accordianInnertabelCell}
                          in={expanded === project?.id}
                          timeout="auto"
                          unmountOnExit
                        >
                          <Box
                            sx={{ margin: 1 }}
                            className={classes.accordianPaper}
                          >
                            <Grid sx={{ display: "flex" }}>
                              <Typography
                                className={classes.typographyDisplayInfo}
                              >
                                Owner :{" "}
                              </Typography>
                              <Typography>{project.owner}</Typography>
                            </Grid>
                            <Grid sx={{ display: "flex", margin: "10px 0px " }}>
                              <Typography
                                className={classes.typographyDisplayInfo}
                              >
                                Git Repository :{" "}
                              </Typography>
                              <Typography>
                                {project.git_repo ? project.git_repo : "NA"}
                              </Typography>
                            </Grid>
                            <Grid sx={{ display: "flex", margin: "10px 0px " }}>
                              <Typography
                                className={classes.typographyDisplayInfo}
                              >
                                Description:
                              </Typography>
                              <Typography>{project.description}</Typography>
                            </Grid>
                            {(project.employee_id === user.employee_id ||
                              user.is_admin ||
                              user.is_admin_role) && (
                              <Grid sx={{ textAlign: "right" }}>
                                <div className={classes.addEmployeeButton}>
                                  <Button
                                    variant="outlined"
                                    startIcon={<PersonAddIcon />}
                                    onClick={() =>
                                      handleAddEmployee(project.id)
                                    }
                                  >
                                    Add Employee
                                  </Button>
                                </div>
                              </Grid>
                            )}
                            <TableContainer>
                              <Table className={classes.childTable}>
                                <TableHead sx={{ backgroundColor: "rgb(var(--color-page))" }}>
                                  <TableRow>
                                    <TableCell>Employee Name</TableCell>
                                    <TableCell>Role</TableCell>
                                    <TableCell>Notes</TableCell>
                                    {(project.employee_id ===
                                      user.employee_id ||
                                      user.is_admin) && (
                                      <TableCell
                                        sx={{
                                          textAlign: "right",
                                          paddingRight: "30px !important",
                                        }}
                                      >
                                        Action
                                      </TableCell>
                                    )}
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {project.projectemployees?.map((employee) => (
                                    <TableRow
                                      key={employee.id}
                                      sx={{ border: "1px solid rgb(var(--color-border))" }}
                                    >
                                      <TableCell>
                                        {employee?.employee?.first_name}{" "}
                                        {employee?.employee?.last_name}
                                        <span
                                          className={
                                            employee?.is_working &&
                                            classes.active
                                          }
                                        ></span>
                                      </TableCell>

                                      <TableCell>
                                        {
                                          employee?.employee?.user?.role
                                            ?.role_name
                                        }
                                      </TableCell>
                                      <TableCell>
                                        {employee?.notes
                                          ? employee?.notes
                                          : "-"}
                                      </TableCell>
                                      {(project.employee_id ===
                                        user.employee_id ||
                                        user.is_admin) && (
                                        <TableCell
                                          sx={{
                                            textAlign: "right",
                                            paddingRight: "26px",
                                          }}
                                        >
                                          <RowActions
                                            name={employee?.employee?.first_name}
                                            actions={[
                                              {
                                                label: "Notes",
                                                icon: <NotesIcon fontSize="small" />,
                                                onClick: () =>
                                                  setOpenNotes({
                                                    open: true,
                                                    id: employee.id,
                                                    notes: employee?.employee_notes,
                                                  }),
                                              },
                                              {
                                                label: "Edit",
                                                icon: <EditIcon height={20} width={20} />,
                                                onClick: () => handleUpdateEmployee(employee),
                                              },
                                              {
                                                label: "Delete",
                                                icon: <DeleteIcon height={20} width={20} />,
                                                onClick: () => handleDeleteEmployee(employee.id),
                                                danger: true,
                                              },
                                            ]}
                                          />
                                          {openNotes && (
                                            <ProjectNotes
                                              readOnly={true}
                                              openStatus={openNotes}
                                              handleCloseAction={() =>
                                                setOpenNotes({
                                                  open: false,
                                                  id: null,
                                                  notes: null,
                                                })
                                              }
                                            />
                                          )}

                                        </TableCell>
                                      )}
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                              {project?.projectemployees?.length === 0 && (
                                <NoDataFound />
                              )}
                            </TableContainer>
                          </Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                ))
              )}
            </TableBody>
          </Table>
          {!loading && projectDetails?.length === 0 && <NoDataFound />}
        </TableContainer>
        <TablePagination
          sx={{ marginTop: loading ? 5 : 0 }}
          rowsPerPageOptions={[10, 20, 50, 100]}
          component="div"
          count={count === undefined ? 0 : count}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </Paper>
    </Box>
  );
}
