import React, { useEffect, useState } from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Divider,
  Chip,
  Grid,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import ShareIcon from "@mui/icons-material/Share";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { AI_employeeWithName } from "APIs/employee";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import { AI_removeCredentialAccess, AI_shareCredential } from "APIs/credential";

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  hrmsRoleDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  roleCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey,
  },
  chip: {
    margin: "5px 8px 8px 0px",
    borderRadius: "30px",
    background: theme.palette.primary.lighter,
    color: theme.palette.primary.main,
    borderWidth: "0.2px",
    borderColor: theme.palette.primary.main,
    fontWeight: 400,
  },
  chipContainer: {
    marginTop: "20px",
  },
}));

function ShareWithEmployee({
  open = false,
  handleCloseAction = () => {},
  data = null,
}) {
  const classes = useStyle();
  const [selectEmployee, setSelectEmployee] = useState([]);
  const [employeeDataOptions, setEmployeeDataOptions] = useState([]);
  const employeeData = useInstance(AI_employeeWithName);
  const shareCredentialData = useInstance(AI_shareCredential);
  const removeCredentialAccess = useInstance(AI_removeCredentialAccess);

  const [accessEmployee, setAccessEmployee] = useState([]);
  const [deletedData, setDeletedData] = React.useState([]);

  useEffect(() => {
    setDeletedData([])
    if (open && employeeData?.data?.length > 0) {
      const selectedData = (data?.credential_sharings || []).filter((item1) =>
        employeeData?.data.some(
          (item2) => item2.id === item1.share_credential_employee_id
        )
      );
      setAccessEmployee(selectedData);
      const checkEmployeeSelfShare = employeeData?.data?.filter((item1) =>
      {
        return data?.employee_id !== item1.id
      }
    );
    setEmployeeDataOptions(checkEmployeeSelfShare) 
    }
  }, [open]);

  const handleShareCredential = () => {
    AI_shareCredential.call({
      params: {
        employee_id: data?.employee_id,
        share_credential_employee_id: selectEmployee.map(
          (employee) => employee.id
        ),
        credential_id: data?.id,
      },
    });
  };

  const handleRemoveCredentialAccess = (id) => {
    setDeletedData([...deletedData, id]);
    AI_removeCredentialAccess.call({
      urlParams: {
        id: id,
      },
      params: {
        credential_id: data?.id,
      },
    });
  };

  useAIEventHandler(AI_shareCredential, {
    onSuccess: () => {
      handleCloseAction();
    },
  });

  useAIEventHandler(AI_removeCredentialAccess, {
    onSuccess: () => {
      // handleCloseAction();
      const updatedList = accessEmployee.filter(
        (data) => !deletedData.includes(data.id)
      );
      setAccessEmployee(updatedList);
    },
  });

  return (
    <Dialog open={open} classes={{ paper: classes.dialog }}>
      <DialogTitle>
        <div className={classes.hrmsRoleDialogTitle}>
          <ShareIcon />
          <Typography variant="h4" className={classes.hrmsRoleDialogTitleText}>
            Share Credential
          </Typography>
        </div>
        <IconButton
          aria-label="close"
          onClick={() => handleCloseAction()}
          className={classes.roleCloseIcon}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <CommonAutocomplete
          options={employeeDataOptions.filter(
            (employee) =>
              !selectEmployee.some((selected) => selected.id === employee.id) &&
              !accessEmployee.some((shared) => shared.share_credential_employee_id === employee.id)
          )}
          getOptionLabel={(data) => `${data?.first_name} ${data?.last_name}`}
          label="Employee"
          name="employee"
          fullWidth
          disableCloseOnSelect
          inputPlaceholder="Select Employee"
          multiple
          limitTags={1}
          onChange={(e, newVal) => {
            setSelectEmployee(newVal);
          }}
        />
        {accessEmployee.length > 0 && (
          <Grid className={classes.chipContainer}>
            <Typography variant="h5">Shared With</Typography>
            {accessEmployee.map((employee) => (
              <Chip
                label={`${employee?.employee?.first_name} ${employee?.employee?.last_name}`}
                variant="outlined"
                className={classes.chip}
                onDelete={() => handleRemoveCredentialAccess(employee?.id)}
                disabled={deletedData.includes(employee?.id)}
              />
            ))}
          </Grid>
        )}
      </DialogContent>
      <DialogActions>
        <CommonButton variant="outlined" onClick={() => handleCloseAction()}>
          Cancel
        </CommonButton>
        <CommonButton
          loading={shareCredentialData?.loading}
          onClick={() => handleShareCredential()}
        >
          Save
        </CommonButton>
      </DialogActions>
    </Dialog>
  );
}

export default ShareWithEmployee;
