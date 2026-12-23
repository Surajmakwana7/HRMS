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
import { useInstance } from "easy-redux-http-call";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import * as yup from "yup";
import { useFormik } from "formik";
import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import AnnouncementsOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import { AI_addAnnouncement, AI_getPopupAnnouncementList, AI_updateAnnouncement } from "APIs/announcement";
import moment from "moment";
import { AI_getUserData } from "APIs/user";

const useStyle = makeStyles((theme) => ({
  dialog: {
    position: "absolute",
    width: 500,
    height: "fit-content",
    margin: "auto",
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  dialogProject: {
    position: "absolute",
    top: 50,
    bottom: 50,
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
  clearButton: {
    "& .MuiButtonBase-root.MuiAutocomplete-clearIndicator": {
      marginTop: "-5px",
    },
    "& .MuiButtonBase-root.MuiAutocomplete-popupIndicator": {
      marginTop: "-5px",
    },
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDialogSubTitle: {
    textAlign: "left",
  },
  hrCloseIcon: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  datePickerContainer: {
    display: "flex",
    gap: "5px",
    width: "100%",
    marginTop: "24px",
    flexDirection: "column",
    alignItems: "center",
    marginBottom: -16,
    "& > h6": {
      marginBottom: -11,
      fontSize: "0.7566rem",
    },
    "& > p": {
      width: 240,
      color: "rgb(var(--color-tone-red))",
    },
    [theme.breakpoints.down("md")]: {
      "&>div": {
        width: "100%",
      },
    },
  },
}));

export default function AnnouncementAddandEditPopup(props) {
  const classes = useStyle();

  const {
    openStatus = false,
    handleCloseAction = () => {},
    actionType = "add",
    editData = {},
    type = "data",
  } = props;

  const updateSupplierReduxState = useInstance(AI_updateAnnouncement);
  const addSupplierReduxState = useInstance(AI_addAnnouncement);
  const userData = useInstance(AI_getUserData);

  const validateSchema = yup.object().shape({
    title: yup.string().trim().required("Announcement title is required."),
    description: yup
      .string()
      .trim()
      .required("Announcement description is required."),
    endDate: yup
      .string()
      .trim()
      .required("End date is required")
      .nullable()
      .test("not-in-past", "End date cannot be in the past", function (value) {
        if (value === null) {
          return true;
        }

        const currentDate = moment().startOf("day");
        const selectedDate = moment(value, "YYYY-MM-DD");
        // Compare dates
        return selectedDate.isSameOrAfter(currentDate);
      }),
  });

  /**validation handle */
  // const formValidationSchema = React.useMemo(() => {
  //   console.log("formValidationSchema :>> ");

  //   const schema = yup.object().shape({
  //     title: yup.string().trim().required("Announcement title is required."),
  //     description: yup
  //       .string()
  //       .trim()
  //       .required("Announcement description is required."),
  //   });

  //   if (editData.endDate !== null && editData.endDate !== undefined) {
  //     schema.fields.endDate = yup
  //       .string()
  //       .trim()
  //       .required("End date is required")
  //       .test(
  //         "not-in-past",
  //         "End datase cannot be in the past",
  //         function (value) {
  //           console.log("selected date ", value, selectedDate);
  //           const currentDate = new Date();
  //           currentDate.setHours(0, 0, 0, 0);
  //           const selectedDate = new Date(value.replace(/-/g, "/"));
  //           return selectedDate >= currentDate;
  //         }
  //       );
  //   }

  //   return schema;
  // }, [editData.endDate]);

  /**api call */
  const saveAction = () => {
    if (Object.keys(errors).length === 0) {
      if (actionType === "edit" && type === "data") {
        AI_updateAnnouncement.call({
          urlParams: {
            id: editData.id,
          },
          params: {
            title: values.title,
            description: values.description,
            endDate: values.endDate ? values.endDate : null,
          },
        });
      }
      if (actionType === "add" && type === "data") {
        AI_addAnnouncement.call({
          params: {
            title: values.title,
            description: values.description,
            endDate: values.endDate ? values.endDate : null,
          },
        });
      }
    }
  };
  const handleAdd = (value) => {
    saveAction();
  };
  /**use formik */
  const {
    handleSubmit,
    handleChange,
    errors,
    touched,
    setErrors,
    handleBlur,
    values,
  } = useFormik({
    initialValues:
      actionType === "add"
        ? {
            title: "",
            description: "",
            endDate: !editData.endDate ? null : editData.endDate,
          }
        : {
            title: editData.title,
            description: editData.description,
            endDate: !editData.endDate ? null : editData.endDate,
          },
    validationSchema: validateSchema,
    onSubmit: handleAdd,
  });

  /**event handle */
  useAIEventHandler(AI_addAnnouncement, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      AI_getPopupAnnouncementList.call({
        params: {
          // announcement_id: Is_Read?.announcement_id,
          employee_id: userData?.data?.user?.employee_id,
        },
      });
      handleCloseAction();

    },
    onError: (error, obj) => {
      setErrors(error);
    },
  });
  useAIEventHandler(AI_updateAnnouncement, {
    onStart: (obj) => {},
    onSuccess: (data) => {
      handleCloseAction();
    },
    onError: (error) => {
      setErrors(error);
    },
  });

  function formatDateForInput(date) {
    if (!date) return ""; // Handle null or undefined
    const formattedDate = moment(date).format("YYYY-MM-DD");
    return formattedDate;
  }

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
          <div className={classes.hrDialogTitle}>
            <AnnouncementsOutlinedIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {actionType === "add" ? "Add Announcement" : "Edit Announcement"}{" "}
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
          {type === "data" && (
            <>
              <CommonTexField
                name="title"
                label="Announcement Title"
                placeholder="Enter title"
                value={values?.title}
                required
                onChange={(e) => {
                  handleChange(e);
                }}
                error={
                  touched?.title && errors?.title !== undefined ? true : false
                }
                helperText={touched?.title && errors?.title}
                onBlur={handleBlur}
                />
              <CommonTexField
                label="Date when Announcement Ends"
                type="date"
                disabled={
                  window.location.pathname === "/publicAnnouncement"
                  ? true
                  : false
                }
                name="endDate"
                // value={values?.endDate || ""}
                value={formatDateForInput(values?.endDate)}
                required
                onChange={(e) => {
                  handleChange(e);
                }}
                error={
                  touched.endDate && errors?.endDate !== undefined
                    ? true
                    : false
                }
                helperText={touched.endDate && errors?.endDate}
                onBlur={handleBlur}
              />
              <CommonTexField
                name="description"
                label="Description"
                multiline
                rows={5}
                required
                placeholder="Enter content"
                value={values?.description}
                onChange={(e) => {
                  handleChange(e);
                }}
                error={
                  touched?.description && errors?.description !== undefined
                    ? true
                    : false
                }
                helperText={touched?.description && errors?.description}
                onBlur={handleBlur}
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            loading={
              addSupplierReduxState.loading || updateSupplierReduxState.loading
            }
            variant="contained"
            type="submit"
          >
            {actionType === "add" ? "Add" : "Update"}{" "}
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
}
