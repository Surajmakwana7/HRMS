
import React, { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { AI_login } from "APIs/login";
import {
  FormHelperText,
  Grid,
  Link,
  IconButton,
  InputAdornment,
  Stack,
} from "@mui/material";
import * as Yup from "yup";
import { Formik } from "formik";
import AnimateButton from "components/@extended/AnimateButton";
import { useNavigate } from "react-router-dom";
import { EyeOutlined, EyeInvisibleOutlined } from "@ant-design/icons";
import { useInstance } from "easy-redux-http-call";
import CommonButton from "components/common-component/Button";
import { AI_getUserData } from "APIs/user";
import CommonTexField from "components/common-component/textField";
import PasswordIcon from "@mui/icons-material/Password";
import EmailIcon from "@mui/icons-material/Email";
import { useAIEventHandler } from "easy-redux-http-call";

const AuthLogin = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState(""); // State for error message
  const navigate = useNavigate();
  const LoginData = useInstance(AI_login);
  const userData = useInstance(AI_getUserData);

  const handleClickShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  useAIEventHandler(AI_login, {
    onSuccess: (LoginData) => {
      if (LoginData?.event === "success") {
        localStorage.setItem("token", LoginData?.data?.token);
        localStorage.setItem("refreshToken", LoginData?.data?.refreshToken);
        navigate("/")
      }
    },
    onError: (LoginData) => {
      setFormError(LoginData?.error?.message || "Something went wrong.");
    },
  });

  useEffect(() => {
    if (userData?.data?.status) {
      if (userData?.data?.user?.is_submit) {
        navigate("/");
      } else {
        navigate("/form");
      }
    }
  }, [userData]);

  const handleSubmit = (values, { setErrors, setStatus, setSubmitting }) => {
    try {
      if (values.email.trim() !== "") {
        AI_login.call({
          params: {
            loginOremail: values.email.trim(),
            password: values.password.trim(),
          },
        });
        if (LoginData?.data?.status) {
          setStatus({ success: true });
          setSubmitting(true);
          setFormError(""); // Reset error message on success
        } else {
          setStatus({ success: false });
          setErrors({ submit: LoginData?.error?.message });
          setFormError(LoginData?.error?.message); // Set error state on failure
          setSubmitting(false);
        }
      }
    } catch (err) {
      setStatus({ success: false });
      setErrors({ submit: err.message });
      setFormError(err.message); // Set error on exception
      setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={{
        email: "",
        password: "",
        submit: null,
      }}
      validationSchema={Yup.object().shape({
        email: Yup.string().required("Email or Username is required."),
        password: Yup.string().max(255).required("Password is required."),
      })}
      onSubmit={handleSubmit}
    >
      {({
        errors,
        handleBlur,
        values,
        handleSubmit,
        handleChange,
        isSubmitting,
        touched,
      }) => (
        <form noValidate onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Stack spacing={1}>
                <CommonTexField
                  label="Email Address Or Username"
                  name="email"
                  placeholder="Email Address Or Username"
                  type="email"
                  required
                  value={values?.email}
                  onChange={(e) => {
                    handleChange(e);
                    setFormError(""); // Clear error message on input change
                  }}
                  error={touched.email && Boolean(errors.email)}
                  helperText={touched.email && errors.email}
                  onBlur={handleBlur}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <EmailIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Stack>
            </Grid>
            <Grid item xs={12} sx={{ mt: -2 }}>
              <Stack spacing={1}>
                <CommonTexField
                  label="Password"
                  name="password"
                  required
                  placeholder="Enter Password"
                  type={showPassword ? "text" : "password"}
                  value={values?.password}
                  onChange={(e) => {
                    handleChange(e);
                    setFormError(""); // Clear error message on input change
                  }}
                  error={touched.password && Boolean(errors.password)}
                  helperText={touched.password && errors.password}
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
                          onClick={handleClickShowPassword}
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
              </Stack>
            </Grid>

            <Grid item xs={12} sx={{ mt: -1 }}>
              <Stack
                direction="row"
                justifyContent="end"
                alignItems="center"
                spacing={2}
              >
                <Link
                  variant="h6"
                  component={RouterLink}
                  to="/forgot-password"
                  color="text.primary"
                  onClick={() => setFormError("")} // Clear error message on navigation
                >
                  Forgot Password?
                </Link>
              </Stack>
            </Grid>
            {formError && (
              <Grid item xs={12}>
                <FormHelperText error>{formError}</FormHelperText>
              </Grid>
            )}
            <Grid item xs={12}>
              <AnimateButton>
                <CommonButton
                  disableElevation
                  disabled={isSubmitting}
                  fullWidth
                  size="large"
                  variant="contained"
                  color="primary"
                  type="submit"
                  loading={LoginData.loading}
                  onClick={handleSubmit}
                >
                  Login
                </CommonButton>
              </AnimateButton>
            </Grid>
          </Grid>
        </form>
      )}
    </Formik>
  );
};

export default AuthLogin;
