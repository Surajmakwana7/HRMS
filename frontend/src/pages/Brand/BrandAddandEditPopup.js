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
import { useInstance } from "easy-redux-http-call";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import BrandOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import { AI_addBrand, AI_updateBrand } from "APIs/brand";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    width: 500,
    height : "fit-content",
    margin : "auto",
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  dialogProject: {
    position: "absolute",
    top: 50,
    bottom: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  error: {
    marginTop: "3px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  clearButton: {
    "& .MuiButtonBase-root.MuiAutocomplete-clearIndicator": {
      marginTop: "-5px",
    },
    "& .MuiButtonBase-root.MuiAutocomplete-popupIndicator": {
      marginTop: "-5px",
    },
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDialogSubTitle: {
    textAlign: "left",
  },
  hrCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
}));

export default function BrandAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    type = "data",
  } = props;
  const [supplier, setSupplier] = React.useState({
    title: "",
    address: "",
    contact: null,
    email: "",
    website: "",
    gst_number: null,
    pan_number: null,
    cin_number: null,
    notes: "",
  });

  const updateSupplierReduxState = useInstance(AI_updateBrand);
  const addSupplierReduxState = useInstance(AI_addBrand);

  React.useEffect(() => {
    if (actionType === "edit") {
      setSupplier(editData);
    }
  }, [actionType, editData]);

  /**validation handle */
  const validateSchema = yup.object().shape({
    name: yup.string().trim().required("Brand name is required."),
    // address: yup.string().trim().required("Address name is required."),
    // contact: yup.string().trim().required("Contact by name is required."),
    // email: yup.string().trim().required("Email address is required."),
    // website: yup.string().trim().required("website is required."),
    // gst_number: yup
    //   .string()
    //   .trim()
    //   // .required("GST number is required.")
    //   .matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, {
    //     message: "Please enter valid gst number",
    //   }),

    // pan_number: yup
    //   .string()
    //   .trim()
    //   // .required("PAN number is required.")
    //   .matches(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, {
    //     message: "Please enter valid pan number",
    //   }),
    // cin_number: yup
    //   .string()
    //   .trim()
    //   // .required("CIN number is required.")
    //   .matches(
    //     /^([LUu]{1})([0-9]{5})([A-Za-z]{2})([0-9]{4})([A-Za-z]{3})([0-9]{6})$/,
    //     {
    //       message: "Please enter valid CIN number",
    //     }
    //   ),
    // notes:yup.string().trim().required("Notes name is required."),
  });

  /**api call */
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit" && type === "data") {
        AI_updateBrand.call({
          urlParams: {
            id: editData.id,
          },
          params: {
            name: values.name,
            description: values.description,
          },
        });
      }
      if (actionType === "add" && type === "data") {
        AI_addBrand.call({
          params: {
            name: values.name,
            description: values.description,
          },
        });
      }
    }
  };
  const handleAdd = (value) => {
    saveAction();
  };
  /**use formik */
  const {
    handleSubmit,
    handleChange,
    errors,
    touched,
    setErrors,
    handleBlur,
    values,
  } = useFormik({
    initialValues:
      actionType === "add"
        ? {
          name: "",
          description: "",
          }
        : {
            name: editData.name,
            description: editData.description,
          },
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });

  /**event handle */
  useAIEventHandler(AI_addBrand, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setSupplier("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateBrand, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setSupplier("");
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  /**handle change */
  function handleInputChange(event) {
    const { name, value } = event.target;
    setSupplier((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  }

  return (
    <Dialog
      open={openStatus}
      classes={{
        paper:
          type === "employee" && actionType === "add"
            ? classes.dialogProject
            : classes.dialog,
      }}
      fullWidth
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          (actionType === "add" && type === "employee") || actionType == "edit"
            ? saveAction()
            : handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <BrandOutlinedIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {actionType === "add"
                ? "Add Brand"
                : "Edit Brand"}{" "}
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrCloseIcon}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {type === "data" && (
            <>
              <CommonTexField
                name="name"
                label="Brand name"
                placeholder="Enter Brand Name"
                value={values?.name}
                required
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.name && errors?.name !== undefined ? true : false
                }
                helperText={touched?.name && errors?.name}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="description"
                // required
                label="Description"
                multiline
                rows={5}
                placeholder="Enter description"
                value={values?.description}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.description && errors?.description !== undefined
                    ? true
                    : false
                }
                helperText={touched?.description && errors?.description}
                onBlur={handleBlur}
              />
    
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            loading={
              addSupplierReduxState.loading || updateSupplierReduxState.loading
            }
            variant="contained"
            type="submit"
          >
            {actionType === "add" ? "Add" : "Update"}{" "}
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}
