import React, { useState } from "react";
import RowActions from "components/common-component/RowActions";
import { AI_sharedCredentialData ,AI_pinCredentialShare} from "APIs/credential";
import { AI_getUserData } from "APIs/user";
import { useEffect } from "react";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { useDispatch, useSelector } from "react-redux";

import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import PushPinIcon from '@mui/icons-material/PushPin';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';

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
} from "@mui/material";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import { makeStyles } from "@mui/styles";
import SearchTextField from "components/common-component/SearchTextField";
import AddAndEditCredentialModal from "./AddAndEditCredentialModal";
import { debounce } from "lodash";
import NoDataFound from "components/common-component/NoDataFound";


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
function SharedCredential() {
  const dispatch = useDispatch();

  const classes = useStyle();
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [openAddOrEditCredentialModal, setOpenAddOrEditCredentialModal] =
    useState({
      open: false,
      data: null,
      is_read: false,
    });
  const getUserData = useInstance(AI_getUserData);
  const allCredentialData = useInstance(AI_sharedCredentialData);
  const pinnedCredentials = useSelector((state) => state.pincredentialReducer.pinnedCredentials);

  useEffect(() => {
    if (getUserData?.data?.user?.employee_id) {
      AI_sharedCredentialData.call({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: page,
          limit: rowsPerPage,
          q: search,
        },
      });
    }
  }, [page, rowsPerPage, getUserData]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };
  
  const debounceGetCredentialList = React.useCallback(
    debounce(
      (search, page, rowsPerPage) => {
        AI_sharedCredentialData.refetchAction({
          params: {
            id: getUserData?.data?.user?.employee_id,
            page: page,
            limit: rowsPerPage,
            q: search,
          },
        });
      },
      [500]
    ),
    []
  );

  React.useEffect(() => {
    debounceGetCredentialList(search, page, rowsPerPage);
  }, [search]);



  const handlePinClick = async (credential) => {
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
          message: "Failed to pin/unpin credential",
          variant: "error",
        },
      });
    }
  };
    useAIEventHandler(AI_pinCredentialShare, {
      onSuccess: () => {
        AI_sharedCredentialData.refetchAction({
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
      </Grid>
      <Grid>
        <Paper sx={{ width: "100%", mb: 2 }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Details</TableCell>
                  <TableCell>Shared</TableCell>
                  <TableCell>Action</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {!allCredentialData.loading ? (
                  (allCredentialData?.data?.rows || []).map(
                    (credential, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          {credential?.credential?.title ?? "-"}
                        </TableCell>
                        <TableCell>
                          {credential?.credential?.type
                            .charAt(0)
                            .toUpperCase() +
                            credential?.credential?.type.slice(1)}
                        </TableCell>
                        <TableCell>
                          {(credential?.credential?.url ||
                            credential?.credential?.host) ??
                            "-"}
                        </TableCell>
                        <TableCell>
                          {credential?.credential?.employee?.first_name}{" "}
                          {credential?.credential?.employee?.last_name}
                        </TableCell>
                        <TableCell sx={{ display: "flex", gap: "10px" }}>
                          <RowActions
                            name={credential?.credential?.title}
                            actions={[
                              {
                                label: "View",
                                icon: <ViewIcon height={20} width={20} />,
                                onClick: () =>
                                  setOpenAddOrEditCredentialModal({
                                    open: true,
                                    data: credential?.credential,
                                    is_read: true,
                                  }),
                              },
                              {
                                label: credential.pinned ? "Unpin" : "Pin",
                                icon: credential.pinned ? (
                                  <PushPinIcon fontSize="small" />
                                ) : (
                                  <PushPinOutlinedIcon fontSize="small" />
                                ),
                                onClick: () => handlePinClick(credential),
                              },
                            ]}
                          />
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
      </Grid>
      <AddAndEditCredentialModal
        open={openAddOrEditCredentialModal.open}
        sharedTab={true}
        data={openAddOrEditCredentialModal.data}
        readOnly={openAddOrEditCredentialModal.is_read}
        handleCloseAction={() =>
          setOpenAddOrEditCredentialModal({
            open: false,
            data: null,
            is_read: false,
          })
        }
      />
    </>
  );
}

export default SharedCredential;
