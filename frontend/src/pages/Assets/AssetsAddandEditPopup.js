import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Autocomplete,
  Grid,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_getEmployeeList } from "APIs/employee";
import { useInstance } from "easy-redux-http-call";
import { useEffect } from "react";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import CurrencyExchangeOutlinedIcon from "@mui/icons-material/CurrencyExchangeOutlined";
import { AI_getSupplierList } from "APIs/supplier";
import { AI_addAssets, AI_getAssetsList, AI_updateAssets } from "APIs/assets";
import { AI_getItemList } from "APIs/item";
import { AI_getModelsList } from "APIs/assets_model";
import CommonDropDown from "components/common-component/dropdown";
import { useState } from "react";
import { ReactComponent as AddIcon } from "assets/images/icons/AddIcon.svg";
import { ReactComponent as ViewIcon } from "assets/images/icons/PageViewIcon.svg";
import {
  Checkbox,
  FormControlLabel,
} from "../../../node_modules/@mui/material/index";
import ModelAddandEditPopup from "pages/Assets_model/ModelAddandEditPopup";
import CommonAutocomplete from "components/common-component/Autocomplete";

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    width: 700,
    bottom: 50,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  dialogProject: {
    position: "absolute",
    top: 50,
    width: 700,
    bottom: 50,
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
  imageField: {
    width: "100%",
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
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrTitle: {
    textAlign: "left",
  },
  hrCloseIcons: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  imageItem: {
    position: "relative",
    cursor: "pointer",
    "&>img": {
      width: "100%",
      margin: "auto",
      maxHeight: "200px",
      objectFit: "contain",
      borderRadius: 8,
      border: `1px solid ${theme.palette.grey[400]}`,
    },
    "&>object": {
      width: "100%",
      margin: "auto",
      maxHeight: "200px",
      objectFit: "contain",
      borderRadius: 8,
      outline: `1px solid ${theme.palette.grey[400]}`,
    },
    "& > button": {
      position: "absolute",
      top: 20,
      right: 4,
      backgroundColor: `${theme.palette.grey[200]}DD`,
      boxShadow: "0px 0px 4px rgb(var(--color-black) / 0.2)",
      "&:nth-child(2)": {
        right: 48,
      },
      "&:hover": {
        backgroundColor: `${theme.palette.grey[200]}`,
        boxShadow: "0px 0px 8px rgb(var(--color-black) / 0.4)",
      },
    },
  },
  imageAddItem: {
    "& > label > div": {
      width: "100%",
      height: "200px",
      borderRadius: 8,
      border: `1px solid ${theme.palette.grey[400]}`,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      "& > svg": {
        width: "20%",
        height: "auto",
      },
      "&:hover": {
        background: theme.palette.grey[100],
      },
    },
  },
  ItemDesciption: {
    marginLeft: 6,
    marginTop: 4,
    fontSize: "0.75rem",
    color: theme.palette.grey[600],
  },
}));

let titleToched = false;

export default function AssetsAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    type = "data",
    assetSearchTerm = "",
  } = props;

  const [supplierIndex, setSupplierIndex] = React.useState([]);
  const [itemIndex, setItemIndex] = React.useState([]);
  const [modelIndex, setModelIndex] = React.useState([]);
  const [isParent, setIsParent] = useState(false);
  const [assetsList, setAssetsList] = React.useState([]);
  const [userAssetsList, setUserAssetsList] = React.useState([]);

  // useEffect(() => {
  //   if (props.editData.is_parent) {
  //     setIsParent(true);
  //   } else {
  //     setIsParent(false);
  //   }
  // }, [props]);

  const location = [
    {
      id: "ahmedabad",
      label: "Ahmedabad",
    },
    {
      id: "rajkot",
      label: "Rajkot",
    },
  ];

  const statusTypeList = [
    {
      id: "inuse",
      label: "In Use",
    },
    {
      id: "instock",
      label: "In Stock",
    },
    {
      id: "archived",
      label: "Archived",
    },
    {
      id: "destroyed",
      label: "Destroyed",
    },
  ];
  const updateAssetsReduxState = useInstance(AI_updateAssets);
  const addAssetsReduxState = useInstance(AI_addAssets);
  const supplierReduxState = useInstance(AI_getSupplierList);
  const itemReduxState = useInstance(AI_getItemList);
  const modelReduxState = useInstance(AI_getModelsList);
  const assetsReduxState = useInstance(AI_getAssetsList);
  const employeeReduxState = useInstance(AI_getEmployeeList);
  useEffect(() => {
    AI_getSupplierList.call({
      params: {
        q: "",
      },
    });
    // AI_getModelsList.call({
    //   params: {
    //     q: "",
    //   },
    // });
    AI_getItemList.call({
      params: {
        q: "",
      },
    });

    if (employeeReduxState?.data == undefined) {
      AI_getEmployeeList.call({
        params: {
          q: "",
        },
      });
    }
  }, [actionType]);

  useEffect(() => {
    if (supplierReduxState?.data?.rows) {
      let tempdata = [];
      supplierReduxState.data.rows.map((supplier) => {
        let obj = { id: supplier.id, title: supplier.title };
        return tempdata.push(obj);
      });

      setSupplierIndex(tempdata);
    }
    if (itemReduxState?.data?.rows) {
      let tempdata = [];
      itemReduxState.data.rows.map((item) => {
        return tempdata.push(item);
      });
      setItemIndex(tempdata);
    }
    if (assetsReduxState?.data) {
      let tempdata = [];
      assetsReduxState?.data?.rows?.map((assets) => {
        if (assets.id !== editData?.id) {
          let obj = {
            id: assets.id,
            title: assets?.title ?? assets?.item?.title,
          };
          tempdata.push(obj);
        }
      });

      setAssetsList(tempdata);
    }
    if (employeeReduxState?.data) {
      let tempdata = [];
      employeeReduxState?.data?.rows?.map((employee) => {
        let obj = {
          id: employee.id,
          label: `${employee.first_name} ${employee.last_name} `,
        };
        tempdata.push(obj);
      });

      setUserAssetsList(tempdata);

      if (editData) {
        setFieldValue(
          "employee",
          tempdata.find((user) => user.id == editData.employee_id)
        );
      }
    }
  }, [
    supplierReduxState,
    assetsReduxState,
    employeeReduxState,
    itemReduxState,
  ]);

  /**validation handle */
  const validateSchema = yup.object().shape({
    // title: yup.string().trim().required("Assets name is required."),
    item_id: yup.string().trim().required("Item Name is required."),
    brand_id: yup.string().trim().required("Brand Name is required."),
    model_id: yup.string().trim().required("Model Name is required."),
    supplier_id: yup.string().trim().required("Supplier Name is required."),
    serial_number: yup.string().trim().required("Serial Number is required."),
    purchase_date: yup.string().trim().required("Purchase Date is required."),
    final_price: yup
      .number()
      .typeError("Enter valid price.")
      .required("Final Price is required.")
      .positive("Enter valid price."),
    purchase_price: yup
      .number()
      .typeError("Enter valid price.")
      .required("Purchase Rate is required.")
      .positive("Enter valid price."),
    tax: yup
      .number()
      .typeError("Enter valid amount.")
      .positive("Enter valid amount.")
      .nullable(),
    cgst_per: yup
      .number()
      .typeError("Enter valid percent.")
      .positive("Enter valid percent.")
      .nullable()
      .min(0, "Must be more than 0")
      .max(50, "Must be less than 50"),
    sgst_per: yup
      .number()
      .typeError("Enter valid percent.")
      .positive("Enter valid percent.")
      .nullable()
      .min(0, "Must be more than 0")
      .max(50, "Must be less than 50"),
    igst_per: yup
      .number()
      .typeError("Enter valid percent.")
      .positive("Enter valid percent.")
      .nullable()
      .min(0, "Must be more than 0")
      .max(50, "Must be less than 50"),
    // warranty_date:yup.string().trim().required("Warranty Date is required."),
    status: yup
      .string()
      .test("check-not-select", "Status is required.", (value) => {
        if (!value) return false;
        if (value !== "") return true;
      })
      .required("Status is required."),
  });

  const validateParentSchema = yup.object().shape({
    title: yup.string().trim().required("Assets name is required."),
  });
  /**api call */
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (type === "data") {
        const valuesObj = {
          title: isParent ? values.title : values.item.title,
          item_id: values?.item_id,
          brand_id: values?.brand_id,
          model_id: values?.model_id,
          invoice_number: values?.invoice_number,
          supplier_id: values.supplier_id,
          serial_number: values.serial_number,
          purchase_date: values.purchase_date,
          purchase_price: values.purchase_price,
          tax: values.tax,
          cgst_per: values.cgst_per,
          sgst_per: values.sgst_per,
          igst_per: values.igst_per,
          final_price: values.final_price,
          warranty_date: values.warranty_date,
          notes: values.notes,
          status: values.status,
          // parent: values.parent?.length === 0 ? "" : values.parent?.id,
          parent_id:
            values.parent_id === "null" ||
            values.parent_id === "" ||
            values.parent_id === null
              ? ""
              : values.parent_id,
          employee_id: values.employee_id,
          invoice_images: values.invoice_images,
          item_images: values.item_images,
          old_invoice_images: values.old_invoice_images,
          old_item_images: values?.old_item_images,
          location: values.location?.id || "ahmedabad",
        };
        const formData = new FormData();

        for (const key in valuesObj) {
          if (valuesObj.hasOwnProperty(key)) {
            if (key == "item_images") {
              for (var i = 0; i < valuesObj[key].length; i++) {
                formData.append("item_images", valuesObj[key][i]);
              }
            } else if (key == "invoice_images") {
              for (var i = 0; i < valuesObj[key].length; i++) {
                formData.append("invoice_images", valuesObj[key][i]);
              }
            } else if (key == "old_invoice_images") {
              for (var i = 0; i < valuesObj[key].length; i++) {
                formData.append("old_invoice_images", valuesObj[key][i]);
              }
            } else if (key == "old_item_images") {
              for (var i = 0; i < valuesObj[key].length; i++) {
                formData.append("old_item_images", valuesObj[key][i]);
              }
            } else {
              formData.append(key, valuesObj[key]);
            }
          }
        }
        formData.append("is_parent", isParent);
        if (actionType === "add" || actionType === "clone") {
          AI_addAssets.call({
            headers: {
              "Content-Type": "multipart/form-data",
            },
            params: formData,
          });
        } else if (actionType === "edit") {
          AI_updateAssets.call({
            headers: {
              "Content-Type": "multipart/form-data",
            },
            urlParams: {
              id: editData.id,
            },
            params: formData,
          });
        }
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
            model: { title: "" },
            model_id: "",
            brand: { name: "" },
            brand_id: "",
            invoice_number: "",
            supplier_id: "",
            supplier: { title: "" },
            image: "",
            serial_number: "",
            purchase_date: "",
            purchase_price: "",
            tax: "",
            cgst_per: "",
            sgst_per: "",
            igst_per: "",
            final_price: "",
            warranty_date: "",
            notes: "",
            status: "instock",
            statusName: { label: "In Stock", id: "instock" },
            parent: { title: "" },
            parent_id: "",
            employee_id: "",
            employee: { label: "" },
            invoice_images: [],
            item_images: [],
            old_invoice_images: [],
            old_item_images: [],
            location: { id: "ahmedabad", label: "Ahmedabad" },
          }
        : {
            title: editData.title,
            item: editData.assets_item,
            item_id: editData.item_id,
            model: editData.assets_model,
            model_id: editData.model_id,
            brand: editData.assets_brand,
            brand_id: editData.brand_id,
            invoice_number: editData.invoice_number ?? "",
            supplier_id: editData.supplier_id,
            supplier: editData.assets_supplier,
            image: editData.image,
            serial_number: editData.serial_number === "null" ? "Not available" : editData.serial_number,
            purchase_date: editData.purchase_date,
            purchase_price: String(editData.purchase_price),
            tax: editData.tax ?? "",
            cgst_per: editData.cgst_per ?? "",
            sgst_per: editData.sgst_per ?? "",
            igst_per: editData.igst_per ?? "",
            final_price: editData.final_price,
            warranty_date: editData.warranty_date ?? "",
            notes: editData.notes,
            status: editData.status,
            statusName: statusTypeList.find(
              (status) => status.id == editData.status
            ),
            parent: editData.parent,
            parent_id: editData.parent_id,
            employee_id: editData.employee_id ?? "",
            employee: { label: "" },
            invoice_images: [],
            item_images: [],
            old_invoice_images: editData.invoice_images,
            old_item_images: editData.item_images,
            location: location.find((l) => l.id == editData?.location),
          },
    validationSchema: isParent ? validateParentSchema : validateSchema,
    onSubmit: handleAdd,
  });

  /**event handle */
  useAIEventHandler(AI_addAssets, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      AI_getAssetsList.call({
        params: {
          q: assetSearchTerm,
          order_by: "createdAt",
          sort_by: "desc",
          page: "0",
        },
      });
      // setAssets("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateAssets, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      // setAssets("");
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  const calculateTax = (data) => {
    let taxAmoutCalc = 0;
    let totalAmoutCalc = 0;
    if (data?.purchase_price?.trim() != "") {
      if (data?.cgst_per?.trim() != "") {
        taxAmoutCalc =
          Number(data?.purchase_price) * (Number(data?.cgst_per) / 100) +
          Number(data?.purchase_price) * (Number(data?.cgst_per) / 100);
        totalAmoutCalc = Number(data?.purchase_price) + taxAmoutCalc;
      } else if (data?.igst_per?.trim() != "") {
        taxAmoutCalc =
          Number(data?.purchase_price) * (Number(data?.igst_per) / 100);
        totalAmoutCalc = Number(data?.purchase_price) + taxAmoutCalc;
      }
    }
    return { taxAmoutCalc, totalAmoutCalc };
  };

  useEffect(() => {
    if (modelReduxState?.data?.rows) {
      let tempdata = [];
      modelReduxState.data.rows.map((item) => {
        return tempdata.push(item);
      });
      setModelIndex(tempdata);
    }
  }, [modelReduxState, values.item_id, values.brand_id]);

  useEffect(() => {
    if (values.brand_id && values.item_id) {
      AI_getModelsList.call({
        params: {
          q: "",
          brand_id: values.brand_id,
          item_id: values.item_id,
        },
      });
    }
  }, [values.item_id, values.brand_id]);

  useEffect(() => {
    if (editData?.employee_id && userAssetsList?.length > 0) {
      const user = userAssetsList.find(
        (user) => user.id == editData.employee_id
      );

      setFieldValue("employee", user);
    }
  }, [userAssetsList, editData]);

  const [editRecordData, setEditRecordData] = React.useState({
    editRecord: {},
    actionType: "add_with_data",
    popupStatus: false,
  });

  // add models
  const addModelsAction = () => {
    setEditRecordData({
      editRecord: {
        assets_brand: values.brand,
        assets_item: values.item,
        item_id: values.item_id,
        brand_id: values.brand_id,
        title: "",
      },
      actionType: "add_with_data",
      popupStatus: true,
    });
  };

  // close model popup
  const handleModelCloseAction = () => {
    setEditRecordData({
      editRecord: {},
      actionType: "add_with_data",
      popupStatus: false,
    });
    AI_getModelsList.call({
      params: {
        q: "",
        brand_id: values.brand_id,
        item_id: values.item_id,
      },
    });
  };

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
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <CurrencyExchangeOutlinedIcon />
            <Typography variant="h4" className={classes.hrTitle}>
              {actionType === "add"
                ? "Add Asset"
                : actionType === "clone"
                ? "Clone Asset"
                : actionType === "edit"
                ? "Edit Asset"
                : editData && typeof editData === "object" && editData.employee
                ? "Edit Employee"
                : "Add Employee"}
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrCloseIcons}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {type === "data" && (
            <>
              {(!actionType === "add" || isParent) && (
                <FormControlLabel
                  name="is_primary"
                  value={isParent}
                  disabled={!(actionType == "add")}
                  control={<Checkbox color="primary" checked={isParent} />}
                  label="Parent"
                  onChange={(event) => {
                    setIsParent(event.target.checked);
                  }}
                />
              )}

              {isParent && (
                <CommonTexField
                  name="title"
                  label="Title"
                  required
                  placeholder="Enter title"
                  value={values.title}
                  onChange={(e) => {
                    handleChange(e);
                  }}
                  error={
                    touched?.title && errors?.title !== undefined ? true : false
                  }
                  helperText={touched?.title && errors?.title}
                  onBlur={handleBlur}
                />
              )}

              {!isParent && (
                <>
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
                      setFieldValue("model", { title: "" });
                      setFieldValue("model_id", "");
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
                      setFieldValue("model", { title: "" });
                      setFieldValue("model_id", "");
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
                  <Autocomplete
                    fullWidth
                    size="small"
                    name="model"
                    id="model"
                    disabled={modelReduxState.loading}
                    value={values.model}
                    options={modelIndex}
                    getOptionLabel={(option) => option.title}
                    onChange={(event, newValue, reason) => {
                      if (reason === "clear") {
                        setFieldValue("model", { title: "" });
                        setFieldValue("model_id", "");
                      } else {
                        setFieldValue("model", newValue);
                        setFieldValue("model_id", newValue.id);
                      }
                    }}
                    renderInput={(params) => (
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          alignItems: "end",
                        }}
                      >
                        <CommonTexField
                          {...params}
                          placeholder={
                            modelReduxState.loading
                              ? "Loading..."
                              : "Select Model"
                          }
                          error={
                            touched.model_id && errors?.model_id !== undefined
                              ? true
                              : false
                          }
                          // helperText={error?.employee_id}
                          onBlur={handleBlur}
                          label="Model"
                          required
                        />
                        <CommonButton
                          style={{
                            width: 36,
                            minWidth: 36,
                            height: 36,
                            padding: 0,
                            marginBottom: 1,
                            paddingRight: 7,
                          }}
                          onClick={() => addModelsAction()}
                        >
                          +
                        </CommonButton>
                      </div>
                    )}
                  />
                  {errors.model_id && (
                    <div className={classes.error}>
                      {touched.model_id && errors?.model_id}
                    </div>
                  )}
                  {
                    !actionType === "add" && 
                    (
                      <CommonAutocomplete
                        value={editData?.parent}
                        label="Parent Assets"
                        name="parent"
                        fullWidth
                        style={{ marginTop: "10px" }}
                        options={assetsList}
                        onChange={(e, newValue, reason) => {
                          if (reason == "clear") {
                            setFieldValue("parent_id", "");
                            setFieldValue("parent", { title: "" });
                          } else {
                            setFieldValue("parent_id", newValue.id);
                            setFieldValue("parent", newValue);
                          }
                        }}
                        onBlur={handleBlur}
                        getOptionLabel={(option) => option.title}
                        inputPlaceholder="Select Parent Assets"
                        error={
                          touched.parent && errors?.parent !== undefined
                            ? true
                            : false
                        }
                        helperText={touched.parent_id && errors?.parent_id}
                      />
                    )
                  }

                  {/* <CommonDropDown
                    selectedValue={
                      values?.parent_id === null ? null : values?.parent_id
                    }
                    name="parent_id"
                    options={assetsList}
                    onChangeAction={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    label=" Parent Assets "
                    placeholder="Select Parent Assets"
                    error={
                      touched.parent_id && errors?.parent_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    totalListCount={assetsReduxState?.data?.count}
                  /> */}
                  {/* {errors.parent_id && (
                    <div className={classes.error}>
                      {touched.parent_id && errors?.parent_id}
                    </div>
                  )} */}

                  <CommonAutocomplete
                    value={values.location}
                    label="Location"
                    disableClearable
                    name="location"
                    fullWidth
                    style={{ marginTop: "10px" }}
                    options={location}
                    onChange={(e, newValue, reason) => {
                      setFieldValue("location", newValue);
                    }}
                    onBlur={handleBlur}
                    getOptionLabel={(option) => option.label}
                    inputPlaceholder="Select Location"
                  />

                  {/* <CommonDropDown
                    selectedValue={values.location}
                    options={location}
                    name="location"
                    label="location"
                    onChangeAction={(e) => handleChange(e)}
                    totalListCount={location.length}
                    onBlur={handleBlur}
                  /> */}

                  <CommonAutocomplete
                    value={values?.supplier}
                    label="Supplier Name"
                    name="supplier_id"
                    fullWidth
                    style={{ marginTop: "10px" }}
                    options={supplierIndex}
                    onChange={(e, newValue, reason) => {
                      if (reason == "clear") {
                        setFieldValue("supplier_id", "");
                        setFieldValue("supplier", { title: "" });
                      } else {
                        setFieldValue("supplier_id", newValue.id);
                        setFieldValue("supplier", newValue);
                      }
                    }}
                    getOptionLabel={(option) => option.title}
                    inputPlaceholder="Select Supplier"
                    error={
                      touched.supplier_id && errors?.supplier_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    helperText={touched.supplier_id && errors?.supplier_id}
                  />

                  {/* <CommonDropDown
                    selectedValue={
                      values?.supplier_id === null
                        ? "none"
                        : values?.supplier_id
                    }
                    name="supplier_id"
                    options={supplierIndex}
                    onChangeAction={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    label=" Supplier Name"
                    required
                    placeholder="Select Supplier"
                    error={
                      touched.supplier_id && errors?.supplier_id !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    totalListCount={supplierReduxState?.data?.count}
                  />
                  {errors.supplier_id && (
                    <div className={classes.error}>
                      {touched.supplier_id && errors?.supplier_id}
                    </div>
                  )} */}

                  <CommonTexField
                    name="serial_number"
                    label="Serial Number (provided by eHR)"
                    required
                    placeholder="Enter Serial Number"
                    value={
                      values?.serial_number
                    }
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.serial_number &&
                      errors?.serial_number !== undefined
                        ? true
                        : false
                    }
                    helperText={touched?.serial_number && errors?.serial_number}
                    onBlur={handleBlur}
                  />

                  <CommonTexField
                    name="purchase_date"
                    label="Purchase Date"
                    type="date"
                    required
                    placeholder="Enter Purchase Date"
                    value={values?.purchase_date}
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.purchase_date &&
                      errors?.purchase_date !== undefined
                        ? true
                        : false
                    }
                    helperText={touched?.purchase_date && errors?.purchase_date}
                    onBlur={handleBlur}
                  />
                  <CommonTexField
                    name="invoice_number"
                    label="Invoice Number"
                    placeholder="Enter Invoice Number"
                    value={values?.invoice_number}
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.invoice_number &&
                      errors?.invoice_number !== undefined
                        ? true
                        : false
                    }
                    helperText={
                      touched?.invoice_number && errors?.invoice_number
                    }
                    onBlur={handleBlur}
                  />
                  <CommonTexField
                    name="purchase_price"
                    label="Purchase Rate"
                    required
                    placeholder="Enter Purchase Rate"
                    value={values?.purchase_price}
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.purchase_price &&
                      errors?.purchase_price !== undefined
                        ? true
                        : false
                    }
                    helperText={
                      touched?.purchase_price && errors?.purchase_price
                    }
                    onBlur={handleBlur}
                  />
                  <Grid container spacing={2}>
                    <Grid item md={6}>
                      <CommonTexField
                        type="number"
                        name="sgst_per"
                        label="SGST (%)"
                        // required
                        placeholder="Enter SGST"
                        value={values?.sgst_per}
                        onChange={(e) => {
                          // handleInputChange(e);
                          handleChange(e);
                          setFieldValue("cgst_per", e.target.value);
                          const { taxAmoutCalc, totalAmoutCalc } = calculateTax(
                            {
                              ...values,
                              cgst_per: e.target.value,
                              sgst_per: e.target.value,
                            }
                          );
                          setFieldValue("tax", taxAmoutCalc);
                          setFieldValue("final_price", totalAmoutCalc);
                          setFieldValue("igst_per", "");
                        }}
                        error={
                          touched?.sgst_per && errors?.sgst_per !== undefined
                            ? true
                            : false
                        }
                        helperText={touched?.sgst_per && errors?.sgst_per}
                        onBlur={handleBlur}
                      />
                      <CommonTexField
                        type="number"
                        name="cgst_per"
                        label="CGST (%)"
                        // required
                        placeholder="Enter CGST"
                        value={
                          values?.cgst_per === null ? "" : values?.cgst_per
                        }
                        onChange={(e) => {
                          // handleInputChange(e);
                          handleChange(e);
                          setFieldValue("sgst_per", e.target.value);
                          const { taxAmoutCalc, totalAmoutCalc } = calculateTax(
                            {
                              ...values,
                              cgst_per: e.target.value,
                              sgst_per: e.target.value,
                            }
                          );
                          setFieldValue("tax", taxAmoutCalc);
                          setFieldValue("final_price", totalAmoutCalc);
                          setFieldValue("igst_per", "");
                        }}
                        error={
                          touched?.cgst_per && errors?.cgst_per !== undefined
                            ? true
                            : false
                        }
                        helperText={touched?.cgst_per && errors?.cgst_per}
                        onBlur={handleBlur}
                      />
                    </Grid>
                    <Grid item md={6}>
                      <CommonTexField
                        type="number"
                        name="igst_per"
                        label="IGST (%)"
                        // required
                        placeholder="Enter IGST"
                        value={
                          values?.igst_per === null ? "" : values?.igst_per
                        }
                        onChange={(e) => {
                          // handleInputChange(e);
                          handleChange(e);
                          const { taxAmoutCalc, totalAmoutCalc } = calculateTax(
                            {
                              ...values,
                              cgst_per: "",
                              sgst_per: "",
                              igst_per: e.target.value,
                            }
                          );
                          setFieldValue("tax", taxAmoutCalc);
                          setFieldValue("final_price", totalAmoutCalc);
                          setFieldValue("cgst_per", "");
                          setFieldValue("sgst_per", "");
                        }}
                        error={
                          touched?.igst_per && errors?.igst_per !== undefined
                            ? true
                            : false
                        }
                        helperText={touched?.igst_per && errors?.igst_per}
                        onBlur={handleBlur}
                      />
                    </Grid>
                  </Grid>

                  <CommonTexField
                    name="tax"
                    label="Tax Amount"
                    // required
                    placeholder="Enter Tax Amount"
                    value={values?.tax === null ? "" : values?.tax}
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.tax && errors?.tax !== undefined ? true : false
                    }
                    helperText={touched?.tax && errors?.tax}
                    onBlur={handleBlur}
                  />
                  <CommonTexField
                    name="final_price"
                    label="Final Price"
                    required
                    placeholder="Enter Final Price"
                    value={values?.final_price}
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.final_price && errors?.final_price !== undefined
                        ? true
                        : false
                    }
                    helperText={touched?.final_price && errors?.final_price}
                    onBlur={handleBlur}
                  />
                  <CommonTexField
                    name="warranty_date"
                    label="Warranty Date"
                    // required
                    type="date"
                    placeholder="Enter Warranty Date"
                    value={
                      values?.warranty_date === null
                        ? ""
                        : values?.warranty_date
                    }
                    onChange={(e) => {
                      // handleInputChange(e);
                      handleChange(e);
                    }}
                    error={
                      touched?.warranty_date &&
                      errors?.warranty_date !== undefined
                        ? true
                        : false
                    }
                    helperText={touched?.warranty_date && errors?.warranty_date}
                    onBlur={handleBlur}
                  />
                </>
              )}
{(!actionType === "add" || actionType === "edit") && (
              <CommonAutocomplete
                label="User Name"
                fullWidth
                style={{ marginTop: "10px" }}
                value={values.employee}
                name="employee"
                options={userAssetsList}
                onChange={(e, newValue, reason) => {
                  if (reason == "clear") {
                    setFieldValue("employee_id", "");
                    setFieldValue("employee", { label: "" });
                  } else {
                    setFieldValue("employee_id", newValue.id);
                    setFieldValue("employee", newValue);
                  }
                }}
                getOptionLabel={(option) => userAssetsList && option.label}
                inputPlaceholder="Select User"
                error={
                  touched.employee_id && errors?.employee_id !== undefined
                    ? true
                    : false
                }
                onBlur={handleBlur}
                helperText={touched.employee_id && errors?.employee_id}
              />
) }

              {/* <CommonDropDown
                selectedValue={values?.employee_id}
                name="employee_id"
                options={userAssetsList}
                onChangeAction={(e) => {
                  handleChange(e);
                }}
                label="User Name"
                placeholder="Select User"
                error={
                  touched.employee_id && errors?.employee_id !== undefined
                    ? true
                    : false
                }
                onBlur={handleBlur}
                totalListCount={assetsReduxState?.data?.count}
              />
              {errors.employee_id && (
                <div className={classes.error}>
                  {touched.employee_id && errors?.employee_id}
                </div>
              )} */}
              {!isParent && (
                <>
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
                    multiline
                    rows={5}
                    error={
                      touched?.notes && errors?.notes !== undefined
                        ? true
                        : false
                    }
                    helperText={touched?.notes && errors?.notes}
                    onBlur={handleBlur}
                  />

                  <CommonAutocomplete
                    value={values?.statusName}
                    label="Status"
                    name="statusName"
                    fullWidth
                    style={{ marginTop: "10px" }}
                    options={statusTypeList}
                    onChange={(e, newValue, reason) => {
                      if (reason == "clear") {
                        setFieldValue("status", "");
                        setFieldValue("statusName", { label: "" });
                      } else {
                        setFieldValue("statusName", newValue);
                        setFieldValue("status", newValue.id);
                      }
                    }}
                    getOptionLabel={(option) => option.label}
                    inputPlaceholder="Select Status"
                    error={
                      touched.status && errors?.status !== undefined
                        ? true
                        : false
                    }
                    required
                    onBlur={handleBlur}
                    helperText={touched.status && errors.status}
                  />

                  {/* <CommonDropDown
                    selectedValue={values?.status}
                    name="status"
                    options={statusTypeList}
                    onChangeAction={(e) => {
                      handleChange(e);
                      // handleInputChange(e);
                    }}
                    label="Status"
                    placeholder="Select Status"
                    required
                    error={
                      touched.status && errors?.status !== undefined
                        ? true
                        : false
                    }
                    onBlur={handleBlur}
                    totalListCount={4}
                  />
                  {errors.status && (
                    <div className={classes.error}>
                      {touched.status && errors.status}
                    </div>
                  )} */}

                  <Grid container spacing={2} style={{ marginTop: 4 }}>
                    <Grid item md={12}>
                      <Typography>Invoice Images:</Typography>
                    </Grid>
                    {values?.old_invoice_images?.map((src) => {
                      return (
                        <Grid item md={6} className={classes.imageItem}>
                          <IconButton
                            onClick={() => {
                              setFieldValue(
                                "old_invoice_images",
                                values.old_invoice_images.filter(
                                  (s) => s !== src
                                )
                              );
                            }}
                          >
                            <CloseIcon />
                          </IconButton>
                          <IconButton
                            onClick={() => window.open(src, "_blank")}
                          >
                            <ViewIcon />
                          </IconButton>
                          {src.includes(".pdf") ? (
                            <object
                              data={src}
                              type="application/pdf"
                              width="100%"
                              height="100%"
                            >
                              <p>
                                Alternative text - include a link{" "}
                                <a href="http://africau.edu/images/default/sample.pdf">
                                  to the PDF!
                                </a>
                              </p>
                            </object>
                          ) : (
                            <img src={src} />
                          )}
                        </Grid>
                      );
                    })}
                    {values.invoice_images.map((file) => {
                      return (
                        <Grid item md={6} className={classes.imageItem}>
                          <IconButton
                            onClick={() => {
                              setFieldValue(
                                "invoice_images",
                                values.invoice_images.filter(
                                  (f) => f.name !== file.name
                                )
                              );
                            }}
                          >
                            <CloseIcon />
                          </IconButton>
                          <IconButton
                            onClick={() =>
                              window.open(URL.createObjectURL(file), "_blank")
                            }
                          >
                            <ViewIcon />
                          </IconButton>
                          {file.name.includes(".pdf") ? (
                            <object
                              data={URL.createObjectURL(file)}
                              type="application/pdf"
                              width="100%"
                              height="100%"
                            >
                              <p>
                                Alternative text - include a link{" "}
                                <a href="http://africau.edu/images/default/sample.pdf">
                                  to the PDF!
                                </a>
                              </p>
                            </object>
                          ) : (
                            <img src={URL.createObjectURL(file)} />
                          )}
                        </Grid>
                      );
                    })}
                    <Grid item md={6} className={classes.imageAddItem}>
                      <label
                        htmlFor="invoice_images"
                        style={{ cursor: "pointer" }}
                      >
                        <input
                          type="file"
                          accept="image/* application/pdf"
                          id="invoice_images"
                          name="invoice_images"
                          onChange={(event) => {
                            setFieldValue("invoice_images", [
                              ...values.invoice_images,
                              ...Array.from(event.currentTarget.files),
                            ]);
                          }}
                          multiple
                          style={{ display: "none" }}
                        />
                        <div>
                          <AddIcon fontSize="large" color="primary" />
                        </div>
                      </label>
                    </Grid>
                  </Grid>
                  <Grid container spacing={2} style={{ marginTop: 4 }}>
                    <Grid item md={12}>
                      <Typography>Item Images:</Typography>
                    </Grid>
                    {values?.old_item_images?.map((src) => {
                      return (
                        <Grid item md={6} className={classes.imageItem}>
                          <IconButton
                            onClick={() => {
                              setFieldValue(
                                "old_item_images",
                                values.old_item_images.filter((s) => s !== src)
                              );
                            }}
                          >
                            <CloseIcon />
                          </IconButton>
                          <IconButton
                            onClick={() => window.open(src, "_blank")}
                          >
                            <ViewIcon />
                          </IconButton>
                          <img src={src} />
                        </Grid>
                      );
                    })}
                    {values.item_images.map((file) => {
                      return (
                        <Grid item md={6} className={classes.imageItem}>
                          <IconButton
                            onClick={() => {
                              setFieldValue(
                                "item_images",
                                values.item_images.filter(
                                  (f) => f.name !== file.name
                                )
                              );
                            }}
                          >
                            <CloseIcon />
                          </IconButton>
                          <IconButton
                            onClick={() =>
                              window.open(URL.createObjectURL(file), "_blank")
                            }
                          >
                            <ViewIcon />
                          </IconButton>
                          <img src={URL.createObjectURL(file)} />
                        </Grid>
                      );
                    })}
                    <Grid item md={6} className={classes.imageAddItem}>
                      <label
                        htmlFor="item_images"
                        style={{ cursor: "pointer" }}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          id="item_images"
                          name="item_images"
                          onChange={(event) => {
                            setFieldValue("item_images", [
                              ...values.item_images,
                              ...Array.from(event.currentTarget.files),
                            ]);
                          }}
                          multiple
                          style={{ display: "none" }}
                        />
                        <div>
                          <AddIcon fontSize="large" color="primary" />
                        </div>
                      </label>
                    </Grid>
                  </Grid>
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            loading={
              addAssetsReduxState.loading || updateAssetsReduxState.loading
            }
            variant="contained"
            type="submit"
          >
            {actionType === "add" || actionType === "clone" ? "Add" : "Update"}{" "}
          </CommonButton>
        </DialogActions>
        {editRecordData.popupStatus && (
          <ModelAddandEditPopup
            openStatus={editRecordData.popupStatus}
            handleCloseAction={handleModelCloseAction}
            actionType={editRecordData.actionType}
            editData={editRecordData.editRecord}
          />
        )}
      </form>
    </Dialog>
  );
}
