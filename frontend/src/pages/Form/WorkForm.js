import * as React from "react";
import {
  Typography,
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_addWork, AI_updateWork } from "APIs/work";
import { useParams } from "react-router-dom";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import WorkIcon from "@mui/icons-material/Work";
import CloseIcon from "@mui/icons-material/Close";
import { Divider, IconButton } from "@mui/material";
import moment from "moment";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";

import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";


const useStyle = makeStyles((theme) => ({
  workTitleIcon: {
    display: "flex",
    gap: "10px",
  },
  workTitle: {
    textAlign: "left",
  },
  workTitleCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
}));

const WokrForm = ({
  handleCloseAction = () => {},
  actionType = "add",
  editData = {},
  is_first = false,
}) => {
  const classes = useStyle();
  const [work, setWork] = React.useState({
    job_title: "",
    company_name: "",
    from_date: "",
    to_date: "",
    achievements: "",
    add_by_admin: "",
  });


  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);

  
  let { employeeid } = useParams();
  const getUserData = useInstance(AI_getUserData);
  const updateWorkData = useInstance(AI_updateWork);
  const addWorkData = useInstance(AI_addWork);

  const type = getUserData?.data?.user?.is_access_to_employee;

  React.useEffect(() => {
    if (actionType === "edit") {
      setWork(editData);
    }
  }, [actionType, editData]);

  // save or edit function
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit") {
        setShowConfirmDialog(true);
      }
      if (actionType === "add") {
        AI_addWork.call({
          params: {
            employee_id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
            job_title: work.job_title,
            company_name: work.company_name,
            from_date: work.from_date,
            to_date: work.to_date,
            achievements: work.achievements,
            add_by_admin: getUserData?.data?.user?.is_access_to_employee
              ? true
              : false,
          },
        });
      }
    }
  };
  /**validation handle */
  const validateSchema = yup.object().shape({
    job_title: yup.string().trim().required("Job Title is required."),
    company_name: yup.string().trim().required("Company name is required."),
    from_date: yup.date().required("From date is required."),
    to_date: yup
      .date()
      .required("To date is required.")
      .min(yup.ref("from_date"), "Enter a valid date.")
      .test({
        name: "sameDate",
        exclusive: false,
        message: "From date and End date cannot be the same.",
        test: function (value) {
          const fromDate = this.resolve(yup.ref("from_date"));
          return !moment(fromDate).isSame(value, "day");
        },
      }),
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
              job_title: "",
              company_name: "",
              from_date: "",
              to_date: "",
              achievements: "",
            }
          : {
              job_title: editData.job_title,
              company_name: editData.company_name,
              from_date: editData.from_date,
              to_date: editData.to_date,
              achievements: editData.achievements,
            },
      validationSchema: validateSchema,
      onSubmit: handleAdd,
    });
  /**Event handle */
  useAIEventHandler(AI_addWork, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setWork("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateWork, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setWork("");
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  // handle change function
  function handleInputChange(event) {
    const { name, value } = event.target;
    setWork((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  }


    const confirmEditAction = (status) => {
    if(status==true)
      AI_updateWork.call({
        urlParams: {
          id: editData.id,
        },
        params: {
          employee_id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
          job_title: work.job_title,
          company_name: work.company_name,
          from_date: work.from_date,
          to_date: work.to_date,
          achievements: work.achievements,
          add_by_admin: work.add_by_admin,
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
      {!is_first && (
        <>
          <DialogTitle>
            <div className={classes.workTitleIcon}>
              <WorkIcon />
              <Typography variant="h4" className={classes.workTitle}>
                {actionType === "add" ? "Add" : "Edit"} Work
              </Typography>
            </div>
            <IconButton
              aria-label="close"
              onClick={() => handleCloseAction()}
              className={classes.workTitleCloseIcon}
              color="error"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <Divider />
        </>
      )}
      <DialogContent>
        <CommonTexField
          name="job_title"
          required
          label="Designation"
          placeholder="Enter Designation"
          value={work.job_title}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={touched?.job_title && errors?.job_title!==undefined?true:false}
          helperText={touched?.job_title && errors?.job_title}
          onBlur={handleBlur}
        />
        <CommonTexField
          name="company_name"
          required
          label="Company Name"
          placeholder="Enter Company Name"
          value={work.company_name}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={touched?.company_name && errors?.company_name!==undefined?true:false}
          helperText={touched?.company_name && errors?.company_name}
          onBlur={handleBlur}
        />
        <CommonTexField
          type="date"
          name="from_date"
          required
          label="From Date"
          placeholder="Enter From Date"
          value={work.from_date}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={touched?.from_date && errors?.from_date!==undefined?true:false}
          helperText={touched?.from_date && errors?.from_date}
          onBlur={handleBlur}
          max={new Date().toISOString().split('T')[0]}  
        />
        <CommonTexField
          type="date"
          name="to_date"
          required
          label="To Date"
          placeholder="Enter To_Date"
          value={work.to_date}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={touched?.to_date && errors?.to_date!==undefined?true:false}
          helperText={touched?.to_date && errors?.to_date}
          onBlur={handleBlur}
          max={new Date().toISOString().split('T')[0]}  
        />
        <CommonTexField
          name="achievements"
          label="Achievements"
          placeholder="Write Description"
          value={work.achievements}
          onChange={(e) => {
            handleInputChange(e);
            handleChange(e);
          }}
          error={touched?.achievements && errors?.achievements!==undefined?true:false}
          helperText={touched?.achievements && errors?.achievements}
          onBlur={handleBlur}
          multiline
          rows={5}
        />
      </DialogContent>
      <DialogActions>
        {!is_first && (
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
        )}
        <CommonButton
          loading={updateWorkData.loading || addWorkData.loading}
          variant="contained"
          type="submit"
        >
          {actionType === "add" ? "Add" : "Update"}{" "}
        </CommonButton>

      {/* COnfirm Edit Modal */}
      <ConfirmEditDialog
        openStatus={showConfirmDialog}
        confirmAction={confirmEditAction}
        confirmText={`Are you sure you want to Update the Work ?`}
      />

      </DialogActions>
    </form>
  );
};

export default WokrForm;
