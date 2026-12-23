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
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import { AI_addSupplier, AI_updateSupplier } from "APIs/supplier";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    bottom: 50,
    width: 500,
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

export default function SupplierAddandEditPopup(props) {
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

  const updateSupplierReduxState = useInstance(AI_updateSupplier);
  const addSupplierReduxState = useInstance(AI_addSupplier);

  React.useEffect(() => {
    if (actionType === "edit") {
      setSupplier(editData);
    }
  }, [actionType, editData]);

  /**validation handle */
  const validateSchema = yup.object().shape({
    title: yup.string().trim().required("Supplier name is required."),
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
        AI_updateSupplier.call({
          urlParams: {
            id: editData.id,
          },
          params: {
            title: values.title,
            address: values.address,
            contact: values.contact,
            email: values.email,
            website: values.website,
            gst_number: values.gst_number,
            pan_number: values.pan_number,
            cin_number: values.cin_number,
            notes: values.notes,
          },
        });
      }
      if (actionType === "add" && type === "data") {
        AI_addSupplier.call({
          params: {
            title: values.title,
            address: values.address,
            contact: values.contact,
            email: values.email,
            website: values.website,
            gst_number: values.gst_number,
            pan_number: values.pan_number,
            cin_number: values.cin_number,
            notes: values.notes,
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
            title: "",
            address: "",
            contact: "",
            email: "",
            website: "",
            gst_number: "",
            pan_number: "",
            cin_number: "",
            notes: "",
          }
        : {
            title: editData.title,
            address: editData.address,
            contact: editData.contact,
            email: editData.email,
            website: editData.website,
            gst_number: editData.gst_number,
            pan_number: editData.pan_number,
            cin_number: editData.cin_number,
            notes: editData.notes,
          },
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });

  /**event handle */
  useAIEventHandler(AI_addSupplier, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setSupplier("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateSupplier, {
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
            <LocalShippingOutlinedIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {typeof editData !== "object"
                ? "Add Employee"
                : editData.employee
                ? "Edit Employee"
                : actionType === "add"
                ? "Add Supplier"
                : "Edit Supplier"}{" "}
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
                name="title"
                label="Supplier Title"
                placeholder="Enter Supplier Title"
                value={values?.title}
                required
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.title && errors?.title !== undefined ? true : false
                }
                helperText={touched?.title && errors?.title}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="address"
                // required
                label="Address"
                multiline
                rows={5}
                placeholder="Enter Address"
                value={values?.address}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.address && errors?.address !== undefined
                    ? true
                    : false
                }
                helperText={touched?.address && errors?.address}
                onBlur={handleBlur}
              />
              <CommonTexField
                onInput={(e) => {
                  e.target.value = Math.max(0, parseInt(e.target.value) || "")
                    .toString()
                    .slice(0, 10);
                }}
                label="Contact Number"
                // required
                name="contact"
                placeholder="Enter Contact Number"
                max="10"
                value={values?.contact}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched.contact && errors?.contact !== undefined
                    ? true
                    : false
                }
                helperText={touched.contact && errors?.contact}
                onBlur={handleBlur}
              />
              <CommonTexField
                label="Email"
                // required
                name="email"
                placeholder="Enter Email"
                type="email"
                value={values?.email}
                onChange={(e) => {
                  handleChange(e);
                  // handleInputChange(e);
                }}
                error={
                  touched.email && errors?.email !== undefined ? true : false
                }
                helperText={touched.email && errors?.email}
                onBlur={handleBlur}
              />
              <CommonTexField
                label="Website"
                // required
                name="website"
                placeholder="Enter Website"
                value={values?.website}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched.website && errors?.website !== undefined
                    ? true
                    : false
                }
                helperText={touched.website && errors?.website}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="gst_number"
                // required
                label="GST Number"
                placeholder="Enter GST Number"
                value={values?.gst_number === null ? "" : values?.gst_number}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.gst_number && errors?.gst_number !== undefined
                    ? true
                    : false
                }
                helperText={touched?.gst_number && errors?.gst_number}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="pan_number"
                // required
                label="PAN Number"
                placeholder="Enter PAN Number"
                value={values?.pan_number === null ? "" : values?.pan_number}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.pan_number && errors?.pan_number !== undefined
                    ? true
                    : false
                }
                helperText={touched?.pan_number && errors?.pan_number}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="cin_number"
                // required
                label="CIN Number"
                placeholder="Enter CIN Number"
                value={values?.cin_number === null ? "" : values?.cin_number}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.cin_number && errors?.cin_number !== undefined
                    ? true
                    : false
                }
                helperText={touched?.cin_number && errors?.cin_number}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="notes"
                label="Notes"
                // required
                placeholder="Enter Notes"
                value={values?.notes}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.notes && errors?.notes !== undefined ? true : false
                }
                helperText={touched?.notes && errors?.notes}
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
