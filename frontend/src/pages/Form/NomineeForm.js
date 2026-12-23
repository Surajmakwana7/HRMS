import * as React from "react";
import {
  Typography,
  Button,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { useParams } from "react-router-dom";
import {
  AI_addNominee,
  AI_getNomineeList,
  AI_updateNominee,
} from "APIs/nominee";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { Grid } from "@mui/material/index";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import EscalatorWarningIcon from "@mui/icons-material/EscalatorWarning";
import CloseIcon from "@mui/icons-material/Close";
import { Divider, IconButton } from "@mui/material";
import CommonButton from "components/common-component/Button";
import CommonDropDown from "components/common-component/dropdown";
import CommonTexField from "components/common-component/textField";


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
  nomineeTitleIcon: {
    display: "flex",
    gap: "10px",
  },
  nomineeTitle: {
    textAlign: "left",
  },
  nomineeTitleCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  maritalStatus: {
    marginTop: "3px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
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
    paddingTop:"0px",
  },
}));

const NomineeForm = ({
  handleCloseAction = () => {},
  actionType = "add",
  editData = {},
  handleNext = () => {},
  handleBack = () => {},
  handleOpenDialog = () => {},
}) => {
  let { employeeid } = useParams();
  const classes = useStyle();
  const initialValues = {
    name: "",
    relation: "",
    present_address: "",
    marital_status: "",
    mobile_number: "",
    employee_id: employeeid,
    aadhar_card_number: "",
  };
  const is_data = React.useRef(false);


  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);



  /**marital dropdown list */
  const maritalList = [
    {
      id: "single",
      label: "Single",
    },
    {
      id: "married",
      label: "Married",
    },
    {
      id: "divorced",
      label: "Divorced",
    },
    {
      id: "widowed",
      label: "Widowed",
    },
  ];

  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const updateNomineeData = useInstance(AI_updateNominee);
  const addNomineeData = useInstance(AI_addNominee);
  const getSingleNominee = useInstance(AI_getNomineeList);
  const type = getUserData?.data?.user?.is_access_to_employee;

  React.useEffect(() => {
    if (actionType === "edit") {
      setValues(editData);
    }
  }, [actionType, editData]);

  React.useEffect(() => {
    if (actionType === "first" && !getSingleNominee.length) {
      AI_getNomineeList.call({
        urlParams: {
          id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
        },
      });
    }
  }, []);

  React.useEffect(() => {
    if (actionType === "first") {
      var temp = getSingleNominee?.data?.rows[0];
      if (temp) {
        setValues(temp);
        is_data.current = true;
      }
    }
  }, [actionType === "first", getSingleNominee?.data?.rows?.length]);

  //  save or update function
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (
        actionType === "edit" ||
        (actionType === "first" && is_data.current)
      ) {
        setShowConfirmDialog(true);
      }
      if (
        actionType === "add" ||
        (actionType === "first" && !is_data.current)
      ) {
        AI_addNominee.call({
          params: {
            name: values.name,
            relation: values.relation,
            present_address: values.present_address,
            marital_status: values.marital_status,
            mobile_number: values.mobile_number,
            employee_id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
            aadhar_card_number: values.aadhar_card_number,
          },
        });
      }
    }
  };
  /**validation handle */
  const validateSchema = yup.object().shape({
    name: yup.string().trim().required("Name is required."),
    relation: yup.string().trim().required("Relation is required."),
    marital_status: yup.string().test("check-not-select","Marital status is required.",(value) => {
      if(!value) return false
      if(value !== "none") return true
    } ).required("marital Status is required."),
    mobile_number: yup
      .string()
      .trim()
      .required("Mobile number is required.")
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[6-9]\d{9}$/, {
        message: "Enter valid mobile number.",
      }),
    aadhar_card_number: yup
      .string()
      .trim()
      .required("Aadhar number is required.")
      .matches(/^[0-9]+$/, "Enter only number.")
      .matches(/^[2-9][0-9]\d{10}$/, {
        message: "Enter valid aadhar number.",
      }),
    present_address: yup
      .string()
      .trim()
      .required("Present address is required."),
  });
  const handleAdd = () => {
    saveAction();
  };
  /**useFormik */
  const {
    handleSubmit,
    values,
    setValues,
    handleChange,
    errors,
    touched,
    handleBlur,
  } = useFormik({
    initialValues,
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });
  /**handle Event */
  useAIEventHandler(AI_addNominee, {
    onSuccess: (data) => {
      handleCloseAction();
      handleOpenDialog();
    },
  });
  useAIEventHandler(AI_updateNominee, {
    onSuccess: (data) => {
      handleCloseAction();
      handleOpenDialog();
    },
  });

  const capitalize = (str) => {
    return str
      .split(" ")
      .map((word) => {
        const firstLetter = word.charAt(0).toUpperCase();
        const restOfLetters = word.slice(1).toLowerCase();
        return firstLetter + restOfLetters;
      })
      .join(" ");
  };

  const Fristcapitalize = (str) => {
    const firstLetter = str.charAt(0).toUpperCase();
    const restOfLetters = str.slice(1).toLowerCase();

    return firstLetter + restOfLetters;
  };


  const confirmEditAction = (status) => {
    if(status==true)
    AI_updateNominee.call({
      urlParams: {
        id: values.id,
      },
      params: {
        name: values.name,
        relation: values.relation,
        present_address: values.present_address,
        marital_status: values.marital_status,
        mobile_number: values.mobile_number,
        employee_id: employeeid,
        aadhar_card_number: values.aadhar_card_number,
      },
    });
    setShowConfirmDialog(false);
  };



  return (
    <>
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
              <div className={classes.nomineeTitleIcon}>
                <EscalatorWarningIcon />
                <Typography variant="h4" className={classes.nomineeTitle}>
                  {actionType === "add" ? "Add" : "Edit"} Nominee
                </Typography>
              </div>
              <IconButton
                aria-label="close"
                onClick={() => handleCloseAction()}
                className={classes.nomineeTitleCloseIcon}
                color="error"
              >
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <Divider />
          </>
        )}
        <DialogContent>
          <Grid className={actionType === "first" ? classes.basicDetails:""}>
            <CommonTexField
              name="name"
              required
              label="Name"
              placeholder="Name"
              value={values?.name}
              onChange={(e) => {
                handleChange({
                  target: {
                    name: e.target.name,
                    value: capitalize(e.target.value),
                  },
                });
              }}
              error={touched?.name && errors?.name!==undefined?true:false}
              helperText={touched?.name && errors?.name}
              onBlur={handleBlur}
            />
            <CommonTexField
              name="relation"
              required
              label="Relation"
              placeholder="Relation"
              value={values?.relation}
              onChange={(e) => {
                handleChange({
                  target: {
                    name: e.target.name,
                    value: capitalize(e.target.value),
                  },
                });
              }}
              error={touched?.relation && errors?.relation!==undefined?true:false}
              helperText={touched?.relation && errors?.relation}
              onBlur={handleBlur}
            />
            <CommonTexField
              name="present_address"
              required
              label="Present address"
              placeholder="Present address"
              value={values?.present_address}
              onChange={(e) => {
                handleChange({
                  target: {
                    name: e.target.name,
                    value: Fristcapitalize(e.target.value),
                  },
                });
              }}
              error={touched?.present_address && errors?.present_address!==undefined?true:false}
              helperText={touched?.present_address && errors?.present_address}
              onBlur={handleBlur}
            />
            <Grid>
              <CommonDropDown
                defaultValue="Select an marital status"
                selectedValue={values?.marital_status}
                name="marital_status"
                options={maritalList}
                onChangeAction={(e) => {
                  handleChange(e);
                }}
                label=" Marital status"
                placeholder="Select marital status"
                required
                error={touched?.marital_status && errors?.marital_status!==undefined?true:false}
                onBlur={handleBlur}
              />
              {errors.marital_status && touched.marital_status && (
                <div className={classes.maritalStatus}>
                  {errors.marital_status}
                </div>
              )}
            </Grid>
            <CommonTexField
              name="mobile_number"
              required
              label="Mobile number"
              placeholder="Mobile number"
              value={values?.mobile_number}
              onChange={(e) => {
                handleChange(e);
              }}
              error={touched?.mobile_number && errors?.mobile_number!==undefined?true:false}
              helperText={touched?.mobile_number && errors?.mobile_number}
              onBlur={handleBlur}
            />
            <CommonTexField
              name="aadhar_card_number"
              required
              label="Aadhar card number"
              placeholder="Aadhar card number"
              value={values.aadhar_card_number}
              onChange={(e) => {
                handleChange(e);
              }}
              error={touched?.aadhar_card_number && errors?.aadhar_card_number!==undefined?true:false}
              helperText={
                touched?.aadhar_card_number && errors?.aadhar_card_number
              }
              onBlur={handleBlur}
            />
          </Grid>
        </DialogContent>
        <DialogActions>
          {actionType === "first" ? (
            <Grid className={classes.formButton}>
              <CommonButton variant="outlined" onClick={handleBack}>
                Back
              </CommonButton>

              <CommonButton
                loading={updateNomineeData.loading || addNomineeData.loading}
                type="submit"
              >
                Submit
              </CommonButton>
            </Grid>
          ) : (
            <Grid className={classes.formButtonDialog}>
              <Button variant="outlined" onClick={() => handleCloseAction()}>
                Cancel
              </Button>
              <CommonButton
                loading={updateNomineeData.loading || addNomineeData.loading}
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
          confirmText={`Are you sure you want to Update the Nominee Details ?`}
        />

        </DialogActions>
      </form>
    </>
  );
};

export default NomineeForm;
