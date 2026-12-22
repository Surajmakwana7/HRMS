import React from "react";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import moment from "moment";
import { useEffect, useState } from "react";
import { makeStyles } from "@mui/styles";
import { Typography, Popover } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useLayoutEffect } from "react";

const useStyle = makeStyles((theme) => ({
  psAdvanceDateRangeSelector: {
    maxWidth: 250,
    minWidth: 250,
    borderRadius: 4,
    border: `1px solid ${theme.palette.grey[300]}`,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    position: "relative",
    height: "2.3rem",
    marginLeft: "1%",
    "&>p": {
      paddingLeft: 10,
      paddingTop: "1px",
    },
    "&>svg": {
      width: 20,
      height: 20,
      marginLeft: "65px",
    },
  },
  closeIconButton: {
    position: "absolute",
    right: 45,
    color: theme.palette.grey[500],
  },
}));
const DatePickerComponent = (props) => {
  const { onChange } = props;
  const classes = useStyle();
  const [openDate, setOpenDate] = useState(false);
  const dateInputRage = React.useRef(null);
  const [state, setState] = useState([
    {
      startDate: "",
      endDate: "",
      key: "selection",
      showDateDisplay: false,
    },
  ]);

  const [selectedDayRange, setSelectedDayRange] = React.useState({
    from: null,
    to: null,
  });
  const startDate = state[0].startDate;
  const endDate = state[0].endDate;
  const formattedStartDate = state[0].startDate ? moment(state[0]?.startDate).format("DD-MM-YY") : "";
  const formattedEndDate = state[0].endDate ? moment(state[0]?.endDate).format("DD-MM-YY") : "";
  useEffect(() => {
    if (selectedDayRange.from && selectedDayRange.to) {
      const startDate = new Date(
        selectedDayRange.from.year,
        selectedDayRange.from.month - 1,
        selectedDayRange.from.day
      );
      const endDate = new Date(
        selectedDayRange.to.year,
        selectedDayRange.to.month - 1,
        selectedDayRange.to.day
      );

      setState([
        {
          startDate: startDate,
          endDate: endDate,
          key: "selection",
          showDateDisplay: false,
        },
      ]);
    }
  }, [selectedDayRange]);
  const handleResetDate = (e) => {
    if (startDate && endDate) {
      e.preventDefault();
      setOpenDate(false);
      setState([
        {
          startDate: "",
          endDate: "",
          key: "selection",
          showDateDisplay: false,
        },
      ]);
      setSelectedDayRange({
        from: null,
        to: null,
      });
    }
  };

  useLayoutEffect(() => {
    onChange(formattedStartDate, formattedEndDate);
  }, [state]);
  return (
    <>
      <div ref={dateInputRage} className={classes.psAdvanceDateRangeSelector}>
        <Typography onClick={() => setOpenDate(!openDate)}>
          {!startDate && !endDate ? (
            <>
              <span>Select a date range</span>
            </>
          ) : (
            `${moment(state[0].startDate).format("DD-MM-YY")} to ${moment(
              state[0].endDate
            ).format("DD-MM-YY")}`
          )}
        </Typography>
        <CloseIcon
          className={classes.closeIconButton}
          onClick={(e) => handleResetDate(e)}
        />
        <CalendarMonthIcon onClick={() => setOpenDate(!openDate)} />
      </div>
      <Popover
        anchorEl={dateInputRage.current}
        open={openDate}
        onClose={() => setOpenDate(false)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "right",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "right",
        }}
      >
        <Calendar
          value={selectedDayRange}
          onChange={setSelectedDayRange}
          colorPrimary="rgb(var(--color-primary))"
          colorPrimaryLight="rgb(var(--color-primary-soft))"
          shouldHighlightWeekends
        />
      </Popover>
    </>
  );
};

export default DatePickerComponent;
