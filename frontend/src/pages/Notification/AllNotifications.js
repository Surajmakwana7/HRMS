import * as React from "react";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { useLayoutEffect } from "react";
import { Button } from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import { AI_deleteNotification, AI_delNotification, AI_getNotification } from "APIs/notification";
import { AI_getUserData } from "APIs/user";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import CommonTable from "components/common-component/Table";
import { makeStyles } from "@mui/styles";
import { AI_getProjectNames } from "APIs/project";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { AI_employeeWithName } from "APIs/employee";
import { useDispatch } from "react-redux"; 
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
  },
  hrActionRow: {
    textAlign: "left",
    paddingRight: "30px !important",
    position: "sticky",
    right: 0,
    background: "rgb(var(--color-surface))",
    zIndex: 1,
  },
}));

export default function Address() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const classes = useStyle();
  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
  });
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "CreatedAt",
  });

  const [openDialog, setOpenDialog] = React.useState({
    leave: false,
    type: "",
  });
  const [projectNames, setProjectNames] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  let { employeeid } = useParams();

  useStorePageName({ data: "All Notifications" });

  const notificationReduxState = useInstance(AI_getNotification);
  const projectNamesEmployee = useInstance(AI_getProjectNames);
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;

  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      if (notificationReduxState?.data?.all_notification?.rows) {
        const newSelected = notificationReduxState.data.all_notification.rows
          // .filter((n) => n.is_deleted !== '1')
          .map((n) => n.id);
        setCheckedIds(newSelected);
      } else {
        console.error('notificationReduxState?.data?.all_notification?.rows is undefined');
      }
    } else {
      setCheckedIds([]);
    }
  };

  const confirmDeleteNotificationAction = async (status) => {
    if (status === true) {
      let isDeleted = false;
      if (checkedIds.length > 0) {
        await AI_delNotification.call({
          params: {
            id: checkedIds,
          },
        });
        isDeleted = true;
      } else if (deleteRecordData.deleteId) {
        await AI_delNotification.call({
          params: {
            id: [deleteRecordData.deleteId],
          },
        });
        isDeleted = true;
      }

      // Fetch notifications again after deletion
      await AI_getNotification.call({
        urlParams: {
          id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
        },
        params: {

          page,
          limit: rowsPerPage,
        },
      });

      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
      setCheckedIds([]);
      
      if (isDeleted) {
        dispatch({
          type: SEND_NOTIFICATION,
          payload: {
            message: "Notification deleted successfully",
            variant: "success",
          },
        });
      }
    } else {
      setDeleteRecordData({
        deleteId: "",
        deletePopupStatus: false,
      });
    }
  };

  const handleRedirect = (id, type, data) => {
    if (type === "leave") {
      if (getUserData?.data?.user?.is_access_to_employee) {
        setOpenDialog({ leave: true, type: "leave" });
        localStorage.setItem("employee-view", "Leave / Extra-day");
        localStorage.setItem("activeMenuItem", "employee-details");
      } else {
        navigate("/leave");
      }
    }

    if (type === "completion") {
      navigate(`employee/${id}/details`);
      localStorage.setItem("activeMenuItem", "employee-details");
    }
    if (type === "first_login") {
      navigate("/emplyoee");
      localStorage.setItem("employee", "Active");
    }

    if (type === "leave_action") {
      navigate("/leave");
    }
    if (type === "interview") {
      return navigate("/interview");
    }

    if (type === "share_credential") {
      return navigate("/credential");
    }

    if (type === "task_comment") {
      const statement = data.notification;
      let name = "";
      const lastCommaIndex = statement.lastIndexOf(",");
      const lastFullStopIndex = statement.lastIndexOf(".");
      if (lastCommaIndex !== -1 && lastFullStopIndex !== -1) {
        const projectName = statement.substring(lastCommaIndex + 1, lastFullStopIndex);
        name = projectName;
      }
      const project = projectNames.find((proj) => proj?.title === name);
      return navigate(`/projects/${project?.project_id}/detail`);
    }

    if (type === "task_assignment") {
      const statement = data.notification;
      let name = "";
      const lastCommaIndex = statement.lastIndexOf(",");
      const lastFullStopIndex = statement.lastIndexOf(".");
      if (lastCommaIndex !== -1 && lastFullStopIndex !== -1) {
        const projectName = statement.substring(lastCommaIndex + 1, lastFullStopIndex);
        name = projectName;
      }
      const project = projectNames.find((proj) => proj?.title === name);
      return navigate(`/projects/${project?.project_id}/detail`);
    }

     if(type === "update_handover"){
       AI_getNotification.call()
       return navigate("/handover-dashboard")
     }
     if(type === "add_handover"){
       AI_getNotification.call()
       return navigate("/handover-dashboard") 
     }
     
  };

  const deleteNotificationAction = (id) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  useLayoutEffect(() => {
    AI_getNotification.call({
      urlParams: {
        id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
      },
      params: {
        order_by: ordering.sort_by,
        sort_by: ordering.order_by,
        page,
        limit: rowsPerPage,
      },
    });
  }, [getUserData?.data?.user?.employee_id,ordering.order_by, ordering.sort_by, page, rowsPerPage]);

  // React.useEffect(() => {
  //   if (getUserData?.data?.user?.employee_id && !getUserData?.data?.user?.is_admin) {
  //     AI_showProjectEmployeeList.call({
  //       urlParams: { id: getUserData?.data?.user?.employee_id },
  //     });
  //     AI_employeeWithName.call();
  //     AI_getProjectNames.call({
  //       params: { employee_id: getUserData?.data?.user?.employee_id },
  //     });
  //   } else {
  //     AI_showProjectEmployeeList.call({
  //       urlParams: { id: getUserData?.data?.user?.employee_id },
  //     });
  //     AI_employeeWithName.call();
  //     AI_getProjectNames.call({
  //       params: {
  //         is_admin: getUserData?.data?.user?.is_admin,
  //       },
  //     });
  //   }
  // }, [getUserData]);


  useAIEventHandler(AI_getProjectNames, {
    onSuccess: (data) => {
      setProjectNames(projectNamesEmployee.data)
    },
  });

  const headCells = [
    {
      id: "notification",
      label: "Notification",
    },
    {
      id: "createdAt",
      label: "Created At",
    },
  ];

  return (
    <div>
      <div className={classes.hrDeleteBtn}>
        {checkedIds.length > 0 ? (
          <Button variant="outlined" onClick={() => deleteNotificationAction(null)} disabled={false}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button variant="outlined" disabled={true}>
            Delete
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={ notificationReduxState?.data?.all_notification?.rows}
        handleDelete={deleteNotificationAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={notificationReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={ notificationReduxState?.data?.all_notification?.count}
        setOrdering={setOrdering}
        handleRedirect={handleRedirect}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteNotificationAction}
        confirmText={"Are you sure you want to delete this notification?"}
      />
    </div>
  );
}
