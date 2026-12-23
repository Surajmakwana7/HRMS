import * as React from "react";
import { AI_deleteWork, AI_getWorkList } from "APIs/work";
import { useInstance } from "easy-redux-http-call";
import { useLayoutEffect } from "react";
import { Button } from "@mui/material";
import { useParams } from "react-router-dom";
import { AI_getUserData } from "APIs/user";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import CommonTable from "components/common-component/Table";
import { makeStyles } from "@mui/styles";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const WorkAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Work/WorkAddandEditPopup"))
);
const useStyle = makeStyles((theme) => ({
  hrDeleteBtn:{
    textAlign: "right", 
    padding: "10px"
  }
}))
export default function Work() {
  const classes = useStyle();
  const { employeeid } = useParams();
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
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;

  // for save page name on redux
  useStorePageName({ data: "Previous Experience" });

  /** delete confirmation message*/
  const confirmDeleteWorkAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteWork.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteWork.call({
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

  /** work data from api*/
  const workReduxState = useInstance(AI_getWorkList);

  // for select checkbox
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
      const newSelected = workReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };

  /**delete work*/
  const deleteWorkAction = (id) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  /** edit work*/
  const editWorkAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  /** add work*/
  const addWorkAction = () => {
    setEditRecordData({
      ...editRecordData,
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
  };

  // for get data from api
  useLayoutEffect(() => {
    if (!employeeid && !getUserData?.data?.user?.employee_id) return;
    AI_getWorkList.call({
      urlParams: {
        id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
      },
      params: {
        order_by: ordering.sort_by,
        sort_by: ordering.order_by,
        page: page,
        limit: rowsPerPage,
      },
    });
  }, [getUserData, ordering.order_by, ordering.sort_by, page, rowsPerPage]);

  /** table title*/
  const headCells = [
    {
      id: "job_title",
      label: "Designation",
    },
    {
      id: "company_name",
      label: "Company Name",
    },
    {
      id: "from_date",
      label: "From Date",
      type: "date",
    },
    {
      id: "to_date",
      label: "To Date",
      type: "date",
    },
    {
      id: "achievements",
      label: "Achievements",
    },
  ];
  return (
    <div>
      <div className={classes.hrDeleteBtn} >
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteWorkAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addWorkAction}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        rows={workReduxState?.data?.rows}
        handleEdit={editWorkAction}
        handleDelete={deleteWorkAction}
        loading={workReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={workReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteWorkAction}
        confirmText={"Are you sure you want to delete this work?"}
      />
      {editRecordData.popupStatus && (
        <WorkAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
    </div>
  );
}
