import React from "react";
import { makeStyles } from "@mui/styles";
import { Paper, Typography, Box } from "@mui/material";
import PeopleIcon from "@mui/icons-material/People";
import PrimaryIcon from "./PrimaryIcon";
import { Skeleton } from "@mui/material";

const useStyle = makeStyles((theme) => ({
  rsHomePaper: {
    width: "100%",
    height: "150px",
    borderRadius: "10px !important",
    boxShadow: "none !important",
    cursor: "pointer",
    "&:hover": {
      boxShadow: "8px 4px 11px rgba(38, 94, 172, 0.16) !important",
    },
    "&>div": {
      padding: "22px 19px",
      "&>h2": {
        fontSize: "35px",
      },
      "&>svg": {
        marginBottom: "-28px",
        marginLeft: "30px",
      },
    },
    "&>h4": {
      fontSize: "18px !important",
      marginLeft: "23px",
      color: "#000000",
    },
    "&>h6": {
      fontSize: "14px !important",
      marginLeft: "23px",
      color: "#000000",
    },
  },
}));

const DashboardCard = (props) => {
  const classes = useStyle();

  const {
    title,
    total,
    icon = <PeopleIcon />,
    color = "#ffd54f",
    sx,
    backgroundColor = "#ffecb3",
    iconColor = "primary",
    loading = false,
    ...other
  } = props;

  return !loading ? (
    <Paper
      className={classes.rsHomePaper}
      style={{
        backgroundColor: backgroundColor,
      }}
    >
      <Box display={"flex"} justifyContent={"space-between"}>
        <Typography
          variant="h2"
          style={{
            color: color,
          }}
        >
         {title === "Today's Interviews" ? props?.todaytotal : total}
        </Typography>
        <PrimaryIcon
          width="100px"
          height="58px"
          icon={icon}
          color={iconColor}
        />
      </Box>
      <Typography variant="h4">{title}</Typography>
      {props?.subData && <Typography variant="h6">{ props.subData }</Typography>}
      {title === "Today's Interviews" && <Typography variant="h6">Scheduled Interviews ({props?.total})</Typography>}
      {title === "Scheduled Interviews" && <Typography variant="h6">Today's Interviews ({props?.todaytotal})</Typography>}
      {props.appliedLeaveCount && <Typography variant="h6">This Month's Applied Leaves ({props?.appliedLeaveCount})</Typography>}
    </Paper>
  ) : (
    <Skeleton variant="rectangular" className={classes.rsHomePaper} />
  );
};

export default DashboardCard;
