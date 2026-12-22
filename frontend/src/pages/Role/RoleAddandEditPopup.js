import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import {
  AI_addRole,
  AI_updateRole,
  AI_getRoleList,
  AI_getParentRoleList,
} from "APIs/role";
import { useEffect } from "react";
import { useInstance } from "easy-redux-http-call";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import CloseIcon from "@mui/icons-material/Close";
import CoPresentOutlinedIcon from "@mui/icons-material/CoPresentOutlined";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import {
  Checkbox,
  FormControl,
  FormControlLabel,
  FormGroup,
  Divider,
  IconButton,
} from "@mui/material";

import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";
import CommonAutocomplete from "components/common-component/Autocomplete";

const useStyle = makeStyles((theme) => ({
  marginLeft: {
    marginLeft: "20px",
  },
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
  hrmsRoleDialogTitleText: {
    textAlign: "left",
  },
  checkBoxText: {
    display: "flex",
    justifyContent: "center",
    margin: "10px 0px",
    color: theme.palette.grey[500],
  },
  permissionTab: {
    display: "flex",
    justifyContent: "center",
    padding: "0px 25px",
  },
  roleCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey,
  },
  warningText: {
    color: theme.palette.error.main,
    display: "flex",
    justifyContent: "center",
  },
  superUserCheckBox: {
    padding: "10px 25px",
  },
}));

const permissionTab = [
  {
    value: "department",
    lable: "Department",
  },
  {
    value: "employee",
    lable: "Employee",
  },
  {
    value: "role",
    lable: "Role",
  },
  {
    value: "project",
    lable: "Project",
  },
  {
    value: "technical_employee_view",
    lable: "Technical Employee List",
  },
  {
    value: "settings",
    lable: "Settings",
  },
  {
    value: "leave_request_details",
    lable: "Leave Request Details",
  },
  {
    value: "interview",
    lable: "Interview",
  },
  {
    value: "incident",
    lable: "Incident",
  },
  {
    value: "leave_calendar",
    lable: "Leave Calendar",
  },
];
export default function RoleAddandEditPopup(props) {
  const classes = useStyle();

  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
  } = props;

  const [roleName, setRoleName] = React.useState("");
  const [parentId, setParentId] = React.useState({ label: "" });
  const [roleParentList, setRoleParentList] = React.useState([]);
  const [selectedPermissions, setSelectedPermissions] = React.useState({
    department: false,
    employee: false,
    role: false,
    project: false,
    technical_employee_view: false,
    settings: false,
    leave_request_details: false,
    interview:false,
    only_employee_view: true,
    incident:false,
    leave_calendar: false
  });
  const [employeeView, setEmployeeView] = React.useState(true);
  const [superUser, setSuperUser] = React.useState(false);
  const roleReduxState = useInstance(AI_getRoleList);
  const addRoleReduxState = useInstance(AI_addRole);
  const parentRoleReduxState = useInstance(AI_getParentRoleList);
  const updateRoleReduxState = useInstance(AI_updateRole);

  React.useEffect(() => {
    if (actionType === "edit" && editData?.role_name) {
      setRoleName(editData.role_name);

      if (editData.parent_id) {
        setParentId({
          label: editData.parent.role_name,
          id: editData.parent.id,
        });
      } else {
        setParentId({ label: "" });
      }

      setSelectedPermissions({
        department: editData.is_access_to_department,
        employee: editData.is_access_to_employee,
        role: editData.is_access_to_roles,
        project: editData.is_access_to_project,
        technical_employee_view: editData.is_techinal_employee_view,
        settings: editData.is_access_to_settings,
        leave_request_details: editData.is_access_to_leaveDetails,
        interview: editData.is_access_to_interview,
        only_employee_view: editData.only_employee_view,
        incident: editData.is_access_to_incident,
        leave_calendar: editData.is_access_to_leaveCalendar
      });
      setSuperUser(editData.is_super_role);
    } else {
      setRoleName("");
      setParentId({ label: "" });
      setSelectedPermissions({
        department: false,
        employee: false,
        role: false,
        project: false,
        technical_employee_view: editData.is_techinal_employee_view,
        settings: editData.is_access_to_settings,
        leave_request_details: editData.is_access_to_leaveDetails,
        interview: editData.is_access_to_interview,
        only_employee_view: editData.only_employee_view,
        incident: editData.is_access_to_incident
      });
    }
  }, [actionType, editData.role_name, editData.parent_id]);

  // update or save function
  useEffect(() => {
    if (parentRoleReduxState?.data?.rows) {
      let tempData = [];
      parentRoleReduxState?.data?.rows.map((role) => {
        if (role.id !== editData?.id) {
          let obj = { id: role.id, label: role.role_name };
          tempData.push(obj);
        }
      });
      setRoleParentList(tempData);
    }
  }, [parentRoleReduxState]);

  useEffect(() => {
    AI_getParentRoleList.call();
  }, []);
  /**validation handle */
  const validateSchema = yup.object().shape({
    role_name: yup.string().trim().required("Role name is required."),
  });
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (roleName.trim() !== "" && actionType === "edit") {
        setShowConfirmDialog(true);
      }
      if (roleName.trim() !== "" && actionType === "add") {
        AI_addRole.call({
          params: {
            role_name: roleName,
            parent_id: parentId ? parentId.id : null,
            is_access_to_department: selectedPermissions.department,
            is_access_to_employee: selectedPermissions.employee,
            is_access_to_roles: selectedPermissions.role,
            is_access_to_project: selectedPermissions.project,
            is_super_role: superUser,
            is_techinal_employee_view:
              selectedPermissions.technical_employee_view,
            only_employee_view: selectedPermissions.only_employee_view,
            is_access_to_settings: selectedPermissions.settings,
            is_access_to_leaveDetails:
              selectedPermissions.leave_request_details,
            is_access_to_interview:
              selectedPermissions.interview,
            is_access_to_incident:
              selectedPermissions.incident,
            is_access_to_leaveCalendar:
              selectedPermissions.leave_calendar
          },
        });
      }
    }
  };
  const handleAdd = () => {
    saveAction();
  };
  /**use formik */
  const { handleSubmit, handleChange, errors, touched, setErrors, handleBlur } =
    useFormik({
      initialValues:
        actionType === "add"
          ? {
              role_name: "",
            }
          : {
              role_name: editData.role_name,
            },
      validationSchema: validateSchema,
      onSubmit: handleAdd,
    });
  /**event handle */
  useAIEventHandler(AI_addRole, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setRoleName("");
      setParentId({ label: "" });
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateRole, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setRoleName("");
      setParentId({ label: "" });
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  const handlePermissionChange = (event) => {
    const value = event.target.value;
    const isChecked = event.target.checked;

    setSelectedPermissions((prev) => ({
      ...prev,
      [value]: isChecked,
    }));
  };

  const confirmEditAction = (status) => {
    if (status == true)
      AI_updateRole.call({
        urlParams: {
          id: editData.id,
        },
        params: {
          role_name: roleName,
          parent_id: parentId ? parentId.id : null,
          is_access_to_department: selectedPermissions.department,
          is_access_to_employee: selectedPermissions.employee,
          is_access_to_roles: selectedPermissions.role,
          is_access_to_project: selectedPermissions.project,
          is_super_role: superUser,
          is_techinal_employee_view:
            selectedPermissions.technical_employee_view,
          only_employee_view: selectedPermissions.only_employee_view,
          is_access_to_settings: selectedPermissions.settings,
          is_access_to_leaveDetails: selectedPermissions.leave_request_details,
          is_access_to_interview: selectedPermissions.interview,
          is_access_to_incident: selectedPermissions.incident,
          is_access_to_leaveCalendar: selectedPermissions.leave_calendar
        },
      });
    setShowConfirmDialog(false);
  };

  return (
    <Dialog
      open={openStatus}
      onClose={() => handleCloseAction()}
      classes={{ paper: classes.dialog }}
      fullWidth
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrmsRoleDialogTitle}>
            <CoPresentOutlinedIcon />
            <Typography
              variant="h4"
              className={classes.hrmsRoleDialogTitleText}
            >
              {actionType === "add" ? "Add" : "Edit"} Role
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
        <Divider />
        <DialogContent>
          <CommonAutocomplete
            value={parentId}
            label="Parent Role"
            options={roleParentList}
            inputPlaceholder="Select Parent Role"
            onChange={(e, newValue) => {
              setParentId(newValue);
            }}
            getOptionLabel={(option) => option.label}
          />

          {/* <CommonDropDown
            className={classes.dropdown}
            defaultValue="Select an option"
            selectedValue={parentId}
            options={roleParentList}
            onChange={(e) => setParentId(e.target.value)}
            label="Parent Role"
            placeholder="Select Parent Role"
            totalListCount={parentRoleReduxState?.data?.count}
          /> */}
          <CommonTexField
            placeholder="Enter role name"
            fullWidth
            className={classes.padding}
            value={roleName}
            required
            onChange={(e) => {
              handleChange(e);
              setRoleName(e.target.value);
            }}
            label="Role"
            name="role_name"
            error={
              touched?.role_name && errors?.role_name !== undefined
                ? true
                : false
            }
            helperText={touched?.role_name && errors?.role_name}
            onBlur={handleBlur}
          />
        </DialogContent>
        <Divider />
        <FormControl className={classes.permissionTab}>
          <Typography className={classes.checkBoxText}>
            Assign Tab Permission
          </Typography>
          <FormGroup aria-label="position" row>
            {permissionTab.map((permission, i) => (
              <FormControlLabel
                key={i}
                value={permission.value}
                control={
                  <Checkbox
                    checked={selectedPermissions[permission.value]}
                    onChange={handlePermissionChange}
                  />
                }
                label={permission.lable}
              />
            ))}
          </FormGroup>
          <Typography className={classes.checkBoxText}>Or</Typography>
          <FormControlLabel
            value="only_employee_view"
            control={
              <Checkbox
                checked={selectedPermissions["only_employee_view"]}
                onChange={handlePermissionChange}
              />
            }
            label="Only Employee view"
          />
        </FormControl>
        {Object.values(selectedPermissions).some((value) => value === true) && (
          <>
            <Divider />
            <FormControlLabel
              className={classes.superUserCheckBox}
              control={
                <Checkbox
                  checked={superUser}
                  onChange={(event) => setSuperUser(event.target.checked)}
                />
              }
              label="Create this role to super role"
            />
          </>
        )}
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            loading={addRoleReduxState.loading || updateRoleReduxState.loading}
            variant="contained"
            type="submit"
          >
            {actionType === "add" ? "Add" : "Update"}{" "}
          </CommonButton>
        </DialogActions>
      </form>

      <ConfirmEditDialog
        openStatus={showConfirmDialog}
        confirmAction={confirmEditAction}
        confirmText={`Are you sure you want to Update the role ?`}
      />
    </Dialog>
  );
}
