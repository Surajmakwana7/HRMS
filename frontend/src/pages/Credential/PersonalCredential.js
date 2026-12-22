import * as React from "react";
import { useState } from "react";
import AddAndEditCredentialModal from "./AddAndEditCredentialModal";
import CommonButton from "components/common-component/Button";
import { makeStyles } from "@mui/styles";
import {
  AI_deleteCredential,
  AI_getAllCredential,
  AI_pinCredential,
} from "APIs/credential";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { AI_getUserData } from "APIs/user";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { useDispatch, useSelector } from "react-redux";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import PushPinIcon from "@mui/icons-material/PushPin";
import PushPinOutlinedIcon from "@mui/icons-material/PushPinOutlined";

import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Paper,
  Grid,
  Typography,
  IconButton,
  Badge,
} from "@mui/material";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import VisibilitySharpIcon from "@mui/icons-material/VisibilitySharp";
import SearchTextField from "components/common-component/SearchTextField";
import { debounce } from "lodash";
import NoDataFound from "components/common-component/NoDataFound";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { AI_employeeWithName } from "APIs/employee";
import { AI_getProjectNames } from "APIs/project";
import ShareIcon from "@mui/icons-material/Share";
import ShareWithEmployee from "./ShareWithEmployee";
import CommonToolTip from "components/common-component/Tooltip";

const useStyle = makeStyles({
  addOrEditContainer: {
    display: "flex",
    justifyContent: "end",
    // marginBottom: "20px",
    padding: "10px",
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    margin: "30px 0px",
  },
});

function PersonalCredential() {
  const classes = useStyle();
  const dispatch = useDispatch();

  const [openAddOrEditCredentialModal, setOpenAddOrEditCredentialModal] =
    useState({
      open: false,
      data: null,
      is_read: false,
      is_edit: false,
    });
  const [confirmDeleteModal, setConfirmDeleteModal] = useState({
    open: false,
    id: null,
  });
  const [openShareModal, setOpenShareModal] = useState({
    open: false,
    data: null,
  });
  const [ordering, setOrdering] = React.useState({
    sort_by: "desc",
    order_by: "createdAt",
  });
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const [search, setSearch] = useState("");
  const getUserData = useInstance(AI_getUserData);
  const allCredentialData = useInstance(AI_getAllCredential);
  const deleteCredentialData = useInstance(AI_deleteCredential);
  const pinnedCredentials = useSelector(
    (state) => state.pincredentialReducer.pinnedCredentials
  );
  const [credentials, setCredentials] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // React.useEffect(() => {
  //   if (
  //     getUserData?.data?.user?.employee_id &&
  //     !getUserData?.data?.user?.is_admin
  //   ) {
  //     AI_showProjectEmployeeList.call({
  //       urlParams: { id: getUserData?.data?.user?.employee_id },
  //     });
  //     AI_employeeWithName.call();
  //     AI_getProjectNames.call({
  //       params: { employee_id: getUserData?.data?.user?.employee_id },
  //     });
  //   } else {
  //     AI_showProjectEmployeeList.call({
  //       urlParams: { id: getUserData?.data?.user?.employee_id },
  //     });
  //     AI_employeeWithName.call();
  //     AI_getProjectNames.call({
  //       params: {
  //         is_admin: getUserData?.data?.user?.is_admin,
  //       },
  //     });
  //   }
  // }, [getUserData]);

  React.useEffect(() => {
    const fetchCredentials = async () => {
      if (getUserData?.data?.user?.employee_id) {
        try {
          setLoading(true);
          const response = await AI_getAllCredential.call({
            params: {
              id: getUserData?.data?.user?.employee_id,
              page: page,
              limit: rowsPerPage,
              q: search,
            },
          });
          setCredentials(response.data);
        } catch (error) {
          setError(error);
        } finally {
          setLoading(false);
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

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  useAIEventHandler(AI_deleteCredential, {
    onSuccess: () => {
      setConfirmDeleteModal({
        open: false,
        id: null,
      });
    },
  });

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };

  const debounceGetAssetList = React.useCallback(
    debounce((search, page, rowsPerPage, id) => {
      if (id) {
        AI_getAllCredential.refetchAction({
          params: {
            id,
            page,
            limit: rowsPerPage,
            q: search,
          },
        });
      }
    }, 500),
    []
  );

  React.useEffect(() => {
    if (getUserData?.data?.user?.employee_id) {
      const id = getUserData.data.user.employee_id;
      debounceGetAssetList(search, page, rowsPerPage, id);
    }
  }, [getUserData, search, page, rowsPerPage, debounceGetAssetList]);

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

  useAIEventHandler(AI_pinCredential, {
    onSuccess: () => {
      AI_getAllCredential.refetchAction({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: page,
          limit: rowsPerPage,
          q: search,
        },
      });
    },
  });

  return (
    <>
      <Grid className={classes.addOrEditContainer}>
        <SearchTextField search={search} handleSearch={handleSearch} />
        <CommonButton
          variant="outlined"
          onClick={() =>
            setOpenAddOrEditCredentialModal({
              open: true,
              data: null,
              is_read: false,
              is_edit: false,
            })
          }
          startIcon={<AddIcon />}
        >
          Add
        </CommonButton>
      </Grid>
      <AddAndEditCredentialModal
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
      <Grid>
        <Paper sx={{ width: "100%", mb: 2 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Project</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Details</TableCell>
                  {getUserData?.data?.user?.is_admin && (
                    <TableCell>Employee Name</TableCell>
                  )}
                  <TableCell sx={{ textAlign: "right", paddingRight: "50px" }}>
                    Action
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!allCredentialData.loading ? (
                  (allCredentialData?.data?.rows || []).map(
                    (credential, index) => (
                      <TableRow key={index}>
                        <TableCell>{credential?.title ?? "-"}</TableCell>
                        <TableCell>
                          {credential?.project?.title ?? "-"}
                        </TableCell>
                        <TableCell>
                          {credential?.type.charAt(0).toUpperCase() +
                            credential?.type.slice(1)}
                        </TableCell>
                        <TableCell>
                          {(credential?.url || credential?.host) ?? "-"}
                        </TableCell>
                        {getUserData?.data?.user?.is_admin && (
                          <TableCell>
                            {`${credential?.employee?.first_name} ${credential?.employee?.last_name}` ??
                              "-"}
                          </TableCell>
                        )}
                        <TableCell
                          sx={{
                            display: "flex",
                            gap: "5px",
                            justifyContent: "end",
                          }}
                        >
                          <IconButton
                          style={{marginTop:"1.5px"}}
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
                              <VisibilitySharpIcon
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
                                badgeContent={
                                  credential?.credential_sharings?.length
                                }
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
                          <IconButton
                          style={{marginTop:"2px"}}
                            onClick={() => handlePinClick(credential)}
                          >
                            <CommonToolTip
                              title={credential.pinned ? "Unpin" : "Pin"}
                            >
                              {credential.pinned ? (
                                <PushPinIcon sx={{ color: "primary.main" }} />
                              ) : (
                                <PushPinOutlinedIcon
                                  sx={{ color: "primary.main" }}
                                />
                              )}
                            </CommonToolTip>
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    )
                  )
                ) : (
                  <Grid>
                    <Typography variant="h6" className={classes.loading}>
                      Fetching Data...
                    </Typography>
                  </Grid>
                )}
              </TableBody>
            </Table>
            {!allCredentialData.loading &&
              allCredentialData?.data?.rows?.length === 0 && <NoDataFound />}
          </TableContainer>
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
        </Paper>
        <ConfirmDeleteDialog
          openStatus={confirmDeleteModal.open}
          confirmAction={handleConfirmDeleteAction}
          confirmText={`Are you want to delete this credential`}
          loading={deleteCredentialData?.loading}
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
      </Grid>
    </>
  );
}

export default PersonalCredential;
