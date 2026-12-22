

// material-ui
import { Grid } from "@mui/material";

// project import
import AuthLogin from "./auth-forms/AuthLogin";
import AuthWrapper from "./AuthWrapper";
import MiniLogo from "components/Logo/MiniLogo";

// ================================|| LOGIN ||================================ //

const Login = () => (
  <AuthWrapper>
    <Grid style={{ display: "flex", justifyContent: "center",marginBottom : "40px" }}>
      <MiniLogo />
    </Grid>
    <Grid container spacing={3}>
      <Grid item xs={12}>
        <AuthLogin />
      </Grid>
    </Grid>
  </AuthWrapper>
);

export default Login;
