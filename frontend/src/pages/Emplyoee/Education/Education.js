import * as React from "react";
import { AI_deleteEducation, AI_getEducationList } from "APIs/education";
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
const EducationAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Education/EducationAddandEditPopup"))
);
const useStyle = makeStyles((theme) => ({
  hrIconDelete:{
    textAlign: "right",
    padding: "10px" 
  }
}));
export default function Education() {
  const { employeeid } = useParams();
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
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;

  // for save page name on redux
  useStorePageName({ data: "Education" });

  /** delete confirmation message*/
  const confirmDeleteEducationAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteEducation.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteEducation.call({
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
  /** Education data from api*/
  const educationReduxState = useInstance(AI_getEducationList);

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
      const newSelected = educationReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  /** delete Education*/
  const deleteEducationAction = (id) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  /** edit Education*/
  const editEducationAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  /** add Education*/
  const addEducationAction = () => {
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

  // get data from api
  useLayoutEffect(() => {
    if (!employeeid && !getUserData?.data?.user?.employee_id) return;
    AI_getEducationList.call({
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
      id: "institution",
      label: "Institution",
    },
    {
      id: "start_year",
      label: "Start Year",
      type: "date",
    },
    {
      id: "end_year",
      label: "End Year",
      type: "date",
    },
    {
      id: "degree",
      label: "Degree",
    },
    {
      id: "achievements",
      label: "Achievements",
    },
  ];
  return (
    <div>
      <div className={classes.hrIconDelete}>
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteEducationAction}>
            Delete({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addEducationAction}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={educationReduxState?.data?.rows}
        handleEdit={editEducationAction}
        handleDelete={deleteEducationAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={educationReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={educationReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteEducationAction}
        confirmText={"Are you sure you want to delete this education?"}
      />
      {editRecordData.popupStatus && (
        <EducationAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
    </div>
  );
}
