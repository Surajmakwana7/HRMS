import React, { useEffect, useState } from "react";
import { makeStyles } from "@mui/styles";
import {
  Typography,
  IconButton,
  Grid,
  Dialog,
  Button,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import moment from "moment";
import NoDataFound from "components/common-component/NoDataFound";
import { ReactComponent as FullScreen } from "../../assets/images/icons/full_screen.svg";
import { ReactComponent as Download } from "../../assets/images/icons/download.svg";
import AttachmentViewer from "components/Kanban/Card/CardDetails/AttachmentViewer";

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: theme.palette.primary.main,
    color: "rgb(var(--color-on-primary))",
    padding: theme.spacing(2),
  },
  dialogContent: {
    padding: theme.spacing(2),
  },
  dialogItem: {
    height: "max-content"
  },
  detailItem: {
    border: "1px solid rgb(var(--color-border))",
    borderRadius: "4px",
    padding: theme.spacing(1.5),
    backgroundColor: "rgb(var(--color-surface))",
    transition: "box-shadow 0.3s",
    "&:hover": {
      boxShadow: "0 2px 8px rgb(var(--color-black) / 0.1)",
    },
    overflowWrap: "break-word",
    height: "100%"
  },
  detailKey: {
    fontWeight: "bold",
    fontSize: "1.1em",
  },
  detailValue: {
    marginTop: theme.spacing(0.5),
    color: "rgb(var(--color-muted))",
    "& > p > pre": {
      margin: '0',
      fontSize: "0.875rem",
      lineHeight: "1.57",
      fontFamily: "Public Sans, sans-serif",
      fontWeight: "400",
    }
  },
  dialogTextContent: {
    padding: "0px 16px",
    maxHeight: "250px"
  },
  dateContainer: {
    display: "flex",
    justifyContent: "flex-end",
    marginBottom: theme.spacing(1),
  },
  dateText: {
    fontSize: "0.9em",
    marginLeft: theme.spacing(2),
    // "& .logdate": {
    //   color: '#777',
    // },
  },
  dateBox: {
    padding: theme.spacing(1),
    backgroundColor: "rgb(var(--color-page))",
    borderRadius: "4px",
    display: "flex",
    marginLeft: "auto",
    marginTop: "8px"
  },
  noDataFound: {
    display: 'flex',
    alignItems: "center",
    width: "100%",
    justifyContent: "center"
  },
  filesContainer: {
    position: "relative",
    border: "1px solid rgb(var(--color-border))",
    borderRadius: "8px",
    "& > .filedata": {
      width: "100%",
      height: "100%",
      minWidth: "200px",
      minHeight: "100px"
    },
    "& > .actionfilesbtn": {
      position: "absolute",
      top: "0px",
      right: "0px",
    }
  },
  fileMainContainer: {
    display: "flex",
    gap: "10px",
    overflow: "auto"
  }
}));

export default function LogsViewTable({ open, setOpen, logViewData }) {
  const classes = useStyles();
  const [detailsData, setDetailsData] = useState([]);
  const [openViewer, setOpenViewer] = useState(false);
  const [attackmentIndex, setAttachmentIndex] = useState(null);
  const [attackmentdata, setAttachmentdata] = useState(null);

  const handleClose = () => {
    setOpen(false);
  };
  const headLabel = () => {
    const keyandvalue = [];

    if (
      logViewData?.record &&
      typeof logViewData.record === "object" &&
      !Array.isArray(logViewData.record) &&
      !logViewData?.record?.blocks
    ) {
      if (logViewData.record?.dataValues) {
        Object.entries(logViewData.record?.dataValues).forEach(
          ([key, value]) => {
            keyandvalue.push({ key, value });
          }
        );
      } else {
        Object.entries(logViewData.record).forEach(([key, value]) => {
          keyandvalue.push({ key, value });
        });
      }
    } else if (
      Array.isArray(logViewData.record) &&
      !logViewData?.record?.blocks
    ) {
      logViewData.record.forEach((item) => {
        if (item?.dataValues) {
          Object.entries(item.dataValues).forEach(([key, value]) => {
            keyandvalue.push({ key, value });
          });
        } else {
          if (!logViewData?.record?.length) {
            Object.entries(item).forEach(([key, value]) => {
              keyandvalue.push({ key, value });
            });
          }
        }
      });
    } else {
      if (logViewData?.record) {
        if (logViewData?.success_status === "success") {
          keyandvalue.push({
            key: "Affected Record",
            value: logViewData?.record,
          });
        } else {
          keyandvalue.push({ key: "Error Response", value: logViewData?.record });
        }
      }
    }

    if (logViewData?.relatedData) {
      if (logViewData?.relatedData?.length) {
        logViewData.relatedData.forEach((item) => {
          Object.entries(item).forEach(([key, value]) => {
            keyandvalue.push({ key, value });
          });
        });
      } else {
        Object.entries(logViewData.relatedData).forEach(([key, value]) => {
          keyandvalue.push({ key, value });
        });
      }
    }

    const excludeSomedata = [
      "createdAt",
      "updatedAt",
      "id",
      "is_deleted",
      "is_parent",
      "assetsItemId",
      "assetsBrandId",
      "oldBoardId",
      "cv",
      "entityMap"
    ];
    const exludeForifBlank = ['updatedAt','createdAt','deletedAt', 'date_of_birth', 'action_by', 'created_by', 'updated_by', 'deleted_by'] 

    function excludeKeys(key) {
      return /_id$/.test(key) || /_file$/.test(key) || /_files$/.test(key);
    }

    const isValidDate = (input) => {
      if (typeof input === 'number' || (!isNaN(input) && !isNaN(parseFloat(input)))) {
        return false;
      }
    
      const date = moment(input);
      return date.isValid();
    };

    const displayStringWithObjectdata = keyandvalue.flatMap((item) => {
      let parsedData = null;
    
      try {
        if (typeof item.value === "string") {
          parsedData = JSON.parse(item.value);
        }
      } catch (error) {
        console.error("Failed to parse JSON:", error);
      }
      if (parsedData && typeof parsedData === "object") {
        return Object.entries(parsedData).map(([key, value]) => ({
          key: key === 'blocks' ? 'Text' : key,
          value,
        }));
      }
    // if (isValidDate(item.value) && typeof item.value === "string") {
    //   return [{ key: item.key, value: moment(item.value).format("DD MMMM YYYY, h:mm:ss a") }]
    // }
    // validate date with format ISO !
    if (typeof item.value === "string" && isValidDate(item.value)) {
      const date = moment(item.value, moment.ISO_8601, true); // Validate using strict ISO format
      if (date.isValid()) {
        return [
          { key: item.key, value: date.format("DD MMMM YYYY, h:mm:ss a") },
        ];
      }
    }

      return [{ key: item.key, value: item.value }];
    });
    
    const finalViewableData = displayStringWithObjectdata.filter(
      (item) => !excludeSomedata.includes(item.key) && !excludeKeys(item.key)
    )

    const imageExtensions = /\.(jpg|jpeg|png|gif)$/i;
    const videoExtensions = /\.(mp4|avi|mov|webm)$/i;

    const filteredViewableData = finalViewableData.filter((item) => {
      if (exludeForifBlank.includes(item.key) && !item.value) {
        return false;
      }
      if (
        (imageExtensions.test(item.value) ||
          videoExtensions.test(item.value)) &&
        !/^https?:\/\//i.test(item.value)
      ) {
        return false;
      }
      return true;
    });

    setDetailsData(filteredViewableData);
  };

  useEffect(() => {
    headLabel();
  }, [logViewData]);

  const checkFileType = (filePath) => {
    if (filePath) {
        const path = Array.isArray(filePath) ? filePath[0] : filePath
        const imageExtensions = /\.(jpg|jpeg|png|gif)$/i;
        const videoExtensions = /\.(mp4|avi|mov|webm)$/i;
        const isHttpUrl = /^(http|https):\/\//i.test(filePath);

        let isMapUrl = false;
        if (isHttpUrl) {
            isMapUrl =
                filePath.includes("maps.app.goo.gl") ||
                filePath.includes("maps.google.com");
        }

        if (isMapUrl) {
            return "map";
        } else if (isHttpUrl) {
            const cleanPath = path.split('?')[0];
            if (imageExtensions.test(cleanPath)) {
                return "image";
            } else if (videoExtensions.test(cleanPath)) {
                return "video";
            }
        } 
    }
};

  const getfinalDataValue = (data, key) => {
    if (data === undefined || data === null) return "--";
    const hasSomeValue = [
      { value: "0", result: "No" },
      { value: "1", result: "Yes" },
      { value: 0, result: "No" },
      { value: 1, result: "Yes" },
    ];
    const hasindex = /_index$|_FullDay$|_Leaves$|_HalfDay$|index$|_count$/.test(
      key
    );
    const found = hasindex
      ? null
      : hasSomeValue.find((res) => res.value === data);
  
    const containsNewline = (str) => /\r\n|\n/.test(str);
  
    if (found) {
      return containsNewline(found.result) ? (
        <pre>{found.result}</pre>
      ) : (
        found.result
      );
    } else if (containsNewline(data)) {
      return <pre>{data || '--'}</pre>;
    } else {
      return data || '--';
    }
  };

  const openAttachmentViewer = (index, data) => {
    setAttachmentdata(data)
    setAttachmentIndex(index);
    setOpenViewer(true);
  };
  
  const closeAttachment = () => {
    setAttachmentIndex(null);
    setOpenViewer(false);
  };

  const imageOrVideoContent = (type, data) => {
    const arrayData = Array.isArray(data) ? data : [data];

    return (
      <div className={classes.fileMainContainer}>
        {arrayData.map((url, index) => {
          const fileType = checkFileType([url]);
          return (
            <div key={index} className={classes.filesContainer}>
              {fileType === "image" ? (
                <img
                  className="filedata"
                  src={url}
                  alt="media"
                  style={{ maxWidth: "100%" }}
                />
              ) : (
                <video
                  className="filedata"
                  controls
                  style={{ maxWidth: "100%" }}
                >
                  <source src={url} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
              )}
              <div className="actionfilesbtn">
                <IconButton onClick={() => openAttachmentViewer(index, arrayData)}>
                  <FullScreen style={{ color: "rgb(var(--color-white))" }} />
                </IconButton>
                <IconButton onClick={() => window.open(url)}>
                  <Download style={{ color: "rgb(var(--color-white))" }} />
                </IconButton>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderMedia = (data, key) => {
    const fileType = checkFileType(data);
    const typeofData = typeof data;
    let parsedData;

    try {
      parsedData = typeofData === "string" ? JSON.parse(data) : null;
    } catch (error) {
      parsedData = null;
    }

    if (fileType === "image" || fileType === "video") {
      return (
        imageOrVideoContent(fileType, data)
      );
    } else if (parsedData && typeof parsedData === "object") {
      if (parsedData?.blocks) {
        return parsedData?.blocks.map((text) => (
          <Typography>{text?.text}</Typography>
        ));
      } else if (parsedData?.title) {
        return <Typography>{parsedData?.title}</Typography>;
      } else {
        return <Typography>{getfinalDataValue(data, key)}</Typography>;
      }
    } else if (typeofData === "boolean") {
      return <Typography>{String(data)}</Typography>;
    } else if (typeof data === "object") {
      if (data?.blocks) {
        return data?.blocks.map((block, index) => (
          <Typography key={index}>{block?.text || JSON.stringify(block)}</Typography>
        ));
      } else if (Array.isArray(data) && data.length) {
        return data.map((item, index) => (
          <Typography key={index}>{item?.text || JSON.stringify(item)}</Typography>
        ));
      } else if (data?.title) {
        return <Typography>{data?.title}</Typography>;
      } else {
        return <Typography>{getfinalDataValue(JSON.stringify(data), key)}</Typography>;
      }
    } else {
      return <Typography>{ getfinalDataValue(data, key) }</Typography>;
    }
  };

  const createdAt = () => {
    if (logViewData?.relatedData) {
      const response = detailsData.find((data) => data.key === "createdAt");
      return response;
    } else {
      return logViewData?.updatedAt;
    }
  };

  function convertToTitleCase(str) {
    return str
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ").replace(/([A-Z])/g, ' $1')
      .trim();;
  }

  return (
    <Dialog fullWidth maxWidth="lg" open={open} onClose={handleClose}>
      <DialogTitle className={classes.dialogTitle}>
        <Typography variant="h4">User Activity Logs</Typography>
        <IconButton aria-label="close" onClick={handleClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContentText className={classes.dialogTextContent}>
        Here you can review the logs of user activities and their timestamps.
        Use this information for monitoring user behavior and troubleshooting
        issues.
      </DialogContentText>

      <div className={classes.dateBox}>
        <Typography className={classes.dateText}>
          <span>
            <b>Created At:</b>
          </span>{" "}
          <span className="logdate">
            {createdAt
              ? moment(createdAt.value).format("DD MMMM YYYY, h:mm:ss a")
              : "--"}
          </span>
        </Typography>
      </div>

      <DialogContent className={classes.dialogContent}>
        <Grid container spacing={2}>
          {detailsData && detailsData.length ? (
            detailsData.map((data) => (
              <Grid item key={data.key} xs={12} sm={6} md={4} className={classes.dialogItem}z>
                <div className={classes.detailItem}>
                  <Typography className={classes.detailKey}>
                    {convertToTitleCase(data.key)}
                  </Typography>
                  <div className={classes.detailValue}>
                    {renderMedia(data.value, data.key)}
                  </div>
                </div>
              </Grid>
            ))
          ) : (
            <div className={classes.noDataFound}>
              <NoDataFound />
            </div>
          )}
        </Grid>
      </DialogContent>
      {openViewer && (
        <AttachmentViewer
          onClose={closeAttachment}
          attachments={attackmentdata}
          defaultIndex={attackmentIndex}
        />
      )}
    </Dialog>
  );
}
