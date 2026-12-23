import * as React from "react";
import { useInstance } from "easy-redux-http-call";
import { useLayoutEffect } from "react";
import { Button } from "@mui/material";
import { useParams } from "react-router-dom";
import { AI_deleteNominee, AI_getNomineeList } from "APIs/nominee";
import { AI_getUserData } from "APIs/user";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import CommonTable from "components/common-component/Table";
import { makeStyles } from "@mui/styles";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const NomineeAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Nominee/NomineeAddandEditPopup"))
);
const useStyle = makeStyles((theme) => ({
  hrDeleteBtn:{
    textAlign: "right", 
    padding: "10px"
  }
}))
export default function Address() {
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
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  let { employeeid } = useParams();

  // for save page name on redux
  useStorePageName({ data: "Nominee" });

  // nominee data from api
  const nomineeReduxState = useInstance(AI_getNomineeList);

  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;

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
      const newSelected = nomineeReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };

  // confirm delete dialog
  const confirmDeleteNomineeAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteNominee.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteNominee.call({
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

  // delete nominee
  const deleteNomineeAction = (id) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit nominee
  const editNomineeAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add nominee
  const addNomineeAction = () => {
    setEditRecordData({
      ...editRecordData,
      actionType: "add",
      popupStatus: true,
    });
  };

  // close popup
  const handleCloseAction = () => {
    setEditRecordData({
      ...editRecordData,
      editRecord: {},
      popupStatus: false,
    });
  };

  // get data form api
  useLayoutEffect(() => {
    if (!employeeid && !getUserData?.data?.user?.employee_id) return;
    AI_getNomineeList.call({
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
  }, [getUserData?.data?.user?.employee_id, ordering.order_by, ordering.sort_by, page, rowsPerPage]);

  // table title
  const headCells = [
    {
      id: "name",
      label: "Name",
    },
    {
      id: "relation",
      label: "Relation",
    },
    {
      id: "present_address",
      label: "Present address",
    },
    {
      id: "marital_status",
      label: "Marital status",
    },
    {
      id: "mobile_number",
      label: "Mobile number",
    },
    {
      id: "aadhar_card_number",
      label: "Aadhar card number",
    },
  ];

  return (
    <div>
      <div className={classes.hrDeleteBtn}>
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteNomineeAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addNomineeAction}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={nomineeReduxState?.data?.rows}
        handleEdit={editNomineeAction}
        handleDelete={deleteNomineeAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={nomineeReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={nomineeReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteNomineeAction}
        confirmText={"Are you sure you want to delete this nominee?"}
      />
      {editRecordData.popupStatus && (
        <NomineeAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
    </div>
  );
}
