import * as React from "react";
import { AI_deleteProject, AI_getProjectList } from "APIs/project";
import { useInstance } from "easy-redux-http-call";
import { Button } from "@mui/material";
import {
  AI_addProjectEmployee,
  AI_deleteProjectEmployee,
  AI_updateProjectEmployee,
} from "APIs/projectEmployee";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import CommonAccordion from "components/common-component/Accordion";
import SearchTextField from "components/common-component/SearchTextField";
import { makeStyles } from "@mui/styles";
import { AI_getUserData } from "APIs/user";
import CommonDropDown from "components/common-component/dropdown";
import { AI_getEmployeeList, AI_projectEmployeeList } from "APIs/employee";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { useAIEventHandler } from "../../../node_modules/easy-redux-http-call/dist/index";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const ProjectAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Project/ProjectAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
    // marginTop: "30px",
  },
  projectSelectDropDown: {
    paddingBottom: "10px",
    height: "auto",
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    "& > *": { flex: "0 0 200px" },
    [theme.breakpoints.down("sm")]: { width: "100%", "& > *": { flex: "1 1 100%" } },
  },
  filterMainContainer: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "flex-start",
    justifyContent: "space-between",
    [theme.breakpoints.down("sm")]: { "& > *": { flex: "1 1 100%" } },
  },
}));

export default function Project() {
  const classes = useStyle();
  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
    type: "",
  });
  const [editRecordData, setEditRecordData] = React.useState({
    type: "data",
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [search, setSearch] = React.useState("");
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });
  const [projectEmployeeList, setProjectEmployeeList] = React.useState([]);
  const [projectStatusFilter, setProjectSelectFilter] = React.useState(null);
  const [projectEmployee, setProjectEmployee] = React.useState({ label: "" });
  const isProjectAddOpen = React.useRef(false);

  const [devList, setDevList] = React.useState([]);
  const [devlopers, setDevelopers] = React.useState({ label: "" });
  // true once user data has loaded and the default "own projects" filter has been applied
  const [isDefaultFilterReady, setIsDefaultFilterReady] = React.useState(false);
  // for save page name on redux
  useStorePageName({ data: "All Projects" });

  /** delete confirmation message*/
  const confirmDeleteProjectAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteProject.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteProject.call({
          params: {
            id: [deleteRecordData.deleteId],
          },
        });
      }
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
      setCheckedIds([]);
    } else {
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
    }
  };
  // Members are nested inside each project row, so reload the rows.
  const reloadProjects = { onSuccess: () => getProjectList() };
  useAIEventHandler(AI_addProjectEmployee, reloadProjects);
  useAIEventHandler(AI_updateProjectEmployee, reloadProjects);
  useAIEventHandler(AI_deleteProjectEmployee, reloadProjects);
  const confirmDeleteEmployeeProject = (status) => {
    if (status === true) {
      AI_deleteProjectEmployee.call({
        params: {
          id: [deleteRecordData.deleteId],
        },
      });
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
        type: "",
      });
    } else {
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
        type: "",
      });
    }
  };
  /** project data from api*/
  const projectReduxState = useInstance(AI_getProjectList);
  const projectEmployeeListState = useInstance(AI_projectEmployeeList);
  const employeeState=useInstance(AI_getEmployeeList)

  // user data from store
  const userData = useInstance(AI_getUserData);

  /**delete project*/
  const deleteProjectAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };
  const deleteHandle = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
      type: "child",
    });
  };
  const editHandle = (object) => {
    const obj = {
      id: object.id,
      role: object.role,
      employee_id: object.employee_id,
      employee: `${object.employee.first_name} ${object.employee.last_name}`,
      notes: object.notes,
    };
    setEditRecordData({
      type: "employee",
      editRecord: obj,
      actionType: "edit",
      popupStatus: true,
    });
  };
  const addHandle = (id) => {
    AI_getEmployeeList.call({
      params: {
        project_id: id,
        project_emp_type:"exclude",
      }
    });
    setEditRecordData({
      editRecord: id,
      type: "employee",
      actionType: "add",
      popupStatus: true,
    });
  };

  /** edit project*/
  const editProjectAction = (object) => {
    const projectData = {
      ...object,
      status: Object.keys(Projectstatus).find(
        (key) => Projectstatus[key] === object.status
      ),
    };
    setEditRecordData({
      type: "data",
      editRecord: projectData,
      actionType: "edit",
      popupStatus: true,
    });
  };

  /** add project*/
  const addProjectAction = () => {
    setEditRecordData({
      ...editRecordData,
      type: "data",
      actionType: "add",
      popupStatus: true,
    });
  };

  /** close popup*/
  const handleCloseAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
    isProjectAddOpen.current = false;
  };

  /**api call */
  const debounceGetProjectList = React.useCallback(
    debounce(
      (search, ordering, page, rowsPerPage) => {
        AI_getProjectList.call({
          params: {
            q: search,
            order_by: ordering.sort_by,
            sort_by: ordering.order_by,
            page: page,
            limit: rowsPerPage,
          },
        });
      },
      [500]
    ),
    []
  );

const getProjectList = () => {
  const params = {
    q: search,
    order_by: ordering.sort_by,
    sort_by: ordering.order_by,
    page: page,
    limit: rowsPerPage,
  };

  if (projectEmployee?.id) {
    params.name = projectEmployee.id;
  }

  if (projectStatusFilter !== "none") {
    params.project_status = projectStatusFilter;
  }

  if (devlopers?.label) {
    params.employeeName = devlopers.label;
  }

  AI_getProjectList.call({ params });
};

  
  React.useEffect(() => {
    if (employeeState?.data?.rows) {
      const developersList = employeeState.data.rows.map(emp => ({
        id: emp.id,
        label: `${emp.first_name} ${emp.last_name}`
      }));
      setDevList(developersList);
    
    }
  }, [employeeState]);

  React.useEffect(() => {
    AI_projectEmployeeList.call();
    AI_getEmployeeList.call({
      params: {
        q: "",
      },
    });
  }, []);

  React.useEffect(() => {
    if (userData?.data?.user && !userData.data.user.is_admin) {
      setProjectEmployee({
        id: userData?.data?.user?.employee_id,
        label: `${userData?.data?.user?.employee?.first_name} ${userData?.data?.user?.employee?.last_name}`,
      });
    }
    if (userData?.data?.user) setIsDefaultFilterReady(true);
  }, [userData]);

  React.useEffect(() => {
    if (projectEmployeeListState?.data?.employee_list) {
      const employee_list = projectEmployeeListState?.data?.employee_list.map(
        (employee) => ({
          id: employee.id,
          label: `${employee.first_name} ${employee.last_name}`,
        })
      );
      setProjectEmployeeList(employee_list);
    }
  }, [projectEmployeeListState]);

  // On a hard refresh the user data loads after first render. The list call waits for the
  // default "own projects" filter, otherwise an unfiltered response can arrive last and
  // overwrite the filtered list.
  React.useEffect(() => {
    if (!isDefaultFilterReady) return;
    if (search !== "") {
      debounceGetProjectList(search, ordering, page, rowsPerPage);
    } else {
      getProjectList();
    }
    // getProjectList();
  }, [
    isDefaultFilterReady,
    projectEmployee,
    devlopers,
    projectStatusFilter,
    search,
    page,
    rowsPerPage,
    ordering.order_by,
    ordering.sort_by,
  ]);
  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };
  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = projectReduxState?.data?.project_list?.map(
        (n) => n.id
      );
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  const Projectstatus = {
    "in-progress": "In Progress",
    completed: "Completed",
    "completed & live": "Live",
  };

  const projectData = (projectReduxState?.data?.project_list || []).map(
    (project) => {
      return {
        ...project,
        status: Projectstatus[project.status],
      };
    }
  );

  const projectStatus = [
    { id: "in-progress", label: "In Progress" },
    { id: "completed", label: "Completed" },
    { id: "completed & live", label: "Live" },
  ];

  return (
    <div>
      <div className={classes.filterMainContainer}>
        <div className={classes.projectSelectDropDown}>
          <CommonDropDown
            selectedValue={projectStatusFilter}
            options={projectStatus}
            onChangeAction={(e) => setProjectSelectFilter(e.target.value)}
            placeholder="Select Project Status"
            totalListCount={projectStatus.length}
            style={{ minWidth: "180px" }}
          />

          <CommonAutocomplete
            value={projectEmployee}
            options={projectEmployeeList}
            onChange={(e, newVal) => {
              setProjectEmployee(newVal);
            }}
            getOptionLabel={(option) => option.label}
            style={{ minWidth: "180px" }}
            inputPlaceholder="Select Project Manager"
          />

          {userData?.data?.user?.is_admin == true&& (
            <CommonAutocomplete 
              value={devlopers}
              options={devList}
              onChange={(e, newVal) => {
                setDevelopers(newVal);
              }}
              getOptionLabel={(option) => option.label}
              style={{ minWidth: "180px" }}
              inputPlaceholder="Select Developer"
            />
          )}


          {/* <CommonDropDown
            selectedValue={projectEmployee}
            options={projectEmployeeList}
            onChangeAction={(e) => setProjectEmployee(e.target.value)}
            placeholder="Select project manager"
            totalListCount={projectStatus.length}
            style={{ minWidth: "250px" }}
          /> */}
        </div>
        <div className={classes.hrDeleteBtn}>
          <SearchTextField search={search} handleSearch={handleSearch} />
          {checkedIds.length ? (
            <Button variant="outlined" onClick={deleteProjectAction}>
              Delete ({checkedIds.length})
            </Button>
          ) : (
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={() => {
                addProjectAction();
                isProjectAddOpen.current = true;
              }}
            >
              Add
            </Button>
          )}
        </div>
      </div>
      <div>
        <CommonAccordion
          className={classes.pojectAccordian}
          projectDetails={projectData}
          handleEdit={editProjectAction}
          handleDelete={deleteProjectAction}
          handleAddEmployee={addHandle}
          handleUpdateEmployee={editHandle}
          handleDeleteEmployee={deleteHandle}
          loading={projectReduxState.loading}
          handleCheckboxClick={handleCheckboxClick}
          handleSelectAllClick={handleSelectAllClick}
          checkedIds={checkedIds}
          setOrdering={setOrdering}
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          count={projectReduxState?.data?.count}
          setRowsPerPage={setRowsPerPage}
          isAddProject={isProjectAddOpen.current}
          user={userData?.data?.user}
        />
      </div>
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteProjectAction}
        confirmText={"Are you sure you want to delete this project?"}
      />
      {deleteRecordData.type === "child" && (
        <ConfirmDeleteDialog
          openStatus={deleteRecordData.deletePopupStatus}
          confirmAction={confirmDeleteEmployeeProject}
          confirmText={
            "Are you sure you want to remove this employee from project ?"
          }
        />
      )}
      {editRecordData.popupStatus && (
        <ProjectAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
          type={editRecordData.type}
        />
      )}
    </div>
  );
}
