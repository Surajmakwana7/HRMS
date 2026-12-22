import React, { useEffect, useState } from "react";
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Chip,
  Stack,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Button,
  IconButton,
  Box,
} from "@mui/material";
import NotesIcon from "@mui/icons-material/Notes";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { AI_addHandover, AI_getHandoverEmpList } from "APIs/handoverEmployee";
import { AI_getUserData } from "APIs/user";
import { AI_getEmployeeList } from "APIs/employee";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { useInstance } from "easy-redux-http-call";
import ProjectNotes from "pages/Project/ProjectNotes";
import { makeStyles } from "../../../node_modules/@mui/styles/index";

const useStyle = makeStyles((theme) => ({
  accordianInnertabelCell:{
    "&>div":{
      "&>div":{
        height: "auto !important"
      }
    }
  }
}));

const HandoverDashboard = () => {
  const classes = useStyle();
  const [data, setData] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [actionType, setActionType] = useState(null);
  const getUserData = useInstance(AI_getUserData);
  const handoverEmpNotes = useInstance(AI_getHandoverEmpList);
  const [readOnlyNotes, setReadOnlyNotes] = useState(false);
  const [openHandNotes, setOpenHandNotes] = React.useState({
    open: false,
    id: null,
    notes: null,
    title: null,
  });

  useEffect(() => {
    if (
      handoverEmpNotes &&
      handoverEmpNotes.error &&
      handoverEmpNotes.error.length > 0
    ) {
      setData(handoverEmpNotes.error);
    }
  }, [handoverEmpNotes]);

  const handleAck = (id, status) => {
    setData((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, ack_by_handover_emp: status } : item
      )
    );
    AI_addHandover.call({
      urlParams: {
        id: id,
      },
      params: {
        ack_by_handover_emp: status,
      },
    });
    setDialogOpen(false);
  };

  const handleOpenDialog = (item, type) => {
    setSelectedItem(item);
    setActionType(type);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedItem(null);
    setActionType(null);
  };
  const handleOpenNotes = (e, item) => {
    setOpenHandNotes({
      open: true,
      id: item.id,
      notes: item.notes,
      title: item?.project?.title,
      item:item
    });
  };
  const renderStatusChip = (status) => {
    if (status === "Accept") {
      return (
        <Chip label="Accepted" color="success" size="small" className="ml-2" />
      );
    }
    if (status === "Reject") {
      return (
        <Chip label="Rejected" color="error" size="small" className="ml-2" />
      );
    }
    return null;
  };

  useEffect(() => {
    if (getUserData) {
      AI_getUserData.call();
      AI_showProjectEmployeeList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
      AI_getHandoverEmpList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
    }
  }, []);
  useEffect(()=>{
    if(getUserData?.data){
      AI_getHandoverEmpList.call({
        urlParams: { id: getUserData?.data?.user?.employee_id },
      });
    }
  },[getUserData?.data?.user?.employee_id])

  return (
    <Card className="w-full max-w-4xl mx-auto mt-8 shadow-lg rounded-2xl">
      <CardContent>
        <Typography variant="h5" className="mb-4 font-semibold text-center">
          📝 Handover Employee List
        </Typography>
        {data?.length > 0 && data?.map((item) => (
            <Accordion className={`${classes.accordianInnertabelCell} rounded-xl mb-2`} key={item.id}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              className="bg-gray-100 rounded-t-xl"
            >
              <div className="flex flex-col w-full">
                <div className="flex items-center justify-between">
                  <Typography className="font-medium">
                    Project: {item?.project?.title} | Employee:{" "}
                    {item?.handoverEmployee?.first_name || ""}{" "}
                    {item?.handoverEmployee?.last_name || ""}
                  </Typography>
                  {renderStatusChip(item?.ack_by_handover_emp)}
                </div>
                <Typography variant="body2" className="text-gray-600">
                  Shared by: {item && item?.noticeEmployee && item?.noticeEmployee?.first_name || ""}{" "}
                  {item && item?.noticeEmployee && item?.noticeEmployee?.last_name || ""}
                </Typography>
              </div>
            </AccordionSummary>
            <AccordionDetails className="bg-gray-50 rounded-b-xl">
              {item && item?.is_submit ? (
                <>
                  <Box
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    <Typography variant="body1" className="text-green-600">
                      📝 Note
                    </Typography>
                    <IconButton
                      onClick={(e) => handleOpenNotes(e, item)}
                      aria-label="View Notes"
                    >
                      <NotesIcon />
                    </IconButton>
                  </Box>

                  <Box
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                    }}
                  >
                    {item?.ack_by_handover_emp === null &&
                      `Review the note from ${item?.noticeEmployee?.first_name} ${item?.noticeEmployee?.last_name} and give acknowledgement: `}

                    {item?.ack_by_handover_emp === null && (
                      <Stack
                        direction="row"
                        spacing={2}
                        className="mt-4"
                        style={{ marginLeft: "5px" }}
                      >
                        <Chip
                          label="Accept"
                          color="success"
                          clickable
                          onClick={() => handleOpenDialog(item, "Accept")}
                        />
                        <Chip
                          label="Reject"
                          color="error"
                          clickable
                          onClick={() => handleOpenDialog(item, "Reject")}
                        />
                      </Stack>
                    )}
                  </Box>
                </>
              ) : (
                <Typography variant="body2" className="text-yellow-600">
                  ⚠️ Handover may be Deleted.
                </Typography>
              )}
            </AccordionDetails>
          </Accordion>
        ))}

        {/* Confirmation Dialog */}
        <Dialog open={dialogOpen} onClose={handleCloseDialog}>
          <DialogTitle>
            {actionType === "Accept"
              ? "Confirm Acceptance"
              : "Confirm Rejection"}
          </DialogTitle>
          <DialogContent>
            <DialogContentText>
              {actionType === "Accept"
                ? "Are you sure you want to accept this handover?"
                : "Are you sure you want to reject this handover? You will not see this request again."}
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog} color="primary">
              Cancel
            </Button>
            <Button
              onClick={() => handleAck(selectedItem.id, actionType)}
              color={actionType === "Accept" ? "success" : "error"}
              variant="contained"
            >
              {actionType === "Accept" ? "Accept" : "Reject"}
            </Button>
          </DialogActions>
        </Dialog>
      </CardContent>
      {openHandNotes && (
        <ProjectNotes
          display={false}
          readOnly={true}
          openStatus={openHandNotes}
          browseFile={true}
          handleCloseAction={() =>
            setOpenHandNotes({
              open: false,
              id: null,
              notes: null,
              title: null,
            })
          }
          setIsreadOnly={(e) => setReadOnlyNotes(e)}
        />
      )}
    </Card>
  );
};

export default HandoverDashboard;
