import React, { useEffect, useRef, useState } from "react";
import { makeStyles } from "@mui/styles";
import { Grid } from "@mui/material";
import { useStorePageName } from "utils/CustomHook";
import { useInstance } from "easy-redux-http-call";
import {
  AI_getHolidaysList,
  AI_addHolidays,
  AI_updateHolidays,
} from "APIs/holidays";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import HolidayRow from "./HolidayRow";
import { generateRandomString } from "utils/HelperFuncation";
import CommonButton from "components/common-component/Button";
import { useSelector } from "react-redux";
import NoDataFound from "components/common-component/NoDataFound";
import html2pdf from "html2pdf.js";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
  button: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    marginTop: 10,
  },
  loadingText: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "rgb(var(--color-text))",
    textAlign: "center",
    padding: "10px",
    marginTop: "50px",
  },
  datePickerStyle: {
    marginTop: "10px !important",
    width: "100%",
    "& .MuiInputBase-input": {
      padding: "8.5px 8px 7.5px 12px !important",
    },
  },
  datePickerContainer: {
    display: "flex",
    gap: "5px",
    width: "100%",
    marginLeft: "15px",
    [theme.breakpoints.down("md")]: {
      "&>div": {
        width: "100%",
      },
    },
  },
  fullNameStyle: {
    cursor: "pointer",
  },
  holidaysListContainer: {
    marginTop: 36,
  },
  exportPDFTableStyle: {
    width: 786,
    height: 1112,
    display: "flex",
    justifyContent: "start",
    alignItems: "center",
    flexDirection: "column",
    // Exported as a PDF, so it stays dark-on-light in every mode.
    background: "#f5f5f5",
    color: "#262626",
    position: "relative",
    "& > h2": {
      margin: "200px auto 60px",
      "& > hr": {
        margin: "0px",
        height: "2px",
        background: "#000",
      },
    },
    "& > table": {
      "border-collapse": "collapse",
      "& th": {
        minWidth: 200,
        padding: 8,
      },
      "& td": {
        minWidth: 200,
        padding: 6,
      },
    },
  },
}));

const Holidays = () => {
  // css
  const classes = useStyle();

  // for save page name on redux
  useStorePageName({ data: "Holidays" });
  const user = useSelector((state) => state.userReducer.userData);
  const holidaysReduxState = useInstance(AI_getHolidaysList);

  const [editMode, setEditMode] = useState(false);
  const [selectedYear, setselectedYear] = useState(null);
  const [holidayData, setHolidayData] = useState({
    holidays: [],
  });

  const [errorData, setErrorData] = useState([]);

  useEffect(() => {
    if (holidaysReduxState.data) {
      setHolidayData(holidaysReduxState.data);
    } else
      setHolidayData({
        holidays: [],
      });
  }, [holidaysReduxState.data]);

  const getCalenderData = (date) => {
    let dateObj = moment(date);
    setselectedYear(dateObj);
    AI_getHolidaysList.call({
      params: {
        year: dateObj.year(),
      },
    });
  };

  useEffect(() => {
    getCalenderData(moment());
  }, []);

  const handleUpdate = (data) => {
    setHolidayData((prev) => {
      return {
        ...prev,
        holidays: prev?.holidays.map((h) => {
          if (h.id == data.id) {
            return data;
          } else return h;
        }),
      };
    });
  };

  const handleAddNewRow = () => {
    setHolidayData((prev) => {
      return {
        ...prev,
        holidays: [
          ...prev?.holidays,
          {
            id: generateRandomString(),
            date: moment(),
            description: "",
          },
        ],
      };
    });
  };

  const handleDeleteRow = (deleteId) => {
    setHolidayData((prev) => {
      return {
        ...prev,
        holidays: prev?.holidays.filter((h) => h.id !== deleteId),
      };
    });
  };

  const handleSubmit = () => {
    let error = [];

    let temp = holidayData.holidays.map((d) => {
      if (d.description.trim() == "") {
        error.push({
          id: d.id,
          error: "Please enter Holiday name",
        });
      }
    });

    if (error.length > 0) {
      return setErrorData(error);
    }

    if (holidayData.id) {
      AI_updateHolidays.call({
        urlParams: {
          id: holidayData.id,
        },
        params: {
          year: selectedYear.year(),
          holidays: JSON.stringify(holidayData?.holidays),
        },
      });
    } else {
      AI_addHolidays.call({
        params: {
          year: selectedYear.year(),
          holidays: JSON.stringify(holidayData?.holidays),
        },
      });
    }
    setEditMode(false);
  };

  const handleCancel = () => {
    setEditMode(false);
    if (holidaysReduxState.data) {
      setHolidayData(holidaysReduxState.data);
    } else
      setHolidayData({
        holidays: [],
      });
  };

  const removeErrorOnFocus = (id) => {
    setErrorData((prev) => prev.filter((p) => p.id !== id));
  };

  const handleExportHolidays = () => {
    const element = document.getElementById("your-html-element-id");
    var options = {
      jsPDF: {
        format: "a4",
      },
      html2canvas: { scale: 4 },
      margin: 1,
      image: { type: "jpeg", quality: 1 },
    };
    html2pdf()
      .set(options)
      .from(element)
      .toPdf()
      .save(`List_of_holidays_for_${selectedYear.year()}.pdf`);
  };

  return (
    <Grid container>
      <Grid item md={2.5} className={classes.datePickerContainer}>
        <LocalizationProvider dateAdapter={AdapterMoment}>
          <DemoContainer components={["DatePicker", "DatePicker"]}>
            <DatePicker
              className={classes.datePickerStyle}
              value={selectedYear}
              onChange={(e) => getCalenderData(e)}
              openTo="year"
              views={["year"]}
            />
          </DemoContainer>
        </LocalizationProvider>
      </Grid>
      <Grid
        item
        md={1}
        style={{
          display: "flex",
          justifyContent: "start",
          alignItems: "end",
        }}
      >
        {!editMode &&
          !(user?.data?.user && user?.data?.user?.only_employee_view) && (
            <CommonButton onClick={() => setEditMode(true)}>Edit</CommonButton>
          )}
      </Grid>
      <Grid
        item={2}
        style={{
          display: "flex",
          justifyContent: "start",
          alignItems: "end",
        }}
      >
        <CommonButton onClick={() => handleExportHolidays()} variant="outlined">
          Export to PDF
        </CommonButton>
      </Grid>
      <Grid md={8} item className={classes.holidaysListContainer}>
        <HolidayRow type="heading" editMode={editMode} />
        {holidayData?.holidays.map((data, index) => {
          return (
            <HolidayRow
              type="edit"
              errorData={errorData.find((a) => a.id == data.id)}
              index={index}
              key={data.id}
              data={data}
              editMode={editMode}
              handleDeleteRow={handleDeleteRow}
              handleUpdate={handleUpdate}
              removeErrorOnFocus={removeErrorOnFocus}
              selectedYear={selectedYear}
            />
          );
        })}
        <HolidayRow
          type="add"
          editMode={editMode}
          handleAddNewRow={handleAddNewRow}
          selectedYear={selectedYear}
        />
        <HolidayRow
          type="submit"
          editMode={editMode}
          handleCancel={handleCancel}
          handleSubmit={handleSubmit}
        />
        {holidayData?.holidays.length == 0 && (
          <Grid container>
            <Grid item md={9}>
              <NoDataFound />
            </Grid>
          </Grid>
        )}
      </Grid>

      <div
        style={{
          position: "fixed",
          zIndex: 1,
          top: 300,
          visibility: "hidden",
        }}
      >
        <div
          id={"your-html-element-id"}
          className={classes.exportPDFTableStyle}
        >
          <h2>
            List of Holidays for {selectedYear?.year()} <hr />
          </h2>

          <table border="1">
            <thead>
              <tr>
                <th>DATE</th>
                <th>DAY</th>
                <th>OCCASION</th>
              </tr>
            </thead>
            <tbody>
              {holidayData?.holidays.map((data) => (
                <tr>
                  <td>{moment(data.date).format("DD MMMM")}</td>
                  <td>{moment(data.date).format("dddd")}</td>
                  <td>{data.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Grid>
  );
};

export default Holidays;
