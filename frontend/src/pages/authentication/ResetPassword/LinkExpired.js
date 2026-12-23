import React, { useEffect } from "react";
import { useInstance } from "easy-redux-http-call";
import { AI_resetPasswordTokenCheck } from "APIs/login";
import { makeStyles } from "@mui/styles";
import { useNavigate } from "react-router-dom";
import Loader from "components/Loader";

const useStyle = makeStyles(() => ({
  passwordResetPage: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    height: "100vh",
    backgroundColor: "rgb(var(--color-page))",
  },
  passwordResetMessageText: {
    textAlign: "center",
    padding: "20px",
    backgroundColor: "rgb(var(--color-surface))",
    borderRadius: "5px",
    boxShadow: "0px 0px 10px rgb(var(--color-black) / 0.2)",
  },
}));
const PasswordResetMessage = ({ tokenExpired }) => {
  const classes = useStyle();
  const navigate = useNavigate();
  const checkPassWordToken = useInstance(AI_resetPasswordTokenCheck);
  useEffect(() => {
    if (!checkPassWordToken.error) {
      navigate("/login");
    }
  }, []);
  return (
    <div className={classes.passwordResetPage}>
      {!checkPassWordToken.loading ? (
        <div className={classes.passwordResetMessageText}>
          <h2>
            {!checkPassWordToken?.error?.status &&
            checkPassWordToken?.error?.is_expired
              ? "Oops, Your Link Expired!"
              : "Password Successfully Changed!"}
          </h2>
          <p>
            {!checkPassWordToken?.error?.status &&
            checkPassWordToken?.error?.is_expired
              ? "It looks like your password reset link has expired. Don't worry; you can always request a new one."
              : "Congratulations! Your password has been successfully changed. You're all set to go!"}
          </p>
        </div>
      ) : (
        <Loader />
      )}
    </div>
  );
};

export default PasswordResetMessage;
