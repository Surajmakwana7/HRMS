import React, { useEffect, useLayoutEffect, useState } from "react";
import { makeStyles } from "@mui/styles";
import { Grid, IconButton, Typography } from "@mui/material";
import { useStorePageName } from "utils/CustomHook";
import { useFormik } from "formik";
import CommonTexField from "components/common-component/textField";
import * as yup from "yup";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import { useInstance } from "easy-redux-http-call";
import { AI_findEmployeeFromEastTimeId, AI_getEmployee } from "APIs/employee";
import { useParams, useNavigate } from "react-router-dom";
import {
  AI_all_employee_attendance_data,
  AI_getUserData,
  AI_monthly_attendance_report,
  AI_send_forgot_punch_mail,
} from "APIs/user";
import { Switch } from "@mui/material";
import SearchTextField from "components/common-component/SearchTextField";
import CommonToolTip from "components/common-component/Tooltip";
import EmployeeChart from "./HorizonatalChar";
import { useAIEventHandler } from "easy-redux-http-call";
import { DataGrid } from "@mui/x-data-grid";
import { DemoContainer } from "@mui/x-date-pickers/internals/demo";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { ReactComponent as DownloadIcon } from "assets/images/icons/download-arrow.svg";
import { exportToExcel } from "utils/HelperFuncation";

const useStyle = makeStyles((theme) => ({
  mainContainer: {
    display: "inline-flex",
    // gridTemplateColumns: "repeat(3,1fr)",
    // gap: "20px",
    // width: "100%",
    [theme.breakpoints.down("md")]: {
      display: "grid",
    },
    // [theme.breakpoints.between("xs", "sm")]: {
    //   gridTemplateColumns: "repeat(1,1fr)",
    // },
  },
  button: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    marginTop: 10,
  },
  loading: {
    display: "flex",
    position: "absolute",
    justifyContent: "center",
    width: "100%",
    alignItems: "center",
    marginTop: "50px",
  },
  hrDeleteBtn: {
    textAlign: "right",
    padding: "10px",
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
  downloadIcon: {
    marginTop: "18px",
    cursor: "pointer",
    width: "40px",
    transition: "transform 0.2s ease-in-out",
    "&:hover": {
      transform: "scale(1.2)",
    },
    color: theme.palette.primary.main,
  },
  dateComponentStyle: {
    width: "100%",
    "& input[type='date']::-webkit-calendar-picker-indicator": {
      fill: "rgb(var(--color-text) / 0.04)",
      width: "20px",
      height: "20px",
      borderWidth: "thin",
      backgroundRepeat: "no-repeat",
    },
  },
  fullNameStyle: {
    cursor: "pointer",
  },
  dataGridContainer:{
    fontSize: "14px",
    fontFamily: "sans-serif",
    "&> div": {
      "&> div": {
        maxHeight:"100% !important"
      },
    },
  }
}));

const gridStyles = {
  fontSize: "14px", // Change font size
  fontFamily: "sans-serif", // Change font family
};
function CustomNoRowsOverlay() {
  return (
    <div style={{ width: "100%", textAlign: "center", padding: "16px" }}>
      <p>No data available</p>
    </div>
  );
}

const GeneralAttendance = () => {
  // css
  const classes = useStyle();

  // for save page name on redux
  useStorePageName({ data: "General Attendance" });
  let { employeeid } = useParams();
  const userData = useInstance(AI_getUserData);
  const allAttendanceData = useInstance(AI_all_employee_attendance_data);
  const sendForgotPunchMail = useInstance(AI_send_forgot_punch_mail);

  // for submit data
  const handleSubmitAttendance = () => {
    handleAllEmployeeHandleData();
  };

  const handleAllEmployeeHandleData = () => {
    AI_all_employee_attendance_data.call({
      params: {
        att_date: values.from_date,
      },
    });
  };

  const [search, setSearch] = React.useState("");
  const [graphView, setGraphView] = useState(false);
  const [checkedIds, setCheckedIds] = React.useState([]);
  const [gridKey, setGridKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);

  const validateSchema = yup.object().shape({
    from_date: yup
      .date()
      .required("From date is required.")
      .test({
        name: "date_check",
        exclusive: false,
        message: "Enter valid date.",
        test: function (value) {
          const todayDate = moment();
          return !moment(value).isAfter(todayDate);
        },
      }),
  });

  const { handleSubmit, handleChange, errors, touched, handleBlur, values } =
    useFormik({
      initialValues: {
        from_date: moment().format("YYYY-MM-DD"),
      },
      validationSchema: validateSchema,
      // onSubmit: handleSubmitAttendance,
    });

  useLayoutEffect(() => {
    if (employeeid || userData?.data?.user?.employee_id) {
      AI_getEmployee.call({
        urlParams: {
          id: employeeid ? employeeid : userData?.data?.user?.employee_id,
        },
      });
    }
  }, [employeeid, userData]);

  const filteredRows =
    search && search.trim() !== "" // Check if search text is provided and not empty
      ? (Array.isArray(allAttendanceData?.data)
          ? allAttendanceData?.data
          : []
        ).filter((row) =>
          row.full_name.toLowerCase().includes(search.toLowerCase())
        )
      : Array.isArray(allAttendanceData?.data)
      ? allAttendanceData?.data
      : [];

  const [page, setPage] = React.useState(0);
  const [rowsPerPage, setRowsPerPage] = React.useState(10);

  const emptyRows =
    page > 0
      ? Math.max(0, (1 + page) * rowsPerPage - allAttendanceData?.data?.length)
      : 0;

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleSearch = (event) => {
    setSearch(event.target.value);
  };
  const handleCheckboxClick = (id) => {
    setCheckedIds(id);
  };

  const handleSendForgotPuchMail = () => {
    AI_send_forgot_punch_mail.call({
      params: {
        user: checkedIds,
        forgot_date: moment(values.from_date).format("DD MMMM yyyy"),
      },
    });
  };

  useEffect(() => {
    const todayDate = moment();
    if (!moment(values.from_date).isAfter(todayDate)) {
      handleSubmitAttendance();
    }
  }, [values.from_date]);

  const handleDownloadReport = () => {
    const customDate = moment(selectedDate);
    const month = customDate.month() + 1;
    const year = customDate.year();
    AI_monthly_attendance_report.call({
      params: {
        month: month,
        year: year,
      },
    });
  };
  useAIEventHandler(AI_send_forgot_punch_mail, {
    onSuccess: () => {
      setCheckedIds([]);
      setGridKey((prev) => prev + 1);
    },
  });

  const navigate = useNavigate();
  const handleRedirect = (id) => {
    AI_findEmployeeFromEastTimeId.call({
      urlParams: {
        id: id,
      },
    });
  };

  useAIEventHandler(AI_findEmployeeFromEastTimeId, {
    onSuccess: (data) => {
      navigate(`/employee/${data.data.id}/details`);
      localStorage.setItem("activeMenuItem", "emplyoee-details");
      localStorage.setItem("employee-view", "Attendance");
    },
  });
  const columns = [
    { field: "emp_code", headerName: "Emp Code", minWidth: 200 },
    {
      field: "full_name",
      headerName: "Name",
      minWidth: 300,
      renderCell: (params) => (
        <Typography
          className={classes.fullNameStyle}
          onClick={() => handleRedirect(params.row.emp_code)}
        >
          {params.value}
        </Typography>
      ),
    },
    {
      field: "punch_in",
      headerName: "Punch In",
      type: "time",
      minWidth: 200,
    },
    {
      field: "punch_out",
      headerName: "Punch Out",
      minWidth: 200,
    },
    {
      field: "totalminutes",
      headerName: "Total Minute",
      minWidth: 200,
      valueGetter: (params) =>
        `${Math.floor(params.row.totalminutes / 60)}h ${Math.round(
          params.row.totalminutes % 60
        )}m`,
    },
  ];

  const handleDateChange = (date) => {
    setSelectedDate(date);
  };

  useAIEventHandler(AI_monthly_attendance_report, {
    onSuccess: (data) => {
      const tempData = data.data.map((data) => ({
        "Employee code": data.emp_code,
        "Employee Name": data.full_name,
        Date: data.punch_date,
        "Week Day": data.weekday,
        "First Punch": data.punch_in,
        "Last Punch": data.punch_out,
        "Department Name": data.dept_name,
        "Total Time": `${Math.floor(data.totalminutes / 60)}:${Math.round(
          data.totalminutes % 60
        )}`,
        Notes: data?.notes,
      }));
      const customDate = moment(selectedDate);
      const month = customDate.month() + 1;
      const year = customDate.year();
      exportToExcel(tempData, `${month}-${year}-attendance-report`);
    },
  });

  useEffect(() => {
    setSelectedDate(moment());
  }, []);
  const currentDate = new Date().toISOString().split("T")[0];
  return (
    <form onSubmit={handleSubmit}>
      <Grid className={classes.mainContainer}>
        <CommonTexField
          type="date"
          name="from_date"
          onChange={(e) => handleChange(e)}
          value={values.from_date}
          error={
            touched?.from_date && errors?.from_date !== undefined ? true : false
          }
          className={classes.dateComponentStyle}
          helperText={touched?.from_date && errors?.from_date}
          onBlur={handleBlur}
          max={currentDate}
        />

        <Grid className={classes.datePickerContainer}>
          <LocalizationProvider dateAdapter={AdapterMoment}>
            <DemoContainer components={["DatePicker", "DatePicker"]}>
              <DatePicker
                className={classes.datePickerStyle}
                value={selectedDate}
                onChange={handleDateChange}
                views={["year", "month"]}
              />
            </DemoContainer>
          </LocalizationProvider>
          <CommonToolTip title="Downaload Monthly Attendance Report">
            <IconButton className={classes.downloadIcon}>
              <DownloadIcon onClick={() => handleDownloadReport()} />
            </IconButton>
          </CommonToolTip>
        </Grid>
      </Grid>
      <Grid className={classes.hrDeleteBtn}>
        {!graphView && (
          <SearchTextField search={search} handleSearch={handleSearch} />
        )}
        {filteredRows.length > 0 && (
          <CommonToolTip title={graphView ? "Table View" : "Graph View"}>
            <Switch
              onChange={() => setGraphView(!graphView)}
              checked={graphView ? true : false}
            />
          </CommonToolTip>
        )}
        {checkedIds.length > 0 && (
          <CommonButton
            loading={sendForgotPunchMail.loading}
            variant="contained"
            disabled={sendForgotPunchMail.loading}
            onClick={() => handleSendForgotPuchMail()}
          >
            Send Mail
          </CommonButton>
        )}
      </Grid>
      {!graphView ? (
        <div>
          <DataGrid
            className={classes.dataGridContainer}
            key={gridKey}
            getRowId={(row) => row.emp_code}
            rows={filteredRows || []}
            columns={columns}
            initialState={{
              pagination: {
                paginationModel: { page: 0, pageSize: 10 },
              },
              sorting: {
                sortModel: [{ field: "emp_code", sort: "asc" }],
              },
            }}
            getRowHeight={() => "100px"}
            pageSizeOptions={[10, 30, 50, 80]}
            checkboxSelection
            disableColumnMenu
            disableRowSelectionOnClick
            disableColumnSelector
            disableSelectionOnClick
            // style={gridStyles}
            onRowSelectionModelChange={handleCheckboxClick}
            selectionModel={checkedIds}
            components={{
              NoRowsOverlay: CustomNoRowsOverlay,
            }}
          />
        </div>
      ) : allAttendanceData.loading ? (
        <Grid className={classes.loadingText}>
          Please wait graph is creating...
        </Grid>
      ) : (
        <EmployeeChart
          data={allAttendanceData?.data ? allAttendanceData?.data : []}
        />
      )}
    </form>
  );
};

export default GeneralAttendance;
