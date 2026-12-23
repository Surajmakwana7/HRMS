import React from "react";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
} from "@mui/material";
import CommonButton from "components/common-component/Button";
import CloseIcon from "@mui/icons-material/Close";
import { makeStyles } from "@mui/styles";
import CommonTexField from "components/common-component/textField";
import { useFormik } from "formik";
import * as yup from "yup";
import { AI_addSlackId, AI_technicalEmployeeView } from "APIs/employee";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";
import { Typography } from "../../../../node_modules/@mui/material/index";
import { useLocation } from "../../../../node_modules/react-router-dom/dist/index";

const useStyle = makeStyles((theme) => ({
  dialog: {
    [theme.breakpoints.down("md")]: {
      width: "50%",
    },
    width: "30%",
  },
  dialogContent: {
    display: "flex",
    gap: "10px",
    justifyContent: "center",
  },
  dialogContentText: {
    color: "rgb(var(--color-text))",
    marginTop: 15,
  },
  hrCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  hrIconBtn: {
    textAlign: "center",
  },
  hrActionBtn: {
    justifyContent: "center",
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
}));

const AddSlackIdDialog = ({ handleClose, open, data }) => {
  const classes = useStyle();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);

  const addSlackId = useInstance(AI_addSlackId);

  const handleAddSlackId = () => {
    AI_addSlackId.call({
      params: {
        employee_id: data.id,
        slack_id: values.slack_id,
        slack_personal_id: values.slack_personal_id,
      },
    });
  };

  const validateSchema = yup.object().shape({
    slack_id: yup.string().trim().required("Slack id is required"),
    slack_personal_id: yup
      .string()
      .trim()
      .required("Personal channel slack id is required "),
  });

  const { values, errors, touched, handleBlur, handleSubmit, handleChange } =
    useFormik({
      initialValues: {
        slack_id: data?.slack_id,
        slack_personal_id: data?.slack_personal_id,
      },
      validationSchema: validateSchema,
      onSubmit: handleAddSlackId,
    });

  useAIEventHandler(AI_addSlackId, {
    onSuccess: () => {
      AI_technicalEmployeeView.refetchAction({
        params: {
          page: queryParams.get("page") ?? 0,
          limit: queryParams.get("limit") ?? 100,
          q: queryParams.get("q") ?? "",
          location: queryParams.get("location") ?? null,
          order_by: queryParams.get("order_by") ?? "employee_name",
          sort_by: queryParams.get("sort_by") ?? "asc",
        },
      });
      handleClose();
    },
  });

  return (
    <Dialog
      open={open}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
      classes={{ paper: classes.dialog }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <Typography variant="h4">
              Slack information of {data?.employee_name}
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleClose()}
            className={classes.hrCloseIcon}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <CommonTexField
            placeholder="Enter personal slack channel ID"
            fullWidth
            label="Personal slack channel ID"
            name="slack_id"
            required
            value={values.slack_id}
            onChange={handleChange}
            onBlur={handleBlur}
            error={touched.slack_id && errors.slack_id ? true : false}
            helperText={touched.slack_id && errors.slack_id}
          />
          <CommonTexField
            placeholder="Enter personal slack ID"
            fullWidth
            label="Personal slack ID"
            name="slack_personal_id"
            value={values.slack_personal_id}
            required
            onChange={handleChange}
            onBlur={handleBlur}
            error={touched.slack_id && errors.slack_id ? true : false}
            helperText={touched.slack_id && errors.slack_id}
          />
        </DialogContent>
        <Divider />
        <DialogActions className={classes.hrActionBtn}>
          <CommonButton
            disabled={addSlackId?.loading}
            loading={addSlackId.loading}
            variant="contained"
            type="submit"
          >
            {addSlackId?.loading ? "Loading..." : "Submit"}
          </CommonButton>
          <CommonButton variant="outlined" onClick={() => handleClose()}>
            Cancel
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default AddSlackIdDialog;
