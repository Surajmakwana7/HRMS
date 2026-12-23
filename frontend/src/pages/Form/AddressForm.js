import * as React from "react";
import {
  Typography,
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid, Tooltip
} from "@mui/material";
import {
  AI_addAddress,
  AI_getAddressList,
  AI_updateAddress,
} from "APIs/address";
import { useParams } from "react-router-dom";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import HomeIcon from "@mui/icons-material/Home";
import CloseIcon from "@mui/icons-material/Close";
import { Divider, IconButton } from "@mui/material";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import { makeStyles } from "@mui/styles";
import PlaceIcon from "@mui/icons-material/Place";
import PermanentAddress from "./Permanent";



import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";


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
  addressTitleIcon: {
    display: "flex",
    gap: "10px",
  },
  addressTitle: {
    textAlign: "left",
  },
  adddressTitleCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  addressRadioTitle: {
    display: "flex",
  },
  formButton: {
    gap: "10px",
    display: "flex",
    justifyContent: "center",
    padding: "20px 0px",
  },
  formButtonDialog: {
    gap: "10px",
    display: "flex",
    justifyContent: "center",
    padding: "20px 0px",
    paddingTop: "0px",
  },
}));

const AddressForm = ({
  handleCloseAction = () => {},
  actionType = "add",
  editData = {},
  handleNext = () => {},
  handleBack = () => {},
}) => {
  let { employeeid } = useParams();
  const classes = useStyle();
  const [value, setValue] = React.useState(editData?.Address_type || "present");

  const handleChanges = (event) => {
    setValue(event.target.value);
  };


  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);


  const initialValues = {
    Address_type: value,
    address: "",
    city: "",
    country: "",
    district: "",
    employee_id: employeeid,
    google_map_link: "",
    pincode: "",
    state: "",
  };

  const getUserData = useInstance(AI_getUserData);
  const updateAddressData = useInstance(AI_updateAddress);
  const dataAddressData = useInstance(AI_addAddress);
  const getSingleAddress = useInstance(AI_getAddressList);
  const is_data = React.useRef(false);
  const [isSame, setIsSame] = React.useState(false);
  const [address, setAddress] = React.useState({});
  const type = getUserData?.data?.user?.is_access_to_employee;
  const isError = React.useRef(false)

  React.useEffect(() => {
    if (actionType === "edit") {
      setValues(editData);
    }
  }, [actionType, editData]);

  React.useEffect(() => {
    if (
      actionType === "first" &&
      !getSingleAddress.length &&
      getUserData?.data
    ) {
      AI_getAddressList.call({
        urlParams: {
          id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
        },
      });
    }
  }, [getUserData?.data]);

  React.useEffect(() => {
    if (actionType === "first") {
      var temp = getSingleAddress?.data?.rows[0];
      var temp1 = getSingleAddress?.data?.rows[1];
      if (temp && temp.Address_type === "present") {
        setValues(temp);
        is_data.current = true;
      }
      if (temp1 && temp1.Address_type === "present") {
        setValues(temp1);
        is_data.current = true;
      }
    }
  }, [actionType === "first", getSingleAddress?.data?.rows?.length]);

  // save or edit function
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (
        actionType === "edit" ||
        (actionType === "first" && is_data.current && !isError.current)
      ) {
        setShowConfirmDialog(true);
      }
      if (
        actionType === "add" ||
        (actionType === "first" && !is_data.current && !isError.current)
      ) {
        AI_addAddress.call({
          params: {
            employee_id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
            address: values.address,
            city: values.city,
            district: values.district,
            country: values.country,
            pincode: values.pincode,
            state: values.state,
            Address_type: value,
            google_map_link: values.google_map_link,
          },
        });
      }
    }
  };

  /**validation handle */
  const validateSchema = yup.object().shape({
    address: yup.string().trim().required("Address is required."),
    city: yup.string().trim().required("City is required."),
    district: yup.string().trim().required("District is required."),
    country: yup.string().trim().required("Country is required."),
    pincode: yup
      .string()
      .trim()
      .required("Pincode is required.")
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[1-9]{1}[0-9]{2}[0-9]{3}$/, "Enter valid pin code."),
    state: yup.string().trim().required("State is requried."),
    // google_map_link: yup.string().trim().required("Map link is requried."),
  });

  const handleAdd = (data) => {
    saveAction();
    setSubmitting(false);
  };

  /**use formik */
  const {
    values,
    handleSubmit,
    handleChange,
    errors,
    touched,
    handleBlur,
    setValues,
    isValidating,
    isValid,
    onSubmitCapture,
    isSubmitting,
    setSubmitting,
  } = useFormik({
    initialValues,
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });

  /**handle event  */
  useAIEventHandler(AI_addAddress, {
    onSuccess: (data) => {
      handleCloseAction();
      handleNext();
    },
  });

  useAIEventHandler(AI_updateAddress, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      handleNext();
    },
  });

  const capitalize = (str) => {
    const firstLetter = str.charAt(0).toUpperCase();
    const restOfLetters = str.slice(1).toLowerCase();

    return firstLetter + restOfLetters;
  };

  React.useEffect(() => {
    setAddress(values);
  }, [values]);



  const confirmEditAction = (status) => {
    if(status==true)
      AI_updateAddress.call({
        urlParams: {
          id: values.id,
        },
        params: {
          employee_id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
          Address_type: value,
          address: values.address,
          city: values.city,
          district: values.district,
          country: values.country,
          pincode: values.pincode,
          state: values.state,
          google_map_link: values.google_map_link,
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
      {actionType !== "first" && (
        <>
          <DialogTitle>
            <div className={classes.addressTitleIcon}>
              <HomeIcon />
              <Typography variant="h4" className={classes.addressTitle}>
                {actionType === "add" ? "Add" : "Edit"} Address
              </Typography>
            </div>
            <IconButton
              aria-label="close"
              onClick={() => handleCloseAction()}
              className={classes.adddressTitleCloseIcon}
              color="error"
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <Divider />
        </>
      )}
      <DialogContent>
        <FormLabel className={classes.addressRadioTitle}>
          {actionType === "first" ? "Present Address" : "Address type"}
        </FormLabel>
        <Grid className={actionType === "first" ? classes.basicDetails : ""}>
          {actionType !== "first" && (
            <RadioGroup
              row
              aria-labelledby="demo-controlled-radio-buttons-group"
              name="controlled-radio-buttons-group"
              value={value}
              onChange={handleChanges}
            >
              <FormControlLabel
                value="permanent"
                control={<Radio />}
                label="Permanent"
              />
              <FormControlLabel
                value="present"
                control={<Radio />}
                label="Present"
              />
            </RadioGroup>
          )}
          <CommonTexField
            name="address"
            required
            label="Address"
            placeholder="address"
            value={values?.address}
            onChange={handleChange}
            error={
              touched?.address && errors?.address !== undefined ? true : false
            }
            helperText={touched?.address && errors?.address}
            onBlur={handleBlur}
          />
          <CommonTexField
            name="city"
            required
            label="City"
            placeholder="city"
            value={values?.city}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: capitalize(e.target.value),
                },
              });
            }}
            error={touched?.city && errors?.city !== undefined ? true : false}
            helperText={touched?.city && errors?.city}
            onBlur={handleBlur}
          />
          <CommonTexField
            name="district"
            required
            label="District"
            placeholder="district"
            value={values?.district}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: capitalize(e.target.value),
                },
              });
            }}
            error={
              touched?.district && errors?.district !== undefined ? true : false
            }
            helperText={touched?.district && errors?.district}
            onBlur={handleBlur}
          />
          <CommonTexField
            name="state"
            required
            label="State"
            placeholder="state"
            value={values?.state}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: capitalize(e.target.value),
                },
              });
            }}
            error={touched?.state && errors?.state !== undefined ? true : false}
            helperText={touched?.state && errors?.state}
            onBlur={handleBlur}
          />
          <CommonTexField
            name="country"
            required
            label="Country"
            placeholder="country"
            value={values?.country}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: capitalize(e.target.value),
                },
              });
            }}
            error={
              touched?.country && errors?.country !== undefined ? true : false
            }
            helperText={touched?.country && errors?.country}
            onBlur={handleBlur}
          />
          <CommonTexField
            name="pincode"
            required
            label="Pincode"
            placeholder="pincode"
            value={values?.pincode}
            onChange={(e) => {
              handleChange(e);
            }}
            error={
              touched?.pincode && errors?.pincode !== undefined ? true : false
            }
            helperText={touched?.pincode && errors?.pincode}
            onBlur={handleBlur}
          />
          <div style={{ display: "flex" }}>
            <CommonTexField
              name="google_map_link"
              label="Map"
              placeholder="Map-link"
              value={values?.google_map_link}
              onChange={(e) => {
                handleChange(e);
              }}
              error={
                touched?.google_map_link &&
                errors?.google_map_link !== undefined
                  ? true
                  : false
              }
              helperText={touched?.google_map_link && errors?.google_map_link}
              onBlur={handleBlur}
            />
            {values?.address && values?.city && (
              <div style={{ marginTop: "39px" }}>
                <Tooltip title="Find your place in google">
                  <IconButton
                    onClick={() =>
                      window.open(
                        `https://www.google.com/maps/place/${values?.address}+${values?.city}`,
                        "_blank"
                      )
                    }
                  >
                    <PlaceIcon />
                  </IconButton>
                </Tooltip>
              </div>
            )}
          </div>
        </Grid>
        {actionType === "first" && (
          <PermanentAddress
            employee_id={getUserData?.data?.user?.employee_id}
            setIsSame={setIsSame}
            isSame={isSame}
            value={address}
            handleSubmitAddress={handleAdd}
            isSubmit={isSubmitting}
            actionType={actionType}
            isError={isError}
          />
        )}
      </DialogContent>
      <DialogActions>
        {actionType === "first" ? (
          <Grid className={classes.formButton}>
            <CommonButton variant="outlined" onClick={handleBack}>
              Back
            </CommonButton>

            <CommonButton
              loading={updateAddressData.loading || dataAddressData.loading}
              type="submit"
            >
              Next
            </CommonButton>
          </Grid>
        ) : (
          <Grid className={classes.formButtonDialog}>
            <Button variant="outlined" onClick={() => handleCloseAction()}>
              Cancel
            </Button>
            <CommonButton
              loading={updateAddressData.loading || dataAddressData.loading}
              variant="contained"
              type="submit"
            >
              {actionType === "add" ? "Add" : "Update"}{" "}
            </CommonButton>
          </Grid>
        )}

       {/* ConfirmEditDailog */}
        <ConfirmEditDialog
        openStatus={showConfirmDialog}
        confirmAction={confirmEditAction}
        confirmText={`Are you sure you want to Update the Address ?`}
      />

      </DialogActions>
    </form>
  );
};

export default AddressForm;
