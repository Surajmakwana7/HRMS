import * as React from "react";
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
  IconButton,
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
import CommonToolTip from "components/common-component/Tooltip";
import Loadable from "components/Loadable";
import NotesIcon from "@mui/icons-material/Notes";
import ProjectNotes from "pages/Project/ProjectNotes";
import { AI_getUserData } from "APIs/user";
import { useInstance } from "easy-redux-http-call";
import ViewKanbanOutlinedIcon from "@mui/icons-material/ViewKanbanOutlined";
import { useNavigate } from "react-router-dom";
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
    backgroundColor: "blue",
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
      color: "white",
      backgroundColor: "#2F4858",
      border: "1px solid #2F4858",
      "&:hover": {
        color: "rgb(var(--color-primary))",
      },
    },
    "& > button > span > svg": {
      fill: "white",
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
                    <TableRow>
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
                      <TableCell>{project.status}</TableCell>
                      <TableCell>{project.created_by}</TableCell>
                      {getUserData?.data?.user?.is_admin && (
                        <>
                          <TableCell
                            sx={{
                              fontSize: "clamp(3px, 1vw, 12.5px)",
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
                      <TableCell sx={{ textAlign: "right" }}>
                        {(project.employee_id === user.employee_id ||
                          user.is_admin ||
                          user.is_admin_role || user.is_super_role) && (
                          <>
                            <CommonToolTip title="Tasks">
                              <IconButton
                                onClick={() => {
                                  localStorage.setItem(
                                    "projectId",
                                    project?.id
                                  );
                                  navigate(`/projects/${project?.id}/detail`);
                                }}
                                variant="outlined"
                              >
                                <ViewKanbanOutlinedIcon
                                  width={20}
                                  height={20}
                                />
                              </IconButton>
                            </CommonToolTip>
                            <CommonToolTip title="Edit">
                              <IconButton
                                onClick={() => handleEdit(project)}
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
                                onClick={() => handleDelete(project.id)}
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
                        <CommonToolTip
                          title={
                            expanded === project.id ? "Show Less" : "Show More"
                          }
                        >
                          <IconButton
                            onClick={(e) => handleChange(e, project.id)}
                          >
                            {expanded === project.id ? (
                              <KeyboardArrowUpIcon />
                            ) : (
                              <KeyboardArrowDownIcon />
                            )}
                          </IconButton>
                        </CommonToolTip>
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
                                          {/* Insert the Notes Icon here */}
                                          <IconButton>
                                            <CommonToolTip title="Notes">
                                              <IconButton
                                                onClick={() =>
                                                  setOpenNotes({
                                                    open: true,
                                                    id: employee.id,
                                                    notes:
                                                      employee?.employee_notes,
                                                  })
                                                }
                                                variant="outlined"
                                              >
                                                <NotesIcon
                                                  width={20}
                                                  height={20}
                                                />
                                              </IconButton>
                                            </CommonToolTip>
                                          </IconButton>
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

                                          <CommonToolTip title="Edit">
                                            <IconButton
                                              onClick={() =>
                                                handleUpdateEmployee(employee)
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
                                              color="error"
                                              onClick={() =>
                                                handleDeleteEmployee(
                                                  employee.id
                                                )
                                              }
                                            >
                                              <DeleteIcon
                                                height={18}
                                                width={18}
                                                htmlcolor="red"
                                              />
                                            </IconButton>
                                          </CommonToolTip>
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
