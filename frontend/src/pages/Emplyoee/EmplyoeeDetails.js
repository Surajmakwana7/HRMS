import { ConfirmIcon } from "components/common-component/ConfirmLayout";
import * as React from "react";
import RowActions from "components/common-component/RowActions";
import PropTypes from "prop-types";
import { alpha } from "@mui/material/styles";
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Toolbar,
  Typography,
  Paper,
  IconButton,
  Tooltip,
  Button,
  CircularProgress,
  FormControlLabel,
  Checkbox,
} from "@mui/material";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AI_deleteEmployee, AI_getEmployeeList } from "APIs/employee";
import { useInstance } from "easy-redux-http-call";
import { makeStyles } from "@mui/styles";
import { AI_changeUserFlag, AI_deleted_user } from "APIs/user";
import { Grid, Switch, TableSortLabel } from "@mui/material";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import { ReactComponent as ReSendMailIcon } from "assets/images/icons/resendMail.svg";
import { useAIEventHandler } from "easy-redux-http-call";
import { debounce, set } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonToolTip from "components/common-component/Tooltip";
import { AI_forgotPassword } from "APIs/login";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import { useDispatch, useSelector } from "react-redux";
import { SET_PAGINATION } from "reducers/pageReducer";
import { AI_getRoleList } from "APIs/role";
import { AI_getDepartmentList } from "APIs/department";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import {
  Avatar,
  FormHelperText,
} from "../../../node_modules/@mui/material/index";
import CommonAutocomplete from "components/common-component/Autocomplete";
import moment from "moment";
import ConfirmEditDialog from "../../components/common-component/ConfirmEditDialog";
import { ReactComponent as ProbationIcon } from "../../assets/images/icons/agreement.svg";
import { AI_updateEmployee, AI_getEmployee } from "APIs/employee";
import ConfirmDeleteBoard from "pages/Project/ConfirmDeleteBoard";

const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
);

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
  },
  padding: {
    padding: "10px",
  },
  active: {
    backgroundColor: "rgb(var(--color-tone-green))",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  inActive: {
    backgroundColor: "rgb(var(--color-tone-red))",
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    marginLeft: "4px",
    display: "inline-block",
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "30px 0px",
  },
  hrAction: {
    textAlign: "center",
    [theme.breakpoints.up("md")]: {
      position: "sticky",
      right: 0,
      background: "rgb(var(--color-page))",
    },
  },
  hrAddBtn: {
    textAlign: "right",
    padding: "10px",
    "&>a": {
      textDecoration: "none",
    },
  },
  hrTableTitle: {
    minWidth: 750,
    "& .MuiTableCell-root": { paddingLeft: 8, paddingRight: 8 },
    "& .MuiTableCell-head": { whiteSpace: "normal" },
  },
  hrEmployee: {
    fontSize: "15px",
    whiteSpace: "nowrap",
  },
  hrTechnologies: {
    maxWidth: "220px",
    wordBreak: "break-word",
  },
  hrPrimaryTechnology: {
    maxWidth: "220px",
    wordBreak: "break-word",
  },
  hrLoadingPro: {
    width: "20px",
    height: "20px",
    display: "inline-flex",
  },
  hrActionbtn: {
    textAlign: "right",
    paddingRight: "0px",
    whiteSpace: "nowrap",
    [theme.breakpoints.up("md")]: {
      position: "sticky",
      right: 0,
      background: "inherit",
    },
  },
  hrPointer: {
    cursor: "pointer",
  },
  hrPage: {
    marginTop: 0,
  },
  titleLink: {
    cursor: "pointer",
  },
  projectSelectDropDown: {
    // maxWidth: "200px",
    paddingBottom: "10px",
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    [theme.breakpoints.down("sm")]: { width: "100%", "& > *": { flex: "1 1 100%" } },
  },
  filterMainContainer: {
    display: "flex",
    justifyContent: "space-between",
  },
  datePickerContainer: {
    display: "flex",
    gap: "5px",
    width: "100%",
    marginTop: "24px",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: -16,
    "& > h4": {
      marginBottom: 12,
    },
    "& > p": {
      width: 240,
      color: "rgb(var(--color-tone-red))",
    },
    [theme.breakpoints.down("md")]: {
      "&>div": {
        width: "100%",
      },
    },
  },
}));

const headCellsConst = [
  {
    id: "Sr No.",
    numeric: false,
    disablePadding: true,
    label: "Sr No.",
    isSortable: false,
  },
  {
    id: "first_name",
    numeric: false,
    disablePadding: true,
    label: "Name",
  },
  {
    id: "contact_number",
    numeric: true,
    disablePadding: false,
    label: "Contact Number",
  },
  {
    id: "email",
    numeric: true,
    disablePadding: false,
    label: "Email",
  },
  {
    id: "technology",
    disablePadding: false,
    label: "Technologies",
    isSortable: false,
  },
  {
    id: "primary_technology",
    disablePadding: false,
    label: "Primary Technology",
  },
  {
    id: "date_of_joining",
    numeric: true,
    disablePadding: false,
    label: "Joining Date",
  },
  {
    id:"employee_code",
    numeric: true,
    disablePadding: false,
    label: "Emp Code",
    isSortable: false,
  },
  {
    id:"easy_time_id",
    numeric: true,
    disablePadding: false,
    label: "Easy Id",
  }
];

function EnhancedTableHead({ onRequestSort, order, orderBy, headCells }) {
  const createSortHandler = (property) => (event) => {
    onRequestSort(event, property);
  };
  const classes = useStyle();
  return (
    <TableHead>
      <TableRow>
        {headCells.map((headCell) => (
          <TableCell
            key={headCell.id}
            align={headCell.numeric ? "left" : "left"}
            padding={headCell.disablePadding ? "none" : "normal"}
          >
            {headCell.isSortable === false ? (
              headCell.label
            ) : (
              <TableSortLabel
                active={orderBy === headCell.id}
                direction={orderBy === headCell.id ? order : "asc"}
                onClick={createSortHandler(headCell.id)}
              >
                {headCell.label}
              </TableSortLabel>
            )}
          </TableCell>
        ))}
        <TableCell className={classes.hrAction}>Action</TableCell>
      </TableRow>
    </TableHead>
  );
}

EnhancedTableHead.propTypes = {
  numSelected: PropTypes.number.isRequired,
  onRequestSort: PropTypes.func.isRequired,
  onSelectAllClick: PropTypes.func.isRequired,
  order: PropTypes.oneOf(["asc", "desc"]).isRequired,
  orderBy: PropTypes.string.isRequired,
  rowCount: PropTypes.number.isRequired,
};

function EnhancedTableToolbar(props) {
  const { numSelected } = props;

  return (
    <Toolbar
      sx={{
        pl: { sm: 2 },
        pr: { xs: 1, sm: 1 },
        ...(numSelected > 0 && {
          bgcolor: (theme) =>
            alpha(
              theme.palette.primary.main,
              theme.palette.action.activatedOpacity
            ),
        }),
      }}
    >
      {numSelected > 0 && (
        <Typography
          sx={{ flex: "1 1 100%" }}
          color="inherit"
          variant="subtitle1"
          component="div"
        >
          {numSelected} selected
        </Typography>
      )}

      {numSelected > 0 && (
        <Tooltip title="Delete">
          <IconButton>
            <ArchiveOutlinedIcon />
          </IconButton>
        </Tooltip>
      )}
    </Toolbar>
  );
}

EnhancedTableToolbar.propTypes = {
  numSelected: PropTypes.number.isRequired,
};

export default function EmployeeDetails(props) {
  const { tab } = props;
  const classes = useStyle();
  const navigate = useNavigate();
  const [order, setOrder] = React.useState("asc");
  const [orderBy, setOrderBy] = React.useState("employee_code");
  const [selected, setSelected] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const employeeReduxState = useInstance(AI_getEmployeeList);
  const deleteEmployeeReduxState = useInstance(AI_deleted_user);
  const changeStatusReduxState = useInstance(AI_changeUserFlag);
  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "add",
  });
  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
  });
  const [sendMailData, setSendMailData] = React.useState({
    email: null,
    status: false,
    name: null,
  });
  const [searchValue, setSearchValue] = React.useState("");
  const [filteredRows, setFilteredRows] = React.useState([]);
  const [changeStatusId, setChangeStatusId] = React.useState(null);
  const roleReduxState = useInstance(AI_getRoleList);
  const departmentReduxState = useInstance(AI_getDepartmentList);
  const [roleList, setRoleList] = React.useState([]);
  const [departmentList, setDepartmentList] = React.useState([]);
  const [location, setLocation] = React.useState([]);
  const [selectItem, setSelectedItem] = React.useState([]);
  // const [selectItem, setSelectedItem] = React.useState({
  //   role: null,
  //   department: null,
  // });
  const dispatch = useDispatch();
  const [selectedDate, setSelectedDate] = React.useState(null);
  const [dateError, setDateError] = React.useState(false);
  const [headCellsState, setheadCellsState] = React.useState(headCellsConst);
  const [openDailog, setOpenDailog] = React.useState(false);
  const [probation, setProbation] = React.useState();
  const [inProbation, setInProbation] = React.useState(null);

  useEffect(() => {
    if (tab == "delete") {
      setheadCellsState([
        ...headCellsConst,
        {
          id: "company_left_date",
          disablePadding: false,
          label: "Left Date",
        },
      ]);
      // set the archive list descending based on left date
      setOrder("desc");
      setOrderBy("company_left_date");
    } else {
      setheadCellsState(headCellsConst);
    }
  }, [tab]);

  const paginationData = useSelector((state) => state.pageReducer);
  const rows = [];

  // for save page name on redux
  useStorePageName({ data: "Employees" });

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === "asc";
    setOrder(isAsc ? "desc" : "asc");
    setOrderBy(property);
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = rows.map((n) => n.name);
      setSelected(newSelected);
      return;
    }
    setSelected([]);
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
    dispatch({
      type: SET_PAGINATION,
      payload: {
        page: newPage,
        limit: rowsPerPage,
      },
    });
  };

  const handleOpenConfirmDailog = () => {
    setOpenDailog(true);
  };
  const handleChangeRowsPerPage = (event) => {
    const value = event.target.value;
    if (value === 'All') {
      setRowsPerPage(1000,10); 
      dispatch({
        type: SET_PAGINATION,
        payload: {
          page: 'All',
          limit: 10000,
        },
      });
    } else {
      const numericValue = parseInt(value, 10); 
      setRowsPerPage(numericValue); 
      dispatch({
        type: SET_PAGINATION,
        payload: {
          page: 0,
          limit: numericValue, 
        },
      });
    }
    setPage(0);
  };

  const isSelected = (name) => selected.indexOf(name) !== -1;

  const debounceGetEmployeeList = React.useCallback(
    tab === "delete"
      ? debounce(
          (searchValue, orderBy, order, page, rowsPerPage) => {
            AI_deleted_user.call({
              params: {
                q: searchValue,
                order_by: orderBy,
                sort_by: order,
                page: page,
                limit: rowsPerPage,
              },
            });
          },
          [500]
        )
      : debounce(
          (searchValue, orderBy, order, page, rowsPerPage) => {
            AI_getEmployeeList.call({
              params: {
                q: searchValue,
                order_by: orderBy,
                sort_by: order,
                page: paginationData.page,
                limit: paginationData.limit,
              },
            });
          },
          [500]
        ),
    []
  );

  const getEmployeeList = () => {
    if (tab === "delete") {
      AI_deleted_user.call({
        params: {
          q: searchValue,
          order_by: orderBy,
          sort_by: order,
          page: page,
          limit: rowsPerPage,
        },
      });
    } else {
      AI_getEmployeeList.call({
        params: {
          q: searchValue,
          order_by: orderBy,
          sort_by: order,
          page: paginationData.page,
          limit: paginationData.limit,
          location: location?.length > 0 ? location[0]?.id : null,
          role: selectItem[0]?.role || null,
          // selectItem?.length > 0 && selectItem[0]?.role
          //   ? selectItem[0]?.role
          //   : null,
          department: selectItem[0]?.department || null,
          // selectItem.department !== "none" ? selectItem.department : null,
        },
      });
    }
  };

  React.useEffect(() => {
    if (searchValue !== "") {
      debounceGetEmployeeList(searchValue, orderBy, order, page, rowsPerPage);
    } else {
      getEmployeeList();
    }
  }, [searchValue, page, rowsPerPage, orderBy, order, location, selectItem]);

  useEffect(() => {
    if (employeeReduxState?.data?.rows && tab !== "delete") {
      const Employee = employeeReduxState?.data?.rows;
      setFilteredRows(Employee);
    } else {
      setFilteredRows(deleteEmployeeReduxState?.data?.rows);
    }
  }, [employeeReduxState, deleteEmployeeReduxState]);
  const handleSearch = (event) => {
    setSearchValue(event.target.value);
  };

  const emptyRows =
    page > 0 ? Math.max(0, (1 + page) * rowsPerPage - filteredRows.length) : 0;
  /** Edit employee */
  const editEmployeeAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  /** Add employee */
  const addEmployeeAction = () => {
    setEditRecordData({
      ...editRecordData,
      actionType: "add",
      popupStatus: true,
    });
  };

  /** Open confirm delete popup */
  const deleteEmployeeAction = (id, data) => {
    setDateError(false);
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
      type: "archive",
    });
    setSelectedDate(
      data?.company_left_date ? moment(data?.company_left_date) : null
    );
  };

  /** Employee delete action */
  const confirmDeleteEmployeeAction = (status) => {
    if (status === true) {
      if (!selectedDate) {
        setDateError(true);
        return;
      }
      if (deleteRecordData?.type == "active") {
        AI_changeUserFlag.call({
          urlParams: {
            id: deleteRecordData.deleteId,
          },
          params: {
            is_active: "1",
            company_left_date: selectedDate,
          },
        });
        setChangeStatusId(deleteRecordData.deleteId);
      } else {
        AI_deleteEmployee.call({
          urlParams: {
            id: deleteRecordData.deleteId,
          },
          params: {
            company_left_date: selectedDate,
          },
        });
      }
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
    } else {
      setDateError(false);
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
    }
  };

  const handleActive = (event, id, data) => {
    const newValue = event.target.checked;
    const findIndex = filteredRows.findIndex((row) => row.id === id);
    const temp = filteredRows[findIndex]?.user?.is_active;
    if (!newValue) {
      setDateError(false);
      setDeleteRecordData({
        deleteId: id,
        deletePopupStatus: true,
        type: "active",
      });
      setSelectedDate(
        data?.company_left_date ? moment(data?.company_left_date) : null
      );
    } else {
      AI_changeUserFlag.call({
        urlParams: {
          id: id,
        },
        params: {
          is_active: newValue ? "0" : "1",
        },
      });
      setChangeStatusId(id);
    }
  };

  const handleDelete = (event, id) => {
    const newValue = event.target.checked;
    const findIndex = filteredRows.findIndex((row) => row.id === id);
    const temp = filteredRows[findIndex].user?.is_active;
    AI_changeUserFlag.call({
      urlParams: {
        id: id,
      },
      params: {
        is_deleted: newValue ? "0" : "1",
      },
    });
    setChangeStatusId(id);
  };

  const handleInvitationMailAgain = (status) => {
    if (status) {
      AI_forgotPassword.call({
        params: {
          email: sendMailData.email,
          send_welcome_mail: true,
        },
      });
    }
    // Keep the name and email: the dialog still shows them while it fades out.
    setSendMailData((prev) => ({ ...prev, status: false }));
  };
  useAIEventHandler(AI_changeUserFlag, {
    onSuccess: () => {
      AI_deleted_user.call({
        params: {
          q: searchValue,
          order_by: orderBy,
          sort_by: order,
          page: page,
          limit: rowsPerPage,
        },
      });
      getEmployeeList();
      setChangeStatusId(null);
    },
  });

  useAIEventHandler(AI_deleteEmployee, {
    onSuccess: () => {
      getEmployeeList();
    },
  });

  useEffect(() => {
    AI_getRoleList.call({
      params: {
        q: "",
      },
    });
    AI_getDepartmentList.call({
      params: {
        q: "",
      },
    });
  }, []);

  useEffect(() => {
    if (
      roleReduxState?.data?.rows?.length > 0 &&
      departmentReduxState?.data?.rows?.length > 0
    ) {
      const roleList = (roleReduxState.data.rows || []).map((role) => ({
        id: role.id,
        label: role.role_name,
      }));

      const departmentList = (departmentReduxState.data.rows || []).map(
        (department) => ({
          id: department.id,
          label: department.department_name,
        })
      );

      setRoleList(roleList);
      setDepartmentList(departmentList);
    }
  }, [roleReduxState, departmentReduxState]);

  const company = [
    {
      id: "ahmedabad",
      label: "Ahmedabad",
    },
    {
      id: "rajkot",
      label: "Rajkot",
    },
    {
      id: "work_from_home",
      label: "Work From Home",
    },
  ];

  const handleProbation = (status) => {
    if (status === true) {
      if (probation) {
        setInProbation(true);
        AI_updateEmployee.call({
          urlParams: {
            id: probation.id,
          },
          params: {
            in_probation: inProbation ?? inProbation,
          },
        });
      }
    }
    setOpenDailog(false);
  };

  useAIEventHandler(AI_updateEmployee, {
    onSuccess: (data) => {
      getEmployeeList();
    },
  });

  return (
    <Box sx={{ width: "100%" }}>
      <div className={classes.filterMainContainer}>
        {tab !== "delete" && (
          <div className={classes.projectSelectDropDown}>
            <CommonAutocomplete
              id="location"
              style={{ minWidth: "250px" }}
              value={location?.label}
              options={company}
              inputPlaceholder="Select Location"
              getOptionLabel={(option) => company && option?.label}
              onChange={(event, newValue, reason) => {
                setLocation([newValue]);
                if (reason === "clear") {
                  setLocation([]);
                }
              }}
            />

            <CommonAutocomplete
              id="department"
              style={{ minWidth: "250px" }}
              value={selectItem[0]?.role}
              options={roleList}
              getOptionLabel={(option) => roleList && option?.label}
              onChange={(e, newValue, reason) => {
                // do not remove below code!
                // setSelectedItem([
                //   { ...selectItem, role: newValue ? newValue?.id : null },
                // ]);
                setSelectedItem((prevState) => [
                  {
                    ...prevState[0],
                    role: newValue ? newValue?.id : null,
                  },
                ]);
              }}
              inputPlaceholder="Select Role"
            />
            {/* <CommonDropDown
              selectedValue={selectItem.role}
              options={roleList}
              onChangeAction={(e) => {
                console.log("target", e.target.value);
                setSelectedItem({ ...selectItem, role: e.target.value });
              }}
              placeholder="Select Role"
              totalListCount={roleReduxState?.data?.count || 0}
              style={{ minWidth: "250px" }}
            /> */}
            <CommonAutocomplete
              id="department"
              style={{ minWidth: "250px" }}
              value={selectItem[0]?.department}
              options={departmentList}
              getOptionLabel={(option) => departmentList && option?.label}
              onChange={(e, newValue, reason) => {
                setSelectedItem((prevState) => [
                  {
                    ...prevState[0],
                    department: newValue ? newValue?.id : null,
                  },
                ]);
              }}
              inputPlaceholder="Select Department"
            />
            {/* <CommonDropDown
              selectedValue={selectItem.department}
              options={departmentList}
              onChangeAction={(e) =>
                setSelectedItem({
                  ...selectItem,
                  department: e.target.value,
                })
              }
              placeholder="Select Department"
              totalListCount={departmentReduxState?.data?.count || 0}
              style={{ minWidth: "250px" }}
            /> */}
            {/* <CommonDropDown
            selectedValue={location}
            options={company}
            onChangeAction={(e) => setLocation(e.target.value)}
            placeholder="Select "
            totalListCount={company.length}
            style={{ minWidth: "250px" }}
          /> */}
          </div>
        )}
      </div>
      <div className={classes.hrAddBtn}>
        <SearchTextField search={searchValue} handleSearch={handleSearch} />
        {tab == "current" && (
          <Link to="/emplyoee/add">
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => addEmployeeAction()}
            >
              Add
            </Button>
          </Link>
        )}
      </div>
      <Paper sx={{ width: "100%", mb: 2 }}>
        <TableContainer>
          <Table className={classes.hrTableTitle} aria-labelledby="tableTitle">
            <EnhancedTableHead
              headCells={headCellsState}
              numSelected={selected.length}
              order={order}
              orderBy={orderBy}
              onSelectAllClick={handleSelectAllClick}
              onRequestSort={handleRequestSort}
              rowCount={
                filteredRows?.length !== undefined ? filteredRows?.length : 0
              }
            />
            <TableBody>
              {(
                tab === "delete"
                  ? deleteEmployeeReduxState.loading
                  : employeeReduxState.loading
              ) ? (
                <Grid sx={{ minHeight: "50px" }}>
                  <Typography variant="h6" className={classes.loading}>
                    Fetching data...
                  </Typography>
                </Grid>
              ) : (
                filteredRows?.map((row, index) => {
                  const isItemSelected = isSelected(row.user_id);
                  const labelId = `enhanced-table-checkbox-${index}`;
                  return (
                    <TableRow
                      hover
                      role="checkbox"
                      aria-checked={isItemSelected}
                      tabIndex={-1}
                      key={row.id}
                      selected={isItemSelected}
                      sx={{
                        backgroundColor: row.in_probation
                          ? "color-mix(in srgb, rgb(var(--color-surface)) 92%, rgb(var(--color-tone-yellow)))"
                          : "background.paper",
                      }}
                    >
                      <TableCell
                        component="th"
                        id={labelId}
                        scope="row"
                        padding="none"
                        className={classes.hrEmployee}
                      >
                        <span
                          className={classes.titleLink}
                          style={{
                            marginLeft: "16px",
                          }}
                        >
                          {page * rowsPerPage + index + 1}
                        </span>
                      </TableCell>

                      <TableCell
                        component="th"
                        id={labelId}
                        scope="row"
                        padding="none"
                        className={classes.hrEmployee}
                      >
                        <span
                          className={classes.titleLink}
                          onClick={() => {
                            if (row?.user && row?.user?.id) {
                              editEmployeeAction(row);
                              navigate(`/employee/${row.id}/details`);
                            }
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            cursor: "pointer",
                          }}
                        >
                          {row?.image ? (
                            <img
                              src={row?.image || "defaultImagePath.jpg"}
                              alt="Employee"
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: "50%",
                                marginRight: 8,
                              }}
                            />
                          ) : (
                            <Avatar
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: "50%",
                                marginRight: 8,
                              }}
                            />
                          )}
                          <span>
                            {row.first_name} {row.last_name}
                          </span>
                          <CommonToolTip
                            title={
                              row?.user?.is_active == 0 ? "Active" : "In Active"
                            }
                          >
                            <span
                              className={
                                row?.user?.is_active == 0
                                  ? classes.active
                                  : classes.inActive
                              }
                            ></span>
                          </CommonToolTip>
                        </span>
                      </TableCell>
                      <TableCell className={classes.hrEmployee} align="left">
                        {row.contact_number || "-"}
                      </TableCell>
                      <TableCell className={classes.hrEmployee} align="left">
                        {row.email}
                      </TableCell>
                      <TableCell
                        className={classes.hrTechnologies}
                        align="left"
                      >
                        {row.technologies
                          ? row.technologies
                              .split(",")
                              .map((tech) => tech.split("-")[0])
                              .join(", ")
                          : "-"}
                      </TableCell>
                      <TableCell
                        className={classes.hrPrimaryTechnology}
                        align="left"
                      >
                        {row.primary_technology
                          ? row.primary_technology
                              .split(",")
                              .map((Ptc) => Ptc.split("-")[0])
                              .join(", ")
                          : "-"}
                      </TableCell>
                      <TableCell className={classes.hrEmployee} align="left">
                        {row.date_of_joining ? moment(row.date_of_joining).format("DD MMM yyyy") : "-"}
                      </TableCell>
                      <TableCell className={classes.hrEmployee} align="left">
                        {row.employee_code}
                      </TableCell>
                      <TableCell className={classes.hrEmployee} align="left">
                        {row.easy_time_id}
                      </TableCell>
                      {tab == "delete" && (
                        <TableCell className={classes.hrEmployee} align="left">
                          {moment(row.company_left_date).format("DD MMM yyyy")}
                        </TableCell>
                      )}
                      <TableCell className={classes.hrActionbtn}>
                        {tab === "current" && (
                          <>
                            <CommonToolTip title="Probation">
                              <FormControlLabel
                                style={{
                                  marginRight: "0px",
                                }}
                                control={
                                  <Checkbox
                                    name="in_probation"
                                    color="primary"
                                    checked={row?.in_probation}
                                    onChange={(e) => {
                                      handleOpenConfirmDailog();
                                      setProbation(row);
                                      setInProbation(e.target.checked);
                                    }}
                                  />
                                }
                              />
                            </CommonToolTip>

                            <CommonToolTip
                              title={
                                row?.user?.is_active === "0"
                                  ? "Active"
                                  : "In Active"
                              }
                            >
                              <Switch
                                key={row.id}
                                onChange={(event) =>
                                  handleActive(event, row.id, row)
                                }
                                checked={
                                  row?.user?.is_active === "0" ? true : false
                                }
                              />
                            </CommonToolTip>
                            {changeStatusReduxState.loading === true &&
                            row.id === changeStatusId ? (
                              <CircularProgress size={20} />
                            ) : (
                              <Box className={classes.hrLoadingPro}></Box>
                            )}
                            <RowActions
                              name={`${row.first_name} ${row.last_name}`}
                              actions={[
                                {
                                  label: "Edit",
                                  icon: <EditIcon height={20} width={20} />,
                                  onClick: () => {
                                    editEmployeeAction(row);
                                    navigate(`/employee/${row.id}/details`);
                                  },
                                },
                                {
                                  label: "Send Invitation Mail",
                                  icon: <ReSendMailIcon height={20} width={20} />,
                                  onClick: () =>
                                    setSendMailData({
                                      status: true,
                                      email: row.email,
                                      name: `${row.first_name} ${row.last_name}`,
                                    }),
                                },
                                {
                                  label: "Archive",
                                  icon: <ArchiveOutlinedIcon fontSize="small" />,
                                  onClick: () => deleteEmployeeAction(row.id, row),
                                  danger: true,
                                },
                              ]}
                            />
                          </>
                        )}
                        {tab === "delete" && (
                          <CommonToolTip title="Restore">
                            <Switch
                              onChange={(event) => handleDelete(event, row.id)}
                            />
                          </CommonToolTip>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
              {/* {emptyRows > 0 && (
                <TableRow>
                  <TableCell colSpan={6} />
                </TableRow>
              )} */}
            </TableBody>
          </Table>
          {(tab === "delete"
            ? !deleteEmployeeReduxState.loading
            : !employeeReduxState.loading) &&
            filteredRows?.length === 0 && <NoDataFound />}
        </TableContainer>
        <TablePagination
          className={classes.hrPage}
          rowsPerPageOptions={[10, 20, 50, 100 ,"All"]}
          component="div"
          count={
            (tab === "delete"
              ? deleteEmployeeReduxState?.data?.count
              : employeeReduxState?.data?.count) || 0
          }
          rowsPerPage={rowsPerPage === 10000 ? 'All' : rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </Paper>
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        icon={
          <ConfirmIcon icon={ArchiveOutlinedIcon} tone="red" />
        }
        confirmAction={confirmDeleteEmployeeAction}
        contentJSX={
          <Grid
            className={classes.datePickerContainer}
            onClick={() => setDateError(false)}
          >
            <Typography variant="h4">
              {deleteRecordData?.type == "active" ? "Inactive" : "Archive"}{" "}
              Employee
            </Typography>
            <Typography variant="h6">
              Please provide the date when the employee{" "}
              {deleteRecordData?.type == "active" ? "Inactive" : "left"}
            </Typography>
            <LocalizationProvider dateAdapter={AdapterMoment}>
              <DemoContainer components={["DatePicker", "DatePicker"]}>
                <DatePicker
                  className={classes.datePickerStyle}
                  value={selectedDate}
                  onChange={setSelectedDate}
                  openTo="day"
                  views={["day", "month", "year"]}
                  format="DD/MM/YYYY"
                />
              </DemoContainer>
            </LocalizationProvider>
            {dateError && <FormHelperText>Please selete date</FormHelperText>}
          </Grid>
        }
        confirmText={``}
        btnLable={deleteRecordData?.type == "active" ? "Inactive" : "Archive"}
      />
      <ConfirmDeleteBoard
        openStatus={sendMailData.status}
        confirmAction={handleInvitationMailAgain}
        icon={null}
        contentJSX={
          <div className="flex flex-col items-center gap-1 text-center">
            <span className="mb-3 grid h-16 w-16 place-items-center rounded-full bg-primary-soft text-link">
              <MailOutlineIcon fontSize="large" />
            </span>
            <Typography variant="h4">Send invitation mail?</Typography>
            <Typography className="mt-2">{sendMailData.name}</Typography>
            <Typography className="break-all text-muted">{sendMailData.email}</Typography>
          </div>
        }
        confirmText="The mail has a link to set a new password."
        btnLable="Send mail"
      />
      <ConfirmEditDialog
        openStatus={openDailog}
        confirmAction={handleProbation}
        confirmText={
          inProbation === true
            ? "Are you sure you want to proceed with placing this employee on probation?"
            : "Are you sure you want remove this employee from probation?"
        }
        btnLable="Submit"
        icon={
          <ProbationIcon
            style={{
              height: "120px",
              width: "120px",
            }}
          />
        }
      />
    </Box>
  );
}
