import * as React from 'react';
import { PieChart,pieArcLabelClasses } from '@mui/x-charts/PieChart';
import { makeStyles } from "@mui/styles";
import CloseIcon from "@mui/icons-material/Close";
import DonutSmallIcon from '@mui/icons-material/DonutSmall';
import Loadable from "components/Loadable";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Typography,
} from "@mui/material";
const NoDataFound = Loadable(
  React.lazy(() => import("components/common-component/NoDataFound"))
);
const useStyle = makeStyles((theme) => ({
  dialog: {
    [theme.breakpoints.down("md")]: {
      width: "80%",
    },
    width: "50%",
    minWidth: "40%",
  },
  error: {
    marginTop: "-15px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  dialogTitle: {
    display: "flex",
    gap: "10px",
  },
  closeIconButton: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
  hrTitle: {
    textAlign: "left",
  },
  loading: {
    display: "flex",
    justifyContent: "center",
    width: "280%",
    height: "100px",
    alignItems: "center",
    margin: "15px 0px",
  },
}));
export default function PieChartDailog(
  { 
    openStatus = false, 
    data, 
    handleClose 
  }
  ) {

    const classes = useStyle();
    const dataMock = [
        { id: 0, value: 10, label: 'series A' },
        { id: 1, value: 15, label: 'series B' },
        { id: 2, value: 20, label: 'series C' },
    ];
    const sizing = {
        margin: { right: 5 },
        // width: 200,
        // height: 200,
        // legend: { hidden: false },
      };
    const TOTAL = data ? data.map((item) => item.value).reduce((a, b) => a + b, 0) : 0;

    const propData = data ? data.map(item => ({
      ...item,
      label: `${item.label} - ${(item.value / TOTAL * 100).toFixed(0)}%`
    })) : dataMock;


    const getArcLabel = (params) => {
      const percent = params.value / TOTAL;
      if (params.value === 0) {
        return null;
      } else {
        return `${(percent * 100).toFixed(0)}%`;
      }
    };
    function convertTime(milliseconds) {
      if (milliseconds.value === 0) {
        return 0;
      }
      var hours = Math.floor(milliseconds.value / (1000 * 60 * 60));
      var minutes = Math.floor((milliseconds.value % (1000 * 60 * 60)) / (1000 * 60));
      var result = "";
      if (hours > 0) {
        result += hours + " hours ";
      }
      if (minutes > 0 || hours === 0) {
        result += minutes + " minutes";
      }
      return result;
    }
  return (
    <>
      <Dialog open={openStatus} classes={{ paper: classes.dialog }} fullWidth > 
        <DialogTitle>
          <div className={classes.dialogTitle}>
            <DonutSmallIcon />
            <Typography variant="h4" className={classes.hrTitle}>
              Graph View
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleClose()}
            className={classes.closeIconButton}
            color="error"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        {openStatus && data.length === 0 ? (
          // <Grid>
          //   <Typography variant="h6" className={classes.loading}>
          //     Fetching data...
          //   </Typography>
          // </Grid>
          <NoDataFound />
        ) : (
          <DialogContent>
          <PieChart
            series={[
              {
                data : propData,
                valueFormatter:convertTime,
                // arcLabel: getArcLabel,
                // paddingAngle: 1,
                // outerRadius: 150,
                cx: 160,
                highlightScope: { 
                  faded: 'global', 
                  highlighted: 'item',
              },
              faded: { 
                  innerRadius: 30, 
                  additionalRadius: -30, 
                  color: "rgb(var(--color-muted))" 
              },
              },
            ]}
            sx={{
              [`& .${pieArcLabelClasses.root}`]: {
                fill: "rgb(var(--color-white))",
                fontSize: 14,
                fontWeight:'bold'
              },
            }}
            {...sizing}
            height={200}
          />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}