import React from "react";
import { makeStyles } from "@mui/styles";
import { Grid, IconButton, Typography } from "@mui/material";
import CommonTexField from "components/common-component/textField";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { ReactComponent as DeleteIcon } from "assets/images/icons/DeleteIcon.svg";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import CommonButton from "components/common-component/Button";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
  hoidayRowContainer: {
    margin: "16px 0px",
    "& > div": {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      marginRight: "12px",
    },
  },
  hoidayRowInput: {
    "& > div": {
      marginTop: "0px !important",
    },
  },
  datePickerStyle: {
    "& > div": {
      padding: "0px",
      marginTop: "0px !important",
      width: "100%",
      "& > div": {
        width: "100%",
      },
      "& .MuiInputBase-input": {
        padding: "8.5px 8px 7.5px 12px !important",
      },
    },
  },
  addHolidayRowContainer: {
    cursor: "pointer",
    margin: "16px 0px",
    display: "flex",
    alignItems: "center",
    "& > div": {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      background: "rgb(var(--color-border))",
    },
  },
}));

const HolidayRow = ({
  type,
  data,
  index,
  editMode,
  errorData,
  selectedYear,
  handleUpdate = () => {},
  handleDeleteRow = () => {},
  handleAddNewRow = () => {},
  handleSubmit = () => {},
  handleCancel = () => {},
  removeErrorOnFocus = () => {},
}) => {
  const classes = useStyle();

  if (type == "add" && editMode) {
    return (
      <Grid
        container
        onClick={() => handleAddNewRow()}
        className={classes.addHolidayRowContainer}
      >
        <Grid item md={11}>
          <IconButton>
            <AddIcon />
          </IconButton>
        </Grid>
      </Grid>
    );
  } else if (type == "submit" && editMode) {
    return (
      <Grid container className={classes.addHolidayRowContainer}>
        <CommonButton
          variant="outlined"
          onClick={() => handleCancel()}
          style={{ marginRight: 16 }}
        >
          Cancel
        </CommonButton>
        <CommonButton onClick={() => handleSubmit()}>Save</CommonButton>
      </Grid>
    );
  } else if (type == "edit") {
    return (
      <Grid container className={classes.hoidayRowContainer}>
        <Grid item md={1}>
          <Typography>{index + 1}</Typography>
        </Grid>
        {editMode ? (
          <>
            <Grid item md={4} className={classes.datePickerStyle}>
              <LocalizationProvider dateAdapter={AdapterMoment}>
                <DemoContainer components={["DatePicker", "DatePicker"]}>
                  <DatePicker
                    name="date"
                    value={moment(data.date)}
                    disabled={!editMode}
                    onChange={(value) =>
                      handleUpdate({
                        ...data,
                        date: moment(value),
                      })
                    }
                    minDate={moment(`${selectedYear.year()}-01-01`)}
                    maxDate={moment(`${selectedYear.year()}-12-31`)}
                    openTo="day"
                    views={["day", "month"]}
                  />
                </DemoContainer>
              </LocalizationProvider>
            </Grid>
            <Grid item md={5} className={classes.hoidayRowInput}>
              <CommonTexField
                name="description"
                type="text"
                placeholder="Enter Holiday"
                disabled={!editMode}
                value={data?.description}
                onChange={(e) =>
                  handleUpdate({
                    ...data,
                    description: e.target.value,
                  })
                }
                error={errorData}
                helperText={errorData?.error}
                onFocus={() => removeErrorOnFocus(data.id)}
              />
            </Grid>
            <Grid item md={1}>
              <IconButton onClick={() => handleDeleteRow(data.id)}>
                <DeleteIcon />
              </IconButton>
            </Grid>
          </>
        ) : (
          <>
            <Grid
              item
              md={4}
              style={{
                justifyContent: "start",
                paddingLeft: "4rem",
              }}
            >
              <Typography>
                {moment(data.date).format("DD MMM YYYY, dddd")}
              </Typography>
            </Grid>
            <Grid
              item
              md={5}
              style={{
                justifyContent: "start",
                paddingLeft: "9rem",
              }}
            >
              <Typography>{data?.description}</Typography>
            </Grid>
          </>
        )}
      </Grid>
    );
  } else if (type == "heading") {
    return (
      <Grid
        container
        className={classes.hoidayRowContainer}
        style={{
          borderBottom: "1px solid rgb(var(--color-border))",
          paddingBottom: 12,
        }}
      >
        <Grid item md={1}>
          <Typography>Sr.</Typography>
        </Grid>
        <Grid item md={4}>
          <Typography>Date</Typography>
        </Grid>
        <Grid item md={5}>
          <Typography>Holiday Name</Typography>
        </Grid>
        {editMode && (
          <Grid item md={1}>
            <Typography>Action</Typography>
          </Grid>
        )}
      </Grid>
    );
  } else return null;
};

export default HolidayRow;
