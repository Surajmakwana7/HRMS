import * as React from "react";
import { Button } from "@mui/material";
import { useInstance } from "easy-redux-http-call";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonTable from "components/common-component/Table";
import { AI_getModelsList , AI_deleteModels} from "APIs/assets_model";

const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const ModelAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Assets_model/ModelAddandEditPopup"))
);
export default function Supplier() {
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

  // models data from api
  const modelsReduxState = useInstance(AI_getModelsList);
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
      const newSelected = modelsReduxState?.data?.rows?.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  // confirm delete models pop up
  const confirmDeleteModelsAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteModels.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteModels.call({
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

  // delete models
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit models
  const editModelsAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add models
  const addModelsAction = () => {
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
        AI_getModelsList.call({
          params: {
            q: search,
            order_by: ordering.order_by,
            sort_by: ordering.sort_by,
            page: page,
          },
        });
      },
      [500]
    ),
    []
  );

  const getModelsList = () => {
    AI_getModelsList.call({
      params: {
        q: search,
        order_by: ordering.order_by,
        sort_by: ordering.sort_by,
        page: page,
      },
    });
  };

  React.useEffect(() => {
      getModelsList();
  }, [search, page, rowsPerPage, ordering.order_by, ordering.sort_by]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };

  const headCells = [
    {
      id: "title",
      label: "Title",
    },
    {
      id: "assets_brand",
      label: "Brand",
      type: "child",
      child_name: "name",
      isSortable: false,
    },
    {
      id: "assets_item",
      label: "Item",
      type: "child",
      child_name: "title",
      isSortable: false,
    },
  ];

  return (
    <div>
      <div style={{ textAlign: "right", padding: "10px" }}>
        <SearchTextField search={search} handleSearch={handleSearch} />
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteDeleteAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            onClick={addModelsAction}
            startIcon={<AddIcon />}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={modelsReduxState?.data?.rows}
        handleEdit={editModelsAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={modelsReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={modelsReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      {editRecordData.popupStatus && (
        <ModelAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteModelsAction}
        confirmText={`Are you sure you want to delete the Models ?`}
      />
    </div>
  );
}
