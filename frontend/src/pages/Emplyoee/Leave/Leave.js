import * as React from "react";
import {
  AI_deleteLeave,
  AI_deleteLeaveDate,
  AI_getLeaveList,
  AI_updateLeaveStatus,
} from "APIs/leave";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { useLayoutEffect } from "react";
import { Button } from "@mui/material";
import { useLocation, useParams } from "react-router-dom";
import { AI_getUserData } from "APIs/user";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import LeaveShowTable from "./LeaveShowTable";
import { makeStyles } from "@mui/styles";

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
  },
}));
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const LeaveAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Leave/LeaveAddandEditPopup"))
);
export default function Leave() {
  const classes = useStyle();
  const [deleteRecordData, setDeleteRecordData] = React.useState({
    deleteId: "",
    deletePopupStatus: false,
  });
  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "edit",
    popupStatus: false,
  });
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [leaveDays, setLeaveDays] = React.useState({
    fullDay: 0,
    halfDay: 0,
  });
  const updateLeaveDays = (newLeaveDays) => {
    setLeaveDays(newLeaveDays);
  };

  const [response, setResponse] = React.useState();
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });
  let { employeeid } = useParams();
  // New on every navigation, so arriving here again reloads the list.
  const { key: visit } = useLocation();
  //**  Leave data from api*/
  const leaveReduxState = useInstance(AI_getLeaveList);

  // for save page name on redux
  useStorePageName({ data: "Leave" });
  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;

  const confirmDeleteLeaveAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteLeave.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteLeave.call({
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
  const editLeaveAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  //** delete Leave*/
  const deleteLeaveAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  //** add Leave*/
  const addLeaveAction = () => {
    setEditRecordData({
      ...editRecordData,
      actionType: "add",
      popupStatus: true,
    });
  };

  //** close popup*/
  const handleCloseAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
  };

  useLayoutEffect(() => {
    AI_getLeaveList.call({
      urlParams: {
        id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
      },
      params: {
        order_by: ordering.sort_by,
        sort_by: ordering.order_by,
        page: page,
        limit: rowsPerPage,
      },
    });
  }, [
    getUserData,
    ordering.order_by,
    ordering.sort_by,
    page,
    rowsPerPage,
    employeeid,
    visit,
  ]);

  //** table title*/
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
      id: "reason",
      label: "Reason",
    },
    {
      id: "leave_status",
      label: "Leave Status",
    },
  ];

  const [leaveData, setLeaveData] = React.useState(
    leaveReduxState?.data?.rows || []
  );
  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };
  // for select all checkbox
  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = leaveReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  const deleteHandle = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };
  React.useEffect(() => {
    if (leaveReduxState?.data?.rows) {
      const updatedData = leaveReduxState?.data?.rows?.map((data) => ({
        ...data,
        leave_status: data.leave_status
          ? data.leave_status.charAt(0).toUpperCase() +
            data.leave_status.slice(1)
          : "",
      }));
      setLeaveData(updatedData);
    }
  }, [leaveReduxState?.data?.rows]);

  useAIEventHandler(AI_deleteLeaveDate, {
    onSuccess: (val) => {
      if (val.data.is_last_leave) {
        AI_getLeaveList.call({
          urlParams: {
            id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
          },
          params: {
            order_by: ordering.sort_by,
            sort_by: ordering.order_by,
            page: page,
            limit: rowsPerPage,
          },
        });
      }
    },
  });
  return (
    <div>
      <div className={classes.hrDeleteBtn}>
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteLeaveAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addLeaveAction}
          >
            Add
          </Button>
        )}
      </div>
      <LeaveShowTable
        headCells={headCells}
        rows={leaveReduxState?.data?.rows}
        handleEdit={editLeaveAction}
        handleDelete={deleteLeaveAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={leaveReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={leaveReduxState?.data?.count}
        setOrdering={setOrdering}
        confirmDeleteLeaveAction={confirmDeleteLeaveAction}
        deleteHandle={deleteHandle}
        deleteRecordData={deleteRecordData}
        setDeleteRecordData={setDeleteRecordData}
        leaveDays={leaveDays}
        isAdmin={getUserData?.data?.user?.is_admin}
        updateLeaveDays={updateLeaveDays}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteLeaveAction}
        confirmText={"Are you sure you want to delete this Leave?"}
      />
      {editRecordData.popupStatus && (
        <LeaveAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
          response={response}
          updateLeaveDays={updateLeaveDays}
          leaveData={leaveData}
        />
      )}
    </div>
  );
}
