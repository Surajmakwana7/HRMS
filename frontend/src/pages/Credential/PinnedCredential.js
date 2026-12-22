import * as React from "react";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  AI_deleteCredential,
  AI_getAllCredential,
  AI_pinCredential,
  AI_pinCredentialShare,
  AI_sharedCredentialData,
} from "APIs/credential";
import { AI_getUserData } from "APIs/user";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { AI_employeeWithName } from "APIs/employee";
import { AI_getProjectNames } from "APIs/project";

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
import { makeStyles } from "@mui/styles";
import PushPinIcon from "@mui/icons-material/PushPin";
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import VisibilitySharpIcon from "@mui/icons-material/VisibilitySharp";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import NoDataFound from "components/common-component/NoDataFound";
import CommonToolTip from "components/common-component/Tooltip";
import SearchTextField from "components/common-component/SearchTextField";
import AddAndEditCredentialModal from "./AddAndEditCredentialModal";
import ShareWithEmployee from "./ShareWithEmployee";
import { ReactComponent as EditIcon } from "assets/images/icons/EditIcon.svg";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import ShareIcon from "@mui/icons-material/Share";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { debounce } from "lodash";

const useStyles = makeStyles({
  addOrEditContainer: {
    display: "flex",
    justifyContent: "flex-end",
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

function PinnedCredential() {
  const dispatch = useDispatch();
  const classes = useStyles();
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
  const [sortedCredentials, setsortedCredentials] = useState([]);

  const pinnedCredentials = useSelector((state) => state.pincredentialReducer.pinnedCredentials);
  const getUserData = useInstance(AI_getUserData);
  const allCredentialData = useInstance(AI_getAllCredential);
  const sharedCredentialData = useInstance(AI_sharedCredentialData);
  const deleteCredentialData = useInstance(AI_deleteCredential);

  const handleConfirmDeleteAction = (status) => {
    if (status===true) {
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
  useEffect(() => {
    if (getUserData?.data?.user?.employee_id && !getUserData?.data?.user?.is_admin) {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_employeeWithName.call()
      AI_getProjectNames.call(
        {
          params: { employee_id: getUserData?.data?.user?.employee_id },
        }
      )
    } else {
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_employeeWithName.call()
      AI_getProjectNames.call(
        {
          params: { 
            is_admin: getUserData?.data?.user?.is_admin 
          },
        }
      )
    }
  }, [getUserData]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  React.useEffect(() => {
    if (getUserData?.data?.user?.employee_id) {
      AI_getAllCredential.call({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: page,
          limit: rowsPerPage,
          q: search,
        },
      });
    
    }
  }, [page, rowsPerPage, getUserData]);

  

  const fetchPinnedCredentials = React.useCallback(
    debounce(
      (search, page, rowsPerPage) => {
         if (getUserData?.data?.user?.employee_id) {
        AI_getAllCredential.refetchAction({
          params: {
            id: getUserData?.data?.user?.employee_id,
            page: page,
            limit: rowsPerPage,
            q: search,
            pinned: true,
          },
        });
        AI_sharedCredentialData.refetchAction({
          params: {
            id: getUserData?.data?.user?.employee_id,
            page: page,
            limit: rowsPerPage,
            q: search,
            pinned: true,
          },
        });
      }
      },
      [500]
    ),
    []
  );

  React.useEffect(() => {
    fetchPinnedCredentials(search, page, rowsPerPage);
  }, [search]);


  const handlePinClick = async (credential) => {
    // const isPinned = pinnedCredentials.some((cred) => cred.id === credential.id);
    const isPinned = credential.pinned;

    try {
      await AI_pinCredential.call({
        params: {
          id: credential.id,
          pinned: !isPinned,
        },
      });

      if (isPinned) {
        const updatedPinnedCredentials =await pinnedCredentials.filter(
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
          severity: "error",
        },
      });
    }
  };

  const handlePinClickShare = async (credential) => {
    // const isPinned = pinnedCredentials.some((cred) => cred.id === credential.id);
    const isPinned = credential.pinned;
  

    try {
      await AI_pinCredentialShare.call({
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
          message: "Failed  to pin/unpin credential",
          severity: "error",
        },
      });
    }
  };

 React.useEffect(() => {
    const allCredentials = [
      ...(allCredentialData?.data?.rows || []),
      ...(sharedCredentialData?.data?.rows || []),
    ];

    const updatedSortedCredentials = [
      ...allCredentials.filter((cred) => cred.pinned),
    ];
    setsortedCredentials(updatedSortedCredentials);
  }, [allCredentialData, sharedCredentialData]);

  useAIEventHandler(AI_pinCredential, {
    onSuccess: () => {
      AI_getAllCredential.refetchAction({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: page,
          limit: rowsPerPage,
          q: search,
          pinned: true,
        },
      });
     
    },
  });
  
  useAIEventHandler(AI_pinCredentialShare, {
    onSuccess: () => {
     
      AI_sharedCredentialData.refetchAction({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: page,
          limit: rowsPerPage,
          q: search,
          pinned: true,
          shared: true,
        },
      });
    },
  });

  return (
    <>
      <Grid className={classes.addOrEditContainer}>
        <SearchTextField search={search} handleSearch={handleSearch} />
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
                {!allCredentialData.loading && !sharedCredentialData.loading ? (
                  sortedCredentials.map((credential, index) => (
                    <TableRow key={index}>
                      <TableCell>{credential.shared ? credential?.credential?.title ?? "-" : credential?.title ?? "-"}</TableCell>
                      {/* <TableCell>{credential?.project?.title ?? "-"}</TableCell> */}
                      <TableCell>
                        {credential.shared ? credential?.credential?.project?.title ?? "-" : credential?.project?.title ?? "-"}
                      </TableCell>
                      <TableCell>
                        {/* {(credential?.type?.charAt(0).toUpperCase() + credential?.type?.slice(1)) ?? "-"} */}
                        {credential.shared ?
                          (credential?.credential?.type?.charAt(0).toUpperCase() + credential?.credential?.type?.slice(1)) ?? "-" :
                          (credential?.type?.charAt(0).toUpperCase() + credential?.type?.slice(1)) ?? "-"
                        }
                      </TableCell>
                      <TableCell>{credential.shared ?(credential?.credential.url ||credential?. credential?.host) ?? "-":(credential?.url || credential?.host)}</TableCell>
                      {getUserData?.data?.user?.is_admin && (
                        <TableCell>
                          {`${credential?.employee?.first_name ?? ""} ${credential?.employee?.last_name ?? ""}`.trim() || "-"}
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
                          onClick={() =>
                            setOpenAddOrEditCredentialModal({
                              open: true,
                              data: credential.shared ? credential.credential : credential,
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
                        {!credential.shared && (
                          <>
                            <IconButton
                              color="info"
                              onClick={() =>
                                setOpenAddOrEditCredentialModal({
                                  open: true,
                                  data: credential.shared ? credential.credential : credential,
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
                          </>
                        )}
                        <IconButton onClick={() => credential.shared ? handlePinClickShare(credential) : handlePinClick(credential)}>
                          <CommonToolTip title={credential.pinned ? "Unpin" : "Pin"}>
                            {credential.pinned ? (
                              <PushPinIcon sx={{ color: "primary.main" }} />
                            ) : (
                              <PushPinOutlinedIcon sx={{ color: "primary.main" }} />
                            )}
                          </CommonToolTip>
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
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
              !sharedCredentialData.loading &&
              sortedCredentials.length === 0 && <NoDataFound />}
          </TableContainer>
          <TablePagination
            component="div"
            sx={{ marginTop: allCredentialData.loading || sharedCredentialData.loading ? "40px" : "0px" }}
            count={allCredentialData?.data?.count + sharedCredentialData?.data?.count}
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

export default PinnedCredential;
