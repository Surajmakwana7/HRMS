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
import ItemsOutlinedIcon from '@mui/icons-material/CategoryOutlined';
import { AI_addItem, AI_updateItem } from "APIs/item";
import { AI_getBrandList } from "APIs/brand";
import CommonDropDown from "components/common-component/dropdown";
import { Autocomplete } from "../../../node_modules/@mui/material/index";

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
  // clearButton: {
  //   "& .MuiButtonBase-root.MuiAutocomplete-clearIndicator": {
  //     marginTop: "-5px",
  //   },
  //   "& .MuiButtonBase-root.MuiAutocomplete-popupIndicator": {
  //     marginTop: "-5px",
  //   },
  // },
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

export default function ItemAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    type = "data",
  } = props;

  const [branIndex, setBrandIndex] = React.useState([]);

  const updateSupplierReduxState = useInstance(AI_updateItem);
  const addSupplierReduxState = useInstance(AI_addItem);
  const brandReduxState = useInstance(AI_getBrandList);

  React.useEffect(() => {
    AI_getBrandList.call({
      params: {
        q: "",
      },
    });
  }, []);

  React.useEffect(() => {
    if (brandReduxState?.data?.rows) {
      setBrandIndex(brandReduxState.data.rows);
    }
  },[brandReduxState])

  /**validation handle */
  const validateSchema = yup.object().shape({
    title: yup.string().trim().required("Item title is required."),
    brand_ids: yup.array()
    .min(1, 'Brands must have a minimum one item')
    .required('Array is required')
  });

  /**api call */
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit" && type === "data") {
        AI_updateItem.call({
          urlParams: {
            id: editData.id,
          },
          params: {
            title: values.title,
            description: values.description,
            brand_ids : values.brand_ids?.map(a => a.id),
            code : values.code
          },
        });
      }
      if (actionType === "add" && type === "data") {
        AI_addItem.call({
          params: {
            title: values.title,
            description: values.description,
            brand_ids : values.brand_ids?.map(a => a.id),
            code : values.code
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
    setFieldValue,
    values,
  } = useFormik({
    initialValues:
      actionType === "add"
        ? {
          title: "",
          description: "",
          brand_ids : [],
          code : ""
          }
        : {
            title: editData.title,
            description: editData.description,
            brand_ids : editData.assets_brands,
            code : editData.code
          },
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });

  /**event handle */
  useAIEventHandler(AI_addItem, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateItem, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
    },
    onError: (error) => {
      setErrors(error);
    },
  });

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
            <ItemsOutlinedIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {actionType === "add"
                ? "Add Item"
                : "Edit Item"}{" "}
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
                label="Item title"
                placeholder="Enter Item Name"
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
              <Autocomplete
                  // className={classes.clearButton}
                  fullWidth
                  size="small"
                  name="brand_ids"
                  id="brand_ids"
                  value={values.brand_ids}
                  options={branIndex}
                  multiple
                  getOptionLabel={(option) => option.name}
                  onChange={(event, newValue, reason) => {
                    if (reason === "clear") {
                      setFieldValue( "brand_ids" , newValue)
                    } else {
                      setFieldValue( "brand_ids" , newValue)
                    }
                  }}
                  filterSelectedOptions={true}
                  renderInput={(params) => (
                    <CommonTexField
                      {...params}
                      placeholder="Select brands"
                      label="Brands"
                      required
                      error={
                        errors?.brand_ids !== undefined
                          ? true
                          : false
                      }
                    />
                  )}
                />

              {errors.brand_ids && (
                <div className={classes.error}>
                  {errors?.brand_ids}
                </div>
              )}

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
                  <CommonTexField
                name="code"
                label="Item code"
                placeholder="Enter item code"
                value={values?.code}
                onChange={(e) => {
                  // handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.code && errors?.code !== undefined ? true : false
                }
                helperText={touched?.code && errors?.code}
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
