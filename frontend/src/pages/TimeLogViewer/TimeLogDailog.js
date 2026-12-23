import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  CircularProgress,
  Box
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useParams } from "react-router-dom";
import { Grid } from "@mui/material";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CloseIcon from "@mui/icons-material/Close";
import { Divider, IconButton } from "@mui/material";
import "react-date-range/dist/theme/default.css";
import "react-date-range/dist/styles.css";
import { useInstance } from "../../../node_modules/easy-redux-http-call/dist/index";
import { AI_TimeLogDetails } from "APIs/timeLogViewer";
import ProjectNotes from "pages/Project/ProjectNotes";
import NotesIcon from "@mui/icons-material/Notes";

const useStyle = makeStyles((theme) => ({
  dialog: {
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
    width: "100%",
    padding: "16px 10px",
    borderRadius: 4,
    border: `1px solid ${theme.palette.grey[300]}`,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    position: "relative",
    "&>p": {
      paddingRight: 10,
    },
    "&>svg": {
      width: 20,
      height: 20,
    },
  },
  dialogTitle: {
    display: "flex",
    alignItems:"center",
    gap: "10px",
  },
  closeIconButton: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  dialogContent: {
    display: "grid",
    gap: "20px",
  },
  leavePrefrenceButton: {
    width: "100%",
    display: "flex",
    justifyContent: "end",
  },
  hrDialogTitle:{
    display:"flex",
    textAlign: "left" ,
    alignItems:"center"
  },
  hrRadioLeave:{
    display: "grid"
  },
  customCalendar: {
    "& .Calendar__day.-weekend": {
      color: `${theme.palette.grey[400]} !important`,
    },
    "& .Calendar__weekDay": {
      color:`${theme.palette.grey[600]} !important`,
    },
    
  },
  customCalendarExtra: {
    "& .Calendar__day.-weekend": {
      color: "rgb(var(--color-text)) !important",
    },
  },
  AbsenteesRow:{
    display: 'grid',
    gap:"2px",
    gridTemplateColumns: '1fr 4fr 1fr 1fr',
    justifyContent: 'center'
  },
  AbsenteesHeading:{
    display: 'grid',
    gridTemplateColumns: '1fr 4fr 1fr 1fr',
    justifyContent: 'center',
    '&>p':{
      fontSize:'1rem'
    }
  },
  hrLeaveTable: {
    display: "flex",
    flexDirection:'column',
    "& > *:not(:last-child)": {
    borderBottom: `1px solid ${theme.palette.grey[300]}`,
    padding: "12px 6px",
  },
  },
  dialog:{
    width:"750px",
    minWidth:"700px",
  },
  ClockHours: {
  display: 'flex',
  flexDirection: 'column', 
  gap: '4px',
},
totalTimeZone:{
  fontSize:'1rem',
  position:"relative",
  bottom:"4px",
  left:"30%"
}
}));

export default function TimeLogDailog(props) {
  const classes = useStyle();
  let { employeeid } = useParams();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    data={},
    admin = false,
    currentDay = false,
    empDetails={}
  } = props;

    const [openNotes, setOpenNotes] = React.useState({
      open: false,
      id: null,
      notes: null,
      title:""
    });

  const logsDetails = useInstance(AI_TimeLogDetails)
  
  function convertTime(milliseconds) {
    // Convert milliseconds to hours and minutes
    var hours = Math.floor(milliseconds / (1000 * 60 * 60));
    var minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));

    // Create the result string
    var result = '';
    if (hours > 0) {
        result += hours + " hours ";
    }
    if (minutes > 0 || hours === 0) {
        result += minutes + " minutes";
    }
    return result;
}
const formatDuration = (ms) => {
  let seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  seconds %= 3600;
  const minutes = Math.floor(seconds / 60);
  seconds %= 60;

  const parts = [];
  if (hours) parts.push(`${hours} hour${hours > 1 ? "s" : ""}`);
  parts.push(`${minutes} minute${minutes !== 1 ? "s" : ""}`);
  // if (seconds) parts.push(`${seconds} second${seconds > 1 ? "s" : ""}`);

  return parts.join(" ");
};
const handleOpenNotes = (Notes) => {

  if (!Notes || !Array.isArray(Notes) || Notes.length === 0) return;

  const mergedText = Notes.map(item => {
    try {
      const parsed = JSON.parse(item.notes);

      const noteText = parsed.blocks
        ?.map(block => block.text.trim())

      return noteText || "";
    } catch (e) {
      return "";
    }
  })
  .filter(Boolean)
  .join("\n\n");

  const mergedNotes = {
    blocks: [
      {
        key: "merged",
        text: mergedText,
        type: "unstyled",
        depth: 0,
        inlineStyleRanges: [],
        entityRanges: [],
        data: {},
      },
    ],
    entityMap: {},
  };

  setOpenNotes({
    id: Date.now(),
    open: true,
    notes: mergedNotes,
    title: "Notes available",
  });
};

  return (
    <>
    <Dialog open={openStatus} classes={{ paper: classes.dialog }} fullWidth>
        <DialogTitle>
          <div className={classes.dialogTitle}>
            <ContentPasteGoContainedIcon width={24} height={24}/>
            <Typography variant="h4" className={classes.hrDialogTitle} >
              {
                !logsDetails?.loading ?
                <>
                Time Logs - {`${empDetails?.first_name || "Employee"} ${empDetails?.last_name || ""}`} 
                </>
                 :
                <>
                Time Logs - Loading...
                </>
              }
            </Typography>
          </div>
          
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.closeIconButton}
            color="error"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        {
        !logsDetails?.loading ?
        <DialogContent className={classes.dialog}>
          <Grid className={classes.hrLeaveTable}>
            <div className={classes.AbsenteesHeading}>
              <Typography>Project</Typography>
              <Typography>Clock Hours</Typography>
              <Typography style={{paddingLeft:"3px"}}>Total Time</Typography>
              <Typography style={{paddingLeft:"3px"}}>Notes</Typography>
            </div>

        {data?.length > 0 ? (
          <>
            {data.map(project => (
              <div className={classes.AbsenteesRow} key={project.project_id}>
                <Typography style={{ paddingRight: "5px" }}>
                  {project?.project_name ?? "Not Mentioned"}
                </Typography>

                <div className={classes.ClockHours}>
                  {project?.time_logged?.map((time, index) => {
                    const formatIST = dateString =>
                      new Date(dateString).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        hour12: false,
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit"
                      });

                    return (
                      <Typography
                        key={index}
                        style={{ display: "flex", gap: "8px", width: "max-content" }}
                      >
                        <span>{formatIST(time?.createdAt)}</span> - 
                        <span>{formatIST(time?.updatedAt)}</span>  
                        <span>( {formatDuration(time?.time_logged)} )</span>
                      </Typography>
                    );
                  })}
                </div>

                <Typography style={{ paddingLeft: "5px" }}>
                  {project?.time_logged?.length > 0 &&
                  project?.time_logged[project.time_logged.length - 1]?.time_logged === 0
                    ? "Working"
                    : formatDuration(
                        project?.time_logged?.reduce(
                          (sum, log) => sum + (log?.time_logged || 0),
                          0
                        )
                      )}
                </Typography>

                      <NotesIcon
                        style={{cursor:"pointer"}}
                        onClick={() => handleOpenNotes(project?.time_logged)}
                        sx={{
                          ml: 1,
                        }}
                      />
              </div>
            ))}

            <div
              className={classes.AbsenteesRow}
              style={{
                fontWeight: "600",
                marginTop: "10px"
              }}
            >
              <Typography style={{ paddingLeft: "5px" }}>
                Total Time
              </Typography>

              <div className={classes.ClockHours}></div>

              <Typography style={{ paddingLeft: "2px" }}>
                {formatDuration(
                  data.reduce((total, project) => {
                    return (
                      total +
                      project.time_logged?.reduce(
                        (sum, log) => sum + (log?.time_logged || 0),
                        0
                      )
                    );
                  }, 0)
                )}
              </Typography>
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "20px" }}>
            <Typography variant="body2" color="textSecondary">
              No time logs found for the selected employee/date.
            </Typography>
          </div>
        )}

          </Grid>
        </DialogContent>
        : 
          <div style={{ display: "flex", justifyContent: "center", padding: "20px" }}>
            <CircularProgress />
          </div>
        }
        <DialogActions>
            <Button variant="outlined" onClick={() => handleCloseAction()}>
              Cancel
            </Button>
        </DialogActions>
    </Dialog>
              {openNotes?.open && (
                        <ProjectNotes
                          display={false}
                          readOnly={true}
                          openStatus={openNotes}
                          // setIsreadOnly={(e) => setReadOnlyNotes(e)}
                          handleCloseAction={() =>
                            setOpenNotes({
                              open: false,
                              id: null,
                              notes: null,
                              title: "",
                            })
                          }
                        />
                      )}
    </>
  );
}

