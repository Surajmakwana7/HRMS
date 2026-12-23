import * as React from "react";
import {
  AI_addBankDetails,
  AI_getBankDetailsList,
  AI_updateBankDetails,
} from "APIs/bankDetails";
import { useLayoutEffect } from "react";
import { useParams } from "react-router-dom";
import { AI_getUserData } from "APIs/user";
import { makeStyles } from "@mui/styles";
import { Divider, Grid, Typography } from "@mui/material";
import * as yup from "yup";
import { useFormik } from "formik";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import { useInstance } from "easy-redux-http-call";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import Loader from "components/Loader";
import { useStorePageName } from "utils/CustomHook";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";



import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";



const useStyle = makeStyles((theme) => ({
  mainContainer: {
    display: "grid",
    background: "rgb(var(--color-surface))",
    padding: "10px",
    borderRadius: "10px",
    margin: "auto",
    width: "40%",
    [theme.breakpoints.down("md")]: {
      minWidth: 285,
    },
  },
  innerGrid: {
    width: "100%",
    justifyContent: "center",
  },
  actionButton: {
    margin: "auto",
    display: "flex",
    marginTop: 40,
    gap: 20,
    justifyContent: "center",
  },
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
  actionButtonFrist: {
    display: "flex",
    justifyContent: "end",
  },
  bankDetailsTitle: {
    display: "flex",
    gap: "20px",
    margin: 30,
    justifyContent: "center",
  },
  formButton: {
    gap: "10px",
    display: "flex",
    justifyContent: "center",
    padding: "20px 0px",
  },
}));

// /**validation handle */
const validateSchema = yup.object().shape({
  account_no: yup
    .string()
    .trim()
    .required("Account number is required.")
    .matches(/^[0-9]+$/, "Enter only number.")
    .matches(/^[0-9]{9,18}$/, "Enter valid account number."),
  beneficiary_name: yup
    .string()
    .trim()
    .required("Beneficiary name is required."),
  ifsc_code: yup
    .string()
    .trim()
    .required("IFSC code is required.")
    .matches(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Enter valid IFSC number."),
  bank_name: yup.string().trim().required("Bank name is required."),
});

export default function BankDetails({
  actionType = "",
  handleNext = () => {},
  handleBack = () => {},
}) {
  const { employeeid } = useParams();
  const classes = useStyle();

  const getUserData = useInstance(AI_getUserData);

  /** BankDetails data from api*/
  const bankDetailsReduxState = useInstance(AI_getBankDetailsList);

  // for save page name on redux
  useStorePageName({ data: "Bank Details" });

  // // get data from api
  useLayoutEffect(() => {
    if (!employeeid && !getUserData?.data?.user?.employee_id) return;
    AI_getBankDetailsList.call({
      urlParams: {
        id: employeeid ? employeeid : getUserData?.data?.user?.employee_id,
      },
    });
  }, [getUserData, employeeid]);

  let init = {
    account_no: "",
    beneficiary_name: "",
    ifsc_code: "",
    bank_name: "",
  };

  const [bankDetails, setBankDetails] = React.useState(init);


  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);


  // user data from api
  const updateBankDetailsData = useInstance(AI_updateBankDetails);
  const addBankDetailsData = useInstance(AI_addBankDetails);
  const type = getUserData?.data?.user?.is_access_to_employee;
  React.useEffect(() => {
    if (bankDetailsReduxState?.data?.length > 0) {
      setBankDetails(bankDetailsReduxState.data[0]);
    } else {
      setBankDetails(init);
    }
  }, [bankDetailsReduxState?.data]);

  // /**  api update and add*/
  const saveAction = (values) => {
    if (bankDetailsReduxState?.data.length > 0) {
      setShowConfirmDialog(true);
    } else {
      AI_addBankDetails.call({
        params: {
          employee_id: !employeeid ? getUserData?.data?.user?.employee_id : employeeid,
          ...values,
        },
      });
    }
  };

  /**use formik */
  const {
    handleSubmit,
    handleChange,
    errors,
    touched,
    setErrors,
    values,
    handleBlur,
  } = useFormik({
    enableReinitialize: true,
    initialValues: bankDetails,
    validationSchema: validateSchema,
    onSubmit: saveAction,
  });
  // /**event handle */
  useAIEventHandler(AI_addBankDetails, {
    onSuccess: (data) => {
      setBankDetails(init);
      handleNext();
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateBankDetails, {
    onSuccess: (data) => {
      if (data.data.bankdetail) {
        setBankDetails(data.data.bankdetail);
        handleNext();
      }
    },
    onError: (error) => {
      setErrors(error);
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

  const UpperCaeLatter = (str) => {
    const upperCase = str.toUpperCase();

    return upperCase;
  };

  const confirmEditAction = (status) => {
    if(status==true)
      AI_updateBankDetails.call({
        urlParams: {
          id: bankDetailsReduxState?.data[0].id,
        },
        params: {
          employee_id: employeeid,
          ...values,
        },
      });
    setShowConfirmDialog(false);
  };



  return (
    <Grid className={actionType !== "first" ? classes.mainContainer : ""}>
      {actionType !== "first" && (
        <>
          <div className={classes.bankDetailsTitle}>
            <AccountBalanceIcon />
            <Typography variant="h4">Bank Detail</Typography>
          </div>
          <Divider />{" "}
        </>
      )}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <Grid className={actionType === "first" ? classes.basicDetails : ""}>
          <CommonTexField
            disabled={
              window.location.pathname === "/bank-details" ? true : false
            }
            name="account_no"
            required
            label="Account No"
            placeholder="Enter Account Number"
            value={values?.account_no}
            onChange={handleChange}
            max={18}
            error={
              touched?.account_no && errors?.account_no !== undefined
                ? true
                : false
            }
            helperText={touched?.account_no && errors?.account_no}
            onBlur={handleBlur}
          />
          <CommonTexField
            disabled={
              window.location.pathname === "/bank-details" ? true : false
            }
            name="beneficiary_name"
            required
            label="Beneficiary Name"
            placeholder="Enter Beneficiary Name"
            value={values?.beneficiary_name}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: capitalize(e.target.value),
                },
              });
            }}
            error={
              touched?.beneficiary_name &&
              errors?.beneficiary_name !== undefined
                ? true
                : false
            }
            helperText={touched?.beneficiary_name && errors?.beneficiary_name}
            onBlur={handleBlur}
          />
          <CommonTexField
            disabled={
              window.location.pathname === "/bank-details" ? true : false
            }
            name="ifsc_code"
            required
            label="IFSC Code"
            placeholder="Enter IFSC Code"
            value={values?.ifsc_code}
            onChange={(e) => {
              handleChange({
                target: {
                  name: e.target.name,
                  value: UpperCaeLatter(e.target.value),
                },
              });
            }}
            error={
              touched?.ifsc_code && errors?.ifsc_code !== undefined
                ? true
                : false
            }
            helperText={touched?.ifsc_code && errors?.ifsc_code}
            onBlur={handleBlur}
          />
          <CommonTexField
            disabled={
              window.location.pathname === "/bank-details" ? true : false
            }
            name="bank_name"
            required
            label="Bank Name"
            placeholder="Enter Bank Name"
            value={values?.bank_name}
            onChange={handleChange}
            error={
              touched?.bank_name && errors?.bank_name !== undefined
                ? true
                : false
            }
            helperText={touched?.bank_name && errors?.bank_name}
            onBlur={handleBlur}
          />
        </Grid>
        {actionType === "first" ? (
          <Grid className={classes.formButton}>
            <CommonButton variant="outlined" onClick={handleBack}>
              Back
            </CommonButton>

            <CommonButton
              loading={
                updateBankDetailsData.loading || addBankDetailsData.loading
              }
              type="submit"
            >
              Next
            </CommonButton>
          </Grid>
        ) : (
          <Grid className={classes.actionButton}>
            {window.location.pathname !== "/bank-details" ? (
              <CommonButton
                loading={
                  updateBankDetailsData.loading || addBankDetailsData.loading
                }
                variant="contained"
                type="submit"
              >
                Submit
              </CommonButton>
            ) : (
              <></>
            )}
          </Grid>
        )}
          {/* ConfirmEditDailog */}
          <ConfirmEditDialog
            openStatus={showConfirmDialog}
            confirmAction={confirmEditAction}
            confirmText={`Are you sure you want to Update the Bank Details ?`}
          />

      </form>
      {bankDetailsReduxState?.loading && <Loader />}
    </Grid>
  );
}
