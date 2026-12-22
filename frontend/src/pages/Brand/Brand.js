import * as React from "react";
import { Button } from "@mui/material";
import { useInstance } from "easy-redux-http-call";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonTable from "components/common-component/Table";
import { AI_deleteBrand, AI_getBrandList } from "APIs/brand";
import { makeStyles } from "@mui/styles";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const BrandAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Brand/BrandAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn:{
    textAlign: "right",
     padding: "10px" 
  }
}))

export default function Brand() {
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

  // brand data from api
  const brandReduxState = useInstance(AI_getBrandList);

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
      const newSelected = brandReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  // confirm delete brand pop up
  const confirmDeleteBrandAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteBrand.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteBrand.call({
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

  // delete brand
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit brand
  const editBrandAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add brand
  const addBrandAction = () => {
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
        AI_getBrandList.call({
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

  const getBrandList = () => {
    AI_getBrandList.call({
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
      getBrandList();
  }, [search, page, rowsPerPage, ordering.order_by, ordering.sort_by]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };

  // table title
  const headCells = [
    {
      id: "name",
      label: "Name",
    },
    {
        id: "description",
        label: "Description",
        isSortable: false,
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
            onClick={addBrandAction}
            startIcon={<AddIcon />}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={brandReduxState?.data?.rows}
        handleEdit={editBrandAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={brandReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={brandReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      {editRecordData.popupStatus && (
        <BrandAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteBrandAction}
        confirmText={`Are you sure you want to delete the brand ?`}
      />
    </div>
  );
}
