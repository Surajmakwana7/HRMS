import React, { useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Typography,
  Box,
  Tab
} from "@mui/material";
import TabContext from '@mui/lab/TabContext';
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';
import { makeStyles } from "@mui/styles";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import CloseIcon from "@mui/icons-material/Close";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import { AI_getAbsentees } from "APIs/leave";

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

  AbsenteesRow:{
    display:'flex',
    flexDirection:'row',
    justifyContent: 'center'
  },
  AbsenteesHeading:{
    display:'flex',
    flexDirection:'row',
    justifyContent: 'center',
    '&>p':{
      fontSize:'1rem'
    }
  },
  loading:{
    textAlign:'center',
    fontSize:'1rem'
  },
  noAbsentees:{
    textAlign:'center',
    fontSize:'1rem',
    borderBottom: "none",
    justifyContent: "center"
  }
}));

const AbsenteesHeading = () => {
  const classes = useStyle();
  return (
    <div className={classes.AbsenteesHeading} >
      <Typography style={{ fontWeight: 600 }}> Full-Day Absentees </Typography>
      <Typography style={{ fontWeight: 600 }}> Half-Day Absentees </Typography>
    </div>
  );
};

const AbsenteesRow = ({ data }) => {
  const classes = useStyle();
  return (
    <div className={classes.AbsenteesRow}>
    </div>
  );
};

const AbsenteesDashboard = ({
  openStatus,
  handleCloseAction = () => {},
  type,
}) => {
  const classes = useStyle();
  const AbsenteeReduxState = useInstance(AI_getAbsentees);
  const [value, setValue] = React.useState('1');

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };
  useEffect(()=>{
    AI_getAbsentees.call()
  },[openStatus])

  const fullDayAbsentees = AbsenteeReduxState?.data?.AbsenteeNames?.fullDayAbsenteeNames || [];
  const halfDayAbsentees = AbsenteeReduxState?.data?.AbsenteeNames?.halfDayAbsenteeNames || [];
  const tomorrow = {
    fullDayAbsentees: AbsenteeReduxState?.data?.AbsenteeNames?.tomorrow?.fullDayAbsenteeNames || [],
    halfDayAbsentees: AbsenteeReduxState?.data?.AbsenteeNames?.tomorrow?.halfDayAbsenteeNames || []
  }

  const styleChange = (preference) => {
    if (preference === "firstHalf") {
      return "First-Half";
    } else if (preference === "secondHalf") {
      return "Second-Half";
    } else {
      return preference;
    }
  }

  const getnextDayName = () => {
    const isWeekend = (date) => [0, 6].includes(date.getDay());
    let nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 1);
    if (isWeekend(nextDate)) {
      return "Monday"
    }else{
      return "Tomorrow"
    }
  }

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
            Absentees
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
        {AbsenteeReduxState.loading && <p className={classes.loading}>Fetching Data...</p>}
      </Grid>
      <Box sx={{ width: '100%', typography: 'body1' }}>
      <TabContext value={value}>
        <Box>
          <TabList onChange={handleChange} aria-label="Absentees">
            <Tab label="Today" value="1" />
            <Tab label={getnextDayName()} value="2" />
          </TabList>
        </Box>
        <TabPanel value="1" style={{padding: "0px"}}> 
          {!AbsenteeReduxState.loading && (
    <div className={classes.hrLeaveTable}>
      {fullDayAbsentees?.length == 0 && halfDayAbsentees?.length == 0 ? ( <p className={classes.noAbsentees}>No absentees for today</p>) : 
(
  <>
  {fullDayAbsentees?.length > 0 ? (
  <>
  <div className={classes.AbsenteesHeading}>
    <Typography style={{ fontWeight: 600 }}> Full-Day </Typography>
  </div>  
    {fullDayAbsentees?.map((absentee, index) => (
      <div key={index} className={classes.AbsenteesRow}>
        <Typography>{absentee.firstName} {absentee.lastName}</Typography>
      </div>
   
    ))}
 </>
) : (
  null
)}
<br />
{halfDayAbsentees?.length > 0 ? (
  <>
  {/* <Divider /> */}
  <div className={classes.AbsenteesHeading}>
    <Typography style={{ fontWeight: 600 }}> Half-Day </Typography>
    </div>
    {halfDayAbsentees?.map((absentee, index) => (
      <div key={index} className={classes.AbsenteesRow}>
        <Typography>{absentee.firstName} {absentee.lastName} ({styleChange(absentee.preference)}) </Typography>
      </div>
    ))}
  </>
) : (
  null
)}
</>
)
      }
        
    </div>
  )}
  </TabPanel>
        <TabPanel value="2" style={{padding: "0px"}}>
        {!AbsenteeReduxState.loading && (
    <div className={classes.hrLeaveTable}>
      {tomorrow.fullDayAbsentees?.length == 0 && tomorrow.halfDayAbsentees?.length == 0 ?
         (
         <p className={classes.noAbsentees}>{`No absentees for ${getnextDayName()}`}</p>
        ) 
        : 
      (
        <>
        {tomorrow.fullDayAbsentees?.length > 0 ? (
        <>
        <div className={classes.AbsenteesHeading}>
          <Typography style={{ fontWeight: 600 }}> Full-Day </Typography>
        </div>  
          {tomorrow.fullDayAbsentees?.map((absentee, index) => (
            <div key={index} className={classes.AbsenteesRow}>
              <Typography>{absentee.firstName} {absentee.lastName}</Typography>
            </div>
         
          ))}
       </>
      ) : (
        null
      )}
      <br />
      {tomorrow.halfDayAbsentees?.length > 0 ? (
        <>
        <div className={classes.AbsenteesHeading}>
          <Typography style={{ fontWeight: 600 }}> Half-Day </Typography>
          </div>
          {tomorrow.halfDayAbsentees?.map((absentee, index) => (
            <div key={index} className={classes.AbsenteesRow}>
              <Typography>{absentee.firstName} {absentee.lastName} ({styleChange(absentee.preference)}) </Typography>
            </div>
          ))}
        </>
      ) : (
        null
      )}
      </>
      )
      }
    </div>
  )}
        </TabPanel>
      </TabContext>
    </Box>
      </DialogContent>
    </Dialog>
  );
};

export default AbsenteesDashboard;
