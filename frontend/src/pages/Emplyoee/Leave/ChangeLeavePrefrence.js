import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  Radio,
  RadioGroup,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import CloseIcon from "@mui/icons-material/Close";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import { useEffect, useState } from "react";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import CommonToolTip from "components/common-component/Tooltip";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";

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
  dialogTitle: {
    display: "flex",
    gap: "10px",
  },
  closeIconButton: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  dialogContent: {
    display: "flex",
    justifyContent: "end",
    gap: "10px",
  },
  displayDate: {
    display: "flex",
    justifyContent: "space-between",
  },
  hrDialogSubTitle: {
    textAlign: "left",
  },
  hrRadio: {
    display: "grid",
    "&>div": {
      gap: "26px",
    },
  },
  hrDialogBtn: {
    display: "flex",
    justifyContent: "end",
    margin: "10px",
  },
}));
const ChangeLeavePrefrence = ({
  open,
  handleClose = () => {},
  setAllLeaveDates,
  allLeaveDates = [],
  extra = false,
}) => {
  const classes = useStyle();

  const [newLeaveDates, setNewLeaveDates] = useState(allLeaveDates);

  const handleSave = () => {
    handleClose();
  };
  const handleDateChange = (date, value) => {
    setAllLeaveDates((prevLeaveValues) =>
      prevLeaveValues.map((leaveValue) =>
        leaveValue.date === date
          ? { ...leaveValue, leaveValue: value }
          : leaveValue
      )
    );
  };

  useEffect(() => {
    if (!extra) {
      let temp = [];
      if (allLeaveDates.length > 0) {
        allLeaveDates.map((date) => {
          const newDate = moment(date.date);
          const dayOfWeek = newDate.day();
          // if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            const formattedDate = newDate.format("LL");
            temp.push({
              date: formattedDate,
              leaveValue: date.leaveValue,
              id: date?.id,
              leave_id: date?.leave_id
            });
          // }
        });
        setNewLeaveDates(temp);
      } else {
        setNewLeaveDates([]);
      }
    }
  }, [extra, allLeaveDates, open]);

  const handleDeleteDate = (id, leave_id, date) => {
    const filterDate = allLeaveDates.filter((date) => date.id !== id)
    setAllLeaveDates(filterDate);
  };

  const deleteDateFromLeave = ({id, leave_id, date}) => {
    return (
      <CommonToolTip title="Delete">
        <IconButton onClick={() => handleDeleteDate(id, leave_id, date)} color="error" style={{height: "auto"}}>
          <DeleteIcon height={20} width={20} htmlcolor="rgb(var(--color-tone-red))" />
        </IconButton>
      </CommonToolTip>
    );
  };

  return (
    <Dialog open={open} classes={{ paper: classes.dialog }} fullWidth>
      <DialogTitle>
        <div className={classes.dialogTitle}>
          <CalendarMonthIcon />
          <Typography variant="h4" className={classes.hrDialogSubTitle}>
            Change Leave Preference
          </Typography>
        </div>
        <IconButton
          aria-label="close"
          onClick={() => handleClose()}
          className={classes.closeIconButton}
          color="error"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <Grid>
          <div>
            <div></div> {/* DIV added for CSS */}
            <Grid className={classes.dialogContent}>
              <p>Full day</p>
              {/* <p>Half day</p> */}
              <p>First Half</p>
              <p>Second Half</p>
              <p>Delete</p>
            </Grid>
          </div>
          {!extra ? (newLeaveDates.map((data, i) => (
            <div key={i}>
              <Grid className={classes.displayDate}>
                <p>{data.date}</p>
                <FormControl className={classes.hrRadio}>
                  <RadioGroup
                    row
                    aria-labelledby="demo-controlled-radio-buttons-group"
                    name="leave"
                    value={data.leaveValue}
                    onChange={(e) =>
                      handleDateChange(data.date, e.target.value)
                    }
                  >
                    <FormControlLabel
                      className={classes.hrRadioBtn}
                      value="fullday"
                      control={<Radio value="fullday" />}
                    />
                    {/* <FormControlLabel
                      value="halfday"
                      control={<Radio value="halfday" />}
                    /> */}
                    <FormControlLabel
                      className={classes.hrRadioBtn}
                      value="firstHalf"
                      control={<Radio value="firstHalf" />}
                    />
                    <FormControlLabel
                      className={classes.hrRadioBtn}
                      value="secondHalf"
                      control={<Radio value="secondHalf" />}
                    />
                   {deleteDateFromLeave(data)}
                  </RadioGroup>
                </FormControl>
              </Grid>
              <Divider />
            </div>
          ))) : ( 
            allLeaveDates.map((data, i) => (
              <div key={i}>
                <Grid className={classes.displayDate}>
                  <p>{data.date}</p>
                  <FormControl className={classes.hrRadio}>
                    <RadioGroup
                      row
                      aria-labelledby="demo-controlled-radio-buttons-group"
                      name="leave"
                      value={data.leaveValue}
                      onChange={(e) =>
                        handleDateChange(data.date, e.target.value)
                      }
                    >
                      <FormControlLabel
                        className={classes.hrRadioBtn}
                        value="fullday"
                        control={<Radio value="fullday" />}
                      />
                      {/* <FormControlLabel
                        value="halfday"
                        control={<Radio value="halfday" />}
                      /> */}
                      <FormControlLabel
                        className={classes.hrRadioBtn}
                        value="firstHalf"
                        control={<Radio value="firstHalf" />}
                      />
                      <FormControlLabel
                        className={classes.hrRadioBtn}
                        value="secondHalf"
                        control={<Radio value="secondHalf" />}
                      />
                    {deleteDateFromLeave(data)}
                    </RadioGroup>
                  </FormControl>
                </Grid>
                <Divider />
              </div>
            ))
          )}
          <Grid className={classes.hrDialogBtn}>
            <CommonButton onClick={() => handleSave()}>Save</CommonButton>
          </Grid>
        </Grid>
      </DialogContent>
    </Dialog>
  );
};

export default ChangeLeavePrefrence;
