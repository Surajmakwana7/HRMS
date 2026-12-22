import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_addDepartment, AI_updateDepartment } from "APIs/department";
import { useInstance } from "easy-redux-http-call";
import { useEffect } from "react";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import Diversity3OutlinedIcon from "@mui/icons-material/Diversity3Outlined";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";


import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";



const useStyle = makeStyles((theme) => ({
  marginLeft: {
    marginLeft: "20px",
  },
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDialogSubTitle: {
    textAlign: "left",
  },
  hrClosebtn: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
}));

export default function DepartmentAddandEditPopup(props) {
  const classes = useStyle();
  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
  } = props;
  const updateDepartmentReduxState = useInstance(AI_updateDepartment);
  const addDepartmentReduxState = useInstance(AI_addDepartment);
  const [departName, setDepartName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [isTechnicalDepartment, setIsTechnicalDepartment] =
    React.useState(false);

    const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);

  /**validation handle */
  const validateSchema = yup.object().shape({
    department_name: yup
      .string()
      .trim()
      .required("Department name is required."),
  });

  // edit or save function
  const saveAction = () => {
    if (departName.trim() !== "" && actionType === "edit") {
      setShowConfirmDialog(true);
    }
    if (departName.trim() !== "" && actionType === "add") {
      AI_addDepartment.call({
        params: {
          department_name: departName,
          description: description,
          is_technical_department: isTechnicalDepartment,
        },
      });
    }
  };
  const handleAdd = () => {
    saveAction();
  };

  useEffect(() => {
    setFieldValue(editData);
    setDepartName(editData.department_name);
    setDescription(editData.description);
    setIsTechnicalDepartment(editData.is_technical_department);
  }, [editData]);

  /**use formik */
  const {
    setFieldValue,
    handleSubmit,
    handleChange,
    errors,
    touched,
    setErrors,
    handleBlur,
  } = useFormik({
    initialValues:
      actionType === "add"
        ? {
            department_name: "",
            description: null,
          }
        : {
            department_name: editData.department_name,
            description: editData.description,
          },
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });
  /**Event handle */
  useAIEventHandler(AI_addDepartment, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setDepartName("");
      setDescription("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateDepartment, {
    onSuccess: (data) => {
      handleCloseAction();
      setDepartName("");
      setDescription("");
    },
    onError: (error) => {
      setErrors(error);
    },
  });
  function handleInputChange(event) {
    const { name, value } = event.target;
    setFieldValue((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  }


  const confirmEditAction = (status) => {
    if(status==true)
      AI_updateDepartment.call({
        urlParams: {
          id: editData.id,
        },
        params: {
          department_name: departName,
          description: description,
          is_technical_department: isTechnicalDepartment,
        },
      });
    setShowConfirmDialog(false);
  };




  return (
    <Dialog
      open={openStatus}
      onClose={() => handleCloseAction()}
      classes={{ paper: classes.dialog }}
      fullWidth
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <Diversity3OutlinedIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {actionType === "add" ? "Add" : "Edit"} Department
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrClosebtn}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <CommonTexField
            placeholder="Enter department name"
            name="department_name"
            fullWidth
            value={departName}
            required
            onChange={(e) => {
              handleChange(e);
              handleInputChange(e);
              setDepartName(e.target.value);
            }}
            label="Department"
            error={
              touched.department_name && errors?.department_name !== undefined
                ? true
                : false
            }
            helperText={touched.department_name && errors?.department_name}
            onBlur={handleBlur}
          />
          <CommonTexField
            placeholder="Enter description"
            name="description"
            multiline
            value={description === null ? "" : description}
            rows={5}
            onChange={(e) => {
              handleChange(e);
              handleInputChange(e);
              setDescription(e.target.value);
            }}
            label="Description"
            error={
              touched?.description && errors?.description !== undefined
                ? true
                : false
            }
            helperText={touched?.description && errors?.description}
            onBlur={handleBlur}
          />
          <FormControlLabel
            className={classes.superUserCheckBox}
            control={
              <Checkbox
                checked={isTechnicalDepartment}
                onChange={(event) =>
                  setIsTechnicalDepartment(event.target.checked)
                }
              />
            }
            label="Consider as technical department"
          />
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            variant="contained"
            loading={
              updateDepartmentReduxState.loading ||
              addDepartmentReduxState.loading
            }
            type="submit"
            onBlur={handleBlur}
          >
            {actionType === "add" ? "Add" : "Update"}
          </CommonButton>
        </DialogActions>

        <ConfirmEditDialog
          openStatus={showConfirmDialog}
          confirmAction={confirmEditAction}
          confirmText={`Are you sure you want to Update the Department ?`}
        />

      </form>
    </Dialog>
  );
}
