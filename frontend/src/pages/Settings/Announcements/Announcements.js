import * as React from "react";
import { Button } from "@mui/material";
import { useInstance } from "easy-redux-http-call";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { debounce } from "lodash";
import { useStorePageName } from "utils/CustomHook";
import Loadable from "components/Loadable";
import SearchTextField from "components/common-component/SearchTextField";
import CommonTable from "components/common-component/Table";
import { AI_deleteAnnouncement, AI_getAnnouncementList, AI_updateAnnouncement } from "APIs/announcement";
import { makeStyles } from "@mui/styles";
const ConfirmDeleteDialog = Loadable(
  React.lazy(() => import("components/common-component/ConfirmDeleteDialog"))
);
const AnnoucementAddandEditPopup = Loadable(
  React.lazy(() => import("pages/Settings/Announcements/AnnoucementAddandEditPopup"))
);

const useStyle = makeStyles((theme) => ({
  hrDeleteBtn:{
    textAlign: "right",
     padding: "10px" 
  }
}))

export default function Announcements() {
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

  // announcement data from api
  const announcementReduxState = useInstance(AI_getAnnouncementList);

  // for save page name on redux
  useStorePageName({ data: "Announcements" });

  const handleCheckboxClick = (id) => {
    if (checkedIds.includes(id)) {
      setCheckedIds(checkedIds.filter((checkedId) => checkedId !== id));
    } else {
      setCheckedIds([...checkedIds, id]);
    }
  };

  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelected = announcementReduxState?.data?.rows.map((n) => n.id);
      setCheckedIds(newSelected);
    } else {
      setCheckedIds([]);
    }
  };
  // confirm delete announcement pop up
  const confirmDeleteAnnouncementAction = (status) => {
    if (status === true) {
      if (checkedIds.length > 0) {
        AI_deleteAnnouncement.call({
          params: {
            id: checkedIds,
          },
        });
      } else {
        AI_deleteAnnouncement.call({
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

  // delete announcement
  const deleteDeleteAction = (id, status) => {
    setDeleteRecordData({
      deleteId: id,
      deletePopupStatus: true,
    });
  };

  // edit announcement
  const editAnnouncementAction = (object) => {
    setEditRecordData({
      editRecord: object,
      actionType: "edit",
      popupStatus: true,
    });
  };

  // add announcement
  const addAnnouncementAction = () => {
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
        AI_getAnnouncementList.call({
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

  const getAnnouncementList = () => {
    AI_getAnnouncementList.call({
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
      getAnnouncementList();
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
        id: "description",
        label: "Description",
      },
      {
        id: "active",
        label: "Active",
        type : "switch",
        toggleSwitch : (id) => {
          AI_updateAnnouncement.call({
            urlParams: {
              id: id,
            },
            params: {
              active : !(announcementReduxState?.data?.rows.find(a => a.id == id).active)
            },
          })
        },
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
            onClick={addAnnouncementAction}
            startIcon={<AddIcon />}
          >
            Add
          </Button>
        )}
      </div>
      <CommonTable
        headCells={headCells}
        rows={announcementReduxState?.data?.rows}
        handleEdit={editAnnouncementAction}
        handleDelete={deleteDeleteAction}
        handleCheckboxClick={handleCheckboxClick}
        handleSelectAllClick={handleSelectAllClick}
        checked={checkedIds}
        loading={announcementReduxState.loading}
        page={page}
        setPage={setPage}
        rowsPerPage={rowsPerPage}
        setRowsPerPage={setRowsPerPage}
        count={announcementReduxState?.data?.count}
        setOrdering={setOrdering}
      />
      {editRecordData.popupStatus && (
        <AnnoucementAddandEditPopup
          openStatus={editRecordData.popupStatus}
          handleCloseAction={handleCloseAction}
          actionType={editRecordData.actionType}
          editData={editRecordData.editRecord}
        />
      )}
      <ConfirmDeleteDialog
        openStatus={deleteRecordData.deletePopupStatus}
        confirmAction={confirmDeleteAnnouncementAction}
        confirmText={`Are you sure you want to delete the announcement ?`}
      />
    </div>
  );
}
