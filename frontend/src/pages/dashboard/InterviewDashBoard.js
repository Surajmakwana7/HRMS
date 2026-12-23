import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle, Divider,
  Grid,
  IconButton,
  Typography
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { useNavigate } from "react-router-dom";
import CloseIcon from "@mui/icons-material/Close";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import { AI_interviewList } from "APIs/interview";
import { store } from "store";
// import Button from "themes/overrides/Button";
import { Chip } from "../../../node_modules/@mui/material/index";
import ThumbDownOffAltIcon from "@mui/icons-material/ThumbDownOffAlt";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import ThumbUpOffAltIcon from "@mui/icons-material/ThumbUpOffAlt";
import CommonToolTip from "components/common-component/Tooltip";
import moment from "moment";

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
    color: theme.palette.text.secondary,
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
}));

const LeaveAckChip = ({ list = [], type }) => {
  const classes = useStyle();
  const concatedNames = list
    .map((ack) => `${ack?.employee?.first_name} ${ack?.employee?.last_name}`)
    .join(",");

  return (
    <CommonToolTip
      title={`${
        type == "success"
          ? "Approved By:"
          : type == "error"
          ? "Rejected By:"
          : "Not responsed yet:"
      }  ${concatedNames}`}
    >
      <Chip
        icon={
          type == "success" ? (
            <ThumbUpOffAltIcon />
          ) : type == "error" ? (
            <ThumbDownOffAltIcon />
          ) : (
            <HourglassEmptyIcon />
          )
        }
        className={classes.chip}
        label={concatedNames}
        color={type}
        variant="outlined"
      />
    </CommonToolTip>
  );
};

const InterviewHeading = ({ is_super_role, isAccessToInterview }) => {
  const getUserData = useInstance(AI_getUserData);
  return (
    <>
      <Typography style={{ fontWeight: 600 }}>Name</Typography>
      <Typography style={{ fontWeight: 600 }}>Technology</Typography>
      <Typography style={{ fontWeight: 600 }}>Interview Mode</Typography>
      {isAccessToInterview && (
        <Typography style={{ fontWeight: 600 }}>Interviewer</Typography>
      )}
      <Typography style={{ fontWeight: 600 }}>Interview Date</Typography>
      <Typography style={{ fontWeight: 600 }}>Interview Time</Typography>
    </>
  );
};

const InterviewRow = ({ data, is_super_role, isAccessToInterview }) => {
  const classes = useStyle();
  const navigate = useNavigate();

  const handleOpenInterview = (data) => {
    navigate(`interview`);
    store.dispatch({
      type: "OPEN_INTERVIEW_MODEL",
      payload: { open: true, id: data },
    });
  };

  const istoday = () => {
    const interviewDate = moment(data?.interview_date);
    const currentDate = moment();

    if (interviewDate.isSame(currentDate, "day")) {
      return true;
    } else {
      return false;
    }
  };

  return (
    <>
      <Typography
        className={`${classes.cursorLeaveDetails} ${classes.hoverinterview} ${
          istoday() && classes.istoday
        }`}
        onClick={() => handleOpenInterview(data)}
      >
        {data?.name}
      </Typography>
      <Typography
        className={`${classes.cursorLeaveDetails} ${
          istoday() && classes.istoday
        }`}
      >
        {data?.main_technology}
      </Typography>
      <Typography
        className={`${classes.cursorLeaveDetails} ${
          istoday() && classes.istoday
        }`}
      >
        {data?.mode_of_interview}
      </Typography>
      {isAccessToInterview && (
        <Typography
          className={`${classes.cursorLeaveDetails} ${
            istoday() && classes.istoday
          }`}
        >
          {data?.employee?.first_name} {data?.employee?.last_name}
        </Typography>
      )}
      <Typography
        className={`${classes.cursorLeaveDetails} ${
          istoday() && classes.istoday
        }`}
      >
        {moment(data?.interview_date).format("DD MMMM yyyy")}
      </Typography>
      <Typography
        className={`${classes.cursorLeaveDetails} ${
          istoday() && classes.istoday
        }`}
      >
        {data?.interview_time !== null &&
          moment(data?.interview_time).format("h:mm A")}
      </Typography>
    </>
  );
};

const InterviewDashBoard = ({
  openStatus,
  handleCloseAction = () => {},
  type,
}) => {
  const classes = useStyle();
  const employeeReduxState = useInstance(AI_interviewList);
  const [interviewData, setInterviewData] = useState([]);
  const getUserData = useInstance(AI_getUserData);
  const [isAccessToInterview, setIsAccessToInterview] = useState(false);
  
  useEffect(() => {
    const currentDate = moment();
    const allData = employeeReduxState?.data?.rows?.filter((row) => {
      const interviewDate = moment(row.interview_date);
      
      return (
        interviewDate.isAfter(currentDate, "day") ||
        (interviewDate.isSame(currentDate, "day") && row?.status !== "Cancel")
      );
    });
    setInterviewData(allData);
  }, [employeeReduxState]);

  const getInterviewList = () => {
    if (getUserData?.data?.user?.is_admin || getUserData?.data?.user?.is_super_role) {
      return AI_interviewList.call({
        params: {
          q: "",
          limit: 100,
        },
      });
    } else {
      if (
        getUserData?.data?.user?.employee_id &&
        getUserData?.data?.user?.employee_id !== undefined
      ) {
        return AI_interviewList.call({
          params: {
            q: "",
            id: getUserData?.data?.user?.employee_id,
            limit: 100,
          },
        });
      }
    }
  };
  useEffect(() => {
    getInterviewList();
  }, []);

  useEffect(() => {
    setIsAccessToInterview(getUserData?.data?.user?.is_admin || getUserData?.data?.user?.is_access_to_interview)
   }, [getUserData])
 
  return (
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
            Interviews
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
          {interviewData?.length === 0 && (
            <Grid className={classes.noNotification}>
              <Typography variant="h4">No Interview</Typography>
            </Grid>
          )}
          {interviewData?.length !== 0 && (
            <>
              {type == "interview" && (
                <>
                  <div
                    className={classes.hrLeaveTable}
                    style={{
                      gridTemplateColumns: isAccessToInterview
                        ? "1.2fr 1.2fr 1fr 1.2fr 1.2fr 1fr"
                        : "1.2fr 1.2fr 1fr 1.2fr 1fr",
                    }}
                  >
                    <InterviewHeading
                      is_super_role={getUserData?.data?.user?.is_super_role}
                      isAccessToInterview={isAccessToInterview}
                    />
                    {interviewData?.map((data) => (
                      <InterviewRow
                        key={data.id}
                        data={data}
                        is_super_role={getUserData?.data?.user?.is_super_role}
                        isAccessToInterview={isAccessToInterview}
                      />
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </Grid>
      </DialogContent>
    </Dialog>
  );
};

export default InterviewDashBoard;
