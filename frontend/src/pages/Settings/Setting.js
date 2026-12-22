import React, { useEffect, useState } from "react";
import { useStorePageName } from "utils/CustomHook";
import { Checkbox, FormControlLabel, Grid, Paper } from "@mui/material";
import { makeStyles } from "@mui/styles";
import CommonButton from "components/common-component/Button";
import { AI_Admin_setting, AI_admin_setting_value } from "APIs/user";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";

const useStyle = makeStyles((theme) => ({
  settingItems: {
    minHeight: "250px",
    padding: "25px",
  },
  actionButton: {
    display: "flex",
    justifyContent: "center",
    paddingBottom: "20px",
  },
}));
const Settings = () => {
  const classes = useStyle();
  const [changeIp, setChangeIp] = useState({
    id: null,
    status: false,
  });
  useStorePageName({ data: "Settings" });
  const adminSetting = useInstance(AI_Admin_setting);
  useEffect(() => {
    AI_admin_setting_value.call();
  }, []);

  const handleSetting = () => {
    AI_Admin_setting.call({
      params: {
        remove_ip: changeIp.status,
        id: changeIp.id,
      },
    });
  };

  useAIEventHandler(AI_admin_setting_value, {
    onSuccess: (data) => {
      if (data.data.length > 0) {
        setChangeIp({
          id: data.data[0].id,
          status: data.data[0].remove_ip_address,
        });
      }
    },
  });

  return (
    <Paper>
      <Grid className={classes.settingItems}>
        <FormControlLabel
          control={
            <Checkbox
              checked={changeIp.status}
              onChange={(event) =>
                setChangeIp({ ...changeIp, status: event.target.checked })
              }
            />
          }
          label="User can login from anywhere"
        />
      </Grid>
      <Grid className={classes.actionButton}>
        <CommonButton
          loading={adminSetting.loading}
          variant="contained"
          onClick={() => handleSetting()}
        >
          Submit
        </CommonButton>
      </Grid>
    </Paper>
  );
};

export default Settings;
