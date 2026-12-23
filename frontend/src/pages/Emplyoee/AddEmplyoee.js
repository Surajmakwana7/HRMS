import * as React from "react";
import {
  Grid,
  FormLabel,
  FormControl,
  FormControlLabel,
  RadioGroup,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import PasswordIcon from "@mui/icons-material/Password";
import EmailIcon from "@mui/icons-material/Email";
import CallIcon from "@mui/icons-material/Call";
import { Divider, Button } from "@mui/material";
import { makeStyles } from "@mui/styles";
import {
  AI_addUser,
  AI_changeUserFlag,
  AI_getUserData,
  AI_sendMail,
} from "APIs/user";
import { AI_updateEmployee, AI_getEmployee } from "APIs/employee";
import { useEffect, useLayoutEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useInstance } from "easy-redux-http-call";
import {
  AI_getDepartmentList,
  AI_getDepartmentListDropDown,
} from "APIs/department";
import Radio from "@mui/material/Radio";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { EyeOutlined, EyeInvisibleOutlined } from "@ant-design/icons";
import { IconButton, InputAdornment } from "@mui/material/index";
import CloudIcon from "@mui/icons-material/Cloud";
import "react-toastify/dist/ReactToastify.css";
import { useNavigate } from "react-router-dom";
import { CircularProgress, Tooltip } from "@mui/material";
import { useState } from "react";
import Loader from "components/Loader";
import { ReactComponent as ImageIcon } from "assets/images/icons/image.svg";
import { ReactComponent as SlackIcon } from "assets/images/icons/slackIcon.svg";
import { useStorePageName } from "utils/CustomHook";
import CommonButton from "components/common-component/Button";
import CommonDropDown from "components/common-component/dropdown";
import CommonTexField from "components/common-component/textField";
import { AI_getRoleList } from "APIs/role";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { Checkbox } from "@mui/material";

import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";
import CommonAutocomplete from "components/common-component/Autocomplete";
import moment from "moment";
import dateConvertor from "utils/dateConvertor.js";

const useStyle = makeStyles((theme) => ({
  container: {
    display: "flex",
    gap: "20px",
    [theme.breakpoints.down("sm")]: {
      display: "grid",
    },
  },
  basicDetails: {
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
    "&>div:nth-child(8)": {
      paddingTop: "2px",
    },
  },
  BasicDetailsTextField: {
    display: "grid",
    gridTemplateColumns: "repeat(2,1fr)",
    gap: "20px",
    width: "100%",
    [theme.breakpoints.between("xs", "sm")]: {
      gridTemplateColumns: "repeat(1,1fr)",
    },
  },
  BasicDetailsContainer: {
    display: "flex",
    gap: "20px",
    [theme.breakpoints.down("md")]: {
      display: "grid",
    },
  },
  mainContainer: {
    display: "grid",
    gap: "20px",
    background: "rgb(var(--color-surface))",
    padding: "20px",
    borderRadius: "10px",
  },
  button: {
    display: "flex",
    justifyContent: "end",
    gap: "10px",
    [theme.breakpoints.down("md")]: {
      textAlign: "center",
      display: "block",
    },
  },
  title: {
    display: "flex",
    marginTop: "20px",
  },
  radio: {
    marginTop: "24px",
  },
  radioStyleIndex: {
    marginTop: "-4px",
  },
  radioStyle: {
    height: "18px",
    width: "18px",
    marginLeft: "30px",
  },
  error: {
    marginTop: "3px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  basicDetailsMainContainer: {
    display: "flex",
    justifyContent: "space-between",
    [theme.breakpoints.down("md")]: {
      display: "grid",
      width: "100%",
      gridTemplateColumns: "1fr 1fr",
      gridGap: "20px",
    },
    [theme.breakpoints.between("xs", "sm")]: {
      gridTemplateColumns: "repeat(1,1fr)",
    },
  },
  basicDetailsInnerContainer: {
    display: "grid",
    width: "32%",
    [theme.breakpoints.down("md")]: {
      display: "flex",
      flexDirection: "column",
      width: "100%",
    },
    [theme.breakpoints.between("xs", "sm")]: {
      display: "grid",
      gap: "20px",
      width: "100%",
    },
  },
  imageField: {
    width: "50%",
    height: "50%",
    [theme.breakpoints.down("sm")]: {
      width: "100%",
      height: "70%",
    },
    "&>label": {
      padding: "25px",
      width: "auto",
      "&>img": {
        width: "100%",
        margin: "auto",
        maxHeight: "200px",
      },
    },
  },
  label: {
    display: "grid",
    justifyContent: "center",
    border: `2px dotted ${theme.palette.primary.main} `,
    cursor: "pointer",
    borderRadius: "4px",
    marginTop: "10px",
    background: theme.palette.secondary[100],
    "&>svg": {
      margin: "auto",
    },
    "&>h3": {
      marginTop: 10,
      color: theme.palette.secondary.main,
    },
  },
  employeeSubmitButton: {
    margin: "0px 10px",
  },
  hrLink: {
    textDecoration: "none",
  },
  hrLoading: {
    margin: "auto",
  },
  hrFileType: {
    display: "none",
  },
  ProbationEmployeeDetails: {
    width: "100px",
  },
  AddEmplyoeeCheckbox: {
    width: "12vw",
  },
  passwordIcon: {
    height: "30px",
    marginBottom: "10px",
  },
  tenure: {
    borderTop: "1px solid rgb(var(--color-border))",
    paddingTop: "10px",
    // border:"1px solid grey",
    // width:"90%",
    display: "flex",
    justifyContent: "start",
  },
  tenureContainer: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr", // Two columns
    gap: theme.spacing(2), // Space between items
    [theme.breakpoints.down("sm")]: {
      gridTemplateColumns: "1fr", // Stack on small screens
    },
  },
}));

export default function AddEmplyoee(props) {
  // props
  const { actionType = "add", userDetails, type } = props;

  // css
  const classes = useStyle();

  // prams
  let { employeeid } = useParams();

  // navigation
  const navigate = useNavigate();

  const [autoPassword, setAutoPassword] = useState(false);

  const company = [
    {
      id: "ahmedabad",
      label: "Ahmedabad",
    },
    {
      id: "rajkot",
      label: "Rajkot",
    },
    {
      id: "work_from_home",
      label: "Work From Home",
    },
  ];

  // employee type list
  const employeeTypeList = [
    {
      id: "permanent",
      label: "Permanent",
    },
    {
      id: "apprenticeship",
      label: "Apprenticeship",
    },
    {
      id: "intern",
      label: "Intern",
    },
    {
      id: "trainee",
      label: "Trainee",
    },
  ];

  // employee permission list
  const roleList = [
    {
      id: "employee",
      label: "Employee",
    },
    {
      id: "admin",
      label: "Admin",
    },
  ];

  // initial value for data state
  const init = {
    username: "",
    password: "",
    email: "",
    first_name: "",
    middle_name: "",
    last_name: "",
    display_name: "",
    slug: "",
    contact_number: "",
    date_of_joining: "",
    employee_code: "",
    emergency_contact_number: "",
    department_id: "",
    company_id: company[0].id,
    personal_email: "",
    personal_skype: "",
    office_skype: "",
    gender: null,
    date_of_birth: "",
    employment_type: "",
    locker_number: "",
    easy_time_id: "",
    completion_date: "",
    salary_start_date: "",
    role_id: "",
    slack_id: "",
    slack_personal_id: "",
    probation_start_date: "",
    probation_end_date: "",
    notice_period_start_date: "",
    notice_period_end_date: "",
    is_sandwich_blacklisted: false,
  };

  // data from redux
  const singleEmployeeReduxState = useInstance(AI_getEmployee);
  const departmentReduxState = useInstance(AI_getDepartmentList);
  const getUserData = useInstance(AI_getUserData);
  const addUserData = useInstance(AI_addUser);
  const updateEmployeeData = useInstance(AI_updateEmployee);
  const roleReduxState = useInstance(AI_getRoleList);
  // state
  const [departmentIndex, setDepartmentIndex] = React.useState([]);
  const [roleIndex, setRoleIndex] = useState([]);
  const [showPassword, setShowPassword] = React.useState(false);
  const [imgLoading, setImgLoading] = useState(false);
  const [isChecked, setIsChecked] = useState(false);

  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);

  const [isLoadMore, setIsLoadMore] = React.useState({
    departmentLoading: false,
    designationLoading: false,
    companyLoading: false,
  });
  const [data, setData] = React.useState(init);
  const [active, setActive] = React.useState({
    status: "",
    delete: "",
    type: roleList[0].id,
  });
  const [sendMail, setSendMail] = useState(true);

  const [department, setDepartment] = useState({ label: "" });
  const [role, setRole] = useState({ label: "" });

  useEffect(() => {
    setData(init);
  }, [actionType]);

  // for save page name on redux
  useStorePageName({
    data: actionType === "edit" ? "Employee Details" : "Add Employee",
  });

  // get type of user (employee or admin)
  const type_api = getUserData?.data?.user?.is_access_to_employee;

  const handleAutoGenratedPassword = () => {
    setAutoPassword(true);
    setData({
      ...data,
      password: autoPassword ? Math.random().toString(36).substring(2, 20) : "",
    });
  };
  /**password show handle */
  const handleClickShowPassword = () => {
    setShowPassword(!showPassword);
  };
  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  // handle probation checkBox click
  const handleCheckboxChange = (event) => {
    setIsChecked(event.target.checked);
  };

  // get data from api
  useLayoutEffect(() => {
    if (
      (getUserData?.data?.user?.is_access_to_employee ||
        getUserData?.data?.user?.only_employee_view) &&
      actionType !== "add"
    ) {
      AI_getEmployee.call({
        urlParams: {
          id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
        },
      });
    }
  }, [actionType, getUserData?.data]);

  useEffect(() => {
    AI_getDepartmentListDropDown.call({
      params: {
        q: "",
      },
    });
  }, [actionType, isLoadMore.departmentLoading]);

  useEffect(() => {
    AI_getRoleList.call({
      params: {
        q: "",
      },
    });
  }, [actionType]);

  const findAndSetdepartment = (deptID) => {
    if (departmentIndex && departmentIndex.length > 0) {
      // Find the department from departmentIndex
      const foundDepartment = departmentIndex.find((d) => d.id == deptID);

      // Set the department state if found
      if (foundDepartment) {
        setDepartment(foundDepartment);
      }
    }
  };

  const findAndSetRole = (roleID) => {
    if (roleIndex && roleIndex.length > 0) {
      // Find the department from roleIndex
      const foundRole = roleIndex.find((d) => d.id == roleID);

      // Set the department state if found
      if (foundRole) {
        setRole(foundRole);
      }
    }
  };

  // set employee data for edit
  useLayoutEffect(() => {
    if (
      (getUserData?.data?.user?.is_access_to_employee ||
        getUserData?.data?.user?.only_employee_view) &&
      singleEmployeeReduxState?.data &&
      actionType === "edit"
    ) {
      findAndSetdepartment(singleEmployeeReduxState?.data.department_id);
      findAndSetRole(singleEmployeeReduxState?.data?.user?.role_id);
      setData({
        username: singleEmployeeReduxState?.data.user.username
          ? singleEmployeeReduxState?.data.user.username
          : "",
        password: singleEmployeeReduxState?.data.user.password
          ? singleEmployeeReduxState?.data.user.password
          : "",
        email: singleEmployeeReduxState?.data.email
          ? singleEmployeeReduxState?.data.email
          : "",
        first_name: singleEmployeeReduxState?.data.first_name
          ? singleEmployeeReduxState?.data.first_name
          : "",
        middle_name: singleEmployeeReduxState?.data.middle_name
          ? singleEmployeeReduxState?.data.middle_name
          : "",
        last_name: singleEmployeeReduxState?.data.last_name
          ? singleEmployeeReduxState?.data.last_name
          : "",
        display_name: singleEmployeeReduxState?.data.display_name
          ? singleEmployeeReduxState?.data.display_name
          : "",
        slug: singleEmployeeReduxState?.data.slug
          ? singleEmployeeReduxState?.data.slug
          : "",
        contact_number: singleEmployeeReduxState?.data.contact_number
          ? singleEmployeeReduxState?.data.contact_number
          : "",
        date_of_joining: singleEmployeeReduxState?.data.date_of_joining
          ? singleEmployeeReduxState?.data.date_of_joining
          : "",

        probation_start_date: singleEmployeeReduxState?.data
          ?.probation_start_date
          ? singleEmployeeReduxState?.data.probation_start_date
          : "",

        probation_end_date: singleEmployeeReduxState?.data?.probation_end_date
          ? singleEmployeeReduxState?.data.probation_end_date
          : "",

        notice_period_start_date: singleEmployeeReduxState?.data
          ?.notice_period_start_date
          ? singleEmployeeReduxState?.data.notice_period_start_date
          : "",

        notice_period_end_date: singleEmployeeReduxState?.data
          ?.notice_period_end_date
          ? singleEmployeeReduxState?.data.notice_period_end_date
          : "",

        employee_code: singleEmployeeReduxState?.data.employee_code
          ? singleEmployeeReduxState?.data.employee_code
          : "",
        emergency_contact_number: singleEmployeeReduxState?.data
          .emergency_contact_number
          ? singleEmployeeReduxState?.data.emergency_contact_number
          : "",
        department_id: singleEmployeeReduxState?.data.department_id
          ? singleEmployeeReduxState?.data.department_id
          : "",
        company_id: singleEmployeeReduxState?.data.company_id
          ? singleEmployeeReduxState?.data.company_id
          : "",
        personal_email: singleEmployeeReduxState?.data.personal_email
          ? singleEmployeeReduxState?.data.personal_email
          : "",
        personal_skype: singleEmployeeReduxState?.data.personal_skype
          ? singleEmployeeReduxState?.data.personal_skype
          : "",
        office_skype: singleEmployeeReduxState?.data.office_skype
          ? singleEmployeeReduxState?.data.office_skype
          : "",
        gender: singleEmployeeReduxState?.data.gender
          ? singleEmployeeReduxState?.data.gender
          : null,
        date_of_birth: singleEmployeeReduxState?.data.date_of_birth
          ? singleEmployeeReduxState?.data.date_of_birth
          : "",
        employment_type: singleEmployeeReduxState?.data.employment_type
          ? singleEmployeeReduxState?.data.employment_type
          : "",
        locker_number: singleEmployeeReduxState?.data.locker_number
          ? singleEmployeeReduxState?.data.locker_number
          : "",
        easy_time_id: singleEmployeeReduxState?.data?.easy_time_id
          ? singleEmployeeReduxState?.data?.easy_time_id
          : "",
        completion_date: singleEmployeeReduxState?.data?.completion_date
          ? singleEmployeeReduxState?.data?.completion_date
          : "",
        salary_start_date: singleEmployeeReduxState?.data?.salary_start_date
          ? singleEmployeeReduxState?.data?.salary_start_date
          : "",
        role_id: singleEmployeeReduxState?.data?.role_id
          ? singleEmployeeReduxState?.data?.role_id
          : "",
        slack_id: singleEmployeeReduxState?.data?.slack_id
          ? singleEmployeeReduxState?.data?.slack_id
          : "",
        slack_personal_id: singleEmployeeReduxState?.data?.slack_personal_id
          ? singleEmployeeReduxState?.data?.slack_personal_id
          : "",
        company_left_date: singleEmployeeReduxState?.data.company_left_date
          ? singleEmployeeReduxState?.data.company_left_date
          : "",
        in_probation: singleEmployeeReduxState?.data?.in_probation || false,
        is_sandwich_blacklisted: singleEmployeeReduxState?.data?.is_sandwich_blacklisted || false,
      });
    } else if (!type && userDetails) {
      findAndSetdepartment(userDetails?.employee?.department_id);
      findAndSetRole(userDetails?.employee?.role_id);
      setData({
        username: userDetails?.username,
        password: "test",
        email: userDetails?.employee?.email ? userDetails?.employee?.email : "",
        first_name: userDetails?.employee?.first_name
          ? userDetails?.employee?.first_name
          : "",
        middle_name: userDetails?.employee?.middle_name
          ? userDetails?.employee?.middle_name
          : "",
        last_name: userDetails?.employee?.last_name
          ? userDetails?.employee?.last_name
          : "",
        display_name: userDetails?.employee?.display_name
          ? userDetails?.employee?.display_name
          : "",
        slug: userDetails?.employee?.slug ? userDetails?.employee?.slug : "",
        contact_number: userDetails?.employee?.contact_number
          ? userDetails?.employee?.contact_number
          : "",
        date_of_joining: userDetails?.employee?.date_of_joining
          ? userDetails?.employee?.date_of_joining
          : "",
        employee_code: userDetails?.employee?.employee_code
          ? userDetails?.employee?.employee_code
          : "",
        emergency_contact_number: userDetails?.employee
          ?.emergency_contact_number
          ? userDetails?.employee?.emergency_contact_number
          : "",
        department_id: userDetails?.employee?.department_id
          ? userDetails?.employee?.department_id
          : "",
        company_id: userDetails?.employee?.company_id
          ? userDetails?.employee?.company_id
          : "",
        personal_email: userDetails?.employee?.personal_email
          ? userDetails?.employee?.personal_email
          : "",
        personal_skype: userDetails?.employee?.personal_skype
          ? userDetails?.employee?.personal_skype
          : "",
        office_skype: userDetails?.employee?.office_skype
          ? userDetails?.employee?.office_skype
          : "",
        gender: userDetails?.employee?.gender
          ? userDetails?.employee?.gender
          : null,
        date_of_birth: userDetails?.employee?.date_of_birth
          ? userDetails?.employee?.date_of_birth
          : "",
        employment_type: userDetails?.employee?.employment_type
          ? userDetails?.employee?.employment_type
          : "",
        locker_number: userDetails?.employee?.locker_number
          ? userDetails?.employee?.locker_number
          : "",
        easy_time_id: userDetails?.employee?.easy_time_id
          ? userDetails?.employee?.easy_time_id
          : "",

        probation_start_date: userDetails?.employee?.probation_start_date
          ? userDetails?.employee?.probation_start_date
          : "",

        probation_end_date: userDetails?.employee?.probation_end_date
          ? userDetails?.employee?.probation_end_date
          : "",

        notice_period_start_date: userDetails?.employee
          ?.notice_period_start_date
          ? userDetails?.employee?.notice_period_start_date
          : "",

        notice_period_end_date: userDetails?.employee?.notice_period_end_date
          ? userDetails?.employee?.notice_period_end_date
          : "",

        completion_date: userDetails?.employee?.completion_date
          ? userDetails?.employee?.completion_date
          : "",
        salary_start_date: userDetails?.employee?.salary_start_date
          ? userDetails?.employee?.salary_start_date
          : "",
        role_id: userDetails?.employee?.role_id
          ? userDetails?.employee?.role_id
          : "",
        slack_id: userDetails?.employee?.slack_id
          ? userDetails?.employee?.slack_id
          : "",
        slack_personal_id: userDetails?.employee?.slack_personal_id
          ? userDetails?.employee?.slack_personal_id
          : "",
        company_left_date: userDetails?.employee?.company_left_date
          ? userDetails?.employee?.company_left_date
          : "",
        in_probation: singleEmployeeReduxState?.data?.in_probation || false,
        is_sandwich_blacklisted: singleEmployeeReduxState?.data?.is_sandwich_blacklisted || false,
      });
    } else {
      setRole({ label: "" });
      setDepartment({ label: "" });
      setData(init);
    }
  }, [singleEmployeeReduxState, departmentIndex, type, userDetails]);

  /** image upload  */
  function handleImage(event) {
    let file = event.target.files[0];
    if (file.size / 1048576 > 5) {
      return store.dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "File should be less than 5MB",
          variant: "error",
        },
      });
    }
    if (file) {
      let temp = file.name.substring(file.name.lastIndexOf(".") + 1);
      if (temp !== "jpg" && temp !== "jpeg" && temp !== "png") {
        return store.dispatch({
          type: SEND_NOTIFICATION,
          payload: {
            message: "Upload jpeg,png or jpg file only",
            variant: "error",
          },
        });
      }
      const formData = new FormData();
      formData.append("image", file);
      const headers = {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      };
      let id = employeeid ? employeeid : getUserData?.data?.user?.employee_id;
      setImgLoading(true);
      fetch(`${process.env.REACT_APP_API}/upload-image/${id}`, {
        method: "PUT",
        headers,
        body: formData,
      })
        .then((response) => {
          setImgLoading(false);
          AI_getEmployee.call({
            urlParams: {
              id: employeeid
                ? employeeid
                : getUserData?.data?.user?.employee_id,
            },
          });
        })
        .catch((error) => {
          setImgLoading(false);
        });
    }
  }
  // recreating data for dropdown
  useEffect(() => {
    if (departmentReduxState?.data?.rows) {
      let tempdata = [];
      departmentReduxState.data.rows.map((department) => {
        let obj = { id: department.id, label: department.department_name };
        return tempdata.push(obj);
      });

      setDepartmentIndex(tempdata);
    }
    if (roleReduxState?.data?.rows) {
      let tempdata = [];
      roleReduxState.data.rows.map((role) => {
        let obj = { id: role.id, label: role.role_name };
        return tempdata.push(obj);
      });

      setRoleIndex(tempdata);
    }
  }, [departmentReduxState, roleReduxState]);

  useEffect(() => {
    setActive({
      status:
        singleEmployeeReduxState?.data?.user?.is_active === "0" ? true : false,
      delete:
        singleEmployeeReduxState?.data?.user?.is_deleted === "0" ? true : false,
      type: singleEmployeeReduxState?.data?.user?.type
        ? singleEmployeeReduxState?.data?.user?.type
        : roleList[0].id,
    });
  }, [singleEmployeeReduxState]);

  //**validation handler for edit  */
  const editValidateSchema = yup.object().shape({
    email: yup
      .string()
      .email("Email must be valid.")
      .trim()
      .required("Email is required."),
    first_name: yup.string().trim().required("First name is required."),
    last_name: yup.string().trim().required("Last name is required."),
    contact_number: yup
      .string()
      .required("Contact number is required.")
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[6-9]\d{9}$/, {
        message: "Enter valid contact number.",
      }),
    date_of_joining: yup
      .date()
      .required("Date of joining is required.")
      .test("valid-year", "Enter valid date", (value) => {
        if (!value) return true;
        const dateOfJoining = moment(value).year();
        if (parseInt(dateOfJoining) > 1995 && parseInt(dateOfJoining) < 2100) {
          return true;
        }
      }),
    employee_code: yup
      .string()
      .matches(/^[0-9]+$/, "Enter only number.")
      .required("Employee code is required."),
    emergency_contact_number: yup
      .string()
      .nullable()
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[6-9]\d{9}$/, {
        message: "Enter valid emergency contact number.",
      }),
    department_id: yup
      .string()
      .test("check-not-select", "Department name is required.", (value) => {
        if (!value) return false;
        if (value !== "") return true;
      })
      .required("Department name is required."),
    company_id: yup.string().required("Company name is required."),
    role_id: yup
      .string()
      .test("check-not-select", "Role is required", (value) => {
        if (!value) return false;
        if (value !== "none") return true;
      })
      .required("Role is required."),
    personal_email: yup
      .string()
      .email("Personal email must be valid.")
      .required("Personal email is required."),
    employment_type: yup
      .string()
      .test("check-not-select", "Employement type is required", (value) => {
        if (!value) return false;
        if (value !== "none") return true;
      })
      .required("Employment type is required."),
    date_of_birth: yup
      .date()
      .required("Date of birth is required.")
      .test("age", "Enter valid date.", (value) => {
        if (!value) return false;
        const currentDate = moment();
        const birthDate = moment(value);
        const ageDifference = currentDate.year() - birthDate.year();

        if (ageDifference > 18) {
          return true;
        } else if (ageDifference === 18) {
          if (
            currentDate.month() > birthDate.month() ||
            (currentDate.month() === birthDate.month() &&
              currentDate.date() >= birthDate.date())
          ) {
            return true;
          }
        }
        return false;
      }),
    completion_date: yup
      .date()
      .nullable()
      .min(yup.ref("date_of_joining"), "Enter valid return date.")
      .test(
        "not-same-date",
        "Completion date cannot be the same as the date of joining.",
        function (value) {
          const dateOfJoining = this.resolve(yup.ref("date_of_joining"));

          return (
            !value ||
            !dateOfJoining ||
            !moment(value).isSame(moment(dateOfJoining), "day")
          );
        }
      ),
      salary_start_date: yup
      .date()
      .nullable()
      .min(yup.ref("date_of_joining"), "Salary start date must be on or after the date of joining.")
      .test(
        "greater-than-or-equal-to-joining",
        "Salary start date must be on or after the date of joining.",
        function (value) {
          const dateOfJoining = this.resolve(yup.ref("date_of_joining"));
    
          return !value || !dateOfJoining || moment(value).isSameOrAfter(moment(dateOfJoining), "day");
        }
      ),    
  });

  //**validation handler for add  */
  const addValidateSchema = yup.object().shape({
    username: yup.string().trim().required("Username is required."),
    password: yup.string().trim().required("Password is required."),
    email: yup
      .string()
      .email("Email must be valid.")
      .trim()
      .required("Email is required."),
    first_name: yup.string().trim().required("First name is required."),
    last_name: yup.string().trim().required("Last name is required."),
    department_id: yup
      .string()
      .test("check-not-select", "Department name is required.", (value) => {
        if (!value) return false;
        if (value !== "") return true;
      })
      .required("Department name is required."),
    role_id: yup
      .string()
      .test("check-not-select", "Role is required.", (value) => {
        if (!value) return false;
        if (value !== "none") return true;
      })
      .required("Role is required."),
    company_id: yup.string().required("Company name is required."),
    employment_type: yup
      .string()
      .test("check-not-select", "Employement type is required", (value) => {
        if (!value) return false;
        if (value !== "none") return true;
      })
      .required("employment type is required."),
    date_of_joining: yup
      .date()
      .required("Date of joining is required.")
      .test("valid-year", "Enter valid date", (value) => {
        if (!value) return true;
        const dateOfJoining = moment(value).year();
        if (parseInt(dateOfJoining) > 1995 && parseInt(dateOfJoining) < 2100) {
          return true;
        }
      }),
    completion_date: yup.date().when("employment_type", {
      is: (value) => value === "permanent",
      then: yup.date().nullable(),
      otherwise: yup
        .date()
        .required("Date of Completion is required.")
        .min(yup.ref("date_of_joining"), "Enter valid return date.")
        .test(
          "not-same-date",
          "Completion date cannot be the same as the date of joining.",
          function (value) {
            const dateOfJoining = this.resolve(yup.ref("date_of_joining"));

            const momentValue = moment(value);
            const momentDateOfJoining = moment(dateOfJoining);
            return !momentValue.isSame(momentDateOfJoining, "day");
          }
        ),
    }),
    salary_start_date: yup.date().when("employment_type", {
      is: (value) => value === "permanent",
      then: yup.date().nullable(),
      otherwise: yup
        .date()
        .required("Date of Salary start Date is required.")
        .min(yup.ref("date_of_joining"), "Enter valid return date.")
        .test(
          "not-same-date",
          "Salary start date cannot be the same as the date of joining.",
          function (value) {
            const dateOfJoining = this.resolve(yup.ref("date_of_joining"));

            const momentValue = moment(value);
            const momentDateOfJoining = moment(dateOfJoining);
            return !momentValue.isSame(momentDateOfJoining, "day");
          }
        ),
    }),
  });

  /** api call  */
  const saveAction = () => {
    if (actionType === "edit") {
      setShowConfirmDialog(true);
    }
    if (actionType === "add") {
      AI_addUser.call({
        params: {
          username: values?.username,
          password: values?.password,
          email: values?.email,
          last_name: values?.last_name,
          middle_name: values?.middle_name,
          first_name: values?.first_name,
          display_name: values?.display_name,
          slug: values?.slug,
          contact_number: values?.contact_number,
          date_of_joining: values?.date_of_joining,
          probation_start_date: values?.probation_start_date,

          probation_end_date: values?.probation_end_date,

          notice_period_start_date: values?.notice_period_start_date,

          notice_period_end_date: values?.notice_period_end_date,
          employee_code: values?.employee_code,
          emergency_contact_number: values?.emergency_contact_number,
          department_id: values?.department_id,
          company_id: values?.company_id,
          personal_email: values?.personal_email,
          personal_skype: values?.personal_skype,
          office_skype: values?.office_skype,
          gender: values?.gender,
          date_of_birth: values?.date_of_birth,
          employment_type: values?.employment_type,
          locker_number: values?.locker_number,
          easy_time_id: values?.easy_time_id,
          completion_date: values?.completion_date,
          salary_start_date: values?.salary_start_date,
          role_id: values?.role_id,
          slack_id: values?.slack_id,
          slack_personal_id: values?.slack_personal_id,
        },
      });
    }
  };

  const handleAdd = () => {
    saveAction();
  };
  /**use formik */
  const {
    values,
    handleSubmit,
    handleChange,
    errors,
    handleBlur,
    touched,
    setFieldValue,
  } = useFormik({
    initialValues: data,
    validationSchema:
      actionType === "edit" ? editValidateSchema : addValidateSchema,
    onSubmit: handleAdd,
    enableReinitialize: true,
  });
  /**event handle */
  useAIEventHandler(AI_addUser, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      setData(data.data.user.employee);
      navigate("/emplyoee");
      AI_getUserData.call();

      // sending mail
      if (!sendMail) {
        AI_sendMail.call({
          params: {
            email: values.email,
            userName: values.username,
            password: values.password,
            name: values.first_name,
          },
        });
      }
    },
  });

  // for change permission or status
  const handleActive = (type, val) => {
    if (type === "status") {
      setActive({ ...active, status: !active.status });
    } else {
      setActive({ ...active, delete: !active.delete });
    }
    if (type === "type") {
      setActive({ ...active, type: val });
    }
  };
  const [employeeMentType, setEmployeeMentType] = useState(false);
  useEffect(() => {
    if (values?.employment_type) {
      if (values.employment_type !== "permanent") {
        setEmployeeMentType(true);
      } else {
        setEmployeeMentType(false);
      }
    }
  }, [values?.employment_type]);

  const capitalize = (str) => {
    return str
      .split(" ")
      .map((word) => {
        const firstLetter = word.charAt(0).toUpperCase();
        const restOfLetters = word.slice(1).toLowerCase();
        return firstLetter + restOfLetters;
      })
      .join(" ");
  };

  const maxDate = moment().subtract(18, "years");
  const formattedMaxDate = maxDate.format("YYYY-MM-DD");

  const confirmEditAction = (status) => {
    if (status == true)
      AI_updateEmployee.call({
        urlParams: {
          id: !employeeid ? userDetails?.id : employeeid,
        },
        params: {
          email: values?.email,
          last_name: values?.last_name,
          middle_name: values?.middle_name,
          first_name: values?.first_name,
          display_name: values?.display_name,
          slug: values?.slug,
          contact_number: values?.contact_number,
          date_of_joining: values?.date_of_joining,
          employee_code: values?.employee_code,
          emergency_contact_number: values?.emergency_contact_number,
          department_id: values?.department_id,
          company_id: values?.company_id,
          personal_email: values?.personal_email,
          personal_skype: values?.personal_skype,
          office_skype: values?.office_skype,
          gender: values?.gender,
          date_of_birth: values?.date_of_birth,
          probation_start_date: values?.probation_start_date,
          probation_end_date: values?.probation_end_date,
          notice_period_start_date: values?.notice_period_start_date,
          notice_period_end_date: values?.notice_period_end_date,
          employment_type: values?.employment_type,
          locker_number: values?.locker_number,
          easy_time_id: values?.easy_time_id,
          completion_date: values?.completion_date,
          salary_start_date: values?.salary_start_date,
          company_left_date: values?.company_left_date ? moment(values?.company_left_date).format("YYYY-MM-DD") : null,
          role_id: values?.role_id,
          slack_id: values?.slack_id,
          slack_personal_id: values?.slack_personal_id,
          in_probation: values?.in_probation,
          is_sandwich_blacklisted: values?.is_sandwich_blacklisted,
        },
      });
    if (getUserData?.data?.user?.is_access_to_employee) {
      AI_changeUserFlag.call({
        urlParams: {
          id: employeeid || getUserData?.data?.user?.employee_id,
        },
        params: {
          is_active: active.status ? "0" : "1",
          is_deleted: active.delete ? "0" : "1",
          type: active.type,
        },
      });
    }
    setShowConfirmDialog(false);
  };
  useEffect(()=>{
    // Only a real leaving date deactivates the login; null means still employed.
    if(values.company_left_date){
      setActive({
      status: false,
      delete: false,
      type: singleEmployeeReduxState?.data?.user?.type
        ? singleEmployeeReduxState?.data?.user?.type
        : roleList[0].id,
      })
    }
  },[values?.company_left_date])

  return (
    <Grid>
      {getUserData.loading ? (
        <Loader />
      ) : (
        <>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmit();
            }}
          >
            <Grid className={classes.mainContainer}>
              {actionType !== "edit" && (
                <>
                  Authentication Details
                  <Grid className={classes.basicDetails}>
                    <CommonTexField
                      autoFocus={actionType === "edit" ? false : true}
                      label="Username"
                      name="username"
                      required
                      placeholder="Enter Username or Email"
                      value={values?.username.replace(/\s+/g, "")}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.username && errors?.username !== undefined
                          ? true
                          : false
                      }
                      onBlur={handleBlur}
                      helperText={touched.username && errors?.username}
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      label="Password"
                      required
                      name="password"
                      placeholder="Enter Password"
                      type={showPassword ? "text" : "password"}
                      value={values?.password}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.password && errors?.password !== undefined
                          ? true
                          : false
                      }
                      helperText={touched.password && errors?.password}
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PasswordIcon />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <Tooltip
                              title={
                                !showPassword
                                  ? "Show password"
                                  : "Hide password"
                              }
                            >
                              <IconButton
                                className={classes.passwordIcon}
                                aria-label="toggle password visibility"
                                onClick={handleClickShowPassword}
                                onMouseDown={handleMouseDownPassword}
                              >
                                {showPassword ? (
                                  <EyeOutlined />
                                ) : (
                                  <EyeInvisibleOutlined />
                                )}
                              </IconButton>
                            </Tooltip>
                            {/* <Tooltip title="Generate password">
                              <IconButton
                                onClick={() => handleAutoGenratedPassword()}
                              >
                                <SyncLockIcon />
                              </IconButton>
                            </Tooltip> */}
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Divider />
                </>
              )}
              {actionType === "edit" && (
                <>
                  Employee Basic Details
                  <Grid className={classes.BasicDetailsContainer}>
                    <Grid className={classes.BasicDetailsTextField}>
                      <CommonTexField
                        label="First Name"
                        required
                        name="first_name"
                        placeholder="Enter First Name"
                        value={values?.first_name}
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        onChange={(e) => {
                          handleChange({
                            target: {
                              name: e.target.name,
                              value: capitalize(e.target.value),
                            },
                          });
                        }}
                        error={
                          touched.first_name && errors?.first_name !== undefined
                            ? true
                            : false
                        }
                        helperText={touched.first_name && errors?.first_name}
                        onBlur={handleBlur}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <PersonIcon />
                            </InputAdornment>
                          ),
                        }}
                      />
                      <CommonTexField
                        label="Middle Name"
                        name="middle_name"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <PersonIcon />
                            </InputAdornment>
                          ),
                        }}
                        placeholder="Enter Middle Name"
                        value={values.middle_name ? values.middle_name : ""}
                        onChange={(e) => {
                          handleChange({
                            target: {
                              name: e.target.name,
                              value: capitalize(e.target.value),
                            },
                          });
                        }}
                      />
                      <CommonTexField
                        label="Last Name"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <PersonIcon />
                            </InputAdornment>
                          ),
                        }}
                        required
                        name="last_name"
                        placeholder="Enter Last Name"
                        value={values?.last_name}
                        onChange={(e) => {
                          handleChange({
                            target: {
                              name: e.target.name,
                              value: capitalize(e.target.value),
                            },
                          });
                        }}
                        error={
                          touched.last_name && errors?.last_name !== undefined
                            ? true
                            : false
                        }
                        helperText={touched.last_name && errors?.last_name}
                        onBlur={handleBlur}
                      />
                      <CommonTexField
                        label="E-mail"
                        required
                        name="email"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        placeholder="Enter E-mail"
                        type="email"
                        value={values?.email}
                        onChange={(e) => {
                          handleChange(e);
                        }}
                        error={
                          touched.email && errors?.email !== undefined
                            ? true
                            : false
                        }
                        helperText={touched.email && errors?.email}
                        onBlur={handleBlur}
                        InputProps={{
                          startAdornment: (
                            <InputAdornment position="start">
                              <EmailIcon />
                            </InputAdornment>
                          ),
                        }}
                      />
                      <CommonTexField
                        type="date"
                        // disabled={
                        //   window.location.pathname === "/personal-details"
                        //     ? true
                        //     : false
                        // }
                        label={values?.date_of_birth ? `Date of birth (${dateConvertor(values?.date_of_birth)})` : "Date of birth"}
                        required
                        name="date_of_birth"
                        value={values?.date_of_birth}
                        onChange={(e) => handleChange(e)}
                        error={
                          touched.date_of_birth &&
                          errors?.date_of_birth !== undefined
                            ? true
                            : false
                        }
                        helperText={
                          touched.date_of_birth && errors?.date_of_birth
                        }
                        // onBlur={handleBlur}
                        onBlur={(e) => {
                          handleBlur(e);
                          AI_updateEmployee.call({
                            urlParams: { id: employeeid || userDetails?.id },
                            params: { date_of_birth: values?.date_of_birth },
                          });
                        }}
                        InputProps={{ inputProps: { max: formattedMaxDate } }}
                        />
                        {/* <span>{dateConvertor(values?.date_of_birth)}</span> */}
                      {/* <CommonTexField
                        placeholder="Enter Display Name"
                        name="display_name"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        label="Display Name"
                        required
                        value={values?.display_name}
                        onChange={(e) => {
                          handleChange({
                            target: {
                              name: e.target.name,
                              value: capitalize(e.target.value),
                            },
                          });
                        }}
                        error={
                          touched.display_name &&
                          errors?.display_name !== undefined
                            ? true
                            : false
                        }
                        helperText={
                          touched.display_name && errors?.display_name
                        }
                        onBlur={handleBlur}
                      /> */}
                   
                      
                    </Grid>
                    <Grid className={classes.imageField}>
                      <label htmlFor="file-input" className={classes.label}>
                        {imgLoading ? (
                          <>
                            <CircularProgress
                              className={classes.hrLoading}
                              size={70}
                            />
                            <span>Uploading image...</span>
                          </>
                        ) : (
                          <>
                            {singleEmployeeReduxState?.data?.image ? (
                              <img
                                src={singleEmployeeReduxState?.data?.image}
                                alt="Profile"
                              />
                            ) : (
                              <>
                                <ImageIcon width={100} height={100} />
                                <h3>Upload Profile Picture</h3>
                              </>
                            )}
                          </>
                        )}
                      </label>
                      <input
                        id="file-input"
                        type="file"
                        onChange={(e) => handleImage(e)}
                        className={classes.hrFileType}
                      />
                    </Grid>
                  </Grid>
                  <span className={classes.tenure}>Tenure</span>
                  {/* tenure Start*/}
                  <Grid className={classes.tenureContainer}>
                  <CommonTexField
                        label="Company joining date"
                        type="date"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        required
                        name="date_of_joining"
                        value={values?.date_of_joining}
                        onChange={(e) => {
                          handleChange(e);
                        }}
                        error={
                          touched.date_of_joining &&
                          errors?.date_of_joining !== undefined
                            ? true
                            : false
                        }
                        helperText={
                          touched.date_of_joining && errors?.date_of_joining
                        }
                        onBlur={handleBlur}
                      />
                          <CommonTexField
                        label="End of employment date"
                        type="date"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        name="company_left_date"
                        value={values?.company_left_date}
                        onChange={(e) => {
                          handleChange(e);
                        }}
                        error={
                          touched.company_left_date &&
                          errors?.company_left_date !== undefined
                            ? true
                            : false
                        }
                        helperText={
                          touched.company_left_date && errors?.company_left_date
                        }
                        onBlur={handleBlur}
                        
                      />
                   
                    
                    <CommonTexField
                      label="Probation start date"
                      type="date"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      name="probation_start_date"
                      value={values?.probation_start_date}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.probation_start_date &&
                        errors?.probation_start_date !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.probation_start_date &&
                        errors?.probation_start_date
                      }
                      // onBlur={handleBlur}
                      onBlur={(e) => {
                        handleBlur(e);
                        AI_updateEmployee.call({
                          urlParams: { id: employeeid || userDetails?.id },
                          params: { probation_start_date: moment(values?.probation_start_date).format("YYYY-MM-DD") },
                        });
                      }}
                    />
                    <CommonTexField
                      label="Probation end date"
                      type="date"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      name="probation_end_date"
                      value={values?.probation_end_date}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.probation_end_date &&
                        errors?.probation_end_date !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.company_left_date && errors?.company_left_date
                      }
                      // onBlur={handleBlur}
                      onBlur={(e) => {
                        handleBlur(e);
                        AI_updateEmployee.call({
                          urlParams: { id: employeeid || userDetails?.id },
                          params: { probation_end_date: moment(values?.probation_end_date).format("YYYY-MM-DD") },
                        });
                      }}
                      
                    />
                    <CommonTexField
                      label="Notice period start date"
                      type="date"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      name="notice_period_start_date"
                      value={values?.notice_period_start_date}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.notice_period_start_date &&
                        errors?.notice_period_start_date !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.notice_period_start_date &&
                        errors?.notice_period_start_date
                      }
                      // onBlur={handleBlur}
                      onBlur={(e) => {
                        handleBlur(e);
                        AI_updateEmployee.call({
                          urlParams: { id: employeeid || userDetails?.id },
                          params: { notice_period_start_date: moment(values?.notice_period_start_date).format("YYYY-MM-DD") },
                        });
                      }}
                    />
                    <CommonTexField
                      label="Notice period end date"
                      type="date"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      name="notice_period_end_date"
                      value={values?.notice_period_end_date}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.notice_period_end_date &&
                        errors?.notice_period_end_date !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.notice_period_end_date &&
                        errors?.notice_period_end_date
                      }
                      // onBlur={handleBlur}
                      onBlur={(e) => {
                        handleBlur(e);
                        AI_updateEmployee.call({
                          urlParams: { id: employeeid || userDetails?.id },
                          params: { notice_period_end_date: moment(values?.notice_period_end_date).format("YYYY-MM-DD") },
                        });
                      }}
                    />
                    {values?.in_probation !== undefined && (
                        <FormControlLabel
                          className={classes.ProbationEmployeeDetails}
                          control={
                            <Checkbox
                              disabled={
                                window.location.pathname === "/personal-details"
                                  ? true
                                  : false
                              }
                              name="in_probation"
                              color="primary"
                              checked={values?.in_probation}
                              onChange={handleChange}
                            />
                          }
                          label="Probation"
                        />
                      )}
                    {getUserData?.data?.user?.is_admin === true && (
                        <FormControlLabel
                          className={classes.ProbationEmployeeDetails}
                          control={
                            <Checkbox
                              disabled={
                                window.location.pathname === "/personal-details"
                                  ? true
                                  : false
                              }
                              name="is_sandwich_blacklisted"
                              color="error"
                              checked={values?.is_sandwich_blacklisted || false}
                              onChange={handleChange}
                            />
                          }
                          label="Extended Sandwich Policy"
                        />
                      )}
                    
                         <CommonTexField
                        label="Training completion date"
                        type="date"
                        tooltip="For Apprenticeship , Internship and Trainee employee"
                        name="completion_date"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        value={values?.completion_date}
                        onChange={(e) => {
                          handleChange(e);
                        }}
                        error={
                          touched.completion_date &&
                          errors?.completion_date !== undefined
                            ? true
                            : false
                        }
                        helperText={
                          touched.completion_date && errors?.completion_date
                        }
                        onBlur={handleBlur}
                      />
                      {/* only flag added logic need to create FE BE both later */}
                         {/* {values?.in_probation !== undefined && ( */}
                        <FormControlLabel
                          className={classes.ProbationEmployeeDetails}
                          control={
                            <Checkbox
                              // disabled={
                              //   window.location.pathname === "/personal-details"
                              //     ? true
                              //     : false
                              // }
                              // name="in_probation"
                              color="primary"
                              // checked={values?.in_probation}
                              // onChange={handleChange}
                            />
                          }
                          label="Notice"
                        />
                      {/* )} */}
                  </Grid>
                  {/* tenure End */}
                  <Divider />
                 Employee Contact Details
                  <Grid className={classes.basicDetails}>
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      onInput={(e) => {
                        e.target.value = Math.max(
                          0,
                          parseInt(e.target.value) || ""
                        )
                          .toString()
                          .slice(0, 10);
                      }}
                      label="Contact Number"
                      required
                      name="contact_number"
                      placeholder="Enter Contact Number"
                      max="10"
                      value={values?.contact_number}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.contact_number &&
                        errors?.contact_number !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.contact_number && errors?.contact_number
                      }
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <CallIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      // onInput={(e) => {
                      //   e.target.value = Math.max(
                      //     0,
                      //     parseInt(e.target.value) || ""
                      //   )
                      //     .toString()
                      //     .slice(0, 10);
                      // }}
                      label="Emergency Contact Number"
                      name="emergency_contact_number"
                      placeholder="Enter  Emergency Contact Number"
                      max="10"
                      value={values?.emergency_contact_number}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.emergency_contact_number &&
                        errors?.emergency_contact_number !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.emergency_contact_number &&
                        errors?.emergency_contact_number
                      }
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <CallIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Personal Email"
                      required
                      name="personal_email"
                      placeholder="Enter Personal Email"
                      type="email"
                      value={values?.personal_email}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.personal_email &&
                        errors?.personal_email !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.personal_email && errors?.personal_email
                      }
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Personal Skype"
                      name="personal_skype"
                      placeholder="Enter Personal Skype"
                      value={values?.personal_skype}
                      onChange={(e) => handleChange(e)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <CloudIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    {/* <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Slack ID"
                      name="slack_id"
                      placeholder="Enter Slack Id"
                      value={values?.slack_id}
                      onChange={(e) => handleChange(e)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SlackIcon height={20} width={20} />
                          </InputAdornment>
                        ),
                      }}
                    /> */}
                    <FormControl className={classes.radio}>
                      <FormLabel>Gender</FormLabel>
                      <RadioGroup
                        className={classes.radioheader}
                        row
                        aria-labelledby="demo-controlled-radio-buttons-group"
                        name="gender"
                        value={values?.gender}
                        label="Gender"
                        onChange={(e) => handleChange(e)}
                      >
                        <FormControlLabel
                          value="male"
                          control={<Radio value="male" />}
                          label="Male"
                          disabled={
                            window.location.pathname === "/personal-details"
                              ? true
                              : false
                          }
                        />
                        <FormControlLabel
                          value="female"
                          control={<Radio value="female" />}
                          label="Female"
                          disabled={
                            window.location.pathname === "/personal-details"
                              ? true
                              : false
                          }
                        />
                      </RadioGroup>
                    </FormControl>
                  </Grid>
                  <Divider />
                </>
              )}
              Employee Information
              <Grid className={classes.basicDetails}>
                {type_api && actionType === "add" && (
                  <>
                    <CommonTexField
                      label="First Name"
                      required
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      name="first_name"
                      placeholder="Enter First Name"
                      value={values?.first_name}
                      onChange={(e) => {
                        handleChange({
                          target: {
                            name: e.target.name,
                            value: capitalize(e.target.value),
                          },
                        });
                      }}
                      error={
                        touched.first_name && errors?.first_name !== undefined
                          ? true
                          : false
                      }
                      helperText={touched.first_name && errors?.first_name}
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      label="Last Name"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PersonIcon />
                          </InputAdornment>
                        ),
                      }}
                      required
                      name="last_name"
                      placeholder="Enter Last Name"
                      value={values?.last_name}
                      onChange={(e) => {
                        handleChange({
                          target: {
                            name: e.target.name,
                            value: capitalize(e.target.value),
                          },
                        });
                      }}
                      error={
                        touched.last_name && errors?.last_name !== undefined
                          ? true
                          : false
                      }
                      helperText={touched.last_name && errors?.last_name}
                      onBlur={handleBlur}
                    />
                    <CommonTexField
                      label="E-mail"
                      required
                      name="email"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      placeholder="Enter E-mail"
                      type="email"
                      value={values?.email}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.email && errors?.email !== undefined
                          ? true
                          : false
                      }
                      helperText={touched.email && errors?.email}
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <EmailIcon />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      label="Date of joining"
                      type="date"
                      required
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      name="date_of_joining"
                      value={values?.date_of_joining}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.date_of_joining &&
                        errors?.date_of_joining !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.date_of_joining && errors?.date_of_joining
                      }
                      onBlur={handleBlur}
                    />
                    {employeeMentType && (
                      <CommonTexField
                        label="Completion Date"
                        type="date"
                        tooltip="For Apprenticeship , Internship and Trainee employee"
                        disabled={
                          window.location.pathname === "/personal-details"
                            ? true
                            : false
                        }
                        required
                        name="completion_date"
                        value={values?.completion_date}
                        onChange={(e) => {
                          handleChange(e);
                        }}
                        error={
                          touched.completion_date &&
                          errors?.completion_date !== undefined
                            ? true
                            : false
                        }
                        helperText={
                          touched.completion_date && errors?.completion_date
                        }
                        onBlur={handleBlur}
                      />
                    )}
                  </>
                )}
                <Grid>
                  <CommonDropDown
                    disabled={
                      window.location.pathname === "/personal-details"
                        ? true
                        : false
                    }
                    selectedValue={values?.company_id}
                    name="company_id"
                    options={company}
                    onChangeAction={(e) => {
                      handleChange(e);
                    }}
                    label="Location Name"
                    placeholder="Select Location"
                    required
                    error={
                      touched.company_id && errors?.company_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    type="company"
                  />
                  {errors.company_id && (
                    <div className={classes.error}>
                      {touched.company_id && errors.company_id}
                    </div>
                  )}
                </Grid>
                <Grid>
                  <CommonAutocomplete
                    disabled={
                      window.location.pathname === "/personal-details"
                        ? true
                        : false
                    }
                    value={department}
                    name="department_id"
                    options={departmentIndex}
                    style={{ marginTop: "10px" }}
                    getOptionLabel={(option) =>
                      departmentIndex && option?.label
                    }
                    onChange={(e, newValue, reason) => {
                      if (reason == "clear") {
                        setFieldValue("department_id", "");
                        setDepartment({ label: "" });
                      } else {
                        setFieldValue("department_id", newValue?.id);
                        setDepartment(newValue);
                      }
                    }}
                    label="Department Name"
                    required
                    inputPlaceholder="Select Department"
                    error={
                      touched.department_id &&
                      errors?.department_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    helperText={touched.department_id && errors?.department_id}
                  />

                  {/* <CommonDropDown
                    disabled={
                      window.location.pathname === "/personal-details"
                        ? true
                        : false
                    }
                    selectedValue={values?.department_id}
                    name="department_id"
                    options={departmentIndex}
                    onChangeAction={(e) => {
                      handleChange(e);
                    }}
                    label=" Department Name"
                    required
                    placeholder="Select Department"
                    error={
                      touched.department_id &&
                      errors?.department_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    totalListCount={departmentReduxState?.data?.count}
                  />
                  {errors.department_id && (
                    <div className={classes.error}>
                      {touched.department_id && errors?.department_id}
                    </div>
                  )} */}
                </Grid>
                <Grid>
                  <CommonAutocomplete
                    disabled={
                      window.location.pathname === "/personal-details"
                        ? true
                        : false
                    }
                    value={role}
                    name="role_id"
                    options={roleIndex}
                    style={{ marginTop: "10px" }}
                    getOptionLabel={(option) =>
                      roleIndex?.length > 0 && option?.label
                    }
                    onChange={(e, newValue, reason) => {
                      if (reason == "clear") {
                        setFieldValue("role_id", "");
                        setRole({ label: "" });
                      } else {
                        setFieldValue("role_id", newValue?.id);
                        setRole(newValue);
                      }
                    }}
                    label="Assign Role"
                    required
                    inputPlaceholder="Select Role"
                    error={
                      touched.role_id && errors?.role_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    helperText={touched.role_id && errors?.role_id}
                  />

                  {/* <CommonDropDown
                    disabled={
                      window.location.pathname === "/personal-details"
                        ? true
                        : false
                    }
                    selectedValue={values?.role_id}
                    name="role_id"
                    options={roleIndex}
                    onChangeAction={(e) => {
                      handleChange(e);
                    }}
                    label="Assign Role"
                    required
                    placeholder="Select Role"
                    error={
                      touched.role_id && errors?.role_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    totalListCount={roleReduxState?.data?.count}
                  />
                  {errors.role_id && (
                    <div className={classes.error}>
                      {touched.role_id && errors?.role_id}
                    </div>
                  )} */}
                </Grid>
                <Grid>
                  <CommonDropDown
                    disabled={
                      window.location.pathname === "/personal-details"
                        ? true
                        : false
                    }
                    selectedValue={values?.employment_type}
                    name="employment_type"
                    options={employeeTypeList}
                    onChangeAction={(e) => {
                      handleChange(e);
                    }}
                    label=" Employee Type"
                    placeholder="Select Employee Type"
                    required
                    error={
                      touched.employment_type &&
                      errors?.employment_type !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    totalListCount={4}
                  />
                  {errors.employment_type && (
                    <div className={classes.error}>
                      {touched.employment_type && errors.employment_type}
                    </div>
                  )}
                </Grid>
                {actionType === "edit" && (
                  <>
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Employee Code"
                      required
                      name="employee_code"
                      placeholder="Enter Employee Code "
                      max="10"
                      // value={Math.abs(values?.employee_code)}
                      value={values?.employee_code}
                      onInput={(e) => {
                        e.target.value = Math.max(
                          0,
                          parseInt(e.target.value) || ""
                        )
                          .toString()
                          .slice(0, 5);
                      }}
                      onChange={(e) => handleChange(e)}
                      error={
                        touched.employee_code &&
                        errors?.employee_code !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.employee_code && errors?.employee_code
                      }
                      onBlur={handleBlur}
                      // InputProps={{ inputProps: { min: 1 } }}
                    />
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Locker Number"
                      name="locker_number"
                      placeholder="Enter Locker Number "
                      max="2"
                      onInput={(e) => {
                        e.target.value = Math.max(
                          0,
                          parseInt(e.target.value) || ""
                        )
                          .toString()
                          .slice(0, 3);
                      }}
                      value={values?.locker_number}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                    />
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Easy Time ID"
                      name="easy_time_id"
                      placeholder="Enter Easy Time ID "
                      // onInput={(e) => {
                      //   e.target.value = Math.max(
                      //     0,
                      //     parseInt(e.target.value) || ""
                      //   )
                      //     .toString()
                      //     .slice(0, 15);
                      // }}
                      value={values?.easy_time_id}
                      onChange={(e) => handleChange(e)}
                      onBlur={handleBlur}
                    />
                    <CommonTexField
                      label="Employee Salary Start Date"
                      type="date"
                      name="salary_start_date"
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      value={values?.salary_start_date}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.salary_start_date &&
                        errors?.salary_start_date !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.salary_start_date && errors?.salary_start_date
                      }
                      onBlur={handleBlur}
                    />
                  </>
                )}
              </Grid>
              {actionType === "edit" && (
                <>
                  <Divider />
                  Notification
                  <Grid className={classes.basicDetails}>
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Slackbot Channel ID"
                      name="slack_personal_id"
                      placeholder="Enter Slackbot Channel ID"
                      value={values?.slack_personal_id}
                      onChange={(e) => handleChange(e)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SlackIcon height={20} width={20} />
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      disabled={
                        window.location.pathname === "/personal-details"
                          ? true
                          : false
                      }
                      label="Slack member ID"
                      name="slack_id"
                      placeholder="Enter Slack Member Id"
                      value={values?.slack_id}
                      onChange={(e) => handleChange(e)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SlackIcon height={20} width={20} />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                </>
              )}
              {actionType === "add" && (
                <FormLabel className={classes.AddEmplyoeeCheckbox}>
                  <Checkbox
                    checked={sendMail}
                    onChange={(event) => setSendMail(event.target.checked)}
                  />
                  Don't send Mail
                </FormLabel>
              )}
              <Grid className={classes.button}>
                <>
                  {window.location.pathname !== "/personal-details" ? (
                    <>
                      <CommonButton
                        loading={
                          addUserData.loading || updateEmployeeData.loading
                        }
                        className={classes.employeeSubmitButton}
                        variant="contained"
                        type="submit"
                        onClick={(e)=> handleAdd(e)}
                      >
                        {actionType === "add" ? "Add" : "Update"}
                      </CommonButton>

                      <Link to={"/emplyoee"} className={classes.hrLink}>
                        <Button variant="outlined">Cancel</Button>
                      </Link>
                    </>
                  ) : (
                    <></>
                  )}
                </>
              </Grid>
              {/* ConfirmEditModal */}
              <ConfirmEditDialog
                openStatus={showConfirmDialog}
                confirmAction={confirmEditAction}
                confirmText={`Are you sure you want to Update the Employee Details ?`}
              />
            </Grid>
          </form>
        </>
      )}
    </Grid>
  );
}
