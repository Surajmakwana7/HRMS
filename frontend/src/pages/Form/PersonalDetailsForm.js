import * as React from "react";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import CallIcon from "@mui/icons-material/Call";
import { AI_getUserData } from "APIs/user";
import { AI_updateEmployee, AI_getEmployee } from "APIs/employee";
import { useEffect, useLayoutEffect } from "react";
import { useInstance } from "easy-redux-http-call";
import * as yup from "yup";
import { useFormik } from "formik";
import { InputAdornment, Grid } from "@mui/material/index";
import CloudIcon from "@mui/icons-material/Cloud";
import "react-toastify/dist/ReactToastify.css";
import { useState } from "react";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import { makeStyles } from "@mui/styles";
import { useAIEventHandler } from "easy-redux-http-call";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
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
  },
  hrNext: {
    display: "flex",
    marginTop: 5,
    justifyContent: "end",
  },
}));
const PersonalDetailsForm = ({ handleNext = () => {} }) => {
  const userDetails = useInstance(AI_getUserData);
  const classes = useStyle();
  const initialValues = {
    first_name: "",
    middle_name: "",
    last_name: "",
    display_name: "",
    contact_number: "",
    emergency_contact_number: "",
    personal_email: "",
    personal_skype: "",
    office_skype: "",
    date_of_birth: "",
  };

  // data from redux
  const singleEmployeeReduxState = useInstance(AI_getEmployee);
  const getUserData = useInstance(AI_getUserData);
  const updateEmployeeData = useInstance(AI_updateEmployee);

  // state
  const [imgLoading, setImgLoading] = useState(false);

  // get data from api
  useLayoutEffect(() => {
    if (
      !singleEmployeeReduxState?.data?.length &&
      userDetails?.data?.user?.id
    ) {
      AI_getEmployee.call({
        urlParams: {
          id: userDetails?.data?.user?.employee_id,
        },
      });
    }
  }, [userDetails?.data?.user?.employee_id]);

  useEffect(() => {
    if (singleEmployeeReduxState?.data) {
      setValues(singleEmployeeReduxState.data);
    }
  }, [singleEmployeeReduxState?.data]);

  /** image upload  */
  function handleImage(event) {
    let file = event.target.files[0];
    let temp = file.name.substring(file.name.lastIndexOf(".") + 1);
    const formData = new FormData();
    formData.append("image", file);
    const headers = {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    };
    let id = getUserData?.data?.user?.employee_id;
    setImgLoading(true);
    fetch(`${process.env.REACT_APP_API}/upload-image/${id}`, {
      method: "PUT",
      headers,
      body: formData,
    })
      .then((response) => {
        setImgLoading(false);
      })
      .catch((error) => {
        setImgLoading(false);
      });
  }

  //**validation handler for edit  */
  const validationSchema = yup.object().shape({
    first_name: yup
      .string()
      .trim()
      .nullable()
      .required("First name is required."),
    last_name: yup
      .string()
      .trim()
      .nullable()
      .required("Last name is required."),
    // middle_name: yup.string().trim().nullable().required("Middle name is required."),
    // display_name: yup.string().nullable().required("Display name is required."),
    contact_number: yup
      .string()
      .nullable()
      .required("Contact number is required.")
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[6-9]\d{9}$/, {
        message: "Enter valid contact number.",
      }),
    emergency_contact_number: yup
      .string()
      .nullable()
      .required("emergency contact number is required.")
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[6-9]\d{9}$/, {
        message: "Enter valid emergency contact number.",
      }),
    personal_email: yup
      .string()
      .nullable()
      .email("Personal email must be valid.")
      .required("Personal email is required."),
    date_of_birth: yup
      .date()
      .nullable()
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
    // personal_skype: yup
    //   .string()
    //   .trim().nullable()
    //   .required("Personal skype id is required."),
  });

  /** api call  */
  const saveAction = () => {
    AI_updateEmployee.call({
      urlParams: {
        id: userDetails?.data?.user?.employee_id,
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
        designation_id: values?.designation_id,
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
      },
    });
  };

  const handleAdd = () => {
    saveAction();
  };

  /**use formik */
  const {
    values,
    setValues,
    handleSubmit,
    handleChange,
    errors,
    handleBlur,
    touched,
  } = useFormik({
    initialValues,
    validationSchema: validationSchema,
    onSubmit: handleAdd,
    enableReinitialize: true,
  });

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

  useAIEventHandler(AI_updateEmployee, {
    onSuccess: () => {
      handleNext();
    },
  });

  return (
    <>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <Grid className={classes.basicDetails}>
          <CommonTexField
            label="First Name"
            required
            name="first_name"
            placeholder="Enter First Name"
            value={values.first_name.trim()}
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
            label="MiddleName"
            name="middle_name"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <PersonIcon />
                </InputAdornment>
              ),
            }}
            placeholder="Enter Middle Name"
            value={values.middle_name ? values.middle_name.trim() : ""}
            error={
              touched.middle_name && errors?.middle_name !== undefined
                ? true
                : false
            }
            helperText={touched.middle_name && errors?.middle_name}
            onBlur={handleBlur}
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
            label="LastName"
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
            value={values.last_name.trim()}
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
            type="date"
            label="Date of birth"
            name="date_of_birth"
            required
            value={values.date_of_birth}
            onChange={handleChange}
            error={
              touched.date_of_birth && errors?.date_of_birth !== undefined
                ? true
                : false
            }
            helperText={touched.date_of_birth && errors?.date_of_birth}
            onBlur={handleBlur}
            InputProps={{ inputProps: { max: formattedMaxDate } }}
          />
          {/* <CommonTexField
            placeholder="Enter Display Name"
            name="display_name"
            label="Display Name"
            required
            value={values.display_name}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: capitalize(e.target.value),
                },
              });
            }}
            error={
              touched.display_name && errors?.display_name !== undefined
                ? true
                : false
            }
            helperText={touched.display_name && errors?.display_name}
            onBlur={handleBlur}
          /> */}
          <CommonTexField
            onInput={(e) => {
              e.target.value = Math.max(0, parseInt(e.target.value) || "")
                .toString()
                .slice(0, 10);
            }}
            label="Contact Number"
            required
            name="contact_number"
            placeholder="Enter Contact Number"
            max="10"
            value={values.contact_number}
            onChange={(e) => {
              handleChange(e);
            }}
            error={
              touched.contact_number && errors?.contact_number !== undefined
                ? true
                : false
            }
            helperText={touched.contact_number && errors?.contact_number}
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
            onInput={(e) => {
              e.target.value = Math.max(0, parseInt(e.target.value) || "")
                .toString()
                .slice(0, 10);
            }}
            label="Emergency Contact Number"
            required
            name="emergency_contact_number"
            placeholder="Enter  Emergency Contact Number"
            max="10"
            value={values.emergency_contact_number}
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
            label="PersonalEmail"
            required
            name="personal_email"
            placeholder="Enter Personal Email"
            type="email"
            value={values.personal_email}
            onChange={(e) => {
              handleChange(e);
            }}
            error={
              touched.personal_email && errors?.personal_email !== undefined
                ? true
                : false
            }
            helperText={touched.personal_email && errors?.personal_email}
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
            label="Personal Skype"
            name="personal_skype"
            placeholder="Enter Personal Skype"
            value={values.personal_skype}
            onChange={(e) => handleChange(e)}
            error={
              touched.personal_skype && errors?.personal_skype !== undefined
                ? true
                : false
            }
            helperText={touched.personal_skype && errors?.personal_skype}
            onBlur={handleBlur}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CloudIcon />
                </InputAdornment>
              ),
            }}
          />
          <CommonTexField
            label="Office Skype"
            name="office_skype"
            placeholder="Enter Office Skype"
            value={values.office_skype}
            onChange={(e) => handleChange(e)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CloudIcon />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid className={classes.hrNext}>
          <CommonButton
            loading={updateEmployeeData.loading}
            variant="contained"
            type="submit"
          >
            Next
          </CommonButton>
        </Grid>
      </form>
    </>
  );
};

export default PersonalDetailsForm;
