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
import ModelOutlinedIcon from "@mui/icons-material/LocalOfferOutlined";
import { AI_addModel, AI_updateModel } from "APIs/assets_model";
import { AI_getItemList } from "APIs/item";
import { Autocomplete } from "../../../node_modules/@mui/material/index";
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    width: 500,
    height: "fit-content",
    margin: "auto",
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

export default function ModelAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
  } = props;

  const [itemIndex, setItemIndex] = React.useState([]);

  const updateModelReduxState = useInstance(AI_updateModel);
  const addModelReduxState = useInstance(AI_addModel);
  const itemReduxState = useInstance(AI_getItemList);

  React.useEffect(() => {
    AI_getItemList.call({
      params: {
        q: "",
      },
    });
  }, [actionType]);

  React.useEffect(() => {
    if (itemReduxState?.data?.rows) {
      let tempdata = [];
      itemReduxState.data.rows.map((item) => {
        return tempdata.push(item);
      });
      setItemIndex(tempdata);
    }
  }, [itemReduxState]);

  /**validation handle */
  const validateSchema = yup.object().shape({
    title: yup.string().trim().required("Model title is required."),
    item_id: yup.string().trim().required("Item Name is required."),
    brand_id: yup.string().trim().required("Brand Name is required."),
  });

  /**api call */
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit") {
        AI_updateModel.call({
          urlParams: {
            id: editData.id,
          },
          params: {
            title: values.title,
            item_id : values.item_id,
            brand_id : values.brand_id
          },
        });
      }
      if (actionType === "add" || actionType ===  "add_with_data") {
        AI_addModel.call({
          params: {
            title: values.title,
            item_id : values.item_id,
            brand_id : values.brand_id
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
    setFieldValue,
  } = useFormik({
    initialValues:
      actionType === "add"
        ? {
            title: "",
            item: { title: "" },
            item_id: "",
            brand: { name: "" },
            brand_id: "",
          }
        : {
            title: editData.title,
            item: editData.assets_item,
            item_id: editData.item_id ?? "",
            brand: editData.assets_brand,
            brand_id: editData.brand_id ?? "",
          },
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });

  /**event handle */
  useAIEventHandler(AI_addModel, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateModel, {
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
        paper: classes.dialog,
      }}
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
            <ModelOutlinedIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {((actionType === "add")) ? "Add Model" : "Edit Model"}{" "}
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
        <CommonTexField
            name="title"
            label="Model title"
            placeholder="Enter Model Name"
            value={values?.title}
            required
            onChange={(e) => {
              handleChange(e);
            }}
            error={touched?.title && errors?.title !== undefined ? true : false}
            helperText={touched?.title && errors?.title}
            onBlur={handleBlur}
          />
          <Autocomplete
            fullWidth
            size="small"
            name="item"
            id="item"
            value={values.item}
            options={itemIndex}
            getOptionLabel={(option) => option.title}
            onChange={(event, newValue, reason) => {
              if (reason === "clear") {
                setFieldValue("item", { title: "" });
                setFieldValue("item_id", "");
              } else {
                setFieldValue("item", newValue);
                setFieldValue("item_id", newValue.id);
              }
              setFieldValue("brand", { name: "" });
              setFieldValue("brand_id", "");
            }}
            renderInput={(params) => (
              <CommonTexField
                {...params}
                placeholder="Select Item"
                error={
                  touched.item_id && errors?.item_id !== undefined
                    ? true
                    : false
                }
                // helperText={error?.employee_id}
                onBlur={handleBlur}
                label="Item"
                required
              />
            )}
          />
          {errors.item_id && (
            <div className={classes.error}>
              {touched.item_id && errors?.item_id}
            </div>
          )}
          {values?.item?.id && (
            <Typography className={classes.ItemDesciption}>
              {values?.item?.description?.trim() !== "" && (
                <>
                  <b>Item Description: </b>
                  {values?.item?.description}
                </>
              )}
            </Typography>
          )}

          <Autocomplete
            fullWidth
            size="small"
            name="brand"
            id="brand"
            value={values.brand}
            options={values?.item?.assets_brands ?? []}
            getOptionLabel={(option) => option.name}
            onChange={(event, newValue, reason) => {
              if (reason === "clear") {
                setFieldValue("brand", { name: "" });
                setFieldValue("brand_id", "");
              } else {
                setFieldValue("brand", newValue);
                setFieldValue("brand_id", newValue.id);
              }
            }}
            renderInput={(params) => (
              <CommonTexField
                {...params}
                placeholder="Select brand"
                error={
                  touched.brand_id && errors?.brand_id !== undefined
                    ? true
                    : false
                }
                // helperText={error?.employee_id}
                onBlur={handleBlur}
                label="Brand"
                required
              />
            )}
          />
          {errors.brand_id && (
            <div className={classes.error}>
              {touched.brand_id && errors?.brand_id}
            </div>
          )}

        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            loading={
              addModelReduxState.loading || updateModelReduxState.loading
            }
            variant="contained"
            type="submit"
          >
            {(actionType === "add" || actionType === "add_with_data") ? "Add" : "Update"}{" "}
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}
