import React, { useLayoutEffect } from "react";
import { makeStyles } from "@mui/styles";
import { Grid } from "@mui/material";
import { useStorePageName } from "utils/CustomHook";
import { useFormik } from "formik";
import CommonTexField from "components/common-component/textField";
import * as yup from "yup";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import BarChart from "./BarChar";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { AI_getEmployee } from "APIs/employee";
import { useParams } from "react-router-dom";
import { AI_employee_punch_detail, AI_getUserData } from "APIs/user";
import { Divider } from "@mui/material";

const useStyle = makeStyles((theme) => ({
  mainContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(3,1fr)",
    gap: "20px",
    width: "100%",
    [theme.breakpoints.down("md")]: {
      gridTemplateColumns: "repeat(2,1fr)",
    },
    [theme.breakpoints.between("xs", "sm")]: {
      gridTemplateColumns: "repeat(1,1fr)",
    },
  },
  button: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    margin: 20,
  },
  textStyle: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "rgb(var(--color-text))",
    textAlign: "center",
    padding: "10px",
    backgroundColor: "rgb(var(--color-page))",
    border: "1px solid rgb(var(--color-border))",
    borderRadius: "5px",
    boxShadow: "0 2px 4px rgb(var(--color-black) / 0.1)",
    marginTop: "50px",
  },
  loading: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "rgb(var(--color-text))",
    textAlign: "center",
    padding: "10px",
    marginTop: "50px",
  },
  graphDivider: {
    border: "2px solid",
    borderRadius: "10px",
    width: "95%",
    display: "flex",
    margin: "auto",
    margin: "25px 0px",
  },
}));

const Attendance = () => {
  // css
  const classes = useStyle();

  // for save page name on redux
  useStorePageName({ data: "Attendance" });
  let { employeeid } = useParams();
  const employeeData = useInstance(AI_getEmployee);
  const userData = useInstance(AI_getUserData);
  const employeeAttendanceData = useInstance(AI_employee_punch_detail);

  // for submit data
  const handleSubmitAttendance = () => {
    fetchAttendanceData();
  };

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
    to_date: yup
      .date()
      .required("To date is required.")
      .test({
        name: "date_check",
        exclusive: false,
        message: "Enter valid date.",
        test: function (value) {
          const todayDate = moment();
          const fromDate = this.resolve(yup.ref("from_date"));
          const toDate = moment(value);
          const dateDiff = toDate.diff(fromDate, "days");
          return (
            !moment(value).isAfter(todayDate) && dateDiff >= 1 && dateDiff <= 31
          );
        },
      }),
  });

  const { handleSubmit, handleChange, errors, touched, handleBlur, values } =
    useFormik({
      initialValues: {
        from_date: moment().subtract(30, "days").format("YYYY-MM-DD"),
        to_date: moment().format("YYYY-MM-DD"),
      },
      validationSchema: validateSchema,
      onSubmit: handleSubmitAttendance,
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

  // fetching attendance data from bio-metric scanner
  const fetchAttendanceData = () => {
    if (employeeData?.data?.easy_time_id) {
      AI_employee_punch_detail.call({
        params: {
          start_date: values.from_date,
          end_date: values.to_date,
          emp_code: employeeData?.data?.easy_time_id,
        },
      });
    }
  };

  useAIEventHandler(AI_getEmployee, {
    onSuccess: () => {
      fetchAttendanceData(values.from_date, values.to_date);
    },
  });
  return (
    <form onSubmit={handleSubmit}>
      {employeeAttendanceData.event &&
      employeeAttendanceData.event === "error" &&
      !employeeAttendanceData.error.status ? (
        <Grid className={classes.textStyle}>
          {employeeAttendanceData.error.message || "Please try after some time"}
        </Grid>
      ) : (
        <>
          <Grid className={classes.mainContainer}>
            <CommonTexField
              type="date"
              name="from_date"
              label="From"
              onChange={(e) => handleChange(e)}
              value={values.from_date}
              error={
                touched?.from_date && errors?.from_date !== undefined
                  ? true
                  : false
              }
              helperText={touched?.from_date && errors?.from_date}
              onBlur={handleBlur}
            />
            <CommonTexField
              type="date"
              name="to_date"
              label="To"
              onChange={(e) => handleChange(e)}
              value={values.to_date}
              error={
                touched?.to_date && errors?.to_date !== undefined ? true : false
              }
              helperText={touched?.to_date && errors?.to_date}
              onBlur={handleBlur}
            />
          </Grid>

          {employeeData?.data?.easy_time_id !== 0 &&
            employeeData?.data?.easy_time_id !== null && (
              <Grid className={classes.button}>
                <CommonButton
                  loading={employeeAttendanceData.loading}
                  variant="contained"
                  type="submit"
                  disabled={employeeAttendanceData.loading}
                >
                  Submit
                </CommonButton>
              </Grid>
            )}
          <Divider className={classes.graphDivider} />
          {!employeeAttendanceData.loading && employeeData?.data ? (
            employeeData?.data?.easy_time_id ? (
              <BarChart
                data={
                  Array.isArray(employeeAttendanceData?.data)
                    ? employeeAttendanceData.data
                    : []
                }
              />
            ) : (
              <Grid className={classes.textStyle}>
                Please provide Easy Time ID from personal detail form.
              </Grid>
            )
          ) : (
            <Grid className={classes.loading}>
              Please wait graph is creating...
            </Grid>
          )}
        </>
      )}
    </form>
  );
};

export default Attendance;
