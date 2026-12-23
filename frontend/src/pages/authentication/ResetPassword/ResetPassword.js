import React, { lazy, useEffect } from "react";
import {
  Card,
  CardContent,
  TextField,
  Typography,
  Grid,
  InputAdornment,
  IconButton,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { Formik, Form, Field, ErrorMessage } from "formik";
import * as Yup from "yup";
import { AI_resetPassword, AI_resetPasswordTokenCheck } from "APIs/login";
import { useInstance } from "easy-redux-http-call";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import CommonButton from "components/common-component/Button";
import MiniLogo from "components/Logo/MiniLogo";
import PasswordIcon from "@mui/icons-material/Password";
import { EyeOutlined, EyeInvisibleOutlined } from "@ant-design/icons";
import CommonTexField from "components/common-component/textField";
import Loader from "components/Loader";
import { AI_getUserData } from "APIs/user";

const useStyles = makeStyles({
  card: {
    margin: "auto",
    marginTop: 100,
    textAlign: "center",
    maxWidth: "485px",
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
    marginBottom: 20,
  },
  button: {
    width: "100%",
    marginTop: 20,
  },
  error: {
    color: "rgb(var(--color-tone-red))",
    marginBottom: 10,
  },
  hrLogo: {
    display: "flex",
    justifyContent: "center",
    marginBottom: "20px",
  },
});

const ResetPasswordSchema = Yup.object().shape({
  password: Yup.string().required("Password is required."),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password"), null], "Passwords must match.")
    .required("Confirm Password is required."),
});

const ResetPassword = () => {
  const classes = useStyles();
  const resetPasswordData = useInstance(AI_resetPassword);
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setshowConfirmPassword] = React.useState(false);

  const { token } = useParams();
  const checkPassWordToken = useInstance(AI_resetPasswordTokenCheck);
  const userData = useInstance(AI_getUserData);

  const handleClickShowPassword = (value) => {
    if (value === "password") {
      setShowPassword(!showPassword);
    } else {
      setshowConfirmPassword(!showConfirmPassword);
    }
  };

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  useEffect(() => {
    if (token) {
      AI_resetPasswordTokenCheck.call({
        params: {
          token: token,
        },
      });
    }
  }, [token]);

  useEffect(() => {
    if (
      checkPassWordToken.error !== undefined &&
      Object.keys(checkPassWordToken.error).length > 0
    ) {
      navigate(`/reset-password`);
    }
  }, [checkPassWordToken]);

  useEffect(() => {
    if (!token && !checkPassWordToken) {
      navigate("login");
    }
  }, []);
  const handleSubmit = (values, { setSubmitting, resetForm }) => {
    AI_resetPassword.call({
      urlParams: {
        token: token,
      },
      params: {
        password: values.password,
        confirmPassword: values.confirmPassword,
      },
    });
  };

  useEffect(() => {
    if (resetPasswordData?.data?.status) {
      navigate("/login");
    }
  }, [resetPasswordData?.data?.status]);

  return (
    <>
      {!userData.loading &&
      !checkPassWordToken.loading &&
      checkPassWordToken.error &&
      Object.keys(checkPassWordToken.error).length === 0 ? (
        <Card className={classes.card}>
          <>
            <Grid className={classes.hrLogo}>
              <MiniLogo />
            </Grid>
            <CardContent>
              <Typography variant="h5" component="h2" gutterBottom>
                Reset Password
              </Typography>
              <Formik
                initialValues={{
                  password: "",
                  confirmPassword: "",
                }}
                validationSchema={ResetPasswordSchema}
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
                      label="Password"
                      name="password"
                      placeholder="Enter Password"
                      type={showPassword ? "text" : "password"}
                      value={values?.password}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.password && errors?.password !== undefined
                          ? true
                          : false
                      }
                      helperText={touched.password && errors?.password}
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PasswordIcon />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              aria-label="toggle password visibility"
                              onClick={() =>
                                handleClickShowPassword("password")
                              }
                              onMouseDown={handleMouseDownPassword}
                              edge="end"
                              size="large"
                            >
                              {showPassword ? (
                                <EyeOutlined />
                              ) : (
                                <EyeInvisibleOutlined />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    <CommonTexField
                      label="Confirm Password"
                      name="confirmPassword"
                      placeholder="Confirm Password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={values.confirmPassword}
                      onChange={(e) => {
                        handleChange(e);
                      }}
                      error={
                        touched.confirmPassword &&
                        errors?.confirmPassword !== undefined
                          ? true
                          : false
                      }
                      helperText={
                        touched.confirmPassword && errors?.confirmPassword
                      }
                      onBlur={handleBlur}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <PasswordIcon />
                          </InputAdornment>
                        ),
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              aria-label="toggle password visibility"
                              onClick={() =>
                                handleClickShowPassword("confirm-password")
                              }
                              onMouseDown={handleMouseDownPassword}
                              edge="end"
                              size="large"
                            >
                              {showConfirmPassword ? (
                                <EyeOutlined />
                              ) : (
                                <EyeInvisibleOutlined />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                    />
                    {errors.submit && (
                      <Typography className={classes.error} variant="body2">
                        {errors.submit}
                      </Typography>
                    )}
                    <CommonButton
                      className={classes.button}
                      type="submit"
                      variant="contained"
                      color="primary"
                      disabled={resetPasswordData.loading}
                    >
                      Submit
                    </CommonButton>
                  </Form>
                )}
              </Formik>
            </CardContent>
          </>
        </Card>
      ) : (
        <Loader />
      )}
    </>
  );
};

export default ResetPassword;
