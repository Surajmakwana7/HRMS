import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Divider,
  Grid,
} from "@mui/material";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { store } from "store";
import { makeStyles } from "@mui/styles";
import CoPresentOutlinedIcon from "@mui/icons-material/CoPresentOutlined";
import CloseIcon from "@mui/icons-material/Close";
import CommonDropDown from "components/common-component/dropdownProjectChange";
import CommonTexField from "components/common-component/textField";
import CommonButton from "components/common-component/Button";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { useInstance, useAIEventHandler } from "easy-redux-http-call";
import {
  AI_createCredential,
  AI_updateCredential,
  AI_getAllCredential,
} from "APIs/credential";
import { AI_getUserData } from "APIs/user";
import { CopyToClipboard } from "react-copy-to-clipboard";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import { AI_employeeWithName } from "APIs/employee";
import { AI_getProjectNames } from "APIs/project";

import DownloadIcon from '@mui/icons-material/Download';
const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    maxHeight: "-webkit-fill-available",
    // height:"85%",
    // maxHeight:"85%",
    // overflowY:"scroll",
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
  imageAddItem: {
    "& > label > div": {
      width: "20%",
      height: "30px",
      borderRadius: 8,
      border: `1px solid ${theme.palette.grey[400]}`,
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      "& > svg": {
        width: "50%",
        height: "80%",
      },
      "&:hover": {
        background: theme.palette.grey[100],
      },
    },
  },
  fileItems: {
    display: "flex",
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
    alingItems: "flex-start",
    borderRadius: 8,
    border: `1px solid ${theme.palette.grey[400]}`,
    marginTop: "10px",
    "&:hover": {
      // background: theme.palette.grey[100],
    },
  },
}));
const credentialTypeOptions = ["git", "server", "website"];
function AddAndEditCredentialModal({
  open = false,
  handleCloseAction = () => {},
  data = null,
  readOnly = false,
  sharedTab = false,
  isEdit = false,
  project_id = null
}) {
  const classes = useStyle();
  const [credentialType, setCredentialType] = React.useState(
    credentialTypeOptions[0]
  );
  const [textValues, setTextValues] = React.useState(null);
  const [project, setProject] = React.useState({ project: { title: "" } });
  const [copied, setCopied] = React.useState(false);
  // const projectData = useInstance(AI_showProjectEmployeeList);
  const projectData = useInstance(AI_getProjectNames);
  const getUserData = useInstance(AI_getUserData);
  const createCredentialReduxData = useInstance(AI_createCredential);
  const updateCredentialReduxData = useInstance(AI_updateCredential);
  const [selectEmployee, setSelectEmployee] = React.useState([]);
  const [deletedFiles, setDeletedFiles] = React.useState([]);
  const employeeData = useInstance(AI_employeeWithName);
  const [error, setError] = React.useState({
    titleErr:false,
  });
  const [values, setValues] = React.useState([]);
  const [editValues, setEditValues] = React.useState([]);
  const formData = new FormData();

  React.useEffect(() => {
    setTextValues(null);
    setCredentialType(credentialTypeOptions[0]);
    setProject({ project: { title: "" } });
    // setError(false);
    setError((prev) => ({
      ...prev,
      titleErr: false
    }));
    if (sharedTab) {
      if (data) {
        setTextValues(JSON.parse(data?.text));
        setCredentialType(data?.type);
        if (data?.project?.title) {
          setProject({
            id: data?.project?.project_id,
            title: data?.project?.title,
          });
        } else {
          setProject(null);
        }
        if(data?.credential_file_url){
          setEditValues(data?.credential_file_url)
        }
      }
    } else {
      if (data) {
        setTextValues(JSON.parse(data?.text));
        setCredentialType(data?.type);
        setSelectEmployee(
          employeeData?.data?.find((employee) => {
            return data?.employee_id == employee?.id;
          })
        );
        setProject(
          projectData?.data?.find((project) => {
            return data?.project_id == project?.project_id;
          })
        );
        if(data?.credential_file_url){
          setEditValues(data?.credential_file_url)
        }
      } else {
        setProject(null);
        setSelectEmployee(null);
      }
    }
  }, [open, sharedTab]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setTextValues((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (name === "title") {
      // setError(() => (value ? false : true));
      setError((prev) => ({
        ...prev,
        titleErr: value ? false : true,
      }));
    }  
  };

  React.useEffect(() => {
    if (textValues?.title) {
      // setError(() => (textValues?.title ? false : true));
      
      setError((prev) => ({
        ...prev,
        titleErr: textValues?.title ? false : true,
      }));
    }
    
  }, [textValues, project, selectEmployee]);

  const handleCreateCredential =  async () => {
    if (textValues?.title) {
      const payload = {
        employee_id: getUserData?.data?.user?.is_admin
          ? selectEmployee?.id
          : getUserData?.data?.user?.employee_id,
        project_id: project?.project_id,
        text: JSON.stringify(textValues),
        type: credentialType,
        title: textValues?.title,
      };

      if (credentialType === "git" || credentialType === "website") {
        payload.url = textValues?.url ?? textValues?.repo;
      }
      if (credentialType === "server") {
        payload.host = textValues?.host;
      }

      let old_credential_files = [];

      if(isEdit && editValues){
        await Promise.all(editValues.map(async (file, index) => {
          const url = new URL(file);
          let fileName = url?.pathname?.substring(1);
          old_credential_files.push(fileName);
        }));

        payload.old_credential_files = old_credential_files;
      }
      if (values && values.length > 0) {
        // Append each file object to formData
        values.forEach((file, index) => {
          formData.append("credential_file", file);
        });
      }
      if(isEdit && deletedFiles.length !== 0){
          payload.deletedFiles = deletedFiles
      }
      // Append other payload data to formData
      Object.keys(payload).forEach((key) => {
        formData.append(key, payload[key]);
      });

      if (!data) {
        AI_createCredential.refetchAction({
          headers: {
            "Content-Type": "multipart/form-data",
          },
          params: formData ? formData : payload,
          // params: payload,
        });
      } else {
        AI_updateCredential.refetchAction({
          urlParams: {
            id: data?.id,
          },
          headers: {
            "Content-Type": "multipart/form-data",
          },
          params: formData ? formData : payload,
          // params: payload,
        });
      }
    } else {
      // setError(true);
      setError({
        titleErr: true,
      });
    }
  };

  const handleCopyButton = (name) => {
    setCopied(name);
    setTimeout(() => {
      setCopied(null);
    }, [1000]);
  };

  useAIEventHandler(AI_createCredential, {
    onSuccess: () => {
      handleCloseAction();
      AI_getAllCredential.refetchAction({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: 0,
          limit: 10,
          q: "",
          ...(project_id && { project_id: project_id })
        },
      });
      setValues([]) 
    },
  });

  useAIEventHandler(AI_updateCredential, {
    onSuccess: () => {
      handleCloseAction();
      AI_getAllCredential.refetchAction({
        params: {
          id: getUserData?.data?.user?.employee_id,
          page: 0,
          limit: 10,
          q: "",
          ...(project_id && { project_id: project_id })
        },
      });
      setValues([]) 
    },
  });
  function handleFileUpload(event) {
    let file = event.target.files[0];
    const emptyExtensionCheck = file.name.includes(".");
    let fileExtension = emptyExtensionCheck ? file.name.split(".").pop().toLowerCase() : "txt";

    if ( fileExtension !== "jpg" && fileExtension !== "jpeg" && fileExtension !== "png" && fileExtension !== "pem" && fileExtension !== "ppk" && fileExtension !== "txt" ) {
      
      return store.dispatch({
        type: SEND_NOTIFICATION,
        payload: {
          message: "Only Images , txt , ppk  and pem files are allowed ! ",
          variant: "error",
        },
      });
      
    }
    
    setValues((prevState) => [...prevState, file]);
    
    return store.dispatch({
      type: SEND_NOTIFICATION,
      payload: {
        message: " File Uploaded Successfully ",
        variant: "success",
      },
    });
  }

  const urlToName = (file) =>  {
    let modifiedFile
    if (file.includes("%28")) {
      modifiedFile = decodeURIComponent(file).replace(/%28/g, '(').replace(/%29/g, ')');
      return modifiedFile
    } else if (file.includes("%2525")) {
      modifiedFile = decodeURIComponent(file).replace(/%252528/g, '(').replace(/%252529/g, ')');
      return modifiedFile
    }
    return file
  }

  React.useEffect(() => {
   if (isEdit && data && data.credential_file_url && editValues) {
      const dataFilesUrl = data.credential_file_url;
      const editedFiles = editValues;

      const deleted = dataFilesUrl.filter(
       (file) =>  !editedFiles.includes(file)
      );
      setDeletedFiles(deleted)
    } else { 
      setDeletedFiles([])
    }
  }, [editValues, data, isEdit]);

  return (
    <Dialog open={open} classes={{ paper: classes.dialog }}>
      <DialogTitle>
        <div className={classes.hrmsRoleDialogTitle}>
          <CoPresentOutlinedIcon />
          <Typography variant="h4" className={classes.hrmsRoleDialogTitleText}>
            {!readOnly && (data ? "Update" : "Add")} Credential
          </Typography>
        </div>
        <IconButton
          aria-label="close"
          onClick={
            () => { 
              handleCloseAction();
              setValues([]) 
            }
          }
          className={classes.roleCloseIcon}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <CommonDropDown
          options={credentialTypeOptions.map((type) => ({
            id: type,
            label: type.charAt(0).toUpperCase() + type.slice(1),
          }))}
          disabled={readOnly}
          onChangeAction={(event) => setCredentialType(event.target.value)}
          selectedValue={credentialType}
          label="Credential Type"
          defaultValue={credentialTypeOptions[0]}
        />
        <CommonTexField
          name="title"
          placeholder="Enter Title"
          value={textValues?.title}
          onChange={handleChange}
          label="Title"
          required
          disabled={readOnly}
          error={error.titleErr}
          helperText={error.titleErr && "Title is required"}
        />
        <CommonAutocomplete
          label="Project"
          name="project"
          value={project}
          fullWidth
          disabled={readOnly}
          options={projectData?.data ?? []}
          onChange={(e, newVal) => {
            setProject(newVal);
          }}
          required
          getOptionLabel={(project) => project?.title}
          inputPlaceholder="Select project"
        />
        {getUserData?.data?.user?.is_admin && (
          <CommonAutocomplete
            options={employeeData?.data}
            value={selectEmployee}
            getOptionLabel={(data) => `${data?.first_name} ${data?.last_name}`}
            label="Employee"
            name="employee"
            disabled={readOnly}
            fullWidth
            required
            inputPlaceholder="Select Employee"
            onChange={(e, newVal) => {
              setSelectEmployee(newVal);
            }}
          />
        )}
        {credentialType === "git" && (
          <>
            <CommonTexField 
              placeholder="Enter repository"
              name="repo"
              value={textValues?.repo === "undefined" || textValues?.repo === undefined || textValues?.repo === undefined ? null :  textValues?.repo}
              label="Repository"
              onChange={handleChange}
              disabled={readOnly}
              InputProps={{
                endAdornment:
                  data &&
                  textValues?.repo &&
                  (copied === "repo" ? (
                    <TaskAltIcon color="primary" />
                  ) : (
                    <CopyToClipboard
                      text={textValues?.repo}
                      onCopy={(e, s) => handleCopyButton("repo")}
                    >
                      <ContentCopyIcon
                        style={{ cursor: "pointer" }}
                        color="primary"
                      />
                    </CopyToClipboard>
                  )),
              }}
            />
          </>
        )}
        {credentialType === "website" && (
          <CommonTexField
            placeholder="Enter URL"
            name="url"
            label="URL"
            value={textValues?.url}
            onChange={handleChange}
            disabled={readOnly}
            InputProps={{
              endAdornment:
                data &&
                textValues?.url &&
                (copied === "url" ? (
                  <TaskAltIcon color="primary" />
                ) : (
                  <CopyToClipboard
                    text={textValues?.url}
                    onCopy={(e, s) => handleCopyButton("url")}
                  >
                    <ContentCopyIcon
                      style={{ cursor: "pointer" }}
                      color="primary"
                    />
                  </CopyToClipboard>
                )),
            }}
          />
        )}

        {credentialType === "server" && (
          <>
            <CommonTexField
              placeholder="Enter host"
              name="host"
              label="Host"
              value={textValues?.host}
              onChange={handleChange}
              disabled={readOnly}
              InputProps={{
                endAdornment:
                  data &&
                  textValues?.host &&
                  (copied === "host" ? (
                    <TaskAltIcon color="primary" />
                  ) : (
                    <CopyToClipboard
                      text={textValues?.host}
                      onCopy={(e, s) => handleCopyButton("host")}
                    >
                      <ContentCopyIcon
                        style={{ cursor: "pointer" }}
                        color="primary"
                      />
                    </CopyToClipboard>
                  )),
              }}
            />
            <CommonTexField
              placeholder="Enter port"
              name="port"
              label="Port"
              value={textValues?.port}
              onChange={handleChange}
              disabled={readOnly}
              InputProps={{
                endAdornment:
                  data &&
                  textValues?.port &&
                  (copied === "port" ? (
                    <TaskAltIcon color="primary" />
                  ) : (
                    <CopyToClipboard
                      text={textValues?.port}
                      onCopy={(e, s) => handleCopyButton("port")}
                    >
                      <ContentCopyIcon
                        style={{ cursor: "pointer" }}
                        color="primary"
                      />
                    </CopyToClipboard>
                  )),
              }}
            />
          </>
        )}
        <CommonTexField
          placeholder="Enter username"
          name="username"
          label="Username"
          value={textValues?.username}
          onChange={handleChange}
          disabled={readOnly}
          InputProps={{
            endAdornment:
              data &&
              textValues?.username &&
              (copied === "username" ? (
                <TaskAltIcon color="primary" />
              ) : (
                <CopyToClipboard
                  text={textValues?.username}
                  onCopy={(e, s) => handleCopyButton("username")}
                >
                  <ContentCopyIcon
                    style={{ cursor: "pointer" }}
                    color="primary"
                  />
                </CopyToClipboard>
              )),
          }}
        />
        <CommonTexField
          placeholder="Enter password"
          name="password"
          label="Password"
          value={textValues?.password}
          onChange={handleChange}
          disabled={readOnly}
          InputProps={{
            endAdornment:
              data &&
              textValues?.password &&
              (copied === "password" ? (
                <TaskAltIcon color="primary" />
              ) : (
                <CopyToClipboard
                  text={textValues?.password}
                  onCopy={(e, s) => handleCopyButton("password")}
                >
                  <ContentCopyIcon
                    style={{ cursor: "pointer" }}
                    color="primary"
                  />
                </CopyToClipboard>
              )),
          }}
        />

        {credentialType === "git" && (
          <CommonTexField
            placeholder="Enter access-token"
            name="token"
            label="Access-token"
            value={textValues?.token}
            onChange={handleChange}
            disabled={readOnly}
            InputProps={{
              endAdornment:
                data &&
                textValues?.token &&
                (copied === "token" ? (
                  <TaskAltIcon color="primary" />
                ) : (
                  <CopyToClipboard
                    text={textValues?.token}
                    onCopy={(e, s) => handleCopyButton("token")}
                  >
                    <ContentCopyIcon
                      style={{ cursor: "pointer" }}
                      color="primary"
                    />
                  </CopyToClipboard>
                )),
            }}
          />
        )}
        <CommonTexField
          placeholder="Enter notes"
          name="notes"
          label="Notes"
          value={textValues?.notes}
          onChange={handleChange}
          rows={5}
          multiline
          disabled={readOnly}
        />
        <Grid
          container
          spacing={2}
          style={{
            marginTop: 4,
            marginBottom: "10px",
            display: "flex",
            flexDirection: "row",
            width: "100%",
          }}
        >
          {/* <Grid item md={12} > */}
          <Typography
            style={{
              marginTop: "20px",
              marginLeft: "16px",
              fontSize: "0.92rem"
            }}
          >
            {readOnly ? "Attached Files  " : "Attach Files  "}
          </Typography>
          {/* </Grid> */}
          
          {readOnly === false && <Grid item md={6} className={classes.imageAddItem}>
            <label htmlFor="attach_files" style={{ cursor: "pointer" }}>
              <input
                type="file"
                accept=".txt, .jpg, .jpeg, .png, .pem, .ppk"
                // accept="image/* application/pdf"
                id="attach_files"
                name="attach_files"
                onChange={handleFileUpload}
                multiple
                style={{ display: "none" }}
              />
              <div>
                <CloudUploadOutlinedIcon color="primary" />
                {/* <AddIcon fontSize="medium" color="primary" /> */}
              </div>
            </label>
          </Grid>}

        </Grid>
        <Grid item md={12}>
          {data &&
            editValues.map((file, index) => {
              const url = new URL(file);
              const fileName = url.pathname.split("/").pop();
              const newName = urlToName(fileName);
              return (
                <Grid key={index} className={classes.fileItems}>
                  <Typography
                    style={{
                      marginLeft: "10px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      alignItems: "flex-start",
                    }}
                  >
                    {newName}
                  </Typography>
                  <div>
                  <IconButton
                    onClick={() => window.open(file, "_blank")} 
                    // style={{ marginRight: "10px" }}
                  >
                    <DownloadIcon />
                  </IconButton>
                  {readOnly === false && <IconButton
                     onClick={() => {
                      const filteredValues = editValues.filter((_, idx) => idx !== index); 
                      setEditValues(filteredValues); 
                    }}
                    style={{ marginRight: "10px" }}
                  >
                   <CloseIcon />
                  </IconButton>}
                 </div>     
                </Grid>
              );
            })}
          {values &&
            values?.map((file, index) => (
              <Grid key={index} className={classes.fileItems}>
                <Typography
                  style={{
                    marginLeft: "10px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    justifyContent: "center",
                    alingItems: "flex-start",
                  }}
                >
                  {file?.name}
                </Typography>
                <div>
                <IconButton
                  onClick={() =>
                    window.open(URL.createObjectURL(file), "_blank")
                  }
                  // style={{ marginRight: "10px" }}
                >
                  <DownloadIcon />
                </IconButton>
                 <IconButton
                     onClick={() => {
                      const filteredValues = values.filter((_, idx) => idx !== index); 
                      setValues(filteredValues); 
                    }}
                    style={{ marginRight: "10px" }}
                  >
                   <CloseIcon />
                  </IconButton>
                </div>
              </Grid>
            ))}
        </Grid>
      </DialogContent>
      <DialogActions>
        <CommonButton variant="outlined" onClick={
          () => {
            handleCloseAction()
            setValues([]) 
          } 
          }>
          Cancel
        </CommonButton>
        {!readOnly && (
          <CommonButton
            onClick={handleCreateCredential}
            loading={
              createCredentialReduxData?.loading ||
              updateCredentialReduxData?.loading
            }
            variant="contained"
          >
            {data ? "Update" : "Submit"}
          </CommonButton>
        )}
      </DialogActions>
    </Dialog>
  );
}

export default AddAndEditCredentialModal;
