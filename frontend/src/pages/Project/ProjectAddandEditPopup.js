import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Autocomplete,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_addProject, AI_updateProject } from "APIs/project";
import { AI_getEmployeeList, AI_projectEmployeeList } from "APIs/employee";
import { useInstance } from "easy-redux-http-call";
import { useEffect, useLayoutEffect } from "react";
import {
  AI_addProjectEmployee,
  AI_getProjectEmployeeList,
  AI_updateProjectEmployee,
} from "APIs/projectEmployee";
import { AI_getRoleList } from "APIs/role";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { Grid } from "@mui/material/index";
import { Divider, IconButton, Avatar } from "@mui/material";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import CommonDropDown from "components/common-component/dropdown";
import CommonTexField from "components/common-component/textField";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { AI_getUserData } from "APIs/user";

import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";
import CommonAutocomplete from "components/common-component/Autocomplete";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  dialogProject: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  error: {
    marginTop: "3px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  // clearButton: {
  //   "& .MuiButtonBase-root.MuiAutocomplete-clearIndicator": {
  //     marginTop: "-5px",
  //   },
  //   "& .MuiButtonBase-root.MuiAutocomplete-popupIndicator": {
  //     marginTop: "-5px",
  //   },
  // },
  hrDilaogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDilaogSubTitle: {
    textAlign: "left",
  },
  hrCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  hrTitle: {
    display: "flex",
    marginBottom: "10px",
  },
  hrsubTitle: {
    width: "49%",
  },
  hrRole: {
    display: "flex",
  },
  hrEmployeeEdit: {
    width: "100%",
  },
  hrEmployeeRole: {
    width: "100%",
    margin: "-30px 10px 0px 0px",
  },
  hrFile: {
    display: "none", // Hide the actual file input
  },
  uploadButton: {
    padding: "10px 15px", // Button padding
    borderRadius: "4px", // Button border radius
    cursor: "pointer",
  },
  loadingSpinner: {
    color: "rgb(var(--color-tone-blue))", // Loading spinner color
    marginLeft: theme.spacing(1), // Add some spacing to the left of the spinner
  },
}));

export default function ProjectAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    type = "data",
  } = props;

  const employeeReduxState = useInstance(AI_getEmployeeList);
  const [employee, setEmployee] = React.useState([]);
  const [employeeList, setEmployeeList] = React.useState([]);
  const roleReduxState = useInstance(AI_getRoleList);
  const [error, setError] = React.useState({});
  const [roleList, setRoleList] = React.useState([]);
  const [role, setRole] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [state, setState] = React.useState({
    rows: [{}],
  });
  const [logoFileName, setLogoFileName] = React.useState(null);
  const [logoUrl, setLogoUrl] = React.useState(null);

  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
  const [showConfirmDialogForNotes, setShowConfirmDialogForNotes] =
    React.useState(false);

  const addProjectEmployeeReduxState = useInstance(AI_addProjectEmployee);
  const updateProjectEmployeeReduxState = useInstance(AI_updateProjectEmployee);
  const getProjectEmployeeReduxState = useInstance(AI_getProjectEmployeeList);

  const projectEmployeeListState = useInstance(AI_projectEmployeeList);
  const [projectEmployee_id, setProjectEmployee_id] = React.useState(null);

  const userData = useInstance(AI_getUserData);

  const [project, setProject] = React.useState({
    title: "",
    description: "",
    // created_by: `${userData?.data?.user?.employee?.first_name} ${userData?.data?.user?.employee?.last_name}`,
    created_by: "",
    owner: "",
    status: "",
    git_repo: "",
    prefix: "",
  });

  const [projectEmployeeList, setProjectEmployeeList] = React.useState([]);
  const [projectEmployee, setProjectEmployee] = React.useState({ label: "" });

  React.useEffect(() => {
    if (projectEmployeeListState?.data?.employee_list) {
      const employee_list = projectEmployeeListState?.data?.employee_list.map(
        (employee) => ({
          id: employee.id,
          label: `${employee.first_name} ${employee.last_name}`,
        })
      );
      setProjectEmployeeList(employee_list);
    }
  }, [projectEmployeeListState]);

  useLayoutEffect(() => {
    setProjectEmployee_id(userData?.data?.user?.employee_id);
    setProjectEmployee({
      id: userData?.data?.user?.employee_id,
      label: `${userData?.data?.user?.employee?.first_name} ${userData?.data?.user?.employee?.last_name}`,
    });
    // AI_getRoleList.call({
    //   params: {
    //     q: "",
    //   },
    // });
  }, []);

  useEffect(() => {
    if (typeof editData !== "object") {
      AI_projectEmployeeList.call();

      AI_getProjectEmployeeList.call({
        params: {
          id: editData,
        },
      });
    }
  }, [editData]);

  React.useEffect(() => {
    if (actionType === "edit") {
      setLogoUrl(editData.logo_url);
      setProject(editData);
      setProjectEmployee_id(editData.employee_id);

      setProjectEmployee(
        projectEmployeeList.find((emp) => emp.id == editData.employee_id)
      );
      setRole(editData?.role);
      setNotes(editData?.notes);
    }
  }, [actionType, editData, projectEmployeeList]);
  useEffect(() => {
    if (employeeReduxState?.data && getProjectEmployeeReduxState.data) {
      const filterData = employeeReduxState?.data?.rows?.filter(
        (data) =>
          !(getProjectEmployeeReduxState.data.rows || []).some(
            (item) => item.employee_id === data.id
          )
      );

      let tempdata = [];
      (filterData || []).map((employee) => {
        if (employee.user?.is_active === "0") {
          let obj = {
            id: employee?.id,
            label: `${employee?.first_name} ${employee?.last_name}`,
          };
          return tempdata.push(obj);
        }
      });
      setEmployeeList([{ id: "admin", label: "admin admin" }, ...tempdata]);
    }
    if (roleReduxState?.data) {
      let tempdata = [];
      roleReduxState?.data?.rows?.map((role) => {
        let obj = { id: role?.id, label: role?.role_name };
        return tempdata.push(obj);
      });
      setRoleList(tempdata);
    }
  }, [employeeReduxState, roleReduxState, getProjectEmployeeReduxState.data]);
  const validateHandler = (event) => {
    let err = {};
    if (employee == "") {
      err.employee_id = "Employee is required";
    }
    // if (role === "") {
    //   err.role = "Please select role";
    // }

    setError({ ...err });
    return err;
  };
  /**validation handle */
  const validateSchema = yup.object().shape({
    title: yup.string().trim().required("Project name is required."),
    description: yup.string().trim().required("Description is required."),
    prefix: yup.string().trim().required("Prefix is required."),
    created_by: yup.string().trim().required("Created by name is required."),
    owner: yup.string().trim().required("Owner name is required."),
    status: yup
      .string()
      .test("check-not-select", "Status is required.", (value) => {
        if (!value) return false;
        if (value !== "none") return true;
      })
      .required("Status is required."),
  });

  /**api call */
  const saveAction = () => {
    if (actionType === "edit" && type === "employee") {
      setShowConfirmDialogForNotes(true);
    }
    let isValid = validateHandler();
    if (Object.keys(isValid).length === 0) {
      if (actionType === "add" && type === "employee") {
        AI_addProjectEmployee.call({
          urlParams: {
            id: editData.id,
          },
          params: {
            project_id: editData,
            project_employee: [
              { employee_id: employee[0].id, role: role, notes: notes },
            ],
          },
        });
      }
    }
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit" && type === "data") {
        setShowConfirmDialog(true);
      }
      if (actionType === "add" && type === "data") {
        AI_addProject.call({
          params: {
            title: project.title,
            description: project.description,
            created_by: projectEmployee.label,
            // created_by: project.created_by,
            owner: project.owner,
            status: project.status,
            logo: logoFileName,
            git_repo: project.git_repo,
            employee_id: projectEmployee_id,
            role:userData?.data?.user?.role_id ,
            prefix: project.prefix,
            // employee_id: userData?.data?.user?.employee_id,
          },
        });
      }
    }
  };

  const handleAdd = (value) => {
    saveAction();
  };

  /**use formik */
  const { handleSubmit, handleChange, errors, touched, setErrors, handleBlur } =
    useFormik({
      initialValues:
        actionType === "add"
          ? {
              title: "",
              description: "",
              created_by: `${userData?.data?.user?.employee?.first_name} ${userData?.data?.user?.employee?.last_name}`,
              owner: "",
              status: "",
              git_repo: "",
            }
          : {
              title: editData.title,
              description: editData.description,
              created_by: editData.created_by,
              owner: editData.owner,
              status: editData.status,
              git_repo: editData.git_repo,
              prefix: editData.prefix,
            },
      validationSchema: validateSchema,
      onSubmit: handleAdd,
    });
  useAIEventHandler(AI_addProjectEmployee, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setEmployee([]);
      setRole("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateProjectEmployee, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setRole("");
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  /**event handle */
  useAIEventHandler(AI_addProject, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setProject("");
      setLogoFileName(null);
    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateProject, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
      setProject("");
      setLogoFileName(null);
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  /**handle change */
  function handleInputChange(event) {
    const { name, value } = event.target;
    setProject((prevState) => ({
      ...prevState,
      [name]: value,
    }));
  }
  const [logoLoading, setLogoLoading] = React.useState(false);
  function handleDocumentUpload(event) {
    let file = event.target.files[0];
    let temp = file.name.substring(file.name.lastIndexOf(".") + 1);
    if (temp !== "jpg" && temp !== "jpeg" && temp !== "png") {
      return store.dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "Upload jpeg,png or jpg file only",
          variant: "error",
        },
      });
    }
    const today = moment();
    const formattedTime = today.toISOString();
    // const filename = file.name.split(".")[-1];
    const parts = file.name.split(".");
    const filename = parts.slice(0, -1).join(".");
    const fileExtention = file.name.split(".").pop();
    const fileNameWithTime = `${filename}_${formattedTime}.${fileExtention}`;
    const updatedFile = new File([file], fileNameWithTime, { type: file.type });

    const formData = new FormData();
    formData.append("logo", updatedFile);
    setLogoLoading(true);
    const headers = {
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    };

    setLogoFileName(fileNameWithTime);
    fetch(`${process.env.REACT_APP_API}/upload-logo/`, {
      method: "POST",
      headers,
      body: formData,
    })
      .then((response) => {
        if (response.status === 200) {
          setLogoLoading(false);
          return response.json();
        }
        setLogoLoading(false);
        store.dispatch({
          type: SEND_NOTIFICATION,
          payload: { message: "Please try again", variant: "error" },
        });
      })
      .then((data) => {
        setLogoUrl(data.logoUrl);
        store.dispatch({
          type: SEND_NOTIFICATION,
          payload: {
            message: "Logo uploaded successfully",
            variant: "success",
          },
        });
      })
      .catch((error) => {
        setLogoLoading(false);
        setLogoFileName(null);
        store.dispatch({
          type: SEND_NOTIFICATION,
          payload: { message: "Something went wrong", variant: "error" },
        });
      });
  }

  const Projectstatus = {
    "In Progress": "in-progress",
    Completed: "completed",
    Live: "completed & live",
  };

  const confirmEditAction = (status) => {
    if (status == true)
      AI_updateProject.call({
        urlParams: {
          id: editData.id,
        },
        params: {
          title: project.title,
          description: project.description,
          created_by:
            projectEmployee?.label != "" ? projectEmployee?.label : null,
          owner: project.owner,
          status: project.status,
          logo: logoFileName,
          git_repo: project.git_repo,
          employee_id: projectEmployee_id,
          prefix: project.prefix,
          // employee_id: userData?.data?.user?.employee_id,
        },
      });
    setShowConfirmDialog(false);
  };

  // const handleUpdateButtonClick = () => {
  //   showConfirmDialogForNotes(true);
  // };

  const confirmEditActionForNotes = (status) => {
    if (status == true) {
      AI_updateProjectEmployee.call({
        urlParams: {
          id: editData.id,
        },
        params: {
          role: role,
          notes: notes,
        },
      });
    }

    setShowConfirmDialogForNotes(false);
  };

  return (
    <Dialog
      open={openStatus}
      classes={{
        paper:
          type === "employee" && actionType === "add"
            ? classes.dialogProject
            : classes.dialog,
      }}
      fullWidth
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          (actionType === "add" && type === "employee") || actionType == "edit"
            ? saveAction()
            : handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDilaogTitle}>
            <FactCheckOutlinedIcon />
            <Typography variant="h4" className={classes.hrDilaogSubTitle}>
              {typeof editData !== "object"
                ? "Add Employee"
                : editData.employee
                ? "Edit Employee"
                : actionType === "add"
                ? "Add Project"
                : "Edit Project"}{" "}
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrCloseIcon}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          {type === "employee" && (
            <>
              {actionType === "add" && (
                <>
                  {state.rows.map((item, idx) => (
                    <div key={idx}>
                      <Grid className={classes.employeePopup}>
                        <Autocomplete
                          // className={classes.clearButton}
                          fullWidth
                          size="small"
                          name="employee_id"
                          id="employee_id"
                          value={employee.label}
                          options={employeeList}
                          onChange={(event, newValue, reason) => {
                            setEmployee([newValue]);
                            if (reason === "clear") {
                              setEmployee([]);
                            }
                          }}
                          renderInput={(params) => (
                            <CommonTexField
                              {...params}
                              placeholder="Select Employee"
                              error={
                                error?.employee_id !== undefined ? true : false
                              }
                              helperText={error?.employee_id}
                              onBlur={handleBlur}
                              label="Employee"
                              required
                            />
                          )}
                        />
                        {/* <Autocomplete
                          className={classes.clearButton}
                          fullWidth
                          size="small"
                          id="role"
                          name="name"
                          value={role}
                          options={roleList}
                          onChange={(e, value, reason) => {
                            setRole(value?.label);
                            if (reason === "clear") {
                              setRole("");
                            }
                          }}
                          renderInput={(params) => (
                            <CommonTexField
                              placeholder="Select Role"
                              {...params}
                              error={error?.role!==undefined?true:false}
                              helperText={error?.role}
                              onBlur={handleBlur}
                              label="Role *"
                            />
                          )}
                        /> */}
                        <CommonTexField
                          name="notes"
                          label="Notes"
                          placeholder="Enter Note"
                          value={notes}
                          onChange={(e, value, reason) => {
                            setNotes(e.target.value);
                            if (reason === "clear") {
                              setNotes("");
                            }
                          }}
                          error={
                            touched?.notes && errors?.notes !== undefined
                              ? true
                              : false
                          }
                          helperText={touched?.notes && errors?.notes}
                          onBlur={handleBlur}
                        />
                      </Grid>
                    </div>
                  ))}
                </>
              )}
              {actionType === "edit" && (
                <>
                  <Grid className={classes.hrTitle}>
                    <Grid className={classes.hrsubTitle}>
                      <h4>Employee</h4>
                    </Grid>
                    {/* <Grid>
                      <h4>Role</h4>
                    </Grid> */}
                  </Grid>
                  <Grid className={classes.hrRole}>
                    <Grid className={classes.hrEmployeeEdit}>
                      {editData.employee}
                    </Grid>
                    {/* <Grid className={classes.hrEmployeeRole}>
                      <Autocomplete
                        className={classes.clearButton}
                        size="small"
                        id="role"
                        name="name"
                        value={role}
                        options={roleList}
                        onChange={(e, value, reason) => {
                          setRole(value?.label);
                          if (reason === "clear") {
                            setRole("");
                          }
                        }}
                        renderInput={(params) => (
                          <CommonTexField
                            {...params}
                            error={
                              touched?.role && error?.role !== undefined
                                ? true
                                : false
                            }
                            helperText={touched?.role && error?.role}
                            onBlur={handleBlur}
                          />
                        )}
                      />
                    </Grid> */}
                  </Grid>
                  <CommonTexField
                    name="notes"
                    label="Notes"
                    placeholder="Enter Note"
                    value={notes}
                    onChange={(e, value, reason) => {
                      setNotes(e.target.value);
                      if (reason === "clear") {
                        setNotes("");
                      }
                    }}
                    error={
                      touched?.notes && errors?.notes !== undefined
                        ? true
                        : false
                    }
                    helperText={touched?.notes && errors?.notes}
                    onBlur={handleBlur}
                  />
                </>
              )}
            </>
          )}
          {type === "data" && (
            <>
              {/* <input
                id="upload_logo"
                type="file"
                className={classes.hrFile}
                onChange={(e) => handleDocumentUpload(e)}
              /> */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  width: "70%",
                }}
              >
                <input
                  id="upload_logo"
                  type="file"
                  className={classes.hrFile}
                  onChange={(e) => handleDocumentUpload(e)}
                />
                <label htmlFor="upload_logo">
                  <CommonButton
                    variant="contained"
                    className={classes.uploadButton}
                    component="span"
                    loading={logoLoading}
                  >
                    Upload Logo
                  </CommonButton>
                </label>
                <Avatar
                  alt="profile user"
                  src={logoUrl}
                  className={classes.hrProfile}
                />
              </div>
              <CommonTexField
                name="title"
                label="Project Title"
                placeholder="Enter Project Title"
                value={project.title}
                required
                onChange={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.title && errors?.title !== undefined ? true : false
                }
                helperText={touched?.title && errors?.title}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="description"
                label="Description"
                required
                placeholder="Enter Description"
                value={project.description}
                onChange={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                multiline
                rows={5}
                error={
                  touched?.description && errors?.description !== undefined
                    ? true
                    : false
                }
                helperText={touched?.description && errors?.description}
                onBlur={handleBlur}
              />
              {/* <CommonTexField
                name="created_by"
                required
                label="Created By"
                placeholder="Enter Created by"
                value={project.created_by}
                onChange={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.created_by && errors?.created_by !== undefined
                    ? true
                    : false
                }
                helperText={touched?.created_by && errors?.created_by}
                onBlur={handleBlur}
              /> */}

              <CommonAutocomplete
                value={projectEmployee}
                options={projectEmployeeList}
                onChange={(e, newVal) => {
                  setProjectEmployee_id(newVal?.id);
                  setProjectEmployee(newVal);
                }}
                defaultValue={userData?.data?.user?.employee_id}
                disabled={!(userData?.data?.user.is_admin || userData?.data?.user?.is_super_role)}
                label="Created By"
                required
                name="created_by"
                getOptionLabel={(option) => option.label}
                style={{ minWidth: "180px" }}
                inputPlaceholder="Enter Created by"
              />
              {/* <CommonDropDown
                label="Created"
                required
                name="created_by"
                defaultValue="Enter Created by"
                selectedValue={project.created_by}
                options={employeeList}
                placeholder="Enter Created by"
                onChangeAction={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.created_by && errors?.created_by !== undefined
                    ? true
                    : false
                }
                onBlur={handleBlur}
              />
              {errors.created_by && touched.created_by && (
                <div className={classes.error}>{errors.created_by}</div>
              )} */}
              <CommonTexField
                name="owner"
                required
                label="Owner"
                placeholder="Enter owner"
                value={project.owner}
                onChange={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.owner && errors?.owner !== undefined ? true : false
                }
                helperText={touched?.owner && errors?.owner}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="git_repo"
                label="Git Repository"
                placeholder="Enter Git Repository"
                value={project.git_repo}
                onChange={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.git_repo && errors?.git_repo !== undefined
                    ? true
                    : false
                }
                helperText={touched?.git_repo && errors?.git_repo}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="prefix"
                required
                label="Prifix"
                placeholder="Enter Project Prifix"
                value={project.prefix}
                onChange={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.prefix && errors?.prefix !== undefined ? true : false
                }
                helperText={touched?.prefix && errors?.prefix}
                onBlur={handleBlur}
              />
              <CommonDropDown
                label="Status"
                required
                name="status"
                defaultValue="Select an status "
                selectedValue={project.status}
                options={status}
                placeholder="Select Project status"
                onChangeAction={(e) => {
                  handleInputChange(e);
                  handleChange(e);
                }}
                error={
                  touched?.status && errors?.status !== undefined ? true : false
                }
                onBlur={handleBlur}
                totalListCount={3}
              />
              {errors.status && touched.status && (
                <div className={classes.error}>{errors.status}</div>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            loading={
              addProjectEmployeeReduxState.loading ||
              updateProjectEmployeeReduxState.loading ||
              logoLoading
            }
            variant="contained"
            type="submit"
            // onClick={handleUpdateButtonClick}
          >
            {actionType === "add" ? "Add" : "Update"}{" "}
          </CommonButton>

          <ConfirmEditDialog
            openStatus={showConfirmDialogForNotes}
            confirmAction={confirmEditActionForNotes}
            confirmText={`Are you sure you want to Update the Notes ?`}
          />
        </DialogActions>

        <ConfirmEditDialog
          openStatus={showConfirmDialog}
          confirmAction={confirmEditAction}
          confirmText={`Are you sure you want to Update the Project ?`}
        />
      </form>
    </Dialog>
  );
}

const status = [
  { id: "in-progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
  { id: "completed & live", label: "Live" },
];
