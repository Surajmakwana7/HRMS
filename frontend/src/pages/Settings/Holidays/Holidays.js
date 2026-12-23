import React, { useEffect, useRef, useState } from "react";
import { makeStyles } from "@mui/styles";
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import { useStorePageName } from "utils/CustomHook";
import { useInstance } from "easy-redux-http-call";
import {
  AI_getHolidaysList,
  AI_addHolidays,
  AI_updateHolidays,
} from "APIs/holidays";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import HolidayRow from "./HolidayRow";
import { generateRandomString } from "utils/HelperFuncation";
import CommonButton from "components/common-component/Button";
import { useSelector } from "react-redux";
import NoDataFound from "components/common-component/NoDataFound";
import { printInLight } from "utils/pdf";
import html2pdf from "html2pdf.js";
import moment from "moment";

const useStyle = makeStyles(() => ({
  exportPDFTableStyle: {
    width: 786,
    height: 1112,
    display: "flex",
    justifyContent: "start",
    alignItems: "center",
    flexDirection: "column",
    // Exported as a PDF, so it stays dark-on-light in every mode.
    background: "rgb(var(--color-page))",
    color: "rgb(var(--color-text))",
    position: "relative",
    "& > h2": {
      margin: "200px auto 60px",
      "& > hr": {
        margin: "0px",
        height: "2px",
        background: "rgb(var(--color-text))",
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
      html2canvas: { scale: 4, onclone: printInLight },
      margin: 1,
      image: { type: "jpeg", quality: 1 },
    };
    html2pdf()
      .set(options)
      .from(element)
      .toPdf()
      .save(`List_of_holidays_for_${selectedYear.year()}.pdf`);
  };

  const canEdit = !(user?.data?.user && user?.data?.user?.only_employee_view);

  return (
    <div className="text-text">
      <section className="overflow-hidden card-soft">
        <div className="flex flex-wrap items-center justify-between gap-3 border-0 border-b border-solid border-border/60 p-4">
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <DatePicker
              label="Year"
              value={selectedYear}
              onChange={(e) => getCalenderData(e)}
              openTo="year"
              views={["year"]}
              disabled={editMode}
              slotProps={{ textField: { size: "small" } }}
              sx={{ width: { xs: "100%", sm: 200 } }}
            />
          </LocalizationProvider>
          <div className="flex flex-wrap gap-2">
            {editMode ? (
              <>
                <CommonButton variant="outlined" onClick={handleCancel}>
                  Cancel
                </CommonButton>
                <CommonButton onClick={handleSubmit}>Save</CommonButton>
              </>
            ) : (
              <>
                <CommonButton onClick={handleExportHolidays} variant="outlined">
                  Export to PDF
                </CommonButton>
                {canEdit && (
                  <CommonButton onClick={() => setEditMode(true)}>Edit</CommonButton>
                )}
              </>
            )}
          </div>
        </div>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Sr.</TableCell>
                <TableCell>Date</TableCell>
                <TableCell sx={{ display: { xs: editMode ? "none" : "table-cell", sm: "table-cell" } }}>
                  Day
                </TableCell>
                <TableCell>Holiday name</TableCell>
                {editMode && <TableCell align="right">Action</TableCell>}
              </TableRow>
            </TableHead>
            <TableBody>
              {holidayData?.holidays.map((data, index) => (
                <HolidayRow
                  key={data.id}
                  index={index}
                  data={data}
                  errorData={errorData.find((a) => a.id == data.id)}
                  editMode={editMode}
                  handleDeleteRow={handleDeleteRow}
                  handleUpdate={handleUpdate}
                  removeErrorOnFocus={removeErrorOnFocus}
                  selectedYear={selectedYear}
                />
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {editMode ? (
          <div className="p-4">
            <Button startIcon={<AddIcon />} onClick={handleAddNewRow}>
              Add holiday
            </Button>
          </div>
        ) : (
          holidayData?.holidays.length === 0 && <NoDataFound />
        )}
      </section>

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
    </div>
  );
};

export default Holidays;
