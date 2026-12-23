import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Typography,
  Badge,
  TablePagination,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_getUserData } from "APIs/user";
import CloseIcon from "@mui/icons-material/Close";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { useDispatch, useSelector } from "react-redux";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import {
  AI_deleteCredential,
  AI_getAllCredential,
  AI_pinCredential,
} from "APIs/credential";
import { AI_employeeWithName } from "APIs/employee";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import CommonToolTip from "components/common-component/Tooltip";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import ShareIcon from "@mui/icons-material/Share";
import PushPinIcon from "@mui/icons-material/PushPin";
import PushPinOutlinedIcon from "@mui/icons-material/PushPinOutlined";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import AddAndEditCredentialModal from "../Credential/AddAndEditCredentialModal";
import ShareWithEmployee from "../Credential/ShareWithEmployee";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    minWidth: "30%",
    width: "fit-content",
    maxWidth: "90vw",
    height: "450px",
    overflowX: "auto",
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  noNotification: {
    textAlign: "center",
    padding: "40px 0px",
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrContainedIcon: {
    marginTop: "4px",
  },
  hrTitle: {
    textAlign: "left",
  },
  hrCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  hrNotification: {
    display: "flex",
    justifyContent: "space-between",
    margin: "10px 0px",
  },
  hrTitleName: {
    cursor: "pointer",
  },
  hrDob: {
    color: "rgb(var(--color-muted))",
  },
  hrLeaveDate: {
    whiteSpace: "pre-line",
  },
  hrLeaveTable: {
    display: "grid",
    "& > *": {
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
      padding: "12px 6px",
      display: "flex",
      alignItems: "center",
    },
  },
  chip: {
    borderRadius: "27px",
    maxWidth: 200,
  },

  // Leave request details dailog styles
  dialogLeaveDetails: {
    [theme.breakpoints.down("md")]: {
      width: "80%",
    },
    width: "30%",
  },
  error: {
    marginTop: "-15px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  dateRangePicker: {
    "&>div": {
      width: "100%",
      "&>div": {
        width: "100%",
        "&>div": {
          width: "100%",
          margin: 0,
          padding: "10px",
        },
      },
    },
  },
  psAdvanceDateRangeSelector: {
    width: "90%",
    padding: "16px 10px",
    borderRadius: 4,
    border: `1px solid ${theme.palette.grey[300]}`,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    "&>p": {
      paddingRight: 10,
    },
    "&>svg": {
      width: 20,
      height: 20,
    },
  },
  dialogTitleLeaveDetails: {
    display: "flex",
    gap: "10px",
  },
  closeIconButtonLeaveDetails: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  dialogContentLeaveDetails: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "20px",
    marginTop: "20px",
  },
  hrDialogTitleLeaveDetails: {
    textAlign: "left",
  },
  hrRadioLeaveLeaveDetails: {
    display: "grid",
  },
  radioAndTotalLeaveBox: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    marginTop: "18px",
  },
  cursorLeaveDetails: {
    maxWidth: "150px",
    maxHeight: "100px",
    overflow: "hidden",
    overflowWrap: "anywhere",
  },
  istoday: {
    background: "rgb(var(--color-primary) / 0.08)",
  },
  hoverinterview: {
    cursor: "pointer",
    "&:hover": {
      textDecoration: "underline",
    },
  },
  loading: {
    textAlign: "center",
    fontSize: "1rem",
  },
}));

const CredentialHeading = () => {
  const getUserData = useInstance(AI_getUserData);
  return (
    <>
      <Typography style={{ fontWeight: 600 }}>Title</Typography>
      <Typography style={{ fontWeight: 600 }}>Type</Typography>
      <Typography style={{ fontWeight: 600 }}>Details</Typography>
      {getUserData?.data?.user?.is_admin && (
        <Typography style={{ fontWeight: 600 }}>Employee Name</Typography>
      )}
      <Typography style={{ fontWeight: 600 }}>Action</Typography>
    </>
  );
};

const CredentialRow = ({
  data: credential,
  setOpenAddOrEditCredentialModal,
  setOpenShareModal,
  setConfirmDeleteModal,
  handlePinClick,
}) => {
  const classes = useStyle();
  const getUserData = useInstance(AI_getUserData);

  return (
    <>
      <Typography
        className={`${classes.cursorLeaveDetails} ${classes.hoverinterview}`}
      >
        {credential?.title ?? "-"}
      </Typography>
      <Typography className={classes.cursorLeaveDetails}>
        {credential?.type.charAt(0).toUpperCase() + credential?.type.slice(1)}
      </Typography>
      <Typography className={classes.cursorLeaveDetails}>
        {(credential?.url || credential?.host) ?? "-"}
      </Typography>
      {getUserData?.data?.user?.is_admin && (
        <Typography className={classes.cursorLeaveDetails}>
          {`${credential?.employee?.first_name} ${credential?.employee?.last_name}` ??
            "-"}
        </Typography>
      )}
      <Typography className={classes.cursorLeaveDetails}>
        <IconButton
          onClick={() =>
            setOpenAddOrEditCredentialModal({
              open: true,
              data: credential,
              is_read: true,
              is_edit: false,
            })
          }
        >
          <CommonToolTip title="View">
            <ViewIcon
              style={{ cursor: "pointer" }}
              color="primary"
            />
          </CommonToolTip>
        </IconButton>
        <IconButton
          color="info"
          onClick={() =>
            setOpenAddOrEditCredentialModal({
              open: true,
              data: credential,
              is_read: false,
              is_edit: true,
            })
          }
        >
          <CommonToolTip title="Edit">
            <EditIcon
              style={{
                cursor: "pointer",
                height: "20px",
                width: "20px",
              }}
            />
          </CommonToolTip>
        </IconButton>
        <IconButton
          onClick={() =>
            setOpenShareModal({
              open: true,
              data: credential,
            })
          }
        >
          <CommonToolTip title="Share">
            <Badge
              color="success"
              badgeContent={credential?.credential_sharings?.length}
            >
              <ShareIcon
                style={{
                  cursor: "pointer",
                  height: "20px",
                  width: "20px",
                }}
                color="primary"
              />
            </Badge>
          </CommonToolTip>
        </IconButton>
        <IconButton
          onClick={() =>
            setConfirmDeleteModal({
              open: true,
              id: credential.id,
            })
          }
          color="error"
        >
          <CommonToolTip title="Delete">
            <DeleteIcon
              style={{
                cursor: "pointer",
                height: "20px",
                width: "20px",
              }}
            />
          </CommonToolTip>
        </IconButton>
        <IconButton onClick={() => handlePinClick(credential)}>
          <CommonToolTip title={credential.pinned ? "Unpin" : "Pin"}>
            {credential.pinned ? (
              <PushPinIcon sx={{ color: "primary.main" }} />
            ) : (
              <PushPinOutlinedIcon sx={{ color: "primary.main" }} />
            )}
          </CommonToolTip>
        </IconButton>
      </Typography>
    </>
  );
};

const CredentialsModal = ({
  openStatus,
  handleCloseAction = () => {},
  project_id,
  type,
}) => {
  const classes = useStyle();
  const dispatch = useDispatch();
  const allCredentialData = useInstance(AI_getAllCredential);
  const getUserData = useInstance(AI_getUserData);
  const [credentialerror, setCredentialError] = useState(null);
  const deleteCredentialData = useInstance(AI_deleteCredential);
  const [openAddOrEditCredentialModal, setOpenAddOrEditCredentialModal] =
    useState({
      open: false,
      data: null,
      is_read: false,
      is_edit: false,
    });
  const [openShareModal, setOpenShareModal] = useState({
    open: false,
    data: null,
  });
  const [confirmDeleteModal, setConfirmDeleteModal] = useState({
    open: false,
    id: null,
  });
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const pinnedCredentials = useSelector(
    (state) => state.pincredentialReducer.pinnedCredentials
  );

  useEffect(() => {
    const fetchCredentials = async () => {
      if (getUserData?.data?.user?.employee_id) {
        try {
          await AI_getAllCredential.call({
            params: {
              id: getUserData?.data?.user?.employee_id,
              page: page,
              limit: rowsPerPage,
              q: "",
              project_id: project_id,
            },
          });
        } catch (error) {
          setCredentialError(error);
        }
      }
    };

    fetchCredentials();
  }, [getUserData, page, rowsPerPage]);

  const handleConfirmDeleteAction = (status) => {
    if (status === true) {
      AI_deleteCredential.call({
        params: { id: confirmDeleteModal.id },
      });
      setConfirmDeleteModal({
        id: "",
        open: false,
      });
    } else {
      setConfirmDeleteModal({
        open: false,
        id: null,
      });
    }
  };
  useAIEventHandler(AI_deleteCredential, {
    onSuccess: () => {
      setConfirmDeleteModal({
        open: false,
        id: null,
      });
    },
  });

  const handlePinClick = async (credential) => {
    const isPinned = credential.pinned;

    try {
      await AI_pinCredential.call({
        params: {
          id: credential.id,
          pinned: !isPinned,
        },
      });

      if (isPinned) {
        const updatedPinnedCredentials = pinnedCredentials.filter(
          (cred) => cred.id !== credential.id
        );
        dispatch({
          type: "SET_PINNED_CREDENTIALS",
          payload: updatedPinnedCredentials,
        });
        dispatch({
          type: SEND_NOTIFICATION,
          payload: {
            message: "Credential unpinned successfully",
            variant: "success",
            duration: 2000,
          },
        });
      } else {
        const updatedPinnedCredentials = [
          ...pinnedCredentials,
          { ...credential, pinned: true },
        ];
        dispatch({
          type: "SET_PINNED_CREDENTIALS",
          payload: updatedPinnedCredentials,
        });
        dispatch({
          type: SEND_NOTIFICATION,
          payload: {
            message: "Credential pinned successfully",
            variant: "success",
            duration: 2000,
          },
        });
      }
    } catch (error) {
      console.error("Failed to pin/unpin credential:", error);
      dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "Failed to pin/unpin credential",
          variant: "error",
        },
      });
    }
  };

  React.useEffect(() => {
    if (
      getUserData?.data?.user?.employee_id &&
      !getUserData?.data?.user?.is_admin
    ) {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_employeeWithName.call();
    } else {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_employeeWithName.call();
    }
  }, [getUserData]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <>
      <Dialog
        open={openStatus}
        classes={{ paper: classes.dialog }}
        onClick={(event) => event.stopPropagation()}
        fullWidth
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <ContentPasteGoContainedIcon className={classes.hrContainedIcon} />
            <Typography variant="h4" className={classes.hrTitle}>
              Credentials
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrCloseIcon}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Grid>
            {credentialerror ? (
              <Grid className={classes.noNotification}>
                <Typography variant="p">{{ credentialerror }}</Typography>
              </Grid>
            ) : (
              allCredentialData?.data?.rows?.length === 0 && (
                <Grid className={classes.noNotification}>
                  <Typography variant="h4">No Credential</Typography>
                </Grid>
              )
            )}
            {allCredentialData.loading && (
              <p className={classes.loading}>Fetching Data...</p>
            )}
            {allCredentialData?.data?.rows?.length > 0 &&
              !allCredentialData.loading && (
                <div
                  className={classes.hrLeaveTable}
                  style={{
                    gridTemplateColumns: getUserData?.data?.user?.is_admin
                      ? "1.2fr 1.2fr 1.2fr 1.2fr 1.2fr"
                      : "1.2fr 1.2fr 1.2fr 1.2fr",
                  }}
                >
                  <CredentialHeading
                    is_super_role={getUserData?.data?.user?.is_super_role}
                  />
                  {(allCredentialData?.data?.rows || []).map((data) => (
                    <CredentialRow
                      key={data.id}
                      data={data}
                      is_super_role={getUserData?.data?.user?.is_super_role}
                      setOpenAddOrEditCredentialModal={
                        setOpenAddOrEditCredentialModal
                      }
                      setOpenShareModal={(e) => setOpenShareModal(e)}
                      setConfirmDeleteModal={(e) => setConfirmDeleteModal(e)}
                      handlePinClick={(e) => handlePinClick(e)}
                    />
                  ))}
                </div>
              )}
          </Grid>
        </DialogContent>
        <DialogActions>
          {allCredentialData?.data?.count > 10 && (
            <TablePagination
              component="div"
              sx={{ marginTop: allCredentialData.loading ? "40px" : "0px" }}
              count={allCredentialData?.data?.count}
              rowsPerPageOptions={[10, 20, 50, 100]}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handleChangePage}
              onRowsPerPageChange={handleChangeRowsPerPage}
            />
          )}
        </DialogActions>
      </Dialog>
      <AddAndEditCredentialModal
        project_id={project_id}
        open={openAddOrEditCredentialModal.open}
        data={openAddOrEditCredentialModal.data}
        readOnly={openAddOrEditCredentialModal.is_read}
        isEdit={openAddOrEditCredentialModal.is_edit}
        handleCloseAction={() =>
          setOpenAddOrEditCredentialModal({
            open: false,
            data: null,
            is_read: false,
            is_edit: false,
          })
        }
      />
      <ShareWithEmployee
        open={openShareModal.open}
        data={openShareModal.data}
        handleCloseAction={() => {
          setOpenShareModal({
            open: false,
            data: null,
          });
        }}
      />
      <ConfirmDeleteDialog
        openStatus={confirmDeleteModal.open}
        confirmAction={handleConfirmDeleteAction}
        confirmText={`Are you want to delete this credential`}
        loading={deleteCredentialData?.loading}
      />
    </>
  );
};

export default CredentialsModal;
