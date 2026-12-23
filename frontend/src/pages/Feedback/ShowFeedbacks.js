import React, { useEffect, useState } from "react";
import { useInstance,useAIEventHandler } from "easy-redux-http-call";
import { makeStyles } from "@mui/styles";
import { useStorePageName } from "utils/CustomHook";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import CloseIcon from "@mui/icons-material/Close";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Divider,
  Grid,
  IconButton,
  Typography,
  Button,
  TablePagination,
} from "@mui/material";
import CommonTexField from "components/common-component/textField";
import {
  AI_get_feedbackCount,
  AI_get_feedbackList,
  AI_read_feedbackCount,
} from "APIs/user";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    minWidth: 500,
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
  chip: {
    borderRadius: "27px",
    maxWidth: 200,
  },

  hrLeaveTable: {
    display: "grid",
    "& > *": {
      borderBottom: `1px solid ${theme.palette.grey[300]}`,
      padding: "12px 25px",
      display: "flex",
      alignItems: "center",
    },
  },
  hrLeaveinfoIcon: {
    height: "20px",
    width: "20px",
    fill: "rgb(var(--color-primary-strong))",
  },
  hrLeaveinfoIconBtn: {
    height: "36px",
    width: "36px",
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
    cursor: "pointer",
  },

  textField: {
    minHeight: "50px",
    height: "100px",
  },
  border: {
    borderBottom: `1px solid ${theme.palette.grey[300]}`,
    background: "rgb(var(--color-surface))",
  },
  loading: {
    textAlign: "center",
    fontSize: "1rem",
    borderBottom: `none`,
  },
}));

const truncateText = (text, maxLength) => {
  if (text?.length > maxLength) {
    return text.substring(0, maxLength) + "......";
  }
  return text;
};

const FeedBackHeading = () => {
  return (
    <>
      <Typography style={{ fontWeight: 600, padding: "25px" }}>Name</Typography>
      <Typography style={{ fontWeight: 600 }}>General Feedback</Typography>
      <Typography style={{ fontWeight: 600 }}>Wild Ideas Zone</Typography>
      <Typography style={{ fontWeight: 600 }}>Improvements Oasis</Typography>
      <Typography style={{ fontWeight: 600 }}>Shoutouts</Typography>
      <Typography style={{ fontWeight: 600 }}>Actions</Typography>
    </>
  );
};

const FeedbacksRow = ({ data }) => {
  const classes = useStyle();
  const [openStatusLeaveInfo, setOpenStatusLeaveInfo] = React.useState({});
  const [selectedDialogId, setSelectedDialogId] = React.useState(null);

  const handleOpenDialog = (id) => {
    setSelectedDialogId(id);
    setOpenStatusLeaveInfo((prevState) => ({
      ...prevState,
      [id]: true,
    }));
  };

  const handleCloseDialog = (id) => {
    setSelectedDialogId(null);
    setOpenStatusLeaveInfo((prevState) => ({
      ...prevState,
      [id]: false,
    }));
  };

  return (
    <>
      <Typography variant="p">
        {data.employee === "Anonymous"
          ? data.employee
          : `${data.employee?.first_name} ${data.employee?.last_name}`}
      </Typography>
      <Typography variant="body1">
        {truncateText(data.general_feedback, 15)}
      </Typography>

      <Typography variant="body1">
        {truncateText(data.wild_zone_idea, 15)}
      </Typography>

      <Typography variant="body1">
        {truncateText(data.improvements_osis, 15)}
      </Typography>

      <Typography variant="body1">{truncateText(data.shoutout, 15)}</Typography>

      <div>
        <IconButton
          className={classes.hrLeaveinfoIconBtn}
          onClick={() => handleOpenDialog(data.id)}
        >
          <ViewIcon
            className={classes.hrLeaveinfoIcon}
          ></ViewIcon>
        </IconButton>
      </div>

      <Dialog
        key={data.id}
        open={openStatusLeaveInfo[data.id]}
        classes={{ paper: classes.dialogLeaveDetails }}
        fullWidth
      >
        <DialogTitle>
          <div className={classes.dialogTitleLeaveDetails}>
            <ContentPasteGoContainedIcon width={24} height={24} />
            <Typography
              variant="h4"
              className={classes.hrDialogTitleLeaveDetails}
            >
              Feedback Details
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseDialog(data.id)}
            className={classes.closeIconButtonLeaveDetails}
            color="error"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Grid className={classes.dialogContent}>
            <CommonTexField
              className={classes.textField}
              value={data?.general_feedback}
              name="General_Feedback"
              label="General Feedback"
              placeholder="General Feedback"
              multiline
              rows={5}
            />
            <CommonTexField
              className={classes.textField}
              value={data?.wild_zone_idea}
              name="Wild_Zone_Idea"
              label="Wild Zone Idea"
              placeholder="Wild Zone Idea"
              multiline
              rows={5}
            />
            <CommonTexField
              className={classes.textField}
              value={data?.improvements_osis}
              name="Improvement_Oasis"
              label="Improvements Oasis"
              placeholder="Improvements Oasis"
              multiline
              rows={5}
            />
            <CommonTexField
              className={classes.textField}
              value={data?.shoutout}
              name="Shoutout"
              label="Shoutout"
              placeholder="Shoutout"
              multiline
              rows={5}
            />
          </Grid>
        </DialogContent>
        <DialogActions>
          <>
            <Button
              variant="outlined"
              onClick={() => handleCloseDialog(data.id)}
            >
              Cancel
            </Button>
          </>
        </DialogActions>
      </Dialog>
    </>
  );
};

const ShowFeedbacks = ({ props }) => {
  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);
  const FeedbackList = useInstance(AI_get_feedbackList);

  useStorePageName({ data: "Feedbacks" });

  const classes = useStyle();

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  React.useEffect(() => {
    getPendingLeaveList();
  }, [rowsPerPage, page]);

  const getPendingLeaveList = () => {
    const params = {
      page: page,
      limit: rowsPerPage,
    };
    AI_get_feedbackList.call({ params });
  };

  useEffect(() => {
    AI_read_feedbackCount.call();
  }, []);

  useAIEventHandler(AI_read_feedbackCount, {
    onSuccess: () => {
      AI_get_feedbackCount.call();
    },
  });
  return (
    <div style={{ overflowX: "auto" }}>
      <div
        className={classes.hrLeaveTable}
        style={{
          gridTemplateColumns: "repeat(6, minmax(140px, 1fr))",
          minWidth: "max-content",
          background: "rgb(var(--color-surface))",
        }}
      >
        <FeedBackHeading />
      </div>
      {FeedbackList.loading ? (
        <Typography
          className={classes.loading}
          style={{
            margin: "20px 0px",
          }}
        >
          Fetching Data...
        </Typography>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(6, minmax(140px, 1fr))",
            minWidth: "max-content",
            background: "rgb(var(--color-surface))",
          }}
          className={classes.hrLeaveTable}
        >
          {FeedbackList?.data?.feedback?.rows?.map((data) => (
            <FeedbacksRow key={data.id} data={data} />
          ))}
        </div>
      )}
      <TablePagination
        className={classes.border}
        rowsPerPageOptions={[10, 20, 50, 100]}
        component="div"
        count={FeedbackList?.data?.feedback?.count || 0}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
      />
    </div>
  );
};

export default ShowFeedbacks;
