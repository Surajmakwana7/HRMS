import { clearSession } from "utils/clearSession";
import React, { useEffect, useState } from "react";
import {
  Box,
  Grid,
  Step,
  StepLabel,
  Stepper,
  IconButton,
  Typography,
} from "@mui/material";
import MiniLogo from "components/Logo/MiniLogo";
import Document from "pages/Emplyoee/Document/Document";
import BankDetails from "pages/Emplyoee/Bankdetails/Bankdetails";
import PersonalDetailsForm from "./PersonalDetailsForm";
import AddressForm from "./AddressForm";
import NomineeForm from "./NomineeForm";
import { AI_getUserData, AI_submit_form } from "APIs/user";
import ConfirmSubmitForm from "./ConfirmSubmitForm";
import { useInstance } from "easy-redux-http-call";
import { useAIEventHandler } from "easy-redux-http-call";
import { LogoutOutlined } from "@ant-design/icons";
import CommonToolTip from "components/common-component/Tooltip";
import { makeStyles } from "@mui/styles";
import { useNavigate, useLocation } from "react-router-dom";

const useStyle = makeStyles({
  formMainContainer: {
    overflowY: 'auto',
    height: '100vh',
    width: "100%",
    backgroundColor: "rgb(var(--color-surface))",
  },
  formLogoSection: {
    display: "flex",
    justifyContent: "center",
    marginBottom: "40px",
  },
  formLogoutSection: {
    display: "flex",
    position: "relative",
    top: 25,
    right: 8,
    gap: 10,
  },
  formElement: {
    maxWidth: "90%",
    padding: "20px 0px",
    margin: "auto",
    minHeight: "65vh",
  },
  formButton: {
    gap: "10px",
    display: "flex",
    justifyContent: "center",
    padding: "20px 0px",
  },
  hrLogo: {
    display:"flex",
    justifyContent:"space-between",
  },
  hrLogout: {
    marginTop: "10px",
  },
});
const Form = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = React.useState("Personal-Details");
  const [openConfirmDialog, setOpenConfirmDialog] = useState(false);
  const getUserData = useInstance(AI_getUserData);
  const formFillData = useInstance(AI_submit_form);
  let id = getUserData?.data?.user?.id;
  const classes = useStyle();
  const location = useLocation();

  // Extract the query parameters from the location object
  const queryParams = new URLSearchParams(location.search);
  const dataParam = queryParams.get("page");

  // const history = useHistory()
  const handleNext = () => {
    const currentIndex = steps.findIndex((step) => step.id === activeStep);
    const nextIndex = currentIndex + 1;
    setActiveStep(steps[nextIndex].id);
    navigate(`?page=${steps[nextIndex].id}`);
  };

  useEffect(() => {
    if (dataParam && steps.findIndex((step) => step?.id === dataParam) > 0) {
      const currentIndex = steps.findIndex((step) => step.id === dataParam);
      setActiveStep(steps[currentIndex].id);
      navigate(`?page=${steps[currentIndex].id}`);
    } else {
      setActiveStep("Personal-Details");
      navigate(`?page=Personal-Details`)
    }
  }, []);

  const handleBack = () => {
    const currentIndex = steps.findIndex((step) => step.id === activeStep);
    const prevIndex = currentIndex - 1;
    setActiveStep(steps[prevIndex].id);
    navigate(`?page=${steps[prevIndex].id}`);
  };

  const handleClose = () => {
    setOpenConfirmDialog(false);
    AI_getUserData.call();
  };

  const handleOpenDialog = () => {
    setOpenConfirmDialog(true);
  };

  const handeleSubmit = () => {
    AI_submit_form.call({
      params: {
        id: id,
      },
    });
  };

  const handleLogout = () => {
    clearSession();
    window.location.reload();
  };

  useAIEventHandler(AI_submit_form, {
    onError: () => {
      handleClose();
      setActiveStep(formFillData?.error?.notFilledData[0]);
    },
    onSuccess: () => {
      navigate("/");
      handleClose();
    },
  });
  const steps = [
    {
      label: "Personal Details",
      element: (
        <PersonalDetailsForm handleNext={handleNext} handleBack={handleBack} />
      ),
      id: "Personal-Details",
    },
    {
      label: "Document",
      element: (
        <Document
          actionType="first"
          handleNext={handleNext}
          handleBack={handleBack}
        />
      ),
      id: "Document",
    },
    {
      label: "Bank Details",
      element: (
        <BankDetails
          actionType="first"
          handleNext={handleNext}
          handleBack={handleBack}
        />
      ),
      id: "BankDetails",
    },
    {
      label: "Address",
      element: (
        <AddressForm
          actionType="first"
          handleNext={handleNext}
          handleBack={handleBack}
        />
      ),
      id: "Address",
    },
    {
      label: "Nominee",
      element: (
        <NomineeForm
          actionType="first"
          handleNext={handleNext}
          handleBack={handleBack}
          handleOpenDialog={handleOpenDialog}
        />
      ),
      id: "Nominee",
    },
  ];
  return (
    <Box className={classes.formMainContainer}>
      <Grid className={classes.hrLogo}>
        <Grid className={classes.formLogoSection}>
          <MiniLogo />
        </Grid>
        <Grid className={classes.formLogoutSection}>
          <Typography className={classes.hrLogout} variant="h5">
            Logout
          </Typography>
          <CommonToolTip title="Logout">
            <IconButton size="large" onClick={handleLogout}>
              <LogoutOutlined />
            </IconButton>
          </CommonToolTip>
        </Grid>
      </Grid>
      <Grid>
        <Stepper
          activeStep={steps.findIndex((step) => step.id === activeStep)}
          alternativeLabel
        >
          {steps.map((label) => (
            <Step key={label.id}>
              <StepLabel>{label.label}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Grid>
      <Grid>
        <Grid className={classes.formElement}>
          {steps.find((step) => step.id === activeStep)?.element}
        </Grid>
      </Grid>
      {openConfirmDialog && (
        <ConfirmSubmitForm
          open={openConfirmDialog}
          handleClose={handleClose}
          handeleSubmit={handeleSubmit}
          loading={formFillData.loading}
        />
      )}
    </Box>
  );
};

export default Form;
