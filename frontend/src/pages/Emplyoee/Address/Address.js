import * as React from "react";
import { AI_deleteAddress, AI_getAddressList } from "APIs/address";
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
const AddressAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Emplyoee/Address/AddressAddandEditPopup"))
);
const useStyle = makeStyles((theme) => ({
  hrIconBtn: {
    textAlign: "right",
    padding: "10px",
  },
}));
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
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  let { employeeid } = useParams();

  // for save page name on redux
  useStorePageName({ data: "Address" });

  // address data from api
  const addressReduxState = useInstance(AI_getAddressList);

  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;

  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  // select all checkbox
  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = addressReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };

  // creating new address object
  const address = addressReduxState?.data?.rows?.map((val) => {
    return {
      id: val.id,
      Address_type: val.Address_type,
      address: `${val.address}, ${val.city}, ${val.district}, ${val.state}, ${val.country}, ${val.pincode}`,
      row: val,
    };
  });

  // confirm dialog for delete
  const confirmDeleteAddressAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteAddress.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteAddress.call({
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

  // delete address
  const deleteAddressAction = (id) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit address
  const editAddressAction = (object) => {
    setEditRecordData({
      editRecord: object.row,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add address
  const addAddressAction = () => {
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
  // get data from api
  useLayoutEffect(() => {
    if (
      !addressReduxState?.data?.length &&
      (employeeid || getUserData?.data?.user?.employee_id)
    ) {
      AI_getAddressList.call({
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
    }
  }, [getUserData, ordering.order_by, ordering.sort_by, page, rowsPerPage]);

  // table title
  const headCells = [
    {
      id: "Address_type",
      label: "Address type",
    },
    {
      id: "address",
      label: "Address",
      isSortable: false,
    },
  ];
  return (
    <div>
      <div
        className={classes.hrIconBtn}
        style={{ textAlign: "right", padding: "10px" }}
      >
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteAddressAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addAddressAction}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={address}
        handleEdit={editAddressAction}
        handleDelete={deleteAddressAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        map
        checked={checkedIds}
        loading={addressReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={addressReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteAddressAction}
        confirmText={"Are you sure you want to delete this address?"}
      />
      {editRecordData.popupStatus && (
        <AddressAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
    </div>
  );
}
