import React, { useEffect } from "react";
import {
  Card,
  CardContent,
  TextField,
  Typography,
  Grid,
  Link,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { AI_forgotPassword } from "APIs/login";
import { useInstance } from "easy-redux-http-call";
import CommonButton from "components/common-component/Button";
import MiniLogo from "components/Logo/MiniLogo";
import CommonTexField from "components/common-component/textField";
import { InputAdornment } from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import { useNavigate } from "react-router-dom";
import KeyboardArrowLeftIcon from "@mui/icons-material/KeyboardArrowLeft";

const useStyles = makeStyles({
  card: {
    // width: 400,
    margin: "auto",
    marginTop: 100,
    textAlign: "center",
    maxWidth: "475px",
    maxheight: "475px",
    minWidth: "300px",
    minHeight: "430px",
    boxShadow: "0px 2px 8px rgb(var(--color-black) / 0.15)",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  textField: {
    width: "100%",
    marginTop: 20,
    marginBottom: 20,
  },
  button: {
    width: "100%",
    marginTop: 35,
  },
  error: {
    color: "rgb(var(--color-tone-red))",
    marginBottom: 10,
  },
  hrCard: {
    display: "flex",
    justifyContent: "center",
    marginBottom: "30px",
  },
  backToLoginPage: {
    cursor: "pointer",
    display: "flex",
    marginTop: "30px",
    fontSize: "14px",
  },
});

const ForgotPasswordSchema = Yup.object().shape({
  email: Yup.string().email("Invalid email.").required("Email is required"),
});

const ForgotPassword = () => {
  const navigate = useNavigate();
  const classes = useStyles();
  const forgotPasswordData = useInstance(AI_forgotPassword);

  const handleSubmit = (values, { setSubmitting, resetForm }) => {
    AI_forgotPassword.call({
      params: {
        email: values.email,
        send_welcome_mail: false,
      },
    });
  };
  useEffect(() => {
    if (forgotPasswordData?.data?.status) {
      window.close();
    }
  }, [forgotPasswordData?.data?.status]);
  return (
    <Card className={classes.card}>
      <CardContent>
        <Grid className={classes.hrCard}>
          <MiniLogo />
        </Grid>
        <Typography variant="h5" component="h2" gutterBottom>
          Forgot Password
        </Typography>
        <Typography variant="body1" gutterBottom>
          Enter your email and we'll send you a link to reset your password
        </Typography>
        <Formik
          initialValues={{
            email: "",
          }}
          validationSchema={ForgotPasswordSchema}
          onSubmit={handleSubmit}
        >
          {({
            values,
            errors,
            touched,
            handleChange,
            handleBlur,
            handleSubmit,
            isSubmitting,
          }) => (
            <Form className={classes.form}>
              <CommonTexField
                name="email"
                placeholder="Email"
                type="email"
                value={values?.email}
                onChange={(e) => {
                  handleChange(e);
                }}
                error={
                  touched.email && errors?.email !== undefined ? true : false
                }
                helperText={touched.email && errors?.email}
                onBlur={handleBlur}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <EmailIcon />
                    </InputAdornment>
                  ),
                }}
              />
              <CommonButton
                className={classes.button}
                type="submit"
                variant="contained"
                color="primary"
                disabled={forgotPasswordData.loading}
              >
                Submit
              </CommonButton>
              <Link
                variant="subtitle2"
                color="rgb(var(--color-link))"
                className={classes.backToLoginPage}
                onClick={() => navigate("/login")}
              >
                <KeyboardArrowLeftIcon />
                <span style={{ marginTop: "1px" }}> Back to login </span>
              </Link>
            </Form>
          )}
        </Formik>
      </CardContent>
    </Card>
  );
};

export default ForgotPassword;
