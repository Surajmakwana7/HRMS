import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_addEducation, AI_updateEducation } from "APIs/education";
import { useParams } from "react-router-dom";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import SchoolIcon from "@mui/icons-material/School";
import CloseIcon from "@mui/icons-material/Close";
import { Divider, IconButton } from "@mui/material";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";


import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";


const useStyle = makeStyles((theme) => ({
  educationTitleIcon: {
    display: "flex",
    gap: "10px",
  },
  educationTitle: {
    textAlign: "left",
  },
  educationTitleCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
}));

const EducationForm = ({
  handleCloseAction = () => {},
  actionType = "add",
  editData = {},
}) => {
  let { employeeid } = useParams();
  const classes = useStyle();
  const [education, setEducation] = React.useState({
    institution: "",
    start_year: "",
    end_year: "",
    degree: "",
    achievements: "",
  });

  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);


  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const updateEducationData = useInstance(AI_updateEducation);
  const addEducationData = useInstance(AI_addEducation);

  const type = getUserData?.data?.user?.is_access_to_employee;

  React.useEffect(() => {
    if (actionType === "edit") {
      setEducation(editData);
    }
  }, [actionType, editData]);

  // for save or edit data
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit") {
        setShowConfirmDialog(true);
      }
      if (actionType === "add") {
        AI_addEducation.call({
          params: {
            employee_id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
            institution: education.institution,
            start_year: education.start_year,
            end_year: education.end_year,
            degree: education.degree,
            achievements: education.achievements,
          },
        });
      }
    }
  };
  /**validation handle */
  const validateSchema = yup.object().shape({
    institution: yup.string().trim().required("Institution is required."),
    start_year: yup.date().required("Start year is required."),
    end_year: yup
      .date()
      .required("End year is required.")
      .min(yup.ref("start_year"), "Enter valid date.")
      .test({
        name: "sameDate",
        exclusive: false,
        message: "Enter valid date.",
        test: function (value) {
          const start_year = this.resolve(yup.ref("start_year"));
          return !moment(start_year).isSame(value, "year");
        },
      }),
    degree: yup.string().trim().required("Degree is required."),
    achievements: yup.string(),
  });
  const handleAdd = () => {
    saveAction();
  };
  /**use formik */
  const { handleSubmit, handleChange, errors, touched, setErrors, handleBlur } =
    useFormik({
      initialValues:
        actionType === "add"
          ? {
              institution: "",
              start_year: "",
              end_year: "",
              degree: "",
              achievements: "",
            }
          : {
              institution: editData.institution,
              start_year: editData.start_year,
              end_year: editData.end_year,
              degree: editData.degree,
              achievements: editData.achievements,
            },
      validationSchema: validateSchema,
      onSubmit: handleAdd,
    });
  /**event handle */
  useAIEventHandler(AI_addEducation, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setEducation("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateEducation, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setEducation("");
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  // onchange function
  function handleInputChange(event) {
    const { name, value } = event.target;
    setEducation((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  }


  const confirmEditAction = (status) => {
    if(status==true)
      AI_updateEducation.call({
        urlParams: {
          id: editData.id,
        },
        params: {
          employee_id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
          institution: education.institution,
          start_year: education.start_year,
          end_year: education.end_year,
          degree: education.degree,
          achievements: education.achievements,
        },
      });
    setShowConfirmDialog(false);
  };


  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      <DialogTitle>
        <div className={classes.educationTitleIcon}>
          <SchoolIcon />
          <Typography variant="h4" className={classes.educationTitle}>
            {actionType === "add" ? "Add" : "Edit"} Education
          </Typography>
        </div>
        <IconButton
          aria-label="close"
          onClick={() => handleCloseAction()}
          className={classes.educationTitleCloseIcon}
          color="error"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <CommonTexField
          name="institution"
          required
          label="Institution"
          placeholder="Enter Institution"
          value={education.institution}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={
            touched?.institution && errors?.institution !== undefined
              ? true
              : false
          }
          helperText={touched?.institution && errors?.institution}
          onBlur={handleBlur}
        />
        <CommonTexField
          name="start_year"
          required
          label="Start Year"
          placeholder="Enter Start Year"
          type="date"
          value={education.start_year}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={
            touched?.start_year && errors?.start_year !== undefined
              ? true
              : false
          }
          helperText={touched?.start_year && errors?.start_year}
          onBlur={handleBlur}
          max={new Date().toISOString().split('T')[0]}  
        />
        <CommonTexField
          name="end_year"
          required
          label="End Year"
          placeholder="Enter End Year"
          value={education.end_year}
          type="date"
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={
            touched?.end_year && errors?.end_year !== undefined ? true : false
          }
          helperText={touched?.end_year && errors?.end_year}
          onBlur={handleBlur}
        />
        <CommonTexField
          name="degree"
          required
          label="Degree"
          placeholder="Enter Degree"
          value={education.degree}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={touched?.degree && errors?.degree !== undefined ? true : false}
          helperText={touched?.degree && errors?.degree}
          onBlur={handleBlur}
        />
        <CommonTexField
          name="achievements"
          label="Description"
          placeholder="Write Description"
          value={education.achievements}
          multiline
          rows={5}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={
            touched?.achievements && errors?.achievements !== undefined
              ? true
              : false
          }
          helperText={touched?.achievements && errors?.achievements}
          onBlur={handleBlur}
        />
      </DialogContent>
      <DialogActions>
        <Button variant="outlined" onClick={() => handleCloseAction()}>
          Cancel
        </Button>
        <CommonButton
          loading={updateEducationData.loading || addEducationData.loading}
          variant="contained"
          type="submit"
        >
          {actionType === "add" ? "Add" : "Update"}{" "}
        </CommonButton>

        {/* ConfirmEditDialog  */}
        <ConfirmEditDialog
        openStatus={showConfirmDialog}
        confirmAction={confirmEditAction}
        confirmText={`Are you sure you want to Update the Education ?`}
      />
      </DialogActions>
    </form>
  );
};

export default EducationForm;
