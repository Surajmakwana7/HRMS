import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Typography,
} from "@mui/material/index";
import { makeStyles } from "@mui/styles/index";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import ConfirmEditDialog from "components/common-component/ConfirmEditDialog";
import React, { useEffect, useState } from "react";
import SpaceDashboardIcon from "@mui/icons-material/SpaceDashboard";
import * as Yup from "yup";
import { useInstance } from "easy-redux-http-call/dist/index";
// import { AI_showProjectEmployeeList } from "APIs/projectEmployee";
import { AI_getUserData } from "APIs/user";
import CommonTexField from "components/common-component/textField";
import CommonAutocomplete from "components/common-component/Autocomplete";
import { useFormik } from "formik";
import { useParams } from "react-router-dom";
import { AI_addBoard, AI_getBoards, AI_updateBoard } from "APIs/board";
import { useAIEventHandler } from "easy-redux-http-call";
import {
  AI_addTask
} from "APIs/projectTask";

const useStyle = makeStyles((theme) => ({
  dialog: {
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

export default function ProjectBoardAddEditPopup(props) {
  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    onAction,
    type = "data",
    board_id,
    editType = "board",
    boardTitle,
  } = props;

  const classes = useStyle();
  const { project_id } = useParams();
  const getUserData = useInstance(AI_getUserData);
  const addBoard = useInstance(AI_addBoard);

  const initialValues = {
    project_id: parseInt(project_id),
    title: editType === "board" && actionType === "edit" ? boardTitle : "",
    description: "",
    user_id: getUserData?.data?.user?.id,
  };

  const validationSchema = Yup.object().shape({
    title: Yup.string()
      .required("Title is required.")
      .test(
        "is-valid-title",
        "Title cannot be empty or only whitespace",
        (value) => {
          if (value !== "" && value !== undefined && value !== null) {
            return value.trim().length > 0 && /[a-zA-Z0-9]/.test(value);
          } else return;
        }
      ),
    // description: Yup.string().required("Please enter description"),
    // project_id: Yup.number().required("Project is not defined"),
  });

  // const allProjects = useInstance(AI_showProjectEmployeeList);

  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
  // const [project, setProject] = React.useState({ title: "" });
  // const [title, setTitle] = React.useState("");
  // const [description, SetDescription] = React.useState("");

  const confirmEditAction = (status) => {};

  // useAIEventHandler({
  //   onSuccess: (res) => {
  //     console.log("res", res);
  //   },
  // });

  // useEffect(() => {
  //   AI_showProjectEmployeeList.call({
  //     urlParams: { id: getUserData?.data?.user?.employee_id },
  //   });
  // }, []);


  const handleBoardAction = () => {
    if (editType === "task") {
      const body = {
        title: values.title,
        user_id: getUserData?.data?.user?.id,
        project_id: project_id,
        board_id: board_id,
        task_priority_id: 2,
      };
      AI_addTask.call({
        params: body,
      });
    } else if (editType === "board") {
      if (actionType === "add") {
        AI_addBoard.call({
          params: values,
        });
      } else {
        AI_updateBoard.call({
          urlParams: {
            id: board_id,
          },
          params: {
            title: values.title,
            project_id: Number(project_id),
            user_id: getUserData?.data?.user?.id,
          },
        });
      }
    }
    // handleCloseAction();
  };
  useAIEventHandler(AI_addBoard, {
    onSuccess: (res) => {
        AI_getBoards.call({
              params: {
                project_id: project_id,
                user_id: getUserData?.data?.user?.id,
              },
            });
      handleCloseAction();
    },
  });
  useAIEventHandler(AI_addTask, {
    onSuccess: (res) => {
      handleCloseAction();
    },
  });
  useAIEventHandler(AI_updateBoard, {
    onSuccess: (res) => {
      handleCloseAction();
    },
  })

  const {
    handleSubmit,
    handleChange,
    errors,
    touched,
    setErrors,
    handleBlur,
    values,
    setFieldValue,
  } = useFormik({
    initialValues: initialValues,
    validationSchema: validationSchema,
    onSubmit: handleBoardAction,
  });

  return (
    <Dialog
      open={openStatus}
      classes={{
        paper: classes.dialog,
      }}
      fullWidth
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
       // onSubmit={() => handleSubmit()}
      >
        <DialogTitle>
          <div className={classes.hrDilaogTitle}>
            <SpaceDashboardIcon />
            <Typography variant="h4" className={classes.hrDilaogSubTitle}>
              {editType === "board" && actionType === "edit" ? "Update" : "Add"}{" "}
              {editType === "task" ? "Task" : " Project Board"}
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
          <CommonTexField
            value={values.title}
            onChange={handleChange}
            onBlur={handleBlur}
            required
            error={touched?.title && errors?.title}
            helperText={touched?.title && errors?.title}
            handleBlur={handleBlur}
            name="title"
            label="Title"
            placeholder="Enter Title"
          />
          {editType !== "task" && (
            <CommonTexField
              value={values.description}
              onChange={handleChange}
              onBlur={handleBlur}
              // required
              error={touched?.description && errors?.description}
              helperText={touched?.description && errors?.description}
              name="description"
              label="Description"
              placeholder="Enter Description"
              multiline
              rows={5}
            />
          )}
        </DialogContent>

        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            // loading={
            //   addProjectEmployeeReduxState.loading ||
            //   updateProjectEmployeeReduxState.loading ||
            //   logoLoading
            // }
            variant="contained"
            type="submit"
            loading={addBoard.loading}
          >
            {actionType === "add" ? "Add"  : "Update"}
          </CommonButton>
        </DialogActions>

        <ConfirmEditDialog
          openStatus={showConfirmDialog}
          confirmAction={confirmEditAction}
          confirmText={`Are you sure you want to Update the Board ?`}
        />
      </form>
    </Dialog>
  );
}
