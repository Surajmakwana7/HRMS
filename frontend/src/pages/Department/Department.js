import * as React from "react";
import { useInstance } from "easy-redux-http-call";
import { Button } from "@mui/material";
import { AI_deleteDepartment, AI_getDepartmentList } from "APIs/department";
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
const DepartmentAddandEditPopup = Loadable(
  React.lazy(() => import("./DepartmentAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  hrIconBtn:{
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
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  const [search, setSearch] = React.useState("");
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });

  // for save page name on redux
  useStorePageName({ data: "Department" });

  // department data from api
  const departmentReduxState = useInstance(AI_getDepartmentList);
  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = departmentReduxState?.data?.rows?.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };

  // confirm delete department pop up
  const confirmDeleteDepartmentAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteDepartment.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteDepartment.call({
          params: {
            id: deleteRecordData.deleteId,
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

  // delete department
  const deleteDeleteAction = (id) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit department
  const editDepartmentAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add department
  const addDepartmentAction = () => {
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

  const debounceGetDepartmentList = React.useCallback(
    debounce(
      (search, ordering, page, rowsPerPage) => {
        AI_getDepartmentList.call({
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

  const getDepartmentList = () => {
    AI_getDepartmentList.call({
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
    if (search !== "") {
      debounceGetDepartmentList(search, ordering, page, rowsPerPage);
    } else {
      getDepartmentList();
    }
      // getDepartmentList();
  }, [search, page, rowsPerPage, ordering.order_by, ordering.sort_by]);

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  // table title
  const headCells = [
    {
      id: "department_name",
      label: "Department Name",
    },
    {
      id: "description",
      label: "Description",
      isSortable: false,
    },
  ];

  return (
    <div>
      <div className={classes.hrIconBtn} >
        <SearchTextField search={search} handleSearch={handleSearch} />
        {checkedIds.length ? (
          <Button variant="outlined" onClick={deleteDeleteAction}>
            Delete ({checkedIds.length})
          </Button>
        ) : (
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addDepartmentAction}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={departmentReduxState?.data?.rows}
        handleEdit={editDepartmentAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={departmentReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={departmentReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteDepartmentAction}
        confirmText={"Are you sure you want to delete this department?"}
      />
      {editRecordData.popupStatus && (
        <DepartmentAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
    </div>
  );
}
