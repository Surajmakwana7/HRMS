import {
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  Typography,
} from "@mui/material";
import { makeStyles } from "@mui/styles";
import { AI_getAnnouncement } from "APIs/notification";
import { useInstance } from "easy-redux-http-call";
import { useNavigate } from "react-router-dom";
import CloseIcon from "@mui/icons-material/Close";
import AnnouncementIcon from "@mui/icons-material/Announcement";
import moment from "moment";

const useStyle = makeStyles((theme) => ({
  noNotification: {
    textAlign: "center",
    padding: "40px 0px",
  },
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    height: "450px",
    overflowX: "auto",
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDialogIcon: {
    marginTop: "5px",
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
  hrNotiMess: {
    display: "flex",
    justifyContent: "space-between",
    margin: "10px 0px",
    padding: "20px 10px",
    borderRadius: "5px",
  },
  hrPointer: {
    cursor: "pointer",
  },
  hrCreate: {
    color: theme.palette.text.secondary,
    minWidth: "100px",
  },
}));

const NotificationDashBoard = ({
  openStatus,
  announcementMessages,
  handleCloseAction = () => {},
}) => {
  // Css style
  const classes = useStyle();

  // navigate router
  const navigate = useNavigate();

  // data from redux store
  const announcementReduxState = useInstance(AI_getAnnouncement);

  // call notification api if notifcation data is not present in store

  // redirecting funcation
  const handleRedirect = (data, type) => {
    navigate(`employee/${data}/details`);
    localStorage.setItem("employee-view", "Employee-details");
    localStorage.setItem("activeMenuItem", "emplyoee-details");
  };

  return (
    <Dialog open={openStatus} classes={{ paper: classes.dialog }} fullWidth>
      <DialogTitle>
        <div className={classes.hrDialogTitle}>
          <AnnouncementIcon className={classes.hrDialogIcon} />
          <Typography variant="h4" className={classes.hrDialogSubTitle}>
            New Update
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
        {!announcementReduxState.loading &&
          announcementReduxState?.data?.announcement.length === 0 && (
            <Grid className={classes.noNotification}>
              <Typography variant="h4">No Notification</Typography>
            </Grid>
          )}
        {announcementReduxState?.data?.announcement?.map((data) => (
          <>
            <Grid
              className={classes.hrNotiMess}
              sx={{
                backgroundColor: !data.is_read && "rgb(var(--color-primary) / 0.14)",
              }}
            >
              <Typography
                onClick={() => handleRedirect(data.employee_id)}
                className={classes.hrPointer}
              >
                {data.message}
              </Typography>
              <Typography variant="p" className={classes.hrCreate}>
                {moment(data.createdAt).format("DD MMMM yyyy")}
              </Typography>
            </Grid>
            <Divider />
          </>
        ))}
      </DialogContent>
    </Dialog>
  );
};

export default NotificationDashBoard;
