import * as React from "react";
import { Button } from "@mui/material";
import { AI_deleteRole, AI_getRoleList } from "APIs/role";
import { useInstance } from "easy-redux-http-call";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonTable from "components/common-component/Table";
import { makeStyles } from "@mui/styles";

const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const RoleAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Role/RoleAddandEditPopup"))
);
const useStyle = makeStyles((theme) => ({
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
  },
}));
export default function Role() {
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

  // role data from api
  const roleReduxState = useInstance(AI_getRoleList);

  // for save page name on redux
  useStorePageName({ data: "Role" });

  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = roleReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  // confirm delete role pop up
  const confirmDeleteRoleAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteRole.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteRole.call({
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

  // delete role
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit role
  const editRoleAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add role
  const addRoletAction = () => {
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

  const debounceGetRoleList = React.useCallback(
    debounce(
      (search) => {
        AI_getRoleList.call({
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

  const getRoleList = () => {
    AI_getRoleList.call({
      params: {
        q: search,
        order_by: ordering.sort_by,
        sort_by: ordering.order_by,
        page: page,
        limit: rowsPerPage,
      },
    });
  };

  React.useEffect(() => {
    if (search !== "") {
      debounceGetRoleList(search);
    }else{
      getRoleList();
   }
    // getRoleList();
  }, [search, page, rowsPerPage, ordering.order_by, ordering.sort_by]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  // table title
  const headCells = [
    {
      id: "role_name",
      label: "Role",
    },
    {
      id: "parent",
      label: "Parent Role",
      type: "child",
      child_name: "role_name",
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
            onClick={addRoletAction}
            startIcon={<AddIcon />}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={roleReduxState?.data?.rows}
        handleEdit={editRoleAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={roleReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={roleReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      {editRecordData.popupStatus && (
        <RoleAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteRoleAction}
        confirmText={`Are you sure you want to delete the role ?`}
      />
    </div>
  );
}
