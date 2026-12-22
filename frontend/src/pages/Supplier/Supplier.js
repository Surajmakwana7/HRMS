import * as React from "react";
import { Button } from "@mui/material";
import { useInstance } from "easy-redux-http-call";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonTable from "components/common-component/Table";
import { AI_deleteSupplier, AI_getSupplierList } from "APIs/supplier";
import { makeStyles } from "@mui/styles";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const SupplierAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Supplier/SupplierAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn:{
    textAlign: "right",
     padding: "10px" 
  }
}))

export default function Supplier() {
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
  const [search, setSearch] = React.useState("");
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  // supplier data from api
  const supplierReduxState = useInstance(AI_getSupplierList);

  // for save page name on redux
  useStorePageName({ data: "Asset Management" });

  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = supplierReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  // confirm delete supplier pop up
  const confirmDeleteSupplierAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteSupplier.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteSupplier.call({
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

  // delete supplier
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit supplier
  const editSupplierAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add supplier
  const addSupplierAction = () => {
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

  const debounceGetSpplierList = React.useCallback(
    debounce(
      (search) => {
        AI_getSupplierList.call({
          params: {
            q: search,
            order_by: ordering.order_by,
            sort_by: ordering.sort_by,
            page: page,
            limit: rowsPerPage,
          },
        });
      },
      [500]
    ),
    []
  );

  const getSupplierList = () => {
    AI_getSupplierList.call({
      params: {
        q: search,
        order_by: ordering.order_by,
        sort_by: ordering.sort_by,
        page: page,
        limit: rowsPerPage,
      },
    });
  };

  React.useEffect(() => {
      getSupplierList();
  }, [search, page, rowsPerPage, ordering.order_by, ordering.sort_by]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  // table title
  const headCells = [
    {
      id: "title",
      label: "Title",
    },
    {
        id: "address",
        label: "Address",
      },
      {
        id: "contact",
        label: "Contact Number",
      },
      {
        id: "email",
        label: "Email",
      },
      {
        id: "website",
        label: "Website",
      },
      {
        id: "gst_number",
        label: "GST Number",
      },
      {
        id: "pan_number",
        label: "Pan number",
      },
      {
        id: "cin_number",
        label: "CIN Number",
      },
      {
        id: "notes",
        label: "Notes",
      },
   
  ];

  return (
    <div>
      <div className={classes.hrDeleteBtn}>
        <SearchTextField search={search} handleSearch={handleSearch} />
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteDeleteAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            onClick={addSupplierAction}
            startIcon={<AddIcon />}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={supplierReduxState?.data?.rows}
        handleEdit={editSupplierAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={supplierReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={supplierReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      {editRecordData.popupStatus && (
        <SupplierAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteSupplierAction}
        confirmText={`Are you sure you want to delete the supplier ?`}
      />
    </div>
  );
}
