import React from "react";
import { makeStyles } from "@mui/styles";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Autocomplete,
  CircularProgress,
} from "@mui/material";
import { store } from "store";
import { MobileTimePicker } from "@mui/x-date-pickers/MobileTimePicker";
import { DemoContainer, DemoItem } from "@mui/x-date-pickers/internals/demo";
import { AdapterMoment } from "@mui/x-date-pickers/AdapterMoment";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { Chip } from "@mui/material";
import "react-toastify/dist/ReactToastify.css";
import { Link } from "react-router-dom";
import * as yup from "yup";
import CommonTexField from "components/common-component/textField";
import CloseIcon from "@mui/icons-material/Close";
import { useFormik } from "formik";
import { useEffect, useState } from "react";
import { AI_employeeWithName } from "APIs/employee";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import {
  AI_createInterView,
  AI_updateInterView,
  AI_pastinterviewList,
  AI_interviewList,
} from "APIs/interview";
import { AI_getUserData } from "APIs/user";
import Rating from "@mui/material/Rating";
import CommonToolTip from "components/common-component/Tooltip";
import CommonButton from "components/common-component/Button";
import InterviewEmailStatus from "./InterviewEmailStatus";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  uploadCVStyle: {},
  error: {
    marginTop: "3px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  hrProfile: {
    cursor: "pointer",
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
  chip: {
    borderRadius: "27px",
  },
  datePicker: {
    "& .css-tptmrl-MuiInputBase-input-MuiOutlinedInput-input": {
      height: "1em !important",
    },
    "& .css-11a8txn-MuiStack-root>:not(style)~:not(style)": {
      marginTop: "0px !important",
    },
    "& .css-bkzwk2-MuiStack-root": {
      padding: "0px !important",
    },
  },
}));

const InterviewAddAndUpdate = (props) => {
  const {
    openState = false,
    type = "add",
    handleClose,
    predata = {},
    tab,
    isAccessToInterview
  } = props;
  // INIT VALUE
  const initValue = predata;
  const [details, setDetails] = useState({});
  const [candidateCV, setCandidateCV] = useState(null);
  // IMPORT STYLE
  const classes = useStyle();
  const employeeallReduxState = useInstance(AI_createInterView);
  const employeeupdateReduxState = useInstance(AI_updateInterView);
  const getUserData = useInstance(AI_getUserData);
  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
  // Asks HR whether to email the candidate and interviewer when creating
  const [emailPromptOpen, setEmailPromptOpen] = React.useState(false);
  // live copy of the row so the email status refreshes right after sending from this modal
  const interviewListState = useInstance(AI_interviewList);
  const liveInterviewRow = interviewListState?.data?.rows?.find((r) => r.id === predata?.id);
  const [uploadLoder, setUploadLoder] = React.useState(false);
  const [uploadError, setUploadError] = React.useState("");
  const [initialData, setIntialData] = useState({});
  // GETTING DATA FROM STORE
  const employeeListWithName = useInstance(AI_employeeWithName);
  const statusOptions = [
    "Shortlisted",
    "Interview",
    "Rejected",
    "Contact in Future",
    "Offered",
    "Joined",
    "Cancelled",
  ];

  // CALL API FOR EMPLOYEE NAME
  useEffect(() => {
    AI_employeeWithName.call();
  }, []);

  const headers = {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  };
  // UPLOAD CV
  const uploadCV = (event) => {
    setUploadLoder(true);
    let file = event.target?.files[0];
    const formData = new FormData();
    const today = moment();
    const formattedTime = today.toISOString();

    const parts = file?.name?.split(".");
    const filename = parts?.slice(0, -1).join(".");
    const fileExtention = file?.name?.split(".").pop();
    const fileNameWithTime = `${filename}_${formattedTime}.${fileExtention}`;


    const updatedFile = new File([file], fileNameWithTime, {
      type: file?.type,
    });
    formData.append("document", updatedFile);

    if (filename !== undefined) {
      fetch(`${process.env.REACT_APP_API}/uploadCV`, {
        method: "POST",
        headers,
        body: formData,
      }).then(async (response) => {
        const res = await response.json();
        if (res?.status === true) {
          setFieldValue("cv", res?.logoUrl);
          setCandidateCV(res?.cv_location.split("/")[1]);
          setUploadLoder(false);
          setUploadError("");
          return res?.logoUrl;
        } else {
          setUploadError(res?.message);
          setUploadLoder(false);
        }
      });
    } else {
      setUploadLoder(false);
    }
  };
  // VALIDATION SCHEMA
  const forEmployeeSchema = yup.object().shape({
    name: yup.string().trim().required("Name is required."),
    email: yup
      .string()
      .email("Email must be valid.")
      .trim()
      .required("Email is required."),
    interview_date: yup.date().required("Interview Date is required"),
    interview_time: yup
      .string()
      .trim()
      .required("Interview Time is required")
      .nullable(),
    contact_number: yup
      .string()
      .required("Contact number is required.")
      .matches(/^[0-9]+$/, "Enter only numbers.")
      .matches(/^[6-9]\d{9}$/, "Enter valid contact number."),
    main_technology: yup
      .string()
      .trim()
      .required("Main technology is required."),
    mode_of_interview: yup
      .string()
      .trim()
      .required("Mode of interview is required."),
    mode_of_interview_details: yup.string().trim().nullable(),
    reason_for_leaving: yup.string().trim().nullable(),
    employee_id: yup.number().required("Employee id is required."),
    interviewer_comments: yup
      .string()
      .trim()
      .required("Comments are required.")
      .nullable(),
    review: yup.number().required("Review is required"),
  });
  const addInterViewEditSchema = yup.object().shape({
    email: yup
      .string()
      .email("Email must be valid.")
      .trim()
      .required("Email is required."),
    name: yup.string().trim().required("Name is required."),
    contact_number: yup
      .string()
      .required("Contact number is required.")
      .matches(/^[0-9]+$/, "Enter only numbers.")
      .matches(/^[6-9]\d{9}$/, "Enter valid contact number."),
    employee_id: yup.number().required("Employee id is required."),
    notice_period: yup.string().trim().nullable(),
    // .required("Notice Period is required."),
    main_technology: yup
      .string()
      .trim()
      .required("Main technology is required."),
    mode_of_interview: yup
      .string()
      .trim()
      .required("Mode of interview is required."),
    mode_of_interview_details: yup.string().trim().nullable(),
    // .required("Mode of interview details is required."),
    current_ctc: yup.number().nullable(),
    // .required("Current CTC is required.")
    // .min(1, "Current CTC cannot be 0."),
    expected_ctc: yup.number().nullable(),
    // .required("Expected CTC is required.")
    // .min(1, "Expected CTC cannot be 0."),
    experience: yup.string().nullable(),
    // .min(0, "Minimum is required"),
    reason_for_leaving: yup.string().trim().nullable(),
    last_ctc_revision_date: yup.date().nullable(),
    interview_date: yup.date().required("Interview Date is required"),
    interview_time: yup
      .string()
      .trim()
      .required("Interview Time is required")
      .nullable(),
    current_company: yup.string().trim().nullable(),
    expected_date_of_joining: yup
      .date()
      .nullable()
      .required("Expected date of joining is required."),
    hr_comments: yup.string().trim().nullable(),
    interviewer_comments: yup.string().trim().nullable(),
    review: yup.number().required("Review is required"),
    status: yup.string().trim().required("Status is required"),
  });
  const addInterViewAddSchema = yup.object().shape({
    name: yup.string().trim().required("Name is required."),
    email: yup
      .string()
      .email("Email must be valid.")
      .trim()
      .required("Email is required."),
    interview_date: yup.date().required("Interview Date is required"),
    interview_time: yup
      .string()
      .trim()
      .required("Interview Time is required")
      .nullable(),
    contact_number: yup
      .string()
      .required("Contact number is required.")
      .matches(/^[0-9]+$/, "Enter only numbers.")
      .matches(/^[6-9]\d{9}$/, "Enter valid contact number."),
    main_technology: yup
      .string()
      .trim()
      .required("Main technology is required."),
    mode_of_interview: yup
      .string()
      .trim()
      .required("Mode of interview is required."),
    mode_of_interview_details: yup.string().trim().nullable(),
    employee_id: yup
      .mixed()
      .nullable()
      .typeError("Employee id must be a number.")
      .required("Employee id is required."),
    notice_period: yup.string().trim().nullable(),
    // .required("Notice Period is required."),
    current_company: yup.string().trim().nullable(),
    // .required("Current Company is required."),
    current_ctc: yup.number().nullable(),
    // .required("Current CTC is required.")
    // .min(1, "Current CTC cannot be 0."),
    expected_ctc: yup.number().nullable(),
    // .required("Expected CTC is required.")
    // .min(1, "Expected CTC cannot be 0."),
    experience: yup
      .string()
      // .min(0, "Minimum is required")
      .nullable(),
    reason_for_leaving: yup.string().trim().nullable(),
    last_ctc_revision_date: yup.date().nullable(),
    expected_date_of_joining: yup
      .date()
      .required("Expected date of joining is required."),
    status: yup.string().trim().required("Status is required."),
  });

  // SUBMIT OR UPDATE API CALL
  const handleAddOrSubmitInterview = () => {
    if (Object.keys(errors).length === 0) {
      const {
        name,
        email,
        contact_number,
        employee_id,
        main_technology,
        mode_of_interview,
        mode_of_interview_details,
        current_ctc,
        expected_ctc,
        experience,
        reason_for_leaving,
        last_ctc_revision_date,
        expected_date_of_joining,
        hr_comments,
        review,
        cv,
        interview_date,
        interview_time,
        notice_period,
        current_company,
        interviewer_comments,
        status,
      } = values;
      if (type === "add" && isAccessToInterview) {
        // Ask first; the actual create happens in createInterview(sendEmail)
        setEmailPromptOpen(true);
      } else if (
        (type === "edit" &&
          predata?.employee?.id === getUserData?.data?.user?.employee_id) ||
        (isAccessToInterview && type === "edit")
      ) {
        AI_updateInterView.call({
          urlParams: {
            id: predata?.id,
          },
          params: {
            name,
            email,
            contact_number,
            employee_id,
            main_technology,
            mode_of_interview,
            mode_of_interview_details,
            current_ctc,
            expected_ctc,
            experience,
            reason_for_leaving,
            last_ctc_revision_date,
            expected_date_of_joining,
            hr_comments,
            review,
            cv: candidateCV,
            interview_date,
            interview_time,
            notice_period,
            current_company,
            interviewer_comments,
            status,
          },
        });
      } else {
        setShowConfirmDialog(false);
      }
    } else {
      setShowConfirmDialog(false);
    }
  };

  // CREATE API CALL (after HR answers the "send email?" prompt)
  const createInterview = (sendEmail) => {
    setEmailPromptOpen(false);
    const {
        name,
        email,
        contact_number,
        employee_id,
        main_technology,
        mode_of_interview,
        mode_of_interview_details,
        current_ctc,
        expected_ctc,
        experience,
        reason_for_leaving,
        last_ctc_revision_date,
        expected_date_of_joining,
        review,
        interview_date,
        interview_time,
        notice_period,
        current_company,
        status,
      } = values;
    AI_createInterView.call({
          params: {
            send_email: sendEmail,
            cv: candidateCV,
            name,
            email,
            interview_date,
            interview_time,
            contact_number,
            main_technology,
            mode_of_interview,
            mode_of_interview_details:
              mode_of_interview_details.length > 0
                ? mode_of_interview_details
                : null,
            employee_id,
            notice_period: notice_period.length > 0 ? notice_period : null,
            current_company:
              current_company.length > 0 ? current_company : null,
            current_ctc,
            expected_ctc,
            experience:String(experience),
            reason_for_leaving:
              reason_for_leaving.length > 0 ? reason_for_leaving : null,
            last_ctc_revision_date:
              last_ctc_revision_date.length > 0 ? last_ctc_revision_date : null,
            expected_date_of_joining,
            review: review || null,
            status,
          },
        });
  };

  const isAdminwithEdit = () => {
    if (isAccessToInterview && type !== "add") {
      return true;
    } else {
      return false;
    }
  };

  const isAdmin = () => {
    if (isAccessToInterview) {
      return true;
    } else {
      return false;
    }
  };

  useEffect(() => {
    var userData;
    if (type === "edit") {
      if (isAdminwithEdit() === true) {
        userData = {
          name: predata?.name,
          email: predata?.email,
          interview_date: predata?.interview_date,
          interview_time: moment(predata?.interview_time),
          current_company: predata?.current_company,
          notice_period: predata?.notice_period,
          contact_number: predata?.contact_number,
          cv: predata?.cv_url,
          main_technology: predata?.main_technology,
          mode_of_interview: predata?.mode_of_interview,
          mode_of_interview_details: predata?.mode_of_interview_details,
          employee_id: predata?.employee?.id,
          is_edit: predata?.is_edit,
          experience: String(predata?.experience),
          current_ctc: Number(predata?.current_ctc),
          expected_ctc: Number(predata?.expected_ctc),
          review: Number(predata?.review),
          reason_for_leaving: predata?.reason_for_leaving,
          last_ctc_revision_date: predata?.last_ctc_revision_date,
          expected_date_of_joining: predata?.expected_date_of_joining,
          hr_comments: predata?.hr_comments,
          interviewer_comments: predata?.interviewer_comments,
          status: predata?.status,
        };
      } else {
        userData = {
          cv: predata?.cv_url,
          name: predata?.name,
          email: predata?.email,
          interview_date: predata?.interview_date,
          interview_time: moment(predata?.interview_time),
          contact_number: predata?.contact_number,
          main_technology: predata?.main_technology,
          mode_of_interview: predata?.mode_of_interview,
          mode_of_interview_details: predata?.mode_of_interview_details,
          employee_id: predata?.employee?.id,
          interviewer_comments: predata?.interviewer_comments,
          review: Number(predata?.review),
          is_edit: predata?.is_edit,
          experience: String(predata?.experience),
          reason_for_leaving: predata?.reason_for_leaving,
        };
      }
    } else {
      userData = {
        cv: values?.cv || null,
        name: "",
        email: "",
        interview_date: "",
        interview_time: moment(),
        contact_number: "",
        main_technology: "",
        mode_of_interview: "",
        mode_of_interview_details: "",
        employee_id: null,
        notice_period: "",
        current_company: "",
        current_ctc: 0,
        expected_ctc: 0,
        experience: 0,
        reason_for_leaving: "",
        last_ctc_revision_date: "",
        expected_date_of_joining: "",
        review: "",
        status: "",
      };
    }
    setIntialData(userData);
  }, [
    employeeallReduxState,
    type,
    showConfirmDialog,
    predata,
    isAdminwithEdit(),
  ]);

  // FORMIK
  const {
    handleSubmit,
    errors,
    handleChange,
    handleBlur,
    touched,
    values,
    setFieldValue,
  } = useFormik({
    initialValues: initialData,
    validationSchema:
      type === "edit"
        ? isAdminwithEdit() === true
          ? addInterViewEditSchema
          : forEmployeeSchema
        : addInterViewAddSchema,
    onSubmit: handleAddOrSubmitInterview,
    enableReinitialize: true,
  });


function getDisplayDate(value) {
    if (value) {
      return moment(value).format("yyyy-MM-DD");
    }
    return;
  }

  function disabledHandle() {
    if (
      (getUserData?.data?.user?.employee_id === predata?.employee_id &&
        values?.is_edit &&
        type !== "add") ||
      (isAccessToInterview && type !== "add")
    ) {
      return false;
    } else {
      if (type === "edit") {
        return true;
      } else {
        return false;
      }
    }
  }
  function disableforEmployee() {
    if (type === "add") {
      return true;
    } else {
      return false;
    }
  }

function extractFileName(url) {
  const match = url.match(/\/cv\/([^?]+)/i);
  if (!match) return null;

  const filenameWithExtension = match[1];
  const filename = filenameWithExtension.split("?")[0];
  const ext = filename.split(".").pop();

  const baseName = filename
    .replace(/\.[^/.]+$/, "") 
    .replace(/\W+/g, "")
    .replace(/\d+/g, "");

  const finalName = `${baseName}.${ext}`;
  return finalName;


}

  function handleDownloadClick(e, url) {
    e.preventDefault();
    fetch(url)
      .then((response) => response.blob())
      .then((blob) => {
        const fileURL = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = fileURL;
        const filename = url.substring(url.lastIndexOf("/") + 1);
        a.setAttribute("download", filename);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      })
      .catch((error) => {
        console.error("Error downloading file:", error);
      });
  }
  // const handleisEditChange = (newValue) => {
  //   AI_updateInterView.call({
  //     urlParams: {
  //       id: type === "add" ? values?.employee_id : predata?.id,
  //     },
  //     params: {
  //       is_edit: newValue,
  //       type: "isEdit",
  //     },
  //   });
  // };

  useAIEventHandler(AI_createInterView, {
    onSuccess: () => {
      handleClose();
      setShowConfirmDialog(false);
      const params = { q: "" };

      if (!getUserData?.data?.user?.is_admin) {
        params.id = getUserData?.data?.user?.employee_id;
      }
      AI_interviewList.refetchAction({
        params: params,
      });
    },
  });
  useAIEventHandler(AI_updateInterView, {
    onSuccess: () => {
      handleClose();
      setShowConfirmDialog(false);
      const params = { q: "" };

      if (!getUserData?.data?.user?.is_admin) {
        params.id = getUserData?.data?.user?.employee_id;
      }

      if (tab === "past") {
        AI_pastinterviewList.refetchAction({
          params: params,
          is_past:true
        });
      } else if (tab === "interview") {
        AI_interviewList.refetchAction({
          params: params,
        });
      }
    },
  });
  useEffect(() => {
    store.dispatch({
      type: "OPEN_INTERVIEW_MODEL",
      payload: { open: false },
    });
  }, []);

  return (
    <>
      <Dialog open={openState} classes={{ paper: classes.dialog }}>
        {/* ========== START TITLE =========== */}
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between" }}>
          <Grid>
            <Typography variant="h4">
              {type === "add" ? "Create" : "Update"} Interview
            </Typography>
          </Grid>
          <IconButton aria-label="close" onClick={() => handleClose()}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        {/* ========== END TITLE =========== */}

        {/* ========== START CONTENT =========== */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <DialogContent>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "20px",
                width: "100%",
              }}
            >
              {isAccessToInterview && (
                <>
                  <input
                    type="file"
                    id="upload_cv"
                    name="cv"
                    style={{ display: "none" }}
                    onChange={(event) => uploadCV(event)}
                    disabled={uploadLoder}
                  />
                  <label htmlFor="upload_cv">
                    <Button component="span" variant="contained">
                      Uplod CV
                    </Button>
                  </label>
                </>
              )}
              {uploadLoder ? (
                <CircularProgress size={20} />
              ) : (
                values?.cv && (
                  <>
                    {/* <Avatar
                    alt="profile user"
                    src={candidateCV || values?.cv}
                    className={classes.hrProfile}
                  /> */}
                    <CommonToolTip title="View">
                      <Link to={`${values?.cv}`} target="_blank">
                        {extractFileName(values?.cv)}
                      </Link>
                    </CommonToolTip>
                    {/* <CommonToolTip title="Download">
                    <Button className={classes.hrbutton}>
                      <SaveAltIcon
                        onClick={(e) => handleDownloadClick(e, values?.cv)}
                      />
                    </Button>
                  </CommonToolTip> */}
                  </>
                )
              )}
              {/* // : (
              //   <>
              //     {!getUserData?.data?.user?.is_admin && (
              //       <Avatar alt="profile user" className={classes.hrProfile}>
              //         <ArticleIcon />
              //       </Avatar>
              //     )}
              //   </>
              // )} */}
            </div>
            {uploadError &&
              uploadError?.length > 0 &&
              (!values?.cv || values?.cv?.length > 0) && (
                <div className={classes.error}>{uploadError || errors?.cv}</div>
              )}
            <CommonTexField
              name="name"
              required
              autoFocus={type === "edit" ? false : true}
              value={values?.name}
              onChange={handleChange}
              placeholder="Enter Name"
              label="Name"
              onBlur={handleBlur}
              error={touched.name && !!errors.name}
              helperText={touched?.name && errors.name}
              disabled={disabledHandle()}
            />
            <CommonTexField
              type="email"
              required
              name="email"
              placeholder="Enter Email"
              label="Email"
              value={values?.email}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.email && !!errors.email}
              helperText={touched.email && errors.email}
              disabled={disabledHandle()}
            />
            <Autocomplete
              fullWidth
              size="small"
              name="status"
              value={predata?.status}
              options={statusOptions}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    className={classes.chip}
                    label={option}
                    color={values?.status === option ? "primary" : "default"}
                    variant="outlined"
                    {...getTagProps({ index })}
                  />
                ))
              }
              renderInput={(params) => (
                <CommonTexField {...params} placeholder="Select Status" />
              )}
              onChange={(event, newValue) => {
                setFieldValue("status", newValue);
              }}
              onBlur={handleBlur}
              // error={touched.status && !!errors.status}
              helperText={touched.status && errors.status}
              disabled={isAdmin() === true ? false : true}
            />
            {errors.status && touched.status && (
              <div className={classes.error}>{errors.status}</div>
            )}
            <CommonTexField
              type="date"
              required
              name="interview_date"
              placeholder="Enter Interview Date"
              label="Interview Date"
              value={getDisplayDate(values?.interview_date)}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.interview_date && !!errors.interview_date}
              helperText={touched.interview_date && errors.interview_date}
              disabled={isAdmin() === true ? false : true}
            />
            {/* <CommonTexField
              type="time"
              name="interview_time"
              placeholder="Enter Interview Time"
              label="Interview Time"
              value={values?.interview_time}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.interview_time && !!errors.interview_time}
              helperText={touched.interview_time && errors.interview_time}
              disabled={isAdmin() === true ? false : true}
            /> */}
            <LocalizationProvider dateAdapter={AdapterMoment}>
              <DemoContainer
                components={[
                  "MobileTimePicker",
                  "MobileTimePicker",
                  "MobileTimePicker",
                ]}
              >
                <DemoItem label={"Interview Time"}>
                  <MobileTimePicker
                    value={values?.interview_time}
                    onChange={(newValue) =>
                      setFieldValue("interview_time", newValue)
                    }
                    className={classes.datePicker}
                    disabled={isAdmin() === true ? false : true}
                  />
                  {touched.interview_time && !!errors.interview_time && (
                    <p style={{ color: "rgb(var(--color-danger))", fontSize: "smaller" }}>
                      {touched.interview_time && errors.interview_time}
                    </p>
                  )}
                </DemoItem>
              </DemoContainer>
            </LocalizationProvider>

            <CommonTexField
              name="contact_number"
              required
              placeholder="Enter Contact Number"
              label="Contact Number"
              value={values?.contact_number}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.contact_number && !!errors.contact_number}
              helperText={touched.contact_number && errors.contact_number}
              disabled={disabledHandle()}
            />
            <CommonTexField
              name="main_technology"
              required
              placeholder="Enter Main Technology"
              label="Main Technology"
              value={values?.main_technology}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.main_technology && !!errors.main_technology}
              helperText={touched.main_technology && errors.main_technology}
              disabled={disabledHandle()}
            />
            {/* <CommonTexField
              name="mode_of_interview"
              placeholder="Enter Mode Of Interview"
              label="Mode Of Interview"
              value={values?.mode_of_interview}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.mode_of_interview && !!errors.mode_of_interview}
              helperText={touched.mode_of_interview && errors.mode_of_interview}
              disabled={disabledHandle()}
            /> */}
            <Autocomplete
              fullWidth
              size="small"
              name="mode_of_interview"
              options={["offline", "online"]}
              value={predata?.mode_of_interview}
              getOptionLabel={(option) => option}
              onChange={(event, newValue) => {
                setFieldValue("mode_of_interview", newValue);
              }}
              renderInput={(params) => (
                <CommonTexField {...params} placeholder="Interview Mode" />
              )}
              disabled={disabledHandle()}
            />
            {errors.mode_of_interview && touched.mode_of_interview && (
              <div className={classes.error}>{errors.mode_of_interview}</div>
            )}
            <CommonTexField
              name="mode_of_interview_details"
              placeholder="Enter Interview details"
              label="Interview details"
              value={values?.mode_of_interview_details}
              onChange={handleChange}
              onBlur={handleBlur}
              error={
                touched.mode_of_interview_details &&
                !!errors.mode_of_interview_details
              }
              helperText={
                touched.mode_of_interview_details &&
                errors.mode_of_interview_details
              }
              disabled={disabledHandle()}
            />
            <Autocomplete
              fullWidth
              size="small"
              name="employee_id"
              options={employeeListWithName?.data ?? []}
              value={predata?.employee}
              getOptionLabel={(option) =>
                `${option.first_name} ${option.last_name}`
              }
              onChange={(event, newValue) => {
                setFieldValue("employee_id", newValue?.id);
              }}
              renderInput={(params) => (
                <CommonTexField {...params} placeholder="Select Employee" />
              )}
              disabled={isAdmin() === true ? false : true}
            />
            {errors.employee_id && touched.employee_id && (
              <div className={classes.error}>{errors.employee_id}</div>
            )}
            {isAdmin() === true && (
              <CommonTexField
                name="notice_period"
                value={values?.notice_period}
                onChange={handleChange}
                placeholder="Enter Notice Period"
                label="Notice Period"
                onBlur={handleBlur}
                error={touched.notice_period && !!errors.notice_period}
                helperText={touched?.notice_period && errors.notice_period}
                disabled={disabledHandle()}
              />
            )}
            {isAdmin() === true && (
              <CommonTexField
                name="current_company"
                value={values?.current_company}
                onChange={handleChange}
                placeholder="Enter Your Current Company"
                label="Current Company"
                onBlur={handleBlur}
                error={touched.current_company && !!errors.current_company}
                helperText={touched?.current_company && errors.current_company}
                disabled={disabledHandle()}
              />
            )}
            {isAdmin() === true && (
              <CommonTexField
                type="number"
                name="current_ctc"
                placeholder="Enter Current CTC"
                label="Current CTC"
                value={values?.current_ctc}
                onChange={handleChange}
                onBlur={handleBlur}
                error={touched.current_ctc && !!errors.current_ctc}
                helperText={touched.current_ctc && errors.current_ctc}
              />
            )}
            {isAdmin() === true && (
              <CommonTexField
                type="number"
                // required
                name="expected_ctc"
                placeholder="Enter Expected CTC"
                label="Expected CTC"
                value={values?.expected_ctc}
                onChange={handleChange}
                onBlur={handleBlur}
                error={touched.expected_ctc && !!errors.expected_ctc}
                helperText={touched.expected_ctc && errors.expected_ctc}
              />
            )}
            <CommonTexField
              type={
                type === "edit" && values?.experience == 0 ? "text" : "text"
              }
              // required
              name="experience"
              placeholder="Enter Experience"
              label="Experience"
              value={
                type === "edit" && values?.experience == 0
                  ? values?.experience
                  : values?.experience
              }
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.experience && !!errors.experience}
              helperText={touched.experience && errors.experience}
              disabled={disabledHandle()}
            />

            <CommonTexField
              name="reason_for_leaving"
              placeholder="Enter Reason of leaving"
              label="Reason of leaving"
              multiline
              rows={5}
              value={values?.reason_for_leaving}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.reason_for_leaving && !!errors.reason_for_leaving}
              helperText={
                touched.reason_for_leaving && errors.reason_for_leaving
              }
              disabled={disabledHandle()}
            />
            {isAdmin() === true && (
              <CommonTexField
                type="date"
                name="last_ctc_revision_date"
                placeholder="Enter Last CTC revision date"
                label="Last CTC revision date"
                value={getDisplayDate(values?.last_ctc_revision_date)}
                onChange={handleChange}
                onBlur={handleBlur}
                error={
                  touched.last_ctc_revision_date &&
                  !!errors.last_ctc_revision_date
                }
                helperText={
                  touched.last_ctc_revision_date &&
                  errors.last_ctc_revision_date
                }
              />
            )}
            {isAdmin() === true && (
              <CommonTexField
                type="date"
                required
                name="expected_date_of_joining"
                placeholder="Enter Expected date of joining"
                label="Expected date of joining"
                value={getDisplayDate(values?.expected_date_of_joining)}
                onChange={handleChange}
                onBlur={handleBlur}
                error={
                  touched.expected_date_of_joining &&
                  !!errors.expected_date_of_joining
                }
                helperText={
                  touched.expected_date_of_joining &&
                  errors.expected_date_of_joining
                }
              />
            )}
            {type === "edit" && (
              <CommonTexField
                name="interviewer_comments"
                placeholder="Enter Your Comments"
                label="Interviewer Comments"
                multiline
                rows={5}
                value={values?.interviewer_comments}
                onChange={handleChange}
                onBlur={handleBlur}
                error={
                  touched.interviewer_comments && !!errors.interviewer_comments
                }
                helperText={
                  touched.interviewer_comments && errors.interviewer_comments
                }
              />
            )}
            {type === "edit" && isAdminwithEdit() === true && (
              <CommonTexField
                name="hr_comments"
                placeholder="Enter comments"
                label="HR Comments"
                multiline
                rows={5}
                value={values?.hr_comments}
                onChange={handleChange}
                onBlur={handleBlur}
                error={touched.hr_comments && !!errors.hr_comments}
                helperText={touched.hr_comments && errors.hr_comments}
              />
            )}
            <Rating
              name="review"
              value={Number(values?.review)}
              onChange={(event, newValue) => {
                handleChange(event);
                setFieldValue("review", newValue);
              }}
              sx={{ marginTop: "20px" }}
            />
            <br />
            {/* {getUserData?.data?.user?.is_admin && (
              <CommonToolTip>
                <Switch
                  defaultValue={false}
                  onChange={(event, newValue) => {
                    handleisEditChange(newValue);
                    setFieldValue("is_edit", newValue);
                  }}
                  key={values?.is_edit}
                  checked={values?.is_edit}
                  // onBlur={handleBlur}
                  // error={touched.review && !!errors.review}
                  // helperText={touched.review && errors.review}
                />
              </CommonToolTip>
            )} */}
          </DialogContent>
          {/* ========== END CONTENT =========== */}

          {/* ========== START ACTION  =========== */}
          <DialogActions>
            {type === "edit" && isAccessToInterview && predata?.id && (
              <div style={{ marginRight: "auto", paddingLeft: 8 }}>
                <InterviewEmailStatus row={liveInterviewRow || predata} variant="full" />
              </div>
            )}
            <Button variant="outlined" onClick={() => handleClose()}>
              Close
            </Button>
            <CommonButton
              variant="contained"
              type="submit"
              onClick={handleAddOrSubmitInterview}
              loading={
                employeeallReduxState.loading ||
                employeeupdateReduxState.loading
              }
            >
              {type === "add" ? "Create" : "Update"}
            </CommonButton>
          </DialogActions>
        </form>
        {/* ========== END ACTION =========== */}
      </Dialog>

      {/* Ask HR whether to email the candidate and the interviewer */}
      <Dialog open={emailPromptOpen} onClose={() => setEmailPromptOpen(false)}>
        <DialogTitle>Send interview email?</DialogTitle>
        <DialogContent>
          <Typography>
            Do you want to email the interview details and a Google Calendar link to the candidate ({values?.email}) and to
            the selected interviewer? HR will be in CC.
          </Typography>
          <Typography variant="body2" sx={{ mt: 1 }} color="text.secondary">
            If you choose not to send now, you can send it later from the interview list.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEmailPromptOpen(false)}>Back</Button>
          <Button variant="outlined" onClick={() => createInterview(false)}>
            Create without email
          </Button>
          <Button variant="contained" onClick={() => createInterview(true)}>
            Create and send email
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default InterviewAddAndUpdate;
