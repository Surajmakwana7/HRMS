import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Popover,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_addLeave, AI_updateLeave, AI_getLeaveList } from "APIs/leave";
import { useParams } from "react-router-dom";
import { Grid } from "@mui/material";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import ContentPasteGoContainedIcon from "@mui/icons-material/ContentPasteGoOutlined";
import CloseIcon from "@mui/icons-material/Close";
import { Divider, IconButton } from "@mui/material";
import ChangeLeavePrefrence from "./ChangeLeavePrefrence";
import "react-date-range/dist/theme/default.css";
import "react-date-range/dist/styles.css";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css";
import { Calendar } from "@hassanmojab/react-modern-calendar-datepicker";
import { AI_employeeWithName } from "../../../APIs/employee";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { AI_getHolidaysList } from "APIs/holidays";
import axios from "axios";

const dateLabelColor = {
  halfDay: "rgb(var(--color-tone-purple))",
  fullDay: "rgb(var(--color-tone-red))",
  holiDay: "rgb(var(--color-tone-green))",
};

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
  // error: {
  //   marginTop: "3px",
  //   color: "#ff4d4f",
  //   fontSize: "0.75rem",
  //   fontWeight: 400,
  // },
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
  hrDialogTitle: {
    textAlign: "left",
  },
  hrRadioLeave: {
    display: "grid",
  },
  customCalendar: {
    "& .Calendar__day.-weekend": {
      color: `${theme.palette.grey[400]} !important`,
    },
    "& .Calendar__weekDay": {
      color: `${theme.palette.grey[600]} !important`,
    },
    "& .Calendar__day.-previousfulldayLeave": {
      "&:not(.-selectedStart):not(.-selectedBetween):not(.-selectedEnd):not(.-selected)":
        {
          background: `${dateLabelColor.fullDay} !important`,
          color: "rgb(var(--color-surface)) !important",
        },
    },
    "& .Calendar__day.-previoushalfdayLeave": {
      "&:not(.-selectedStart):not(.-selectedBetween):not(.-selectedEnd):not(.-selected)":
        {
          background: `${dateLabelColor.halfDay} !important`,
          color: "rgb(var(--color-surface)) !important",
        },
    },
    "& .Calendar__day.-previousRequestedfulldayLeave": {
      "&:not(.-selectedStart):not(.-selectedBetween):not(.-selectedEnd):not(.-selected)":
        {
          border: `1px solid ${dateLabelColor.fullDay} !important`,
        },
    },
    "& .Calendar__day.-previousRequestedhalfdayLeave": {
      "&:not(.-selectedStart):not(.-selectedBetween):not(.-selectedEnd):not(.-selected)":
        {
          border: `1px solid ${dateLabelColor.halfDay} !important`,
        },
    },
    "& .Calendar__day.-holidayLeave": {
      "&:not(.-selectedStart):not(.-selectedBetween):not(.-selectedEnd):not(.-selected)":
        {
          background: `${dateLabelColor.holiDay} !important`,
          color: "rgb(var(--color-surface)) !important",
        },
    },
  },
  customCalendarExtra: {
    "& .Calendar__day.-weekend": {
      color: "rgb(var(--color-text)) !important",
    },
  },
  sandwichLeave: {
    display: "flex",
    justifyContent: "center",
    color: "rgb(var(--color-surface))",
    fontSize: "small",
    marginTop: "-40px !important",

    "& p": {
      display: "flex",
      padding: "0px 10px",
      borderRadius: "6px",
      alignItems: "center",
      background: " rgb(var(--color-danger))",
    },
  },
  colorfullDot: {
    height: "11px",
    width: "11px",
    borderRadius: "50%",
    background: "rgb(var(--color-muted))",
  },
  alignContent: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    position: "absolute",
    bottom: "0px",
    left: "10px",

    "& div": {
      display: "flex",
      alignItems: "center",
      gap: "5px",
    },
  },
}));

export default function LeaveAddandEditPopup(props) {
  const classes = useStyle();
  let { employeeid } = useParams();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    updateLeaveDays,
    admin = false,
    leaveData
  } = props;
  const [leave, setLeave] = React.useState({
    employee_id: "",
    leave_date: "",
    reason: "",
    reason_type: "",
    leave_status: "",
    to_date: "",
    description: "",
  });
  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const employeeData = useInstance(AI_employeeWithName);
  const updateLeaveData = useInstance(AI_updateLeave);
  const addLeaveData = useInstance(AI_addLeave);
  const [employee, setEmployee] = React.useState({ label: "" });
  const [employeeList, setEmployeeList] = React.useState([]);
  const type = getUserData?.data?.user?.is_access_to_employee;
  const [allLeaveDates, setAllLeaveDates] = React.useState([]);
  const [error, setError] = React.useState({});
  const [state, setState] = React.useState([
    {
      startDate: moment().add(1, "day").toDate(), // Convert Moment object to Date object
      endDate: moment().add(1, "day").toDate(), // Convert Moment object to Date object
      key: "selection",
      showDateDisplay: false,
    },
  ]);
  const dateInputRage = React.useRef(null);
  const [open, setOpen] = React.useState(false);
  const [leaveDays, setLeaveDays] = React.useState({
    fullDay: 0,
    halfDay: 0,
  });
  const [value, setValue] = React.useState("leave");

  const [selectedDayRange, setSelectedDayRange] = React.useState({
    from: null,
    to: null,
  });
  const [selectedClicked, setSelectedClicked] = React.useState(false);
  const [leaveAllData, setLeaveAllData] = React.useState();

  React.useEffect(() => {
    if (selectedDayRange.from && selectedDayRange.to) {
      const startDate = moment({
        year: selectedDayRange.from.year,
        month: selectedDayRange.from.month - 1,
        day: selectedDayRange.from.day,
      });
      const endDate = moment({
        year: selectedDayRange.to.year,
        month: selectedDayRange.to.month - 1,
        day: selectedDayRange.to.day,
      });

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

  // const generateDisabledDays = () => {
  //   const disabledDays = [];
  //   const currentDate = new Date();
  // const minimumDate = new Date();
  // const maximumDate = new Date();

  // minimumDate.setDate(currentDate.getDate() - 30);
  // maximumDate.setDate(currentDate.getDate() + 30);

  // const formatDate = (date) => ({
  //   year: date.getFullYear(),
  //   month: date.getMonth() + 1, // Months are zero-based, so add 1
  //   day: date.getDate(),
  // });

  // for (
  //   let d = new Date(minimumDate);
  //   d <= maximumDate;
  //   d.setDate(d.getDate() + 1)
  // ) {
  //   const dayOfWeek = d.getDay();
  //   if (dayOfWeek !== 0 && dayOfWeek !== 6) {
  //     disabledDays.push(formatDate(new Date(d)));
  //   }
  // }

  //   const threeMonthsLater = new Date();
  //   threeMonthsLater.setMonth(currentDate.getMonth() + 3);
  //   const mockDateForDisable = [
  //     {
  //       year: threeMonthsLater.getFullYear(),
  //       month: threeMonthsLater.getMonth() + 1,
  //       day: threeMonthsLater.getDate(),
  //     },
  //   ];

  //   return {
  //     minimumDate: formatDate(minimumDate),
  //     maximumDate: formatDate(maximumDate),
  //     disabledDays: disabledDays,
  //     mockDateForDisable: mockDateForDisable,
  //   };
  // };

  const generateDisabledDays = () => {
    const disabledDays = [];
    let minimumDate = moment();
    let maximumDate = moment();

    minimumDate.set({ date: moment().date() - 30 });
    maximumDate.set({ date: moment().date() + 30 });

    const formatDate = (date) => ({
      year: date.year(),
      month: date.month() + 1, // Months are zero-based, so add 1
      day: date.date(),
    });

    for (
      let d = moment(minimumDate);
      d <= maximumDate;
      d.set({ date: moment(d).date() + 1 }) // d.setDate(d.getDate() + 1)
    ) {
      const dayOfWeek = d.day();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        disabledDays.push(formatDate(d));
      }
    }

    const threeMonthsLater = moment().set({ month: moment().month() + 3 });
    const mockDateForDisable = [
      {
        year: threeMonthsLater.year(),
        month: threeMonthsLater.month() + 1,
        day: threeMonthsLater.date(),
      },
    ];

    return {
      minimumDate: formatDate(minimumDate),
      maximumDate: formatDate(maximumDate),
      disabledDays: disabledDays,
      mockDateForDisable: mockDateForDisable,
    };
  };

  const { minimumDate, maximumDate, disabledDays, mockDateForDisable } =
    generateDisabledDays();

  const handleChanges = (event) => {
    setValue(event.target.value);
  };

  React.useEffect(() => {
    if (actionType === "edit") {
      setLeave(editData);
      setValue(editData?.type);

      let toDateIndex =
        editData.leavedates?.length > 0 && editData.leavedates?.length - 1;

      if (toDateIndex !== undefined && toDateIndex !== null) {
        const fromDateParts = editData.leavedates[0].date
          .split("-")
          .map(Number);
          const toDateParts = editData.leavedates[toDateIndex].date
          .split("-")
          .map(Number);

        setSelectedDayRange({
          from: {
            day: fromDateParts[2],
            month: fromDateParts[1],
            year: fromDateParts[0],
          },
          to: {
            day: toDateParts[2],
            month: toDateParts[1],
            year: toDateParts[0],
          },
        });
      }
    }
  }, [actionType, editData]);

  /** onChange handle  */
  function handleInputChange(event) {
    const { name, value } = event.target;
    setLeave((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  }

  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit") {
        AI_updateLeave.call({
          params: {
            id: editData.id,
            // employee_id: !employeeid ? getUserData?.data?.user?.id : employeeid,
            employee_id:
              employee?.id == undefined || employee?.id == null
                ? getUserData?.data?.user?.employee_id
                : employee.id,
            leave_date: moment(state[0].startDate).format("YYYY-MM-DD"),
            reason: leave.reason,
            reason_type: reasons_type[0].label,
            to_date: allLeaveDates[allLeaveDates.length - 1]?.date || moment(state[0].endDate).format("YYYY-MM-DD"),
            leave_dates: allLeaveDates,
            description: leave.description,
            type: value,
            is_sandwich: isSandwichLeave
          },
        });
      }
      if (actionType === "add") {
        if (admin) {
          let isValid = validateHandler();
          if (Object.keys(isValid).length === 0) {
            AI_addLeave.call({
              params: {
                employee_id: employee?.id || getUserData?.data?.user?.employee_id,
                leave_date: moment(state[0].startDate).format("YYYY-MM-DD"),
                reason: leave.reason,
                reason_type: reasons_type[0].label,
                // to_date: moment(state[0].endDate).format("YYYY-MM-DD"),
                to_date: allLeaveDates[allLeaveDates.length - 1]?.date ? allLeaveDates[allLeaveDates.length - 1]?.date :  moment(state[0].endDate).format("YYYY-MM-DD"),
                description: leave.description,
                leave_dates: allLeaveDates,
                type: value,
                is_sandwich: isSandwichLeave
              },
            });
          }
        } else {
          AI_addLeave.call({
            params: {
              employee_id: !employeeid
                ? getUserData?.data?.user?.employee_id
                : employeeid,
              leave_date: moment(state[0].startDate).format("YYYY-MM-DD"),
              reason: leave.reason,
              reason_type: reasons_type[0].label,
              to_date: allLeaveDates[allLeaveDates.length - 1]?.date ? allLeaveDates[allLeaveDates.length - 1]?.date :  moment(state[0].endDate).format("YYYY-MM-DD"),
              description: leave.description,
              leave_dates: allLeaveDates,
              type: value,
              is_sandwich: isSandwichLeave
            },
          });
        }
        // Dont delete below comment
        // console.log({leave_datessssss: moment(state[0].endDate).format()});
      }
    }
  };

  const validateHandler = (event) => {
    let err = {};
    if (employee == "") {
      err.employee_id = "Employee is required";
    }
    setError({ ...err });
    return err;
  };

  /**validation handle */
  const validateSchema = yup.object().shape({
    reason: yup.string().trim().required("Reason is required."),
    description: yup.string(),
  });
  const handleAdd = () => {
    saveAction();
  };
  /**useFormik */
  const { handleSubmit, handleChange, errors, touched, setErrors, handleBlur } =
    useFormik({
      initialValues:
        actionType === "add"
          ? {
              employee_name: "",
              leave_date: "",
              reason: "",
              reason_type: reasons_type[0].label,
              leave_status: "",
              to_date: "",
              description: "",
            }
          : {
              leave_date: editData.leave_date,
              reason: editData.reason,
              reason_type: editData.reason_type[0],
              leave_status: editData.leave_status,
              to_date: editData.to_date,
              description: editData.description,
            },
      validationSchema: validateSchema,
      onSubmit: handleAdd,
    });
  /**handle Event */
  useAIEventHandler(AI_addLeave, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setLeave("");
      AI_getLeaveList.call({
        urlParams: {
          id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
        },
      });
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateLeave, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setLeave("");
      AI_getLeaveList.call({
        urlParams: {
          id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
        },
      });
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  const [leavePrefrence, setLeavePrefrence] = React.useState(false);

  // React.useEffect(() => {

  //   if (value === "leave") {

  //     var weekday = moment().date();
  //     var monda = 8 - weekday;
  //     if (weekday >= 5) {
  //       return setState([
  //         {
  //           startDate: moment().toDate(),
  //           endDate: moment().toDate(),
  //           key: "selection",
  //           showDateDisplay: false,
  //         },
  //       ]);
  //     } else {
  //       return setState([
  //         {
  //           startDate: moment().add(1, "day").toDate(),
  //           endDate: moment().add(1, "day").toDate(),
  //           key: "selection",
  //           showDateDisplay: false,
  //         },
  //       ]);
  //     }
  //   } else if (value === "extra") {
  //     var weekday = moment().date();

  //     if (weekday < 6) {
  //       return setState([
  //         {
  //           startDate: moment()
  //             .add(8 - (weekday + 2), "day")
  //             .toDate(),
  //           endDate: moment()
  //             .add(8 - (weekday + 2), "day")
  //             .toDate(),
  //           key: "selection",
  //           showDateDisplay: false,
  //         },
  //       ]);
  //     } else if (weekday === 6) {
  //       return setState([
  //         {
  //           startDate: moment()
  //             .add(8 - (weekday + 1), "day")
  //             .toDate(),
  //           endDate: moment()
  //             .add(8 - (weekday + 1), "day")
  //             .toDate(),
  //           key: "selection",
  //           showDateDisplay: false,
  //         },
  //       ]);
  //     }
  //   }
  // }, [value]);

  const leaveDates = React.useMemo(() => {
    const start_leave_date = moment(state[0].startDate);
    const end_leave_date = moment(state[0].endDate);
    const datesBetweenTemp = [];
    const currentDate = moment(start_leave_date);

    while (currentDate <= end_leave_date) {
      const dayOfWeek = currentDate.day();

      if (value === "leave") {
        // DONT DELETE THE FOLLOWING COMMENTS

        // Check for Sandwich Leave

        // if (!(currentDate.isSame(end_leave_date, 'day') && dayOfWeek === 0) &&
        //     !(currentDate.isSame(end_leave_date.clone().subtract(1, 'day'), 'day') && dayOfWeek === 6)) {
        //     const formattedDate = currentDate.format("LL");
        //     datesBetweenTemp.push(formattedDate);
        // }

        const formattedDate = currentDate.format("LL");
        datesBetweenTemp.push(formattedDate);
      } else {
        if (
          dayOfWeek !== 1 &&
          dayOfWeek !== 2 &&
          dayOfWeek !== 3 &&
          dayOfWeek !== 4 &&
          dayOfWeek !== 5
        ) {
          const formattedDate = currentDate.format("LL");
          datesBetweenTemp.push(formattedDate);
        }
      }
      currentDate.add(1, "day");
    }

    let mappedDates = [];

    if (
      editData?.leavedates?.length < 0 ||
      editData?.leavedates?.length == undefined
    ) {
      mappedDates = datesBetweenTemp.map((date) => ({
        date,
        leaveValue: "fullday",
      }));
    } else {
      mappedDates = datesBetweenTemp.map((date) => {
        let editDate = editData?.leavedates.find(
          (leaveDate) => moment(leaveDate.date).format("MMMM DD, YYYY") == moment(date).format("MMMM DD, YYYY")
        );
        return {
          date: date,
          leaveValue: editDate ? editDate.approved_leave_type || editDate.requested_leave_type  : "fullday",
          leave_id: editDate?.leave_id,
          id: editDate?.id
        };
      });
    }
    setAllLeaveDates(mappedDates || []);
    return mappedDates || [];
  }, [state, editData]);

  const handleClose = () => {
    setLeavePrefrence(false);
  };
  // const isWeekend = (date) => {
  //   if (getDay(date) === 6 && Math.ceil(date.getDate() / 7) !== 5) {
  //     return getDay(date) === 6;
  //   }
  //   if (getDay(date) === 0) {
  //     return getDay(date) === 0;
  //   }
  // };

  // const isWeekDay = (date) => {
  //   return (
  //     getDay(date) === 1 ||
  //     getDay(date) === 2 ||
  //     getDay(date) === 3 ||
  //     getDay(date) === 4 ||
  //     getDay(date) === 5 ||
  //     (getDay(date) === 6 && Math.ceil(date.getDate() / 7) === 5)
  //   );
  // };
  // const disabledDay = (date) => {
  //   return isWeekend(date);
  // };

  // const disabledWeekDay = (date) => {
  //   return isWeekDay(date);
  // };

  React.useEffect(() => {
    if (allLeaveDates.length > 0) {
      const fullDayCount = allLeaveDates.filter(
        (leaveValue) => leaveValue.leaveValue === "fullday"
      );

      let firstHalfCount = 0;
      let secondHalfCount = 0;
      allLeaveDates.forEach((leaveValue) => {
        if (leaveValue.leaveValue === "firstHalf") {
          firstHalfCount++;
        } else if (leaveValue.leaveValue === "secondHalf") {
          secondHalfCount++;
        }
      });

      const halfDayCount = firstHalfCount + secondHalfCount;

      setLeaveDays({
        fullDay: fullDayCount.length,
        halfDay: halfDayCount,
      });
    } else {
      setLeaveDays({
        fullDay: 0,
        halfDay: 0,
      });
    }
  }, [leavePrefrence, allLeaveDates]);

  updateLeaveDays(leaveDays);

  React.useEffect(() => {
    AI_employeeWithName.call();
  }, []);

  React.useEffect(() => {
    if (employeeData && employeeData.data) {
      const tempdata = employeeData.data.map((employee) => ({
        id: employee?.id,
        label: `${employee?.first_name} ${employee?.last_name}`,
        is_sandwich_blacklisted: employee?.is_sandwich_blacklisted || false,
      }));

      setEmployeeList(tempdata);

      if (editData?.employee_id) {
        setEmployee(tempdata.find((emp) => emp.id == editData.employee_id));
      }
    }
  }, [employeeData, editData]);

  const [allLeaves, setAllLeaves] = React.useState([]);
  const [publicHolidayLeave, setPublicHolidayLeave] = React.useState([]);
  const [isSandwichLeave, setIsSandwichLeave] = React.useState(false);
  const holidaysReduxState = useInstance(AI_getHolidaysList);

  React.useEffect(() => {
    const fetchData = async () => {
      const today = moment();
      let startDate, endDate;
  
      if (getUserData?.data?.user?.is_admin && employee?.id) {
        startDate = today.clone().startOf("year");
        endDate = today.clone().endOf("year");
      }
      if(!getUserData?.data?.user?.is_admin) {
        startDate = today.clone().subtract(1, "months").startOf("day");
        endDate = today.clone().add(1, "months").endOf("day");
      }
  
      const params = {
        startDate: startDate ? startDate.format("DD-MM-YY") : "",
        endDate: endDate ? endDate.format("DD-MM-YY") : "",
        order_by: "desc",
        sort_by: "createdAt",
        page: 0,
        limit: 60,
        q: "",
      };
      const headers = {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      };
      
      try {
        AI_getHolidaysList.call({
          params: {
            allHoliday: true,
          },
        });
        if (getUserData?.data?.user?.is_admin && employee?.id) {
          const leaveDetailsResponse = await axios.get(`${process.env.REACT_APP_API}/leave-request-details`, { params, headers });
          if (leaveDetailsResponse.data) {
            const updatedData = leaveDetailsResponse.data?.leave?.rows.map((data) => ({
              ...data,
              leave_status: data.leave_status
                ? data.leave_status.charAt(0).toUpperCase() + data.leave_status.slice(1)
                : "",
            }));
            setLeaveAllData(updatedData);
          }
        }
        if(!getUserData?.data?.user?.is_admin || employeeid) {
          const leaveListResponse = await axios.get(`${process.env.REACT_APP_API}/leave/${employeeid || getUserData?.data?.user?.employee_id}`, {
            params,
            headers
          });
          if (leaveListResponse.data) {
            const updatedData = leaveListResponse.data?.leave?.rows.map((data) => ({
              ...data,
              leave_status: data.leave_status
                ? data.leave_status.charAt(0).toUpperCase() + data.leave_status.slice(1)
                : "",
            }));
            setLeaveAllData(updatedData);
          }
        }
      } catch (error) {
        console.error("Error fetching data", error);
      }
    };
  
    fetchData();
  }, [getUserData, employee, employeeid]);

  const getLeaveClassLabel = (dateString, type, data) => {
    if (type == "leave") {
      if (data?.approved_leave_type) {
        if (data?.approved_leave_type == "fullday") {
          return "-previousfulldayLeave";
        } else {
          return "-previoushalfdayLeave";
        }
      } else if (data?.requested_leave_type) {
        if (data?.requested_leave_type == "fullday") {
          return "-previousRequestedfulldayLeave";
        } else {
          return "-previousRequestedhalfdayLeave";
        }
      }
    } else {
      return "-holidayLeave";
    }
  };

  const formatDate = (dateString, type, data) => {
    const date = new Date(dateString);
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      className: getLeaveClassLabel(dateString, type, data),
      ...(data?.approved_leave_type && {
        leave_type: data?.approved_leave_type,
      }),
    };
  };

  React.useEffect(() => {
    let allDates = [];
    let pulicLeave = [];
    if (leaveAllData?.length) {
      if (getUserData?.data?.user?.is_admin || admin) {
        if ((employee && employee?.id) || employeeid) {
          leaveAllData
            ?.filter(
              (leave) =>
                (leave.type == "leave" && (leave.employee_id == employee?.id || leave.employee_id == employeeid ))
            )
            .forEach((data) => {
              if (Array.isArray(data?.leavedates) && data?.leavedates?.length) {
                data?.leavedates.forEach((item) => {
                  if (item?.date) {
                    allDates.push(formatDate(item?.date, "leave", item));
                  }
                });
              }
            });
        }
      } else {
        leaveAllData
          ?.filter((leave) => leave.type == "leave")
          .forEach((data) => {
            if (Array.isArray(data?.leavedates) && data?.leavedates?.length) {
              data?.leavedates.forEach((item) => {
                if (item?.date) {
                  allDates.push(formatDate(item?.date, "leave", item));
                }
              });
            }
          });
      }
    }
    if (holidaysReduxState?.data) {
      const holidaysdata = holidaysReduxState?.data?.holidays;
      holidaysdata.forEach((data) => {
        if (data?.date) {
          pulicLeave.push(formatDate(data?.date, "holiday", data));
        }
      });
    }
    if (actionType === "edit") {
      const editedData = editData?.leavedates.map((date) => 
        new Date(date?.date).toDateString()
      )
      allDates = allDates
          .map((item) => ({
              ...item,
              formattedDate: new Date(item.year, item.month - 1, item.day).toDateString(),
          }))
          .filter((item) => !editedData.includes(item.formattedDate)) 
          .map(({ formattedDate, ...rest }) => rest);
  }
    setPublicHolidayLeave(pulicLeave);
    setAllLeaves(allDates);
  }, [employee, leaveAllData, holidaysReduxState, employeeid, actionType, editData]);

  const checkSandwichLeave = (leaveDates, myleaves, publicLeave, weekends) => {
    const sortedLeaveDates = leaveDates.sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    // Resolve blacklist flag: use selected employee (admin) or logged-in user's own record.
    const isBlacklisted =
      employee?.is_sandwich_blacklisted ||
      getUserData?.data?.user?.employee?.is_sandwich_blacklisted ||
      false;
    const myleave = myleaves.map(
      (leave) => new Date(leave.year, leave.month - 1, leave.day)
    );
    const selectedleave = sortedLeaveDates.map((leave) => new Date(leave.date));
    const combinedLeave = [...myleave, ...selectedleave];
    combinedLeave.sort((a, b) => a - b);
    const allPublicLeave = publicLeave.map(
      (leave) => new Date(leave.year, leave.month - 1, leave.day)
    );

    let isSandwichLeave = false;
    let findData;

    const isHoliday = (date) => {
      return publicLeave.some((holiday) => {
        const holidayDate = new Date(
          holiday.year,
          holiday.month - 1,
          holiday.day
        );
        return (
          holidayDate.toISOString().split("T")[0] ===
          date.toISOString().split("T")[0]
        );
      });
    };

    const allLeaves = (date) => {
      return myleaves.some((leave) => {
        const leaveDate = new Date(leave.year, leave.month - 1, leave.day);
        return (
          leaveDate.toISOString().split("T")[0] ===
          date.toISOString().split("T")[0]
        );
      });
    };

    const isWeekend = (date) => weekends.includes(date.getDay());

    const hasHalfLeaveBoth = (leaveValue, data) => {
      if (
        (leaveValue?.leave_type?.includes("Half") ||
          leaveValue?.leaveValue?.includes("Half")) &&
        data?.leaveValue?.includes("Half")
      ) {
        return true;
      }
    };
    const isFullWeek = () => {
      const firstSelectedDate = new Date(selectedleave[0]);
      const { startOfWeek, endOfWeek } = getWeekRangeMonday(firstSelectedDate);

      const leavesThisWeek = combinedLeave.filter(
        (leaveDate) => leaveDate >= startOfWeek && leaveDate <= endOfWeek
      );
      const weekdaysCovered = new Set(
        leavesThisWeek
          .filter((date) => date.getDay() >= 1 && date.getDay() <= 5)
          .map((date) => date.getDay())
      );

      const isFullWeek = weekdaysCovered.size === 5;

      if (isFullWeek) {
      }
      return isFullWeek;
    };

    const getWeekRangeMonday = (selectedDate) => {
      const date = new Date(selectedDate);
      const dayOfWeek = date.getDay();

      const startOfWeek = new Date(date);
      const diff = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startOfWeek.setDate(date.getDate() - diff);

      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 4);

      return {
        startOfWeek,
        endOfWeek,
      };
    };

    const isFullWeekWithLeavesAndHolidays = () => {
      const firstSelectedDate = new Date(selectedleave[0]);
      const { startOfWeek, endOfWeek } = getWeekRangeMonday(firstSelectedDate);
    
      const filteredCombinedLeave = combinedLeave.filter((leaveDate) => {
        const date = new Date(leaveDate);
        return date >= startOfWeek && date <= endOfWeek;
      });
    
      const filteredPublicHolidays = allPublicLeave.filter((holidayDate) => {
        const date = new Date(holidayDate);
        return date >= startOfWeek && date <= endOfWeek;
      });
    
      const combinedDatesSet = new Set([
        ...selectedleave,
        ...filteredCombinedLeave,
        ...filteredPublicHolidays
      ].map(date => new Date(date).toISOString().split("T")[0]));
    
      for (let date = new Date(startOfWeek); date <= endOfWeek; date.setDate(date.getDate() + 1)) {
        const dateString = date.toISOString().split("T")[0];
        
        if (!combinedDatesSet.has(dateString)) {
          return false;
        }
      }
    
      return true;
    };
    
    // Compatiable with All browswer script with DD/MM/YYYY date Format
    const formatToDDMMYYYY = (dateStr) => {
      const date = new Date(dateStr);
      const dd = String(date.getDate()).padStart(2, '0');
      const mm = String(date.getMonth() + 1).padStart(2, '0'); 
      const yyyy = date.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
  };
    const isLeaveCoveredwithWH = () => {
      const isWeekend = (date) => [0, 6].includes(new Date(date).getDay());
    
      const allleaveWithHW = [...myleaves, ...publicLeave].map(item =>
        formatToDDMMYYYY(new Date(item.year, item.month - 1, item.day))
      );
    
      let allSelection = [...sortedLeaveDates.map(dateObj => formatToDDMMYYYY(dateObj.date))];
       // Fix BUG For Both side Selected
      const allSelection1 = [...sortedLeaveDates.map(dateObj => formatToDDMMYYYY(dateObj.date))].slice(1, -1);
      const maxLoopcall = 60;
    
      const firstselectDate = new Date(sortedLeaveDates[0]?.date);
      const lastselectDate = new Date(sortedLeaveDates[sortedLeaveDates.length - 1]?.date);
    
      if (!firstselectDate || !lastselectDate) {
        return;
      }
    
      let prevValid = true;
      let nextValid = true;
      const sandwichDates = [];
    
      for (let i = 0; i < maxLoopcall; i++) {
        if (!prevValid && !nextValid) {
          break;
        }
    
        if (prevValid) {
          const prevDate = new Date(firstselectDate);
          prevDate.setDate(prevDate.getDate() - (i + 1));
          const prevDateString = formatToDDMMYYYY(prevDate);
    
          const isPrevWeekend = isWeekend(prevDate);
          const hasPrevLeaveOrHoliday = allleaveWithHW.includes(prevDateString);
    
          if (isPrevWeekend || hasPrevLeaveOrHoliday) {
            sandwichDates.push(prevDateString); 
          } else {
            prevValid = false; 
          }
        }
    
        if (nextValid) {
          const nextDate = new Date(lastselectDate);
          nextDate.setDate(nextDate.getDate() + (i + 1));
          const nextDateString = formatToDDMMYYYY(nextDate);
    
          const isNextWeekend = isWeekend(nextDate);
          const hasNextLeaveOrHoliday = allleaveWithHW.includes(nextDateString);
    
          if (isNextWeekend || hasNextLeaveOrHoliday) {
            sandwichDates.push(nextDateString);
          } else {
            nextValid = false;
          }
        }
      }
    
      if (sandwichDates.length > 0) {
        allSelection = [...allSelection, ...sandwichDates];
        allSelection = allSelection.sort((a, b) => {
          const dateA = new Date(a.split('/').reverse().join('-'));
          const dateB = new Date(b.split('/').reverse().join('-'));
          return dateA - dateB; 
      });
      }
      const isWeekend12 = (dateStr) => {
        const date = new Date(dateStr.split("/").reverse().join("-")); 
        const day = date.getDay();
        return day === 0 || day === 6;
      };
      // If Selected Dates all are Weekend
      const isallareW = allSelection.every((item) => isWeekend12(item))
      if (isallareW) {
        return false;
      }
      if (allSelection.length > 1) {
       // Case 1 => Two leave between all are holiday or weekend
      const findFirstPrevMatch = myleaves.find(
        (item) =>
          formatToDDMMYYYY(new Date(item.year, item.month - 1, item.day)) === allSelection[allSelection.length - 1]
      );
      const findLastPrevMatch = myleaves.find(
        (item) =>
          formatToDDMMYYYY(new Date(item.year, item.month - 1, item.day)) === allSelection[0]
      );
      const getdatarange = [];
    
      for (let i = 1; i < allSelection.length - 1; i++) {
        const element = allSelection[i];
        getdatarange.push(element);
      }
  
      if (findFirstPrevMatch || findLastPrevMatch) {
        
        const exludeWeekendifNotInpublicLeave = getdatarange.filter((item) => {
          const isW = !isWeekend(formatToDDMMYYYY(item));
          const isPublicHoliday = publicLeave.find(
            (pub) => formatToDDMMYYYY(new Date(pub.year, pub.month - 1, pub.day)) === item
          );
          return isW && isPublicHoliday
       } )
       const allareHW = exludeWeekendifNotInpublicLeave.every((item) => {
         return publicLeave.some(
           (pub) =>
            formatToDDMMYYYY(new Date(pub.year, pub.month - 1, pub.day)) === item
         );
       });
       if (allareHW && exludeWeekendifNotInpublicLeave.length > 0) {
        return true
       }
      }
      // Case 2 => Weekend or Holiday between all leave selected 
      const isFirstHW = publicLeave.find(
        (item) =>
          formatToDDMMYYYY(new Date(item.year, item.month - 1, item.day)) === allSelection[0]
      ) || isWeekend12(allSelection[0]);
      const isLastHW = publicLeave.find(
        (item) =>
          formatToDDMMYYYY(new Date(item.year, item.month - 1, item.day)) === allSelection[allSelection.length - 1]
      ) || isWeekend12(allSelection[allSelection.length - 1]);

      if (isFirstHW && isLastHW) {
        const exludeWeekendifNotInpublicLeave = getdatarange.filter((item) => {
          const isW = !isWeekend(formatToDDMMYYYY(item));
          const isPublicHoliday = publicLeave.find(
            (pub) => formatToDDMMYYYY(new Date(pub.year, pub.month - 1, pub.day)) === item
          );
          return isW && isPublicHoliday
       } )
        const allareLeave = exludeWeekendifNotInpublicLeave.every((item) => {
         return [...myleave, ...selectedleave].some(
           (pub) =>
            formatToDDMMYYYY(pub) === item
         );
       });
       if (allareLeave) {
        return true
       }
      }

      // Fix BUG For Both side Selected
      const formateddates = [...allPublicLeave, ...myleave].map((date) => formatToDDMMYYYY(date))
      const filterdataPU = allSelection1.filter((date) => {
        const isW = !isWeekend(formatToDDMMYYYY(date));
         const isPublicHoliday = publicLeave.find(
            (pub) => formatToDDMMYYYY(new Date(pub.year, pub.month - 1, pub.day)) === date
          );
          return isW && isPublicHoliday
      })
      const allMYandPU = filterdataPU.every((item) => {
        return formateddates.some(
          (date) =>
            date === item
        );
      });
      if (allMYandPU && filterdataPU.length > 0) {
        return true
      }
    } 
    };
    const checkSelectedLeaveCoveredWithHW  = isLeaveCoveredwithWH()

    // Update the sandwich leave condition based on the new function
    if (isFullWeekWithLeavesAndHolidays()) {
      isSandwichLeave = true;
    } else if (checkSelectedLeaveCoveredWithHW) {
      isSandwichLeave = true;
    } else {
    const isFullWeekInclude = isFullWeek();
    if (isFullWeekInclude) {
      isSandwichLeave = true;
    } else {
      for (let i = 0; i < sortedLeaveDates.length; i++) {
        const leaveDate = new Date(sortedLeaveDates[i].date);

        if (isNaN(leaveDate)) {
          console.error("Invalid date:", sortedLeaveDates[i]);
          continue;
        }

        const dayOfWeek = leaveDate.getDay();

        if (dayOfWeek === 5) {
          const mondayLeave = sortedLeaveDates.find(
            (ld) => new Date(ld.date).getDay() === 1
          );
          if (
            mondayLeave &&
            !hasHalfLeaveBoth(sortedLeaveDates[i], mondayLeave)
          ) {
            isSandwichLeave = true;
            break;
          }
        }

        const prev2days = new Date(leaveDate);
        prev2days.setDate(prev2days.getDate() - 3);
        const prevLeave = myleaves.find(
          (ld) =>
            new Date(ld.year, ld.month - 1, ld.day)
              .toISOString()
              .split("T")[0] == prev2days.toISOString().split("T")[0]
        );
        const prevdate =
          new Date(
            prevLeave?.year,
            prevLeave?.month - 1,
            prevLeave?.day
          ).getDay() == 5;
        const prevnewdate = new Date(
          prevLeave?.year,
          prevLeave?.month - 1,
          prevLeave?.day
        );
        prevnewdate.setDate(prev2days.getDate() + 3);
        if (
          prevnewdate?.toLocaleDateString() == leaveDate?.toLocaleDateString()
        ) {
          findData = sortedLeaveDates[i];
        }

        if (!hasHalfLeaveBoth(prevLeave, findData) && prevdate) {
          isSandwichLeave = true;
          break;
        }

        const next2days = new Date(leaveDate);
        next2days.setDate(next2days.getDate() + 3);
        const nextLeave = myleaves.find(
          (ld) =>
            new Date(ld.year, ld.month - 1, ld.day)
              .toISOString()
              .split("T")[0] == next2days.toISOString().split("T")[0]
        );
        const nextdate =
          new Date(
            nextLeave?.year,
            nextLeave?.month - 1,
            nextLeave?.day
          ).getDay() == 1;
        const nextnewdate = new Date(
          nextLeave?.year,
          nextLeave?.month - 1,
          nextLeave?.day
        );
        nextnewdate.setDate(next2days.getDate() - 3);
        if (
          nextnewdate?.toLocaleDateString() == leaveDate?.toLocaleDateString()
        ) {
          findData = sortedLeaveDates[i];
        }

        if (!hasHalfLeaveBoth(nextnewdate, findData) && nextdate) {
          isSandwichLeave = true;
          break;
        }

        const firstdate = new Date(sortedLeaveDates[0].date);
        const firstday = new Date(firstdate);
        firstday.setDate(firstday.getDate() - 1);

        const lastdate = new Date(
          sortedLeaveDates[sortedLeaveDates.length - 1].date
        );
        const lastday = new Date(lastdate);
        lastday.setDate(lastday.getDate() + 1);
        // const isPrevmyLeave = allLeaves(firstday);
        // const isNextmyLeave = allLeaves(lastday);

        // if (isPrevmyLeave && isNextmyLeave) {
        //   isSandwichLeave = true;
        //   break;
        // }
        const isPrevHolidayOrWeekend =
          isHoliday(firstday) || isWeekend(firstday);
        const isNextHolidayOrWeekend =
          isHoliday(lastday) || isWeekend(lastday);
          

        if (isPrevHolidayOrWeekend && isNextHolidayOrWeekend) {
          isSandwichLeave = true;
        } else {
          isSandwichLeave = false;
        }
      }
    }
  }
    // Blacklist one-sided rule runs LAST so the existing loop cannot reset it.
    // ≥2 working days touching a weekend or holiday on either side → sandwich.
    if (isBlacklisted && !isSandwichLeave) {
      const workingDays = sortedLeaveDates.filter(ld => {
        const day = new Date(ld.date).getDay();
        return day >= 1 && day <= 5;
      });
      if (workingDays.length >= 2) {
        const allHalfDays = sortedLeaveDates.every(
          ld => ld.leaveValue === "firstHalf" || ld.leaveValue === "secondHalf"
        );
        if (!allHalfDays) {
          const firstWorking = new Date(workingDays[0].date);
          const lastWorking  = new Date(workingDays[workingDays.length - 1].date);

          const dayBefore = new Date(firstWorking);
          dayBefore.setDate(dayBefore.getDate() - 1);

          const dayAfter = new Date(lastWorking);
          dayAfter.setDate(dayAfter.getDate() + 1);

          if (isWeekend(dayBefore) || isHoliday(dayBefore) ||
              isWeekend(dayAfter)  || isHoliday(dayAfter)) {
            isSandwichLeave = true;
          }
        }
      }
    }

    setIsSandwichLeave(isSandwichLeave);
    sandWitchLeaveIndicatedDates(
      isSandwichLeave,
      allPublicLeave,
      weekends,
      selectedleave,
      myleave
    );
  };

  React.useEffect(() => {
    if (allLeaveDates?.length && selectedClicked) {
      checkSandwichLeave(allLeaveDates, allLeaves, publicHolidayLeave, [0, 6]);
    }
  }, [
    employee,
    selectedDayRange,
    allLeaveDates,
    allLeaves,
    publicHolidayLeave,
    isSandwichLeave,
    state
  ]);

  const sandWitchLeaveIndicatedDates = (
    isSandwichLeave,
    publicLeave,
    weekends,
    selectedleave,
    myleave
  ) => {

    let allSelection = [...selectedleave];
    const minLoopTime = 60;

    if (isSandwichLeave) {
      let prevValid = true;
      let nextValid = true;

      const sandwichDates = [];

      for (let i = 0; i < minLoopTime; i++) {
        if (!prevValid && !nextValid) break;

        if (prevValid) {
          const firstDate = new Date(selectedleave[0]);
          firstDate.setDate(firstDate.getDate() - (i + 1));

          const isPrevWeekend = weekends.includes(firstDate.getDay());
          const hasPrevMyLeaveInclude = myleave.some((item) => {
            return new Date(item).getTime() === firstDate.getTime();
          });
          const hasPrevPublicInclude = publicLeave.some((item) => {
            return new Date(item).getTime() === firstDate.getTime();
          });

          if (isPrevWeekend || hasPrevMyLeaveInclude || hasPrevPublicInclude) {
            sandwichDates.push(firstDate);
          } else {
            prevValid = false;
          }
        }

        if (nextValid) {
          const lastDate = new Date(selectedleave[selectedleave.length - 1]);
          lastDate.setDate(lastDate.getDate() + (i + 1));

          const isNextWeekend = weekends.includes(lastDate.getDay());
          const hasNextMyLeaveInclude = myleave.some((item) => {
            return new Date(item).getTime() === lastDate.getTime();
          });
          const hasNextPublicInclude = publicLeave.some((item) => {
            return new Date(item).getTime() === lastDate.getTime();
          });

          if (isNextWeekend || hasNextMyLeaveInclude || hasNextPublicInclude) {
            sandwichDates.push(lastDate);
          } else {
            nextValid = false;
          }
        }
      }

      if (sandwichDates.length > 0) {
        allSelection = [...allSelection, ...sandwichDates];
        allSelection.sort((a, b) => a - b);

        setState([
          {
            startDate: allSelection[0],
            endDate: allSelection[allSelection.length - 1],
            key: "selection",
            showDateDisplay: false,
          },
        ]);
      }
    }

    return allSelection;
  };

  function colorDot(bgcolor) {
    return (
      <div
        className={classes.colorfullDot}
        style={{ background: bgcolor }}
      ></div>
    );
  }

  return (
    <Dialog open={openStatus} classes={{ paper: classes.dialog }} fullWidth>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.dialogTitle}>
            <ContentPasteGoContainedIcon width={24} height={24} />
            <Typography variant="h4" className={classes.hrDialogTitle}>
              {actionType === "add" ? "Request" : "Edit"} Leave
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
        <DialogContent>
          <Grid className={classes.dialogContent}>
            <div
              ref={dateInputRage}
              onClick={() => setOpen(!open)}
              className={classes.psAdvanceDateRangeSelector}
            >
              <Typography>
                {`${moment(state[0].startDate).format("DD-MM-YY")} to ${moment(
                  state[0].endDate
                ).format("DD-MM-YY")}`}
              </Typography>
            </div>
            <Popover
              anchorEl={dateInputRage.current}
              open={open}
              onClose={() => setOpen(false)}
              anchorOrigin={{
                vertical: "bottom",
                horizontal: "right",
              }}
              transformOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
            >
              {/* DONT DELETE BELOW COMMENT */}
              {/* <DateRange
                editableDateInputs={true}
                onChange={(item) => setState([item.selection])}
                moveRangeOnFirstSelection={false}
                ranges={state}
                rangeColors={["rgb(var(--color-primary))"]}
                endDatePlaceholder={null}
                minDate={addDays(new Date(), -30)}
                maxDate={addDays(new Date(), 30)}
                disabledDay={value === "leave" ? disabledDay : disabledWeekDay}
              /> */}
              <Calendar
                value={selectedDayRange}
                onChange={(e) => (setSelectedDayRange(e), setSelectedClicked(true))}
                colorPrimary="rgb(var(--color-primary))"
                colorPrimaryLight="rgb(var(--color-primary-soft))"
                calendarClassName={
                  value === "extra"
                    ? classes.customCalendarExtra
                    : classes.customCalendar
                }
                minimumDate={!getUserData?.data?.user?.is_admin ?  minimumDate : null}
                maximumDate={!getUserData?.data?.user?.is_admin ? maximumDate : null}
                disabledDays={
                  value === "extra" ? disabledDays : mockDateForDisable
                }
                shouldHighlightWeekends
                customDaysClassName={[...allLeaves, ...publicHolidayLeave] || []}
                renderFooter={() => (
                  <>
                    {isSandwichLeave && (
                      <div className={classes.sandwichLeave}>
                        <p>Sandwich leave detected.</p>
                      </div>
                    )}
                    <div className={classes.alignContent}>
                      <div>
                        {colorDot(dateLabelColor.holiDay)} <span>Holiday</span>
                      </div>
                      <div>
                        {colorDot(dateLabelColor.fullDay)} <span>FullDay Leave</span>
                      </div>
                      <div>
                        {colorDot(dateLabelColor.halfDay)} <span>HalfDay Leave</span>
                      </div>
                    </div>
                  </>
                )}
              />
            </Popover>
            {leaveDates.length > 0 && (
              <div className={classes.leavePrefrenceButton}>
                <CommonButton
                  size="small"
                  variant="text"
                  onClick={() => setLeavePrefrence(true)}
                >
                  Change {value === "leave" ? "Leave" : "Extra day"} Prefrence
                </CommonButton>
              </div>
            )}
            <Grid>
              <FormControl className={classes.hrRadioLeave}>
                <RadioGroup
                  row
                  aria-labelledby="demo-controlled-radio-buttons-group"
                  name="leave"
                  value={value}
                  onChange={(e) => handleChanges(e)}
                >
                  <FormControlLabel
                    value="leave"
                    label="Leave"
                    control={<Radio value="leave" />}
                  />
                  <FormControlLabel
                    value="extra"
                    label="Extra day"
                    control={<Radio value="extra" />}
                  />
                </RadioGroup>
              </FormControl>
            </Grid>
            <Grid className={classes.hrRadioLeave}>
              {/* <p>Total Leave/Extra day </p> */}
              <p>
                Total{" "}
                {value === "leave" ? "Full-day Leaves" : "Full-extra days"}:{" "}
                {leaveDays.fullDay}
              </p>
              <p>
                Total{" "}
                {value === "leave" ? "Half-day Leaves" : "Half-extra days"}:{" "}
                {leaveDays.halfDay}
              </p>
            </Grid>
            <ChangeLeavePrefrence
              open={leavePrefrence}
              handleClose={handleClose}
              setAllLeaveDates={setAllLeaveDates}
              allLeaveDates={allLeaveDates}
              extra={value === "extra" ? true : false}
            />
            {admin && (
              <CommonAutocomplete
                fullWidth
                name="employee_name"
                id="employee_id"
                value={employee || {label:""}}
                options={employeeList}
                getOptionLabel={(options) => options.label}
                onChange={(event, newValue, reason) => {
                  setEmployee(newValue);
                  if (reason === "clear" || !newValue) {
                    setEmployee("");
                  }else{
                    setEmployee(newValue)
                  }
                }}
                onBlur={handleBlur}
                error={error?.employee_id !== undefined ? true : false}
                helperText={error?.employee_id}
                requiredInput
                inputLabel="Employee Name"
                inputPlaceholder="Select Employee"
              />
              // <Autocomplete
              //   fullWidth
              //   size="small"
              //   name="employee_name"
              //   id="employee_id"
              //   value={employee.label}
              //   options={employeeList}
              //   onChange={(event, newValue, reason) => {
              //     setEmployee([newValue]);
              //     if (reason === "clear") {
              //       setEmployee([]);
              //     }
              //   }}
              //   renderInput={(params) => (
              //     <CommonTexField
              //       {...params}
              //       placeholder="Select Employee"
              //       onBlur={handleBlur}
              //       label="Employee Name"
              //       error={error?.employee_id !== undefined ? true : false}
              //       helperText={error?.employee_id}
              //       required
              //     />
              //   )}
              // />
            )}
            <CommonTexField
              className={classes.textField}
              required
              value={leave.reason}
              name="reason"
              label="Reason"
              onChange={(e) => {
                handleInputChange(e);
                handleChange(e);
              }}
              placeholder="Reason"
              error={
                touched?.reason && errors?.reason !== undefined ? true : false
              }
              helperText={touched?.reason && errors?.reason}
              onBlur={handleBlur}
            />
            <CommonTexField
              className={classes.textField}
              value={leave.description}
              name="description"
              label="Leave Description"
              onChange={(e) => {
                handleInputChange(e);
                handleChange(e);
              }}
              placeholder="Leave Description"
              multiline
              rows={5}
              error={
                touched?.description && errors?.description !== undefined
                  ? true
                  : false
              }
              helperText={touched?.description && errors?.description}
              onBlur={handleBlur}
            />
          </Grid>
        </DialogContent>
        <DialogActions>
          <>
            <Button variant="outlined" onClick={() => handleCloseAction()}>
              Cancel
            </Button>
            <CommonButton
              loading={updateLeaveData.loading || addLeaveData.loading}
              variant="contained"
              type="submit"
            >
              {actionType === "add" ? "Add" : "Update"}{" "}
            </CommonButton>
          </>
        </DialogActions>
      </form>
    </Dialog>
  );
}

const reasons_type = [
  { id: "leave", label: "leave" },
  { id: "resign", label: "resign" },
  { id: "report", label: "report" },
];
