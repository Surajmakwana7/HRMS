import * as React from "react";
import FormLabel from "@mui/material/FormLabel";
import * as yup from "yup";
import { useFormik } from "formik";
import { IconButton } from "@mui/material";
import CommonTexField from "components/common-component/textField";
import { makeStyles } from "@mui/styles";
import { Button, Checkbox, Grid, Tooltip } from "@mui/material";
import PlaceIcon from "@mui/icons-material/Place";
import CommonButton from "components/common-component/Button";
import {
  AI_addAddress,
  AI_getAddressList,
  AI_updateAddress,
} from "APIs/address";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";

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
    marginTop: "20px",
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
const PermanentAddress = ({
  employee_id,
  value,
  isSame,
  setIsSame,
  handleSubmitAddress = () => {},
  isSubmit,
  actionType = "add",
  isError,
}) => {
  const classes = useStyle();
  const initialValues1 = {
    Address_type: "permanent",
    address: "",
    city: "",
    country: "",
    district: "",
    employee_id: null,
    google_map_link: "",
    pincode: "",
    state: "",
  };
  const getSingleAddress = useInstance(AI_getAddressList);
  const getUserData = useInstance(AI_getUserData);
  const is_data = React.useRef(false);
  const validateSchema1 = yup.object().shape({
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

  React.useEffect(() => {
    if (actionType === "first") {
      var temp = getSingleAddress?.data?.rows[0];
      var temp1 = getSingleAddress?.data?.rows[1];
      if (temp && temp.Address_type === "permanent") {
        setValues(temp);
        is_data.current = true;
      }
      if (temp1 && temp1.Address_type === "permanent") {
        setValues(temp1);
        is_data.current = true;
      }
    }
  }, [actionType === "first", getSingleAddress?.data?.rows?.length]);
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (is_data.current) {
        AI_updateAddress.call({
          urlParams: {
            id: values.id,
          },
          params: {
            employee_id: getUserData?.data?.user?.employee_id,
            Address_type: "permanent",
            address: values.address,
            city: values.city,
            district: values.district,
            country: values.country,
            pincode: values.pincode,
            state: values.state,
            google_map_link: values.google_map_link,
          },
        });
      }
      if (!is_data.current) {
        AI_addAddress.call({
          params: {
            Address_type: "permanent",
            employee_id: getUserData?.data?.user?.employee_id,
            address: values.address,
            city: values.city,
            district: values.district,
            country: values.country,
            pincode: values.pincode,
            state: values.state,
            google_map_link: values.google_map_link,
          },
        });
      }
    }
  };

  React.useEffect(() => {
    if (isSubmit) {
      if (Object.keys(errors).length > 0) {
        isError.current = true;
      }
      saveAction();
    }
  }, [isSubmit]);

  const {
    values,
    handleSubmit,
    handleChange,
    errors,
    touched,
    handleBlur,
    setValues,
  } = useFormik({
    initialValues: initialValues1,
    validationSchema: validateSchema1,
    onSubmit: saveAction,
  });

  const capitalize = (str) => {
    const firstLetter = str.charAt(0).toUpperCase();
    const restOfLetters = str.slice(1).toLowerCase();

    return firstLetter + restOfLetters;
  };

  React.useEffect(() => {
    if (isSame) {
      if (getSingleAddress?.data?.rows?.length > 0) {
        var temp = getSingleAddress?.data?.rows[0];
        var temp1 = getSingleAddress?.data?.rows[1];
        if (temp && temp.Address_type === "permanent") {
          setValues({
            id: temp.id,
            Address_type: "permanent",
            address: value.address,
            city: value.city,
            country: value.country,
            district: value.district,
            google_map_link: value.google_map_link,
            pincode: value.pincode,
            state: value.state,
          });
          is_data.current = true;
        }
        if (temp1 && temp1.Address_type === "permanent") {
          setValues({
            id: temp1.id,
            Address_type: "permanent",
            address: value.address,
            city: value.city,
            country: value.country,
            district: value.district,
            google_map_link: value.google_map_link,
            pincode: value.pincode,
            state: value.state,
          });
          is_data.current = true;
        }
        if (
          (temp?.Address_type === "present" ||
            temp1?.Address_type === "present") &&
          getSingleAddress?.data?.rows?.length === 1
        ) {
          setValues({
            Address_type: "permanent",
            address: value.address,
            city: value.city,
            country: value.country,
            district: value.district,
            google_map_link: value.google_map_link,
            pincode: value.pincode,
            state: value.state,
          });
          is_data.current = false;
        }
      } else {
        setValues({
          Address_type: "permanent",
          address: value.address,
          city: value.city,
          country: value.country,
          district: value.district,
          google_map_link: value.google_map_link,
          pincode: value.pincode,
          state: value.state,
        });
      }
    }

    if (!isSame && getSingleAddress?.data?.rows?.length > 0) {
      var temp = getSingleAddress?.data?.rows[0];
      var temp1 = getSingleAddress?.data?.rows[1];
      if (
        getSingleAddress?.data?.rows?.length === 1 &&
        (temp?.Address_type === "present" || temp1?.Address_type === "present")
      ) {
        setValues(initialValues1);
      }
      if (temp && temp.Address_type === "permanent") {
        setValues(temp);
        is_data.current = true;
      }
      if (temp1 && temp1.Address_type === "permanent") {
        setValues(temp1);
        is_data.current = true;
      }
    }

    if (!isSame && !getSingleAddress?.data?.rows?.length) {
      setValues(initialValues1);
    }
  }, [isSame]);

  return (
    <div>
      <FormLabel className={classes.addressRadioTitle}>
        Permanent Address
        <div style={{ display: "flex" }}>
          <Checkbox
            checked={isSame}
            onChange={(event) => setIsSame(event.target.checked)}
            sx={{ marginTop: "-10px", marginLeft: "50px" }}
          />
          Same as present address
        </div>
      </FormLabel>
      <Grid className={classes.basicDetails}>
        <CommonTexField
          name="address"
          required
          label="Address"
          placeholder="address"
          value={values?.address}
          onChange={handleChange}
          error={
            (touched?.address && errors?.address !== undefined) ||
            (isError.current && errors?.address)
              ? true
              : false
          }
          helperText={
            (touched?.address && errors?.address) || isError.current
              ? errors?.address
              : null
          }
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
          error={
            (touched?.city && errors?.city !== undefined) ||
            (isError.current && errors?.city)
              ? true
              : false
          }
          helperText={
            (touched?.city && errors?.city) || isError.current
              ? errors?.city
              : null
          }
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
            (touched?.district && errors?.district !== undefined) ||
            (isError.current && errors?.district)
              ? true
              : false
          }
          helperText={
            (touched?.district && errors?.district) || isError.current
              ? errors?.district
              : null
          }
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
          error={
            (touched?.state && errors?.state !== undefined) ||
            (isError.current && errors?.state)
              ? true
              : false
          }
          helperText={
            (touched?.state && errors?.state) || isError.current
              ? errors?.state
              : null
          }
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
            (touched?.country && errors?.country !== undefined) ||
            (isError.current && errors?.country)
              ? true
              : false
          }
          helperText={
            (touched?.country && errors?.country) || isError.current
              ? errors?.country
              : null
          }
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
            (touched?.pincode && errors?.pincode !== undefined) ||
            (isError.current && errors?.pincode)
              ? true
              : false
          }
          helperText={
            (touched?.pincode && errors?.pincode) || isError.current
              ? errors?.pincode
              : null
          }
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
              (touched?.google_map_link &&
                errors?.google_map_link !== undefined) ||
              (isError.current && errors?.google_map_link)
                ? true
                : false
            }
            helperText={
              (touched?.google_map_link && errors?.google_map_link) ||
              isError.current
                ? errors?.google_map_link
                : null
            }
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
    </div>
  );
};

export default PermanentAddress;
