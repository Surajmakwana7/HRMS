import { getColorFromId, isLightColor } from "utils/colors";
import { PRIORITIES, TAGS } from "themes/colors";
import React, { useEffect, useRef, useState, useCallback } from "react";
import CheckOutlinedIcon from "@mui/icons-material/CheckOutlined";
import CloseIcon from "@mui/icons-material/Close";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { ReactComponent as Status } from "../../../../assets/images/icons/status.svg";
import { ReactComponent as ClockIcon } from "../../../../assets/images/icons/clockIcon.svg";
import { ReactComponent as Assign } from "../../../../assets/images/icons/assign.svg";
import { ReactComponent as AddMore } from "../../../../assets/images/icons/add_more.svg";
import { ReactComponent as Priority } from "../../../../assets/images/icons/priority.svg";
import { ReactComponent as Tags } from "../../../../assets/images/icons/tags.svg";
import { ReactComponent as Delete } from "../../../../assets/images/icons/DeleteIcon.svg";
import { ReactComponent as DraftEdior } from "../../../../assets/images/icons/draftEditor.svg";
import { ReactComponent as FullScreen } from "../../../../assets/images/icons/full_screen.svg";
import { ReactComponent as Download } from "../../../../assets/images/icons/download.svg";
import { ReactComponent as EditSvg } from "../../../../assets/images/icons/EditIcon.svg";
import { ReactComponent as DeleteFile } from "../../../../assets/images/icons/delete_file.svg";
import { ReactComponent as ThreeDot } from "../../../../assets/images/icons/three_dotIcon.svg";
import { ReactComponent as DraftEditorIcon } from "../../../../assets/images/icons/editorDraft.svg";
import { ReactComponent as Comment } from "../../../../assets/images/icons/commentIcon.svg";
import { ReactComponent as WorkingProject } from "../../../../assets/images/icons/WorkingProject.svg";
import { FileCopy } from '@mui/icons-material'; // MUI File Icon
import commonFileIcon from "../../../../assets/images/icons/dummyFile.png";
import DeleteIcon from "@mui/icons-material/Delete"; // Import Delete Icon
import CircularProgress from "@mui/material/CircularProgress";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import PauseCircleIcon from "@mui/icons-material/PauseCircle";
import { LinearProgress } from "@mui/material";
import ClearIcon from '@mui/icons-material/Clear';
import { Snackbar, Alert } from '@mui/material';

import SendIcon from "@mui/icons-material/Send";
import {
  AI_getLabels,
  AI_addLabel,
  AI_updateLabel,
  AI_deleteLabel,
} from "APIs/ProjectLabel";
import { AI_addLabelRelations } from "APIs/projectLabelRelations";
import { AI_getPriority } from "APIs/projectPriority";
import clsx from "clsx";
import KanbanTextField from "components/Kanban/TextFields/KanbanTextField";
import CommonToolTip from "components/common-component/Tooltip";
import CommonTexField from "components/common-component/textField";
import AttachmentViewer from "./AttachmentViewer";
import getStatementFromType from "../../../../utils/HelperFuncation";
import AttachmentIcon from "@mui/icons-material/Attachment";
import DownloadIcon from "@mui/icons-material/Download";
import ConfirmDeleteDialog from "components/common-component/ConfirmDeleteDialog";
import ReplayIcon from "@mui/icons-material/Replay";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import CommonAutocomplete from "components/common-component/Autocomplete";
import {
  Avatar,
  Button,
  Checkbox,
  Box,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Popover,
  Popper,
  Tooltip,
  Typography,
  Card,
  CardMedia,
  Chip,
  ClickAwayListener,
  Drawer,
  FormControlLabel,
  Radio,
} from "@mui/material/index";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { makeStyles } from "@mui/styles/index";
import {
  useAIEventHandler,
  useInstance,
} from "easy-redux-http-call/dist/index";
import {
  AI_addComment,
  AI_deleteComment,
  AI_updateComment,
} from "APIs/projectComment";
import { AI_getUserData } from "APIs/user";
import moment from "moment/moment";
import {
  AI_getEmployeeList,
  AI_getEmployeeByProjectList,
  AI_employeeWithName,
} from "APIs/employee";
import {
  AI_deleteTask,
  AI_getTasks,
  AI_undoArchivedTask,
  AI_updateTask,
  AI_uploadTaskFiles,
} from "APIs/projectTask";
import {
  AI_taskAssignToMember,
  AI_deleteAssignment,
  AI_taskAssingAndWorkingMember,
} from "APIs/projectTaskAssignment";
import { AI_get_taskActions } from "APIs/projectTaskActions";
import { AI_getBoards } from "APIs/board";
import Dropzone from "components/common-component/Dropzone/Dropzone";
import DraftEditor from "../../../../pages/Project/Draft/Draft";
import MentionTextField from "components/Kanban/TextFields/MetionTextField";
import { useNavigate, useParams } from "../../../../../node_modules/react-router-dom/dist/index";
import { AI_setWorkingProject, AI_showProjectEmployeeList } from "APIs/projectEmployee";
const useStyle = makeStyles((theme) => ({
  dialog: {
    backgroundColor: "rgb(var(--color-surface))",
    padding: "10px",
    width: 900,
    // height: "auto",
    boxShadow:
      "0px 2px 5px -1px rgb(var(--color-black) / 0.25), " /* First shadow */ +
      "0px 1px 3px -1px rgb(var(--color-black) / 0.3)",
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
    height: "-webkit-fill-available",
    // maxHeight: "calc(100vh - 320px)",
  },
  dialog_content: {
    marginBottom: "62px !important",
    display: "flex",
    flexDirection: "row",
    gap: "10px",
  },
  card__action__btn_container: {
    display: "flex",
    justifyContent: "space-evenly",
    flexDirection: "column",
    // width: "40vw",
    gap: "10px",
    overflowX: "hidden",
  },
  card_button: {
    // border: "1px solid black",
    height: "2rem",
    width: "90%",
    display: "flex",
    flexDirection: "row",
    justifyContent: "start",
    alignItems: "center",
    padding: "0px 20px",
    "&:hover": {
      // backgroundColor: "#091e4224",
    },
    color: "rgb(var(--color-text))",
  },
  share_task:{
    marginTop:"20px",
    marginBottom:"10px",
    height: "2rem",
    width: "90%",
    display: "flex",
    flexDirection: "row",
    justifyContent: "start",
    alignItems: "center",
    padding: "0px 20px",
    "&:hover": {
      // backgroundColor: "#091e4224",
    },
    color: "rgb(var(--color-text))",
  },
  add_more: {
    color: "rgb(var(--color-muted)) !important",
    height: "2rem",
    width: "fit-content",
    display: "flex",
    flexDirection: "row",
    justifyContent: "start",
    alignItems: "center",
    padding: "0px 20px",
    bottom: "2px",
    right: "12px",
    fontWeight: "600",
    textTransform: "none",
    "&:hover": {
      backgroundColor: "none",
    },
  },
  card_discard_button: {
    height: "2rem",
    width: "fit-content",
    display: "flex",
    flexDirection: "row",
    justifyContent: "start",
    alignItems: "center",
    padding: "0px 20px",
    "&:hover": {
      // backgroundColor: "#091e4224",
    },
    color: "rgb(var(--color-text))",
  },
  task_container: {
    position: "relative",
    bottom: "45px",
    width: "500px",
  },
  labelContainer: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    width: "100%",
    top: "2px",
    left: "10px",
    "& >span": {
      borderRadius: "25px",
      height: "20px",
    },
  },
  description: {
    display: "flex",
    flexDirection: "row",
    gap: "5px",
  },
  labelRow: {
    display: "flex",
    alignItems: "center",
    textAlign: "center",
    height: "32px",
    boxSizing: "border-box",
    minWidth: "40px",
    width: "auto",
    padding: "0px 12px",
    display: "block",
    borderRadius: "3px",
    fontWeight: "600",
    color: "rgb(var(--color-white))",
    lineHeight: "32px",
    gap: "5px",
    float: "left",
    margin: "0px 4px 4px 0px",
    cursor: "pointer",
  },
  checkList: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  error: {
    marginTop: "3px",
    color: "rgb(var(--color-danger))",
    fontSize: "0.75rem",
    fontWeight: 400,
  },
  hrDilaogTitle: {
    display: "flex",
    alignItems: "flex-start",
    marginRight: "15px",
    "&>svg":{
      position:"relative",
      top:"10px"
    }
  },
  hrDilaogTitleField: {
    display: "flex",
    alignItems: "center",
    marginRight: "15px",
  },
  manageEditBtn: {
    marginBottom: "4px",
  },
  hrDilaogSubTitle: {
    textAlign: "left",
    marginTop: "-3px",
  },
  hrCloseIcon: {
    zIndex: "100",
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
  iconSm: {
    paddingRight: "20px",
    height: "20px",
    width: "20px",
  },
  // popover
  popover__wrapper: {
    position: "absolute",
    left: "55%",
    top: "105px",
    width: "400px",
    maxWidth: "45%",
    display: "flex",
    justifyContent: "center",
    backgroundColor: "rgb(var(--color-surface))",
    alignItems: "center",
    zIndex: "30",
  },
  popover__content: {
    // position:"",
    maxHeight: "100%",
    minHeight: "205px",
    boxShadow: "1px 1px 20px rgb(var(--color-black) / 0.12)",
    borderRadius: "3px",
    width: "288px",
    paddingInline: "0.5rem",
  },
  popover__contentContainer: {
    paddingInline: "0.5rem",
  },
  priorityPopoverContainer: {
    "& >div:nth-child(3)": {
      borderRadius: "12px",
    },
  },
  label_heading: {
    fontSize: "15px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginLeft: "10px",
    top: "10px",
    height: "25px",
  },
  label_heading_loader:{
    position:"relative",
    width:"100%"
  },
  popover_label_heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    fontWeight: "800",
    margin: "2px 0px",
    // marginLeft:"2px",
    height: "40px",
  },
  boardMemberTitleContainer: {
    marginLeft: "15px !important",
    fontWeight: "800px",
    fontSize: "15px",
    display: "flex",
    justifyContent: "space-between",
  },
  colorPalette: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: "4px",
    "& > div > div > span:nth-of-type(2)": {
      display: "flex",
      alignItems: "center",
      borderRadius: "25px",
    },
    "& > div > div > span:nth-of-type(1)": {
      display: "flex",
      alignItems: "center",
      borderRadius: "5px",
      borderRadius: "25px",
    },
  },
  card_Pallette_button: {
    height: "4.5vh",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: "4px",
    marginLeft: "11.5px",
    color: "rgb(var(--color-on-primary))",
    backgroundColor: "rgb(var(--color-primary))",
    overflowX: "auto",
    width: "18vw",
    display: "flex",
    justifyContent: "center",
    borderRadius: "8px",
    flexDirection: "column",
    "&:hover": {
      backgroundColor: "rgb(var(--color-primary-strong))",
    },
  },
  colorPaletteTags: {
    marginLeft: "10px",
    height: "4.5vh",
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: "4px",
    overflowX: "auto",
    width: "19vw",
    display: "flex",
    flexDirection: "column",
    "&::-webkit-scrollbar": {
      width: "6px",
      height: "6px",
    },
    "&::-webkit-scrollbar-track": {
      backgroundColor: "rgb(var(--color-page))",
    },
    "&::-webkit-scrollbar-thumb": {
      backgroundColor: "rgb(var(--color-muted))",
      borderRadius: "10px",
      border: "2px solid rgb(var(--color-border))",
    },
    "&::-webkit-scrollbar-thumb:hover": {
      backgroundColor: "rgb(var(--color-text))",
    },

    scrollbarWidth: "thin",
    scrollbarColor: "rgb(var(--color-muted)) rgb(var(--color-page))",
  },
  colorPaletteSpan: {
    height: "32px",
    boxSizing: "border-box",
    minWidth: "48px",
    width: "auto",
    padding: "0px 12px",
    display: "block",
    borderRadius: "3px",
    fontWeight: "600",
    color: "rgb(var(--color-text))",
    lineHeight: "28px",
    float: "left",
    margin: "0px 4px 4px 0px",
    cursor: "pointer",
  },
  colorPaletteTagSpan: {
    height: "32px",
    boxSizing: "border-box",
    minWidth: "30px !important",
    width: "30px",
    padding: "0px 12px",
    display: "block",
    borderRadius: "8px",
    fontWeight: "600",
    color: "rgb(var(--color-text))",
    lineHeight: "28px",
    float: "left",
    margin: "0px 4px 4px 0px",
    cursor: "pointer",
  },
  colorPaletteTagSpanSelected: {
    border: "0.5px solid rgb(var(--color-primary))",
    borderWidth: "2.5px",
    height: "30px",
    padding: "10px",
    boxSizing: "border-box",
    minWidth: "30px !important",
    width: "28px",
    display: "block",
    borderRadius: "8px",
    fontWeight: "600",
    color: "rgb(var(--color-text))",
    lineHeight: "28px",
    float: "left",
    margin: "0px 4px 4px 0px",
    cursor: "pointer",
  },
  card__tags: {
    display: "flex",
    flexWrap: "wrap",
    rowGap: "10px",
    flexWrap: "wrap",
    alignSelf: "flex-start",
  },
  tag: {
    display: "flex",
    width: "fit-content",
    alignItems: "center",
    padding: "0.5em",
    borderRadius: "20px",
    marginTop: "auto",
    fontSize: "16px",
    height: "22px",
    fontWeight: "600",
  },

  iconSm: {
    verticalAlign: "middle",
    height: "20px",
    width: "20px",
  },
  disabledColor: {
    pointerEvents: "none",
    opacity: "0.4",
  },
  main_container: {
    height: "auto",
    "& > div": {
      boxShadow: "none",
    },
  },
  popover_main_container: {
    "&>div:nth-child(3)": {
      borderRadius: "12px !important",
    },
  },
  label_grid: {
    display: "flex",
    alignItems: "center",
    height: "40px",
  },
  comment_container: {
    // border:"1px solid black",
    display: "flex",
    flexDirection: "column",
    width: "-webkit-fill-available",
    alignItems: "flex-start",
    padding: "0px 10px",
    "& >.css-1qemh4m-MuiPaper-root": {
      backgroundColor: "none",
      boxShadow: "none",
    },
    "&>div": {
      boxShadow: "none",
      lineHeight: "25px",
    },
  },
  comment_box: {
    // border:"1px solid black",
    display: "flex",
    alignItems: "flex-start",
    margin: "10px 0px",
  },
  comment_paper: {
    padding: "10px",
    width: "100%",
    borderRadius: "4px",
    wordWrap: "break-word",
    "& .css-1qemh4m-MuiPaper-root": {
      backgroundColor: "none",
    },
  },
  comment_paper_mention: {
    padding: "10px",
    width: "69.5%",
    borderRadius: "4px",
    wordWrap: "break-word",
    "& .css-1qemh4m-MuiPaper-root": {
      backgroundColor: "none",
    },
  },
  mention_comment_paper: {
    width: "100%",
    borderRadius: "4px",
    wordWrap: "break-word",
    "& .css-1qemh4m-MuiPaper-root": {
      backgroundColor: "none",
    },
  },
  commentImage: {
    cursor: "pointer",
    width: "300",
    height: "100%",
    objectFit: "cover",
    minHeight: "100px",
    minWidth: "100px",
    maxHeight: "100px",
    maxWidth: "100px",
  },
  fileIcon: {
    cursor: "pointer",
    width: "100px",
    height: "100px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgb(var(--color-page))",
    borderRadius: "5px",
  },
  comment_action: {
    // border:"1px solid black",
    // width:"10vw",
    display: "flex",
    // flexWrap: "wrap",
    flexDirection: "column",
    borderRadius: "12px",
    // float: "left",
    // columnGap: "15px",
    maxWidth: "20%",
    // marginLeft: "6px",
    // marginTop: "3px",
  },
  comment_action_hide: {
    display: "hidden",
    // border:"1px solid black",
    // color:"red"
  },
  commentActionContainer: {
    backgroundColor: "rgb(var(--color-surface))",
    position: "absolute",
    padding: "10px",
    // border:"1px solid black",
    borderRadius: "8px",
    boxShadow: "1px 1px 20px rgb(var(--color-black) / 0.05)",
    top: "15px",
    right: "25px",
    display: "flex",
    flexDirection: "row",
    zIndex:999999
  },
  action_title: {
    display: "flex",
    flexDirection: "row",
    // border:"1px solid black",
    width: "5vw",
    // boxShadow:""
    fontSize: "12px",
    color: "rgb(var(--color-text))",
    // textDecoration: "underline",
    color: "rgb(var(--color-text))",
    margin: "0px 5px 0px 0px",
    cursor: "pointer",
  },
  action_edit_title: {
    display: "flex",
    flexDirection: "row",
    // border:"1px solid black",
    width: "5vw",
    // boxShadow:""
    fontSize: "12px",
    color: "rgb(var(--color-text))",
    // textDecoration: "underline",
    color: "rgb(var(--color-text))",
    marginRight: "5px",
    margin: "0px 5px 0px -8px",
    cursor: "pointer",
  },
  popover__boardMemberContent: {
    border: "1px solid rgb(var(--color-border))",
    height: "auto",
    boxShadow: "1px 1px 20px rgb(var(--color-black) / 0.12)",
    borderRadius: "12px",
    width: "304px",
    paddingInline: "0.5rem",
  },
  popover__boardMemberContentainer: {
    "& >div:nth-child(3)": {
      borderRadius: "12px",
    },
  },
  boardMemberItem: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    padding: "5px 5px",
    background: "none",
    "&:hover": {
      backgroundColor: "rgb(var(--color-text) / 0.06)",
      cursor: "pointer",
    },
    "&>span": {
      marginLeft: "8px",
    },
  },
  boardMemberLabel: {
    width: "100%",
    color: "rgb(var(--color-muted))",
    fontSize: "12px",
    fontWeight: "600",
    lineHeight: "16px",
    marginTop: "16px",
    marginBottom: "8px",
    display: "block",
  },
  boardMemberTitle: {
    width: "100%",
    textAlign: "center",
    display: "block",
    fontSize: "14px",
    fontWeight: "600",
    height: "40px",
    padding: "10px 0px",
  },
  hrProfile: {
    width: 32,
    height: 32,
  },
  label__Container: {
    // marginTop: "10px",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    justifyContent: "flex-start",
    "&>span": {
      fontWeight: "bold",
      marginBottom: "1px",
    },
  },
  noResultsFound: {
    backgroundColor: "rgb(var(--color-text) / 0.06)",
    borderRadius: "3px",
    color: "rgb(var(--color-muted))",
    margin: 0,
    padding: "24px 6px",
    textAlign: "center",
    width: "100%",
  },
  main_memberList: {
    overflowX: "hidden",
    overflowY: "auto",
    padding: "0 12px 12px",
    maxHeight: "calc(100vh - 535px)",
  },
  labelInputTextField: {
    marginLeft: "10px",
  },
  saveDescriptionBtn: {
    clear: "both",
    display: "flex",
    flexDirection: "row",
    "&>span": {
      margin: "0 6px 0 0",
      borderRadius: "3px",
      cursor: "pointer",
      padding: "6px 12px",
    },
  },
  activity_container: {
    position: "relative",
    display: "flex",
    left: "1%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  activity_container_innitial: {
    position: "absolute",
    width: "-webkit-fill-available",
    top: "87%",
    left: "2%",
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  details_btn: {
    height: "2rem",
    fontSize: "16px",
    color: "rgb(var(--color-text))",
    background: "rgb(var(--color-surface))",
    fontWeight: "semi-bold",
    "&:hover": {
      background: "rgb(var(--color-surface))",
    },
  },
  Actions_Container: {
    display: "flex",
    justifyContent: "start",
    margin: "10px 0px",
  },
  action_avtar: {
    display: "flex",
  },
  title: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    marginLeft: "5px",
  },
  fileContainer: {
    display: "flex",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: "6px",
    width: "100%",
  },
  fileUploadContainer: {
    width: "100%",
    overflowX: "auto",
    paddingBottom: "5px",
    height: "auto",
    display: "flex",
    flexDirection: "row",
  },
  fileItems: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: "5px",
    padding: "3px 6px 3px 5px",
    borderRadius: "6px",
    border: "1px solid rgb(var(--color-border))",
    backgroundColor: "rgb(var(--color-page))",
    width: "calc(33.33% - 4px)",
    minWidth: "180px",
    maxWidth: "300px",
    overflow: "hidden",
    "&:hover": {
      backgroundColor: "rgb(var(--color-page))",
      borderColor: "rgb(var(--color-border))",
    },
  },
  img: {
    position: "absolute",
    top: "0px",
    backgroundSize: "contain",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "center",
    objectFit: "cover",
    width: "100%",
    height: "100%",
  },
  cloudSvg: {
    background: "rgb(var(--color-surface))",
    width: "36px",
    height: "26px",
    borderRadius: "7px",
    border: `1px solid ${theme.palette.grey[400]}`,
    display: "flex",
    justifyContent: "center",
    "&:hover": {
      background: theme.palette.grey[100],
    },
  },
  dropzoneContainer: {
    width: "100%",
    padding: "10px 16px",
    border: "1px dashed rgb(var(--color-border))",
    borderRadius: "6px",
    backgroundColor: "rgb(var(--color-page))",
    boxSizing: "border-box",
  },
  status_menu: {
    display: "flex",
    flexDirection: "row",
    width: "100%",
    justifyContent: "space-between",
  },
  autocomplete_status: {
    borderRadius: "12px !important",
    width: "250px !important",
  },
  autocomplete_status_index: {
    width: "120px !important",
  },
  auto_btn_container: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: "10px",
  },
  popover__content_Status: {
    // border:"1px solid black",
    borderRadius: "30px",
    height: "170px",
    maxHeight: "95vh",
    width: "400px",
    padding: "0px 13px",
  },
  comment_text_field: {
    width: "auto",
    marginLeft: "11px",
    marginBottom: "10px",
    marginTop: "10px",
    backgroundColor: "rgb(var(--color-surface))",
    "&>div": {
      "&>textarea": {
        minHeight: "20px",
        "&:focus": {
          minHeight: "60px !important",
        },
      },
    },
  },
  fileItem: {
    display: "inline-block",
    borderRadius: "5px",
    overflow: "hidden",
    width: "100%",
    height: "100%",
  },
  fileImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  attachImages: {
    margin: "0px",
    padding: "10px 0px",
    display: "flex",
    alignItems: "center",
    justifyContent: "start",
    gap: "10px",
    overflow: "auto",
  },
  commentsFiles: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
    padding: "10px",
    width: "100%",
  },
  commentImage: {
    boxShadow: "10px 10px 30px rgb(var(--color-black) / 0.1)",
    height: "100%",
    width: "100%",
    overflowX:"scroll",
    maxWidth: "100px",
    cursor: "pointer",
    borderRadius: "4px",
    paddingTop:'0px',
  },
  commentImageDiv: {
    display: "flex",
    overflowX:"scroll",
    flexDirection: "row",
    gap: "10px",
    paddingBottom:"5px",
    paddingTop:'5px',
    marginRight:"20px"
  },
  KanbanTextField: {
    marginLeft: "10px",
    "& > div > textarea": {
      fontWeight: "600 !important",
      lineHeight: "1.45 !important",
      overflow: "hidden !important",
    }
  },
  imageWrapper: {
    position: "relative",
    display: "inline-block",
  },
  popperBox: {
    backgroundColor: "rgb(var(--color-surface))",
    padding: "2px 10px",
    borderRadius: "4px",
    boxShadow: theme.shadows[2],
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    cursor: "pointer",
    "& > p": {
      lineHeight: 1,
    },
  },
  popperMain: {
    margin: "4px 0px !important",
    zIndex: 1300,
  },
  ImageSelect: {
    transform: "scale(1) !important",
    border: "1px solid rgb(var(--color-link))",
    borderRadius: "4px",
    height: "100%",
    maxWidth: "100px",
    cursor: "pointer",
  },
  handleMargin: {
    marginBottom: "auto",
    marginTop: "10px",
  },
  usersuggestion: {
    color: "rgb(var(--color-tone-green))",
    backgroundColor: "rgb(var(--color-tone-green-soft))",
  },
  mention: {
    borderRadius: "10px",
    padding: "4px",
    fontSize: "13px",
    fontWeight: "600",
    color: "rgb(var(--color-primary))",
  },
  editableSection: {
    position: "relative",
    left: "19px",
    width: "95%",
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    // border: "1px solid blue",
    "& > h2": {
      padding: "16px 24px 0px 24px !important",
    }
  },
  closeDetailsDrawer: {
    position: "fixed",
  },
  drawerHeaderContainer: {
    width: "100%",
    display: "flex",
    flexDirection: "row",
    // justifyContent:"space-between",
    // border: "1px solid red",
  },
  editSaveButton: {
    position: "relative",
    top: "17px",
    marginRight: "40px",
    width: "10%",
    "& >button": {
      border: "1px solid rgb(var(--color-primary))",
      color: "rgb(var(--color-text))",
      backgroundColor: "rgb(var(--color-surface))",
      "&:hover": {
        backgroundColor: "rgb(var(--color-primary-soft))",
      },
    },
  },
  dialogTitle: {
    marginRight: "20px",
    width: "80%",
    // border: "1px solid black",
  },
  draftEditor: {
    width: "100%",
    height: "20vh !important",
    // height:"auto",
    overflowY: "scroll",
    // border: "1px solid blue",
  },
  draftEditorEditable: {
    marginBottom:"20px",
    width: "100%",
    // height: "20vh !important",
    height: "auto",
    overflowY: "scroll",
    // border: "1px solid blue",
  },
  draftEdit: {
    // border: "1px solid blue",
  },
  chevronRightIcon: {
    cursor: "pointer",
    backgroundColor: "rgb(var(--color-page))",
    top: "27px",
    width: "50px",
    height: "50px",
    borderRadius: "50%",
    border: "1px solid rgb(var(--color-surface))",
    position: "relative",
    right: "32px",
    color: "rgb(var(--color-primary))",
    zIndex: 1500,
    backgroundColor: "rgb(var(--color-surface))",
    borderRadius: "50%",
    boxShadow: "0px 2px 5px rgb(var(--color-black) / 0.3)",
  },
  editButton: {
    backgroundColor: "rgb(var(--color-surface))",
  },
  privilligeContainer: {
    width: "100%",
    display: "flex",
    marginBottom: "15px",
    flexDirection: "row",
    alignItems: "flex-start",
  },
  // kept for any remaining references but no longer drives layout
  privilligeSection: {},
  privilligeMiddleSection: {},
  // ── per-property row layout ──────────────────────────────────
  propRow: {
    display: "flex",
    flexDirection: "row",
    alignItems: "flex-start",
    minHeight: "36px",
    padding: "2px 0",
  },
  propLabelBtn: {
    width: "125px",
    flexShrink: 0,
    minHeight: "32px",
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    padding: "0 4px 0 0",
    color: "rgb(var(--color-muted)) !important",
    textTransform: "none !important",
    fontSize: "13px !important",
    fontWeight: "400 !important",
    backgroundColor: "transparent !important",
    "&:hover": {
      backgroundColor: "rgb(var(--color-text) / 0.04) !important",
    },
  },
  propValue: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "4px",
    minHeight: "32px",
    paddingTop: "2px",
  },
  privilligeLastSection: {
    width: "20%",
    flexShrink: 0,
  },
  mainAttachmentContainer: {
    // border: "1px solid yellow",
    display: "flex",
    // marginRight:"10px"
    flexDirection: "column",
    // border: "1px solid red",
    width: "-webkit-fill-available",
    minHeight: "max-content",
  },
  handlefileContainer: {
    width: "100%",
    // gap: "10px",
    display: "flex",
    justifyContent: "center",
    // width: "10%",
  },
  attachmentContainer: {
    paddingTop: "15px",
    marginLeft: "5%",
    width: "-webkit-fill-available",
  },
  fileHandleButtons: {
    position: "relative",
    bottom: "100px",
    // border: "1px solid black",
  },
  memberContainer: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    minHeight: "32px",
    width: "100%",
  },
  priorityContainer: {
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "85px",
    borderRadius: "25px",
  },
  tagsContainer: {
    columnGap: "5px",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    minHeight: "32px",
    width: "100%",
  },
  archivedButton: {
    marginTop: "10px",
  },
  statusContainer: {
    cursor: "pointer",
    minHeight: "32px",
    width: "100%",
    display: "flex",
    alignItems: "center",
  },
  attachmentMainContainer: {
    marginLeft: "40px",
    marginRight: "16px",
  },
  commentContainer: {
    // maxWidth:"70vw",
    zIndex: "100",
    backgroundColor: "rgb(var(--color-surface))",
    position: "relative",
    left: "5%",
    // bottom:"0",
    // border:"1px solid black",
    height: "10vh",
    width: "90% !important",
  },
  commentContainerInnitial: {
    // maxWidth:"70vw",
    zIndex: "100",
    backgroundColor: "rgb(var(--color-surface))",
    position: "absolute",
    left: "6%",
    top: "92%",
    height: "10vh",
    width: "90% !important",
  },
  commentSubContainer: {
    width: "100%",
    display: "flex",
    flexDirection: "row",
    marginLeft: "6px",
  },
  commentSection: {
    // border:"1px solid black",
    height: "max-content",
    overflowY: "scroll",
    overflowX: "clip",
    width: "100%",
    position: "relative",
    left: "3%",
  },
  saveCommentButton: {
    marginLeft: "19.5%",
    height: "2vh",
    // border:"1px solid black",
    widht: "20%",
  },
  textFieldSection: {
    // border:"1px solid blue",
    widht: "80%",
    // height:"5vh"
  },
  filesContainer: {
    // border: "1px solid blue",
    overflow: "hidden",
  },
  iconButtonContainer: {
    zIndex: "1",
    position: "relative",
    bottom: "70px",
    // border: "1px solid black",
    borderRadius: "5px",
    padding: "10px",
    width: "13.3vw",
    height: "100%",
    backgroundColor: "rgb(var(--color-black) / 0.7)",
    transition: "transform 0.2s ease", // Add transition for smooth slide effect
    transform: "translateY(-100%)", // Initially hidden above
    opacity: 0, // Initially invisible
    "& >button": {
      height: "45px",
      width: "45px",
      marginTop: "12px",
      bottom: "5px",
      // marginLeft: "7px",
    },
  },
  cardContainer: {
    position: "relative",
    "&:hover $iconButtonContainer": {
      transform: "translateY(0)", // Slide down on hover
      opacity: 2, // Make it visible
      bottom: "0",
    },
  },
  status_button: {
    backgroundColor: "rgb(var(--color-primary))",
    color: "rgb(var(--color-on-primary))",
    fontSize: "15px",
  },
  detailsContainer: {
    display: "flex",
    flexDirection: "row",
  },
  editDeleteContainer: {},
  mainSubContContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    width: "39vw",
  },
  mainSubContContainerFireFox: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    // width: "38vw",
    width: "-moz-available",
  },
  commentSubContOne: {
    widht: "50% !important",
  },
  commentSubContTwo: {
    position: "relative",
    // left:"30%",
    widht: "50% !important",
  },
  lightBoxContainer: {
    position: "relative",
    zIndex: 1500,
  },
  descContainer: {
    width: "100%",
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    border: "1px dashed rgb(var(--color-border))",
    borderRadius: "6px",
    backgroundColor: "rgb(var(--color-page))",
    boxSizing: "border-box",
  },
  noDescAvailable: {
    fontSize: "13px",
    color: "rgb(var(--color-muted))",
    fontStyle: "italic",
  },
  "@keyframes fadein": {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
  clockContainer:{
    widht:"100%",
    display:"flex",
    justifyContent:"space-between"
    // marginLeft:"10px",
    // marginTop:"10px"
  },
   playButtonContainer: {
    width:"100%",
    position: "relative",
    bottom: "21px",
   },
   iconStyle: {
    position:"relative",
    left:"1px",
    color: "rgb(var(--color-primary))",
    height: "22px",
    width: "22px",
    cursor: "pointer",
  },
  hoverOverlay:{
    top: "100%",
    transition: "top 0.3s ease-in-out"
  },
  clockMainContainer:{
    width:"fit-content",
    display:"flex",
    alignItems:"center",
    // justifyContent:""
    position:"relative",
    top:"10px",
    left:"12px"
  },
  taskTimer:{
    position:"relative",
    // bottom:"10px",
    left:"50px"
  },
  workingPgIcon: {
    "&> path": {
      fill: "rgb(var(--color-on-primary))",
      stroke: "rgb(var(--color-on-primary))",
    },
  },
}));

export default function CardDetails(props) {
  const colors = TAGS;
    const { project_id } = useParams();
    const navigate = useNavigate();
    const { id } = props.card;

    const [selectedFieldTime, setSelectedFieldTime] = useState("");
    const [isWorking, setIsWorking] = useState(null);
      const [clockOpen, setClockOpen] = useState(false);
    const [apiCall, setApiCall] = useState(false);
    const [isApiCall, setISApiCall] = useState(false);
    const [workingProjectMamber, setWorkingProjectMamber] = useState([]);
    const [openWorkingProject, setOpenWorkingProject] = useState(false);
    const [prevTime, setPrevTime] = useState(null);
    const projectDetails = useInstance(AI_showProjectEmployeeList);
    const currentWorkingTask = useInstance(AI_taskAssingAndWorkingMember);
    const [modalShow, setModalShow] = useState(null);
    const currentTimeForDropwDown = moment();
    const [confirmMessage, setConfirmMessage] = useState(false);
    const [logout, setLogout] = useState(false);
    const [endTime, SetEndTime] = useState("");
    const [time, setTime] = useState(0);
    const [running, setRunning] = useState(false);
      const [isAssigned, setIsAssigned] = useState(false);
  const [anchorEl, setAnchorEl] = React.useState(null);
  const tagsButtonRef = useRef(null);
  const [dueDateAnchorEl, setDueDateAnchorEl] = React.useState(null);
  const [dueDateValue, setDueDateValue] = React.useState(null);

  const [statusAnchorEl, setStatusAnchorEl] = React.useState(null);
  const [anchorPriority, setAnchorPriority] = React.useState(null);

  const [anchorMember, setAnchorMember] = React.useState(null);
  const [anchorAttachMentEl, setAnchorAttachMentEl] = React.useState(null);
  const [images, setImages] = useState([]);

  // const [anchorEl]
  const priorityReduxData = useInstance(AI_getPriority);
  const labelsReduxData = useInstance(AI_getLabels);
  const getUserData = useInstance(AI_getUserData);
  const getEmployeeByProjectList = useInstance(AI_getEmployeeByProjectList);
  const setWorkingProject = useInstance(AI_setWorkingProject);
  const allBoardsReduxData = useInstance(AI_getBoards);
  const allTaskReduxData = useInstance(AI_getTasks);
  const getActions = useInstance(AI_get_taskActions);
  const [isLabelEdit, setIsEditLabel] = useState(false);
  const [editDelete, setEditDelete] = useState(false);
  const [values, setValues] = useState({ ...props.card });
  const [fileValues, setFileValues] = React.useState([]);
  const [allCommentFile, setAllCommentFile] = useState([]);
  const [hoveredIndex, setHoveredIndex] = useState(null);
  
  const [selectedFile, setSelectedFile] = useState([]);
  const [allCommentUpdateFile, setAllCommentUpdateFile] = useState([]);
  const [selectedUpdateFile, setSelectedUpdateFile] = useState([]);
  const [title, setTitle] = useState(props?.card?.title);
  const [description, setDescription] = useState(props?.card?.description);
  const [comment, setComment] = useState("");
  const commentFileFormdata = new FormData();
  const [selectedUpdateFilePath, setSelectedUpdateFilePath] = useState([]);
  const commentFileUpdate = new FormData();
  const [isEdittingComment, setIsEdittingComment] = useState(null);
  const [globalAttchment,setGlobalAttchment] = useState('global');
  const [newComment, setNewComment] = useState("");
  const [imageSrc, setImageSrc] = useState("");
  const [mentions, setMentions] = useState([]);
  const [actionId, setActionId] = useState([]);
  const [details, setDetails] = useState(false);
  const [clock, setClock] = useState(false);
  const [open, setOpen] = useState(false);

  const [text, setText] = useState(values.title);

  const [priorities, setPriorities] = useState([]);
  const input = useRef();
  const [selectedColor, setSelectedColor] = useState("");
  const [label, setLabel] = useState("");
  const [openStatus, setOpenStatus] = useState("");
  const [openTagDialog, setOpenTagDialog] = useState({
    open: false,
    label: null,
  });

  const [positionList, setPositionList] = useState(null);

  const initialState =
    props?.boardList &&
    props?.boardList?.find((board) => board.title === props?.boardTitle);
  const [board, setBoard] = useState(initialState);
  const [position, setPostition] = useState(1);

  const formData = new FormData();

  const [labelList, setLabelList] = useState(labelsReduxData?.data?.labels || []);

  const [assignedMembers, setAssignedMembers] = useState(() => {
    return (
      props?.card?.project_task_assignments?.map(
        (assign) => assign.employee_id
      ) || []
    );
  });

  const [apiCalled, setApiCalled] = useState(false);

  const [showAll, setShowAll] = useState(false);

  const [deleteFilePopover, setDeleteFilePopover] = React.useState({
    open: false,
    id: null,
  });

  const [deleteFileShowEl, setDeleteFileShowEl] = React.useState(null);

  const [projectEmployeesList, setProjectEmployeesList] = useState([]);

  const transformedData = projectEmployeesList.map((item) => ({
    id: Number(item?.employee?.id),
    display: `${item?.employee?.first_name} ${item?.employee?.last_name}`,
  }));

  const [memberSearchString, setMemberSearchString] = useState("");
  let me_mode;
  me_mode = localStorage.getItem("project_me_mode");
  let parsed_me_mode = JSON.parse(me_mode);
  let pro;
  if (parsed_me_mode && parsed_me_mode.length > 0) {
    pro = parsed_me_mode.find((project) => {
      return project.id === Number(props?.card?.project_id);
    });
  }

  const isColorUsed = (color) => {
    const isFound = props?.tags.find((item) => item.color === color);

    return isFound ? true : false;
  };

  useEffect(() => {
    if (!priorityReduxData) {
      AI_getPriority.call({
        params: {
          project_id: props?.card?.project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    } else {
      if (priorityReduxData.event == "success") {
        setPriorities(priorityReduxData?.data?.priority || []);
      }
    }
  }, [priorityReduxData]);
  const hasFetchedData = useRef(false);
  
  useEffect(() => {
    if (allBoardsReduxData.loading || hasFetchedData.current) {
      return;
    }

    if (props?.card?.project_id) {
      // AI_get_taskActions.call({
      //   params: {
      //     task_id: props.card.id,
      //     user_id: getUserData?.data?.user?.id,
      //     project_id: props?.card?.project_id,
      //   },
      // });

      setBoard(
        props?.boardList &&
          props?.boardList?.find((board) => board.title === props?.boardTitle)
      );

      hasFetchedData.current = true;
    }
  }, [
    props?.card,
    props?.boardList,
    props?.boardTitle,
    allBoardsReduxData.loading,
    getUserData,
  ]);

  useEffect(() => {
    if (getEmployeeByProjectList?.data?.project[0]?.projectemployees) {
      setProjectEmployeesList(
        getEmployeeByProjectList?.data?.project[0]?.projectemployees
      );
    }
  }, [getEmployeeByProjectList]);

  const renderUserSuggestion = (entry) => {
    return <div>{entry.display}</div>;
  };
  const updateTitle = (value) => {
    // const isValidTitle = value?.trim().length > 0 && /[a-zA-Z]/.test(value);
    // if (isValidTitle === false) {
    //   setTitle(props?.card?.title);
    //   return;
    // }
    if (props?.card?.title !== value) {
      if (pro?.user_only) {
        AI_updateTask.call({
          urlParams: { id: props?.card?.id },
          params: {
            title: value,
            user_id: getUserData?.data?.user?.id,
            project_id: props?.card?.project_id,
            user_only: true,
          },
        });
      } else {
        AI_updateTask.call({
          urlParams: { id: props?.card?.id },
          params: {
            title: value,
            user_id: getUserData?.data?.user?.id,
            project_id: props?.card?.project_id,
          },
        });
      }
    }
  };

  const updateDescription = (value) => {
    setValues({ ...values, description: value });
  };

useEffect(() => {
  setValues({ ...props.card });
}, [props]);

// Separate effect with a primitive dependency so React can properly bail out
// when due_date hasn't changed — avoids an infinite loop from new Date() on every render
useEffect(() => {
  setDueDateValue(props.card?.due_date ? new Date(props.card.due_date) : null);
}, [props.card?.due_date]);

  const calculatePercent = () => {
    const totalTask = values.task.length;
    const completedTask = values.task.filter(
      (item) => item.completed === true
    ).length;

    return Math.floor((completedTask * 100) / totalTask) || 0;
  };

  const removeTag = (id) => {
    const tempTag = values.tags.filter((item) => item.id !== id);
    setValues({
      ...values,
      tags: tempTag,
    });
  };

  const addTag = (value, color) => {
    values.tags.push({
      tagName: value,
      color: color,
    });

    setValues({ ...values });
  };

  const handelClickListner = (e) => {
    if (e.code === "Enter") {
      updateTitle(text === "" ? values.title : text);
    } else return;
  };

  useAIEventHandler(AI_addLabel, {
    onSuccess: (res) => {
      if (getUserData && getUserData?.data?.user?.id) {
        AI_getLabels.call({
          params: {
            project_id: props?.card?.project_id,
            user_id: getUserData?.data?.user?.id,
          },
        });
      }

      if (res?.data?.status && res?.data?.task?.id) {
        setValues({ ...values, task_label_id: res.data.task.id });
        setSelectedColor("");
        setLabel("");
      }
    },
  });

  useAIEventHandler(AI_deleteLabel, {
    onSuccess: (res) => {
      if (getUserData && getUserData?.data?.user?.id) {
        AI_getLabels.call({
          params: {
            project_id: props?.card?.project_id,
            user_id: getUserData?.data?.user?.id,
          },
        });
      }
    },
  });

  useAIEventHandler(AI_getLabels, {
    onSuccess: (res) => {
      setLabelList(labelsReduxData?.data?.labels || []);
    },
  });

  useAIEventHandler(AI_updateLabel, {
    onSuccess: (res) => {
      if (res?.data?.status) {
        setIsEditLabel("");
        setSelectedColor("");
        setLabel("");
      }
    },
  });

  useAIEventHandler(AI_uploadTaskFiles, {
    onSuccess: (res) => {
      if (pro?.user_only) {
        AI_getBoards.call({
          params: {
            project_id: props?.card?.project_id,
            user_id: getUserData?.data?.user?.id,
            user_only: true,
          },
        });
      } else {
        AI_getBoards.call({
          params: {
            project_id: props?.card?.project_id,
            user_id: getUserData?.data?.user?.id,
          },
        });
      }
      setFileValues([]);
    },
  });

  const handleEditLabel = (label) => {
    setLabel(label.title);
    setSelectedColor(label.color);
    setIsEditLabel(label);
  };

  const handleAddLabel = () => {
    if (isLabelEdit?.id != undefined) {
      AI_updateLabel.call({
        urlParams: { id: isLabelEdit.id },
        params: {
          title: label,
          color: selectedColor,
          task_id: props?.card?.id,
          project_id: props?.card?.project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    } else {
      AI_addLabel.call({
        params: {
          title: label,
          color: selectedColor,
          task_id: props?.card?.id,
          project_id: props?.card?.project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    }
  };
  const videoSupport = ["mp4", "m4v", "mkv", "webm"];


  const handleDeleteLabel = (label) => {
    AI_deleteLabel.call({
      urlParams: {
        id: label?.id,
      },
      params: {
        user_id: getUserData?.data?.user?.id,
        project_id: props?.card?.project_id,
        task_id: props?.card?.id,
      },
    });
  };

  const handelDescriptionClickListner = (e) => {
    if (e.code === "Enter") {
      setValues({
        ...values,
        description: text === "" ? values.description : text,
      });
    } else return;
  };

  useEffect(() => {
    document.addEventListener("keypress", handelClickListner);
    document.addEventListener("keypress", handelDescriptionClickListner);
    return () => {
      document.removeEventListener("keypress", handelClickListner);
      document.removeEventListener("keypress", handelDescriptionClickListner);
    };
  });

  useEffect(() => {
    if (props?.updateCard) props?.updateCard(props?.bid, values.id, values);
  }, [values]);

  useEffect(() => {
    if (props?.boardList.length > 0) {
      let temp = [];
      for (let index = 1; index <= board?.taskCount + 1; index++) {
        temp.push(index);
      }
      setPositionList(temp);
    }
  }, [props?.boardList, board]);

  const classes = useStyle();
  const labelShow = Boolean(anchorEl);
  const statusShow = Boolean(statusAnchorEl);
  const attachmentShow = Boolean(anchorAttachMentEl);
  const priorityShow = Boolean(anchorPriority);

  const memberShow = Boolean(anchorMember);

  useAIEventHandler(AI_addComment, {
    onSuccess: () => {
      setComment("");
      setMentions([]);
      setAllCommentFile([]);
      setSelectedFile([]);
      setAnchorElCommentAdd(null);
      AI_get_taskActions.call({
        params: {
          task_id: props?.card?.id,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
        },
      });
    },
  });

  const openEditDeleteButton = (id) => {
    setActionId(id);
    if (id === null) {
      setEditDelete(false);
      return true;
    }
    setEditDelete(true);
  };

  const handlePostComment = () => {
    allCommentFile.forEach((file, index) => {
      commentFileFormdata.append("comment_file", file);
    });
    commentFileFormdata.append("comment", comment);
    commentFileFormdata.append("user_id", getUserData?.data?.user?.id);
    commentFileFormdata.append("project_id", props?.card?.project_id);
    commentFileFormdata.append("task_id", props?.card?.id);
    mentions?.forEach((mention) => {
      commentFileFormdata.append("mention_id", mention);
    });

    AI_addComment.call({
      headers: {
        "Content-Type": "multipart/form-data",
      },
      params: commentFileFormdata,
    });
  };

  const handleDeleteComment = (comment) => {
    AI_deleteComment.call({
      urlParams: { id: comment.id },
      params: {
        user_id: getUserData?.data?.user?.id,
        task_id: props?.card?.id,
        project_id: props?.card?.project_id,
      },
    });
  };

  useAIEventHandler(AI_updateComment, {
    onSuccess: () => {
      setIsEdittingComment(null);
      setNewComment("");
      setAllCommentUpdateFile([]);
      setSelectedUpdateFile([]);
      setSelectedUpdateFilePath([]);
      openEditDeleteButton(null);
      AI_get_taskActions.call({
        params: {
          task_id: props?.card?.id,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
        },
      });
    },
  });

  useAIEventHandler(AI_deleteComment, {
    onSuccess: () => {
      AI_get_taskActions.call({
        params: {
          task_id: props?.card?.id,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
        },
      });
    },
  });

  useAIEventHandler(AI_taskAssignToMember, {
    onSuccess: () => {
      if (getUserData && getUserData?.data?.user?.id) {
        if (pro?.user_only) {
          AI_getBoards.call({
            params: {
              project_id: props?.card?.project_id,
              user_id: getUserData?.data?.user?.id,
              user_only: true,
            },
          });
        } else {
          AI_getBoards.call({
            params: {
              project_id: props?.card?.project_id,
              user_id: getUserData?.data?.user?.id,
            },
          });
        }
      }
    },
  });

  useAIEventHandler(AI_deleteAssignment, {
    onSuccess: () => {
      if (getUserData && getUserData?.data?.user?.id) {
        if (pro?.user_only) {
          AI_getBoards.call({
            params: {
              project_id: props?.card?.project_id,
              user_id: getUserData?.data?.user?.id,
              user_only: true,
            },
          });
        } else {
          AI_getBoards.call({
            params: {
              project_id: props?.card?.project_id,
              user_id: getUserData?.data?.user?.id,
            },
          });
        }
      }
    },
  });
  const handleUpdateComment = useCallback(async (comment) => {
    
    let old_comment_file = [];
    if (selectedUpdateFilePath && selectedUpdateFilePath?.length > 0) {
      const filteredCommentFiles = selectedUpdateFilePath.filter(
        (item) => !item.startsWith("data:image")
      );

      await Promise.all(
        filteredCommentFiles.map(async (file, index) => {
          old_comment_file.push(file);
        })
      );
    }
    // Sent even when empty: that is how removing the last attachment is saved.
    commentFileUpdate.append("old_comment_file", old_comment_file);
    if (allCommentUpdateFile.length > 0) {
      allCommentUpdateFile.forEach((file, index) => {
        commentFileUpdate.append("comment_file", file);
      });
    }
    commentFileUpdate.append("comment", newComment);
    commentFileUpdate.append("user_id", getUserData?.data?.user?.id);
    commentFileUpdate.append("project_id", props?.card?.project_id);
    commentFileUpdate.append("task_id", props?.card?.id);
    
    AI_updateComment.call({
      headers: {
        "Content-Type": "multipart/form-data",
      },
      urlParams: { id: comment.id },
      params: commentFileUpdate,
    });
    
    if(selectedUpdateFile.length <=0 && !newComment?.trim()){
      AI_deleteComment.call({
        urlParams: { id: comment.id },
        params: {
          user_id: getUserData?.data?.user?.id,
          task_id: props?.card?.id,
          project_id: props?.card?.project_id,
        },
      });
    }
  });

  const filterBoardMemberAction = (searchString) => {
    setMemberSearchString(searchString);
    let newMemberArr = [];
    let lowerSearchString = searchString.toLowerCase();
    let tempMemberArr = getEmployeeByProjectList?.data?.project[0]
      ?.projectemployees
      ? getEmployeeByProjectList?.data?.project[0]?.projectemployees
      : [];
    newMemberArr = tempMemberArr.filter((employee) => {
      const firstName = employee.employee.first_name.toLowerCase();
      const lastName = employee.employee.last_name.toLowerCase();
      return (
        firstName.includes(lowerSearchString) ||
        lastName.includes(lowerSearchString)
      );
    });
    setProjectEmployeesList(newMemberArr);
  };

  const isWorkingMemberInAssignedTask = async (id,task_id,employee_id,is_working) => {
    
  }
  const assignCardToMemberAction = (item, event) => {
    if (event.target.checked) {
      AI_taskAssignToMember.call({
        params: {
          assigned_by: getUserData?.data?.user?.id,
          assigned_to: [item.employee.id],
          task_id: props?.card?.id,
          project_id: props?.card?.project_id,
        },
      });
    } else {
      const foundEmp = props?.card?.project_task_assignments?.find((assign) => {
        return assign.employee_id === item?.employee?.id;
      });
      AI_deleteAssignment.call({
        urlParams: {
          id: foundEmp.id,
        },
        params: {
          user_id: getUserData?.data?.user?.id,
          task_id: props?.card?.id,
          project_id: props?.card?.project_id,
        },
      });
    }
  };

  useEffect(() => {
    setAssignedMembers(
      props?.card?.project_task_assignments?.map((assign) => assign.employee_id) || []
    );
  
    // const isAnyWorking = props?.card?.project_task_assignments?.some((assign) => assign.is_working);
    // setClock(isAnyWorking || false);
  }, [props?.card?.project_task_assignments]);
  

  const handleLabelUse = (item, status) => {
    if (status === true) {
      AI_addLabelRelations.call({
        params: {
          employee_id: getUserData?.data?.user?.id,
          label_id: item?.id,
          task_id: props?.card.id,
          project_id: props?.card?.project_id,
        },
      });
    } else {
      const relation = props?.card?.task_label_relations?.find(
        (taskLabelRelation) => taskLabelRelation.label_id === item.id
      );
      if (relation.id) {
        AI_addLabelRelations.call({
          urlParams: {
            id: relation?.id,
          },
          params: {
            employee_id: getUserData?.data?.user?.id,
            task_id: props?.card?.id,
            project_id: props?.card?.project_id,
            label_id: item?.id,
          },
        });
      }
    }
  };

  const truncateFileName = (name, maxLength = 9) => {
    if (name?.length > maxLength) {
      return name?.slice(0, maxLength) + "...";
    }
    return name;
  };

  const selectPriority = (id) => {
        return (
      PRIORITIES[id] || {
        priority: "Unknown",
        color: "rgb(var(--color-text))",
      }
    );
  };
  function hexToHSL(hex, darkenPercent) {
    let r = parseInt(hex?.slice(1, 3), 16) / 255;
    let g = parseInt(hex?.slice(3, 5), 16) / 255;
    let b = parseInt(hex?.slice(5, 7), 16) / 255;
  
    let max = Math.max(r, g, b);
    let min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;
  
    if (max === min) {
      h = s = 0; 
    } else {
      let d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
        default: break;
      }
      h /= 6;
    }
  
    s = s * 100;
    l = l * 100;
  
    l = l - darkenPercent;
  
    return `hsl(${(h * 360).toFixed(1)}, ${s.toFixed(1)}%, ${l.toFixed(1)}%)`;
  }
  function getDarkerColor(bgColor) {
    return hexToHSL(bgColor, 35);
  }
    
  // start

  const formattedTime =
    selectedFieldTime &&
    (selectedFieldTime < "01:00"
      ? moment(selectedFieldTime, "mm a").format("HH:mm:ss")
      : moment(selectedFieldTime, "hh:mm a").format("HH:mm:ss"));
  const formattedTimeMilliseconds = formattedTime
    ? moment.duration(formattedTime).asMilliseconds()
    : 0;
  const newSelectedFieldTime = moment(currentTimeForDropwDown).subtract(
    formattedTimeMilliseconds,
    "milliseconds"
  );
  function padZero(num) {
    return num < 10 ? "0" + num : num;
  }
  const timeAfterFormat = `${padZero(newSelectedFieldTime.hours())}:${padZero(
    newSelectedFieldTime.minutes()
  )}:${padZero(newSelectedFieldTime.seconds())}`;
  const handleChangeInDropDown = (e) => {
    const selectedValue = e.target.value;
    setSelectedFieldTime(selectedValue);
  };

  // useEffect(() => {
  //   getBoardData &&
  //     getBoardData?.data.board?.map((user_id) => {
  //       if (user_id?.user_id === getUserData?.data?.user?.employee?.user_id) {
  //         user_id?.project_tasks?.map((user) => {
  //           user?.project_task_assignments?.map((is_read) => {
  //             if (
  //               is_read?.employee_id ===
  //                 getUserData?.data?.user?.employee?.user_id &&
  //               is_read.is_read === false
  //             ) {
  //               setReadUnRead(false);
  //             } else {
  //               setReadUnRead(true);
  //             }
  //           });
  //         });
  //       }
  //     });
  // }, []);
  React.useEffect(() => {
    if (!confirmMessage) {
      setSelectedFieldTime("");
    }
  }, [confirmMessage]);
  // React.useEffect(() => {
  //   if (!getUserData?.data?.user?.is_login) {
  //     localStorage.removeItem("currentTaskId");
  //     setIsWorking(null);
  //   }
  // }, [getUserData?.data?.user?.is_login]);
  React.useEffect(() => {
    if (!confirmMessage) {
      setSelectedFieldTime("");
    }
  }, [confirmMessage]);
  React.useEffect(() => {
    if (!modalShow && confirmMessage) {
      setConfirmMessage(false);
      setConfirmMessage(true);
    }
  }, [modalShow]);
  const getSelectedEmployeeId = () => {
    const rows = projectDetails?.data?.rows;
    if (!rows || !Array.isArray(rows)) {
      console.error("Rows are undefined or not an array");
      return null;
    }
    const workingProject = rows.map((employee) => ({
      employeeId: employee.id,
      projectId: employee.project_id,
      isWorking: employee.is_working,
    }));
    const selectedEmployee = workingProject.find(
      ({ projectId }) => projectId === props.card.project_id
    );
    return selectedEmployee ? selectedEmployee.employeeId : null;
  };
  function resetTaskTimer() {
    // localStorage.removeItem("taskStart");
    // localStorage.removeItem("pausedAt");
    // localStorage.removeItem("pausedDuration");
  }

  function handleStartOrResumeTask() {
    const start = localStorage.getItem("taskStart");
    const pausedAt = parseInt(localStorage.getItem("pausedAt") || "0", 10);
    const totalPaused = parseInt(
      localStorage.getItem("pausedDuration") || "0",
      10
    );

    let prevId = localStorage.getItem("prevTaskId");
    let currId = localStorage.getItem("currentTaskId");
    if (prevId !== currId) {
      localStorage.setItem("taskStart", Date.now());
      // First time starting

      // localStorage.setItem("pausedAt", "");
      // localStorage.setItem("pausedDuration", "0");
    }
  }

  function handlePauseTask() {
    localStorage.setItem("pausedAt", Date.now());
  }
  const submitWorkingProject = async (status) => {
    if (status === true) {
      const selectedEmployeeId = getSelectedEmployeeId();
      if (isWorking && logout) {
        // AI_setWorkingProject.call({
        //   params: {
        //     project_id: selectedEmployeeId,
        //     employee_id: true,
        //     task_id: props.card.id,
        //     punchInOut: false,
        //     projectStartTime: timeAfterFormat,
        //   },
        // });
        localStorage.removeItem("stopwatch-time");
        localStorage.removeItem("stopwatch-running");
        setConfirmMessage(false);
      }
      const previousTaskId = localStorage.getItem("currentTaskId");
      localStorage.setItem("currentTaskId", props.card.id);
      if (previousTaskId !== props.card.id) {
        // await AI_setWorkingProject.call({
        //   params: {
        //     project_id: selectedEmployeeId,
        //     employee_id: getUserData?.data?.user?.employee_id,
        //     task_id: props.card.id,
        //     punchInOut: true,
        //     projectStartTime: timeAfterFormat,
        //   },
        // });
        SetEndTime(formattedTime);
      }
    } else {
      setConfirmMessage(false);
    }
    setConfirmMessage(false);
  };
  const handleAssignedWorkingMember = async (status) => {
    if (status && workingProjectMamber) {
      const storedTime = localStorage.getItem("stopwatch-time");
      if (storedTime) {
        const [date] = storedTime.split(" ");
        const resetTime = `${date} 00:00:00`;

        localStorage.setItem("stopwatch-time", resetTime);
        setTime(0);
      }
      setRunning(true);
      localStorage.setItem("stopwatch-running", "true"); // Set running to false
      const currId = localStorage.getItem('currentTaskId');
      handleStartOrResumeTask()
            await AI_taskAssingAndWorkingMember.call({
              params: {
                assigned_by: workingProjectMamber?.assigned_by || getUserData?.data?.user?.id,
                employee_id: workingProjectMamber?.employee_id || getUserData?.data?.user?.id,
                project_id: project_id,
                task_id: workingProjectMamber?.task_id || Number(currId),
                is_working: true,
              },
            });
      
      setApiCall(true);
    }
    if(isAssigned && Object.keys(workingProjectMamber).length === 0){
          const currId = localStorage.getItem("currentTaskId");  
            // AI_taskAssignToMember.call({
            //         params: {
            //           assigned_by: getUserData?.data?.user?.id,
            //           assigned_to: [getUserData?.data?.user?.id],
            //           task_id: Number(currId),
            //           project_id: project_id,
            //         },
            //       });
        }
    if (logout && status && workingProjectMamber) {
      const currTaskId = localStorage.getItem("currentTaskId");
      await AI_taskAssingAndWorkingMember.call({
        params: {
          assigned_by: workingProjectMamber?.assigned_by,
          employee_id: getUserData?.data?.user?.employee_id,
          project_id: project_id,
          task_id: Number(currTaskId),
          is_working: false,
        },
      });
      
      localStorage.removeItem("stopwatch-time");
      localStorage.removeItem("stopwatch-running");
      setTime(0);
    }
  };

  const handleProjectTaskWorkingMember = async (status) => {
    if (status === true) {
      await submitWorkingProject(true);
      await handleAssignedWorkingMember(true);
    } else {
      setConfirmMessage(false);
    }
  };

  const getProjectDetail = () => {
    const { id, project_id } = props.card;
    return navigate(`/projects/${project_id}/detail${id ? `/${id}` : ""}`);
  };
  // React.useEffect(() => {
  //   if (!getUserData?.data?.user?.is_login) {
  //     localStorage.removeItem("currentTaskId");
  //     setIsWorFking(null);
  //   }
  // }, [getUserData?.data?.user?.is_login]);
  React.useEffect(() => {
    const storedTaskId = localStorage.getItem("currentTaskId");
    setIsWorking(storedTaskId == props.card.id);
  });
 const [currentWorkingTasks, setCurrentWorkingTasks] = useState([]); 
  useEffect(()=>{
    const data = props.card?.project_task_assignments?.find((isWorking)=>{
       if(isWorking?.is_working === true && getUserData?.data?.user?.employee_id === isWorking.employee_id){
        return isWorking
       }
      })
    setCurrentWorkingTasks(data)
  },[props.card?.project_task_assignments])
  // useAIEventHandler(AI_setWorkingProject, {
  //   onSuccess: (res) => {
  //     if (res.data.status === true) {
  //       setIsWorking(true);
  //     }
  //   },
  //   onError: () => {
  //     setIsWorking(false);
  //     localStorage.removeItem("currentTaskId", props.card.id);
  //   },
  // });
  useAIEventHandler(AI_taskAssingAndWorkingMember, {
    onSuccess: (res) => {
      // AI_get_taskActions.call({
      //   params: {
      //     task_id: props.card.id,
      //     user_id: getUserData?.data?.user?.id,
      //     project_id: props?.card?.project_id,
      //   },
      // });
   
      setTime(0);
      const storedTime = localStorage.getItem("stopwatch-time");
      const prevId = localStorage.getItem("prevTaskId");
      const currId = localStorage.getItem("currentTaskId");
      if (prevId != currId && apiCall) {
        window.dispatchEvent(new CustomEvent("localStorageUpdated", {
          detail: { key: "stopwatch-time", newValue: 0 },
        }));
        AI_taskAssingAndWorkingMember.call({
          params: {
            employee_id:
              workingProjectMamber?.employee_id ||
              getUserData?.data?.user?.employee_id,
            task_id: Number(prevId),
            task_time: prevTime ,
          },
        });
        AI_getBoards.call({
          params: {
            project_id: project_id,
            user_id: getUserData?.data?.user?.id,
            // user_only: true,
          },
        });
        setApiCall(false);
        setRunning(true);
        localStorage.removeItem("stopwatch-running");
      }
        else if (prevId === currId && apiCall) {
          window.dispatchEvent(new CustomEvent("localStorageUpdated", {
            detail: { key: "stopwatch-time", newValue: 0 },
          }));
          const currId = localStorage.getItem("currentTaskId");
          const prevTime = localStorage.getItem("stopwatch-prevtime");
          
          if (prevId && prevTime) {
        
            if (prevId === 'null') { 
              return;
            }
        
            setISApiCall(true);
            const formattedTime = getElapsedFormattedTime();
            AI_taskAssingAndWorkingMember.call({
              params: {
                employee_id:
                  workingProjectMamber?.employee_id ||
                  getUserData?.data?.user?.employee_id,
                task_id: Number(currId),
                task_time: formattedTime,
              },
            });
            AI_getBoards.call({
              params: {
                project_id: project_id,
                user_id: getUserData?.data?.user?.id,
                // user_only: true,
              },
            });
          localStorage.setItem("prevTaskId",null);
            
            setApiCall(false);
            setRunning(true);
          }
        }
        },
      });
      const [tick, setTick] = useState(0);
      // console.log("tick===>>>",tick)
      function getElapsedFormattedTime() {
        const start = localStorage.getItem("taskStart");
        const pausedDuration = parseInt(
          localStorage.getItem("pausedDuration") || "0",
          10
        );
        const pausedAt = parseInt(localStorage.getItem("pausedAt") || "0", 10);
    
        if (!start) return "00:00:00";
    
        let now = Date.now();
    
        // Optional: if paused, freeze the time display
        // if (pausedAt) now = pausedAt;
    
        const elapsed = now - parseInt(start) - pausedDuration;
        const totalSeconds = Math.floor(elapsed / 1000);
    
        const hours = Math.floor(totalSeconds / 3600)
          .toString()
          .padStart(2, "0");
        const minutes = Math.floor((totalSeconds % 3600) / 60)
          .toString()
          .padStart(2, "0");
        const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    
        const today = new Date();
        const year = today.getFullYear();
        const month = (today.getMonth() + 1).toString().padStart(2, "0"); // Month is 0-based
        const day = today.getDate().toString().padStart(2, "0");
    
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      }
    
  const handleClick = async (e, data, userData) => {
    setIsAssigned(true)
    localStorage.setItem('status',true);
    const prevId = localStorage.getItem("currentTaskId");
    localStorage.setItem("prevTaskId", prevId);
    // const prevTime = localStorage.getItem("stopwatch-time");
    const prevTime = getElapsedFormattedTime();
    localStorage.setItem("stopwatch-prevtime", prevTime);
    const updatedPrevTime = localStorage.getItem("stopwatch-prevtime");
     
    setPrevTime(updatedPrevTime);
    // setRunning(true)
    // setTime(0)
    if (data && userData) {
      data?.map((member) => {
        const isWorkingInTask =
          member?.employee_id == userData?.data?.user?.employee_id;
        if (isWorkingInTask) {
          setWorkingProjectMamber(member);
        }
      });
    } else {
      setWorkingProjectMamber({});
    }
    e.stopPropagation();
    setConfirmMessage(true);
    setLogout(false);
  };
  const handleClickPause = (e, data, userData,taskData) => {
    
    localStorage.setItem('status',false);
    localStorage.setItem('prevTaskId',taskData?.id)
    // const currTime = localStorage.getItem('stopwatch-time')
    const currTime = localStorage.getItem("taskStart");
    const currTaskTime = localStorage.setItem('stopwatch-prevtime',currTime)
    const currTaskId = localStorage.getItem('currentTaskId');
    const prevTaskId = localStorage.setItem('prevTaskId',currTaskId)
    setWorkingProjectMamber({});
    setOpenWorkingProject(false);
    e.stopPropagation();
    setConfirmMessage(true);
    setLogout(true);
    setApiCall(true)
    setIsAssigned(false)
  };
  const formatTime = (timeInSeconds, startDate) => {
    // Format the time as HH:MM:SS
    const hours = Math.floor(timeInSeconds / 3600)
      .toString()
      .padStart(2, "0");
    const minutes = Math.floor((timeInSeconds % 3600) / 60)
      .toString()
      .padStart(2, "0");
    const seconds = (timeInSeconds % 60).toString().padStart(2, "0");

    const formattedDate = moment(startDate).format("YYYY-MM-DD");

    // Return the combined result
    return `${formattedDate} ${hours}:${minutes}:${seconds}`;
  };

  useEffect(() => {
    // Retrieve time a
    const currId = localStorage.getItem('currentTaskId');
    if (currId === null) {
      localStorage.removeItem("stopwatch-time");
      return;
     }
    const savedTime = localStorage.getItem("stopwatch-time");
    if (savedTime) {
      setTime(savedTime);
    }
    if (isWorking == false) {
      const storedTime = localStorage.removeItem("stopwatch-time");
    }
    const storedTime = localStorage.getItem("stopwatch-time");
    const storedRunning = localStorage.getItem("stopwatch-running") === "true";
    if (isWorking == false) {
      const storedTime = localStorage.removeItem("stopwatch-time");
    }

    if (storedTime) {
      const [storedDate, storedTimeFormatted] = storedTime.split(" ");
      const [storedHours, storedMinutes, storedSeconds] = storedTimeFormatted
        ?.split(":")
        ?.map(Number);
      const initialTimeInSeconds =
        storedHours * 3600 + storedMinutes * 60 + storedSeconds;
      setTime(initialTimeInSeconds);
    }

    setRunning(storedRunning);
  }, []);

  useEffect(() => {
    let timer;
    const currId = localStorage.getItem('currentTaskId');
    if (currId === null) {
      localStorage.removeItem("stopwatch-time");
      return;
     }
    if (isWorking == false) {
      const storedTime = localStorage.removeItem("stopwatch-time");
    }

    if (running) {
      timer = setInterval(() => {
        setTime((prevTime) => {
          const updatedTime = prevTime + 1;

          const hours = Math.floor(updatedTime / 3600)
            .toString()
            .padStart(2, "0");
          const minutes = Math.floor((updatedTime % 3600) / 60)
            .toString()
            .padStart(2, "0");
          const seconds = (updatedTime % 60).toString().padStart(2, "0");

          const formattedDate = moment().format("YYYY-MM-DD");

          localStorage.setItem(
            "stopwatch-time",
            `${formattedDate} ${hours}:${minutes}:${seconds}`
          );
          localStorage.setItem("stopwatch-running", "true");

          return updatedTime;
        });
      }, 1000);
    } else {
      clearInterval(timer);
      // setTime(0);
      localStorage.setItem("stopwatch-running", "true"); // Set running to false
    }

    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    const currId = localStorage.getItem('currentTaskId');
    if (currId === null) {
      localStorage.removeItem("stopwatch-time");
      return;
     }
    const storedTime = localStorage.getItem("stopwatch-time");
    const storedRunningState = localStorage.getItem("stopwatch-running");

    if (storedTime) {
      const [date, timeString] = storedTime.split(" ");
      const [storedHours, storedMinutes, storedSeconds] = timeString
        .split(":")
        .map(Number);
      const totalTime = storedHours * 3600 + storedMinutes * 60 + storedSeconds;
      setTime(totalTime);
    }

    // If running state exists, set the running state
    if (storedRunningState === "true") {
      setRunning(true);
    }
  }, []);
  // useEffect(() => {
  //   if (logout) {
  //     localStorage.removeItem("stopwatch-time");
  //     setTime(0);
  //     setRunning(false);
  //     return;
  //   }
  // }, [logout]);
  // useEffect(() => {
  //   if (getUserData?.data?.user?.is_login === false) {
  //     localStorage.removeItem("stopwatch-time");
  //     setTime(0);
  //     setRunning(false);
  //     return;
  //   }
  // }, []);

  // end

  const handleCheckboxChange = (item, event) => {
    const employeeId = item.employee.id;
    let updatedAssignedMembers;

    if (assignedMembers.includes(employeeId)) {
      // Unassign member
      updatedAssignedMembers = assignedMembers.filter(
        (id) => id !== employeeId
      );
    } else {
      // Assign member
      updatedAssignedMembers = [...assignedMembers, employeeId];
    }

    setAssignedMembers(updatedAssignedMembers);
    assignCardToMemberAction(item, event);
  };
  // Start work here
  const [bugText, setBugText] = React.useState(null);
  const [readOnlyNotes, setReadOnlyNotes] = useState(false);
  const [manageEditFlag, setManageEditFlag] = useState(false);
  const [openNotes, setOpenNotes] = useState({
    open: false,
    id: null,
    notes: props?.card?.description == "" ? null : props?.card?.description,
    title: null,
  });
  const [openViewer, setOpenViewer] = useState(false);
  const [openCommentImg, setCommentImgOpenViewer] = useState(false);
  const [attackmentIndex, setAttachmentIndex] = useState(null);
  const [commentImgAttachmentIndex, setcommentImgAttachmentIndex] =
    useState(null);
  const handleTaskDescriptionAction = async () => {
    const isHasDescText = bugText?.blocks?.[0].text;
    const descriptionToSave = isHasDescText ? bugText : null;

    if (pro?.user_only) {
      await AI_updateTask.call({
        urlParams: { id: props?.card?.id },
        params: {
          description: descriptionToSave,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
          user_only: true,
        },
      });
    } else {
      await AI_updateTask.call({
        urlParams: { id: props?.card?.id },
        params: {
          description: descriptionToSave,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
        },
      });
    }

    // Update local state immediately so the UI reflects the saved description
    // without waiting for the parent to re-fetch the task from the server.
    setValues((prev) => ({ ...prev, description: descriptionToSave }));
    setOpenNotes((prev) => ({ ...prev, notes: descriptionToSave }));
    setManageEditFlag(false);
  };

  const handleDetailToggle = (e) => {
    setDetails((prevDetails) => !prevDetails);
  };


  const handleToggleCompleted = () => {
    const newValue = !values?.is_completed;
    setValues((prev) => ({ ...prev, is_completed: newValue }));
    AI_updateTask.call({
      urlParams: { id: props?.card?.id },
      params: {
        user_id: getUserData?.data?.user?.id,
        project_id: props?.card?.project_id,
        is_completed: newValue,
      },
    });
  };

  const saveDueDate = (date) => {
    setDueDateValue(date);
    setDueDateAnchorEl(null);
    AI_updateTask.call({
      urlParams: { id: props?.card?.id },
      params: {
        user_id: getUserData?.data?.user?.id,
        project_id: props?.card?.project_id,
        due_date: date ? date.toISOString() : null,
      },
    });
  };

  const removeDueDate = () => saveDueDate(null);

  const handlePriorityChange = (item) => {
    setValues((prevValues) => ({
      ...prevValues,
      task_priority_id: item.id,
    }));

    if (pro?.user_only) {
      AI_updateTask.call({
        urlParams: { id: props?.card?.id },
        params: {
          user_id: getUserData?.data?.user?.id,
          task_priority_id: item.id,
          project_id: props?.card?.project_id,
          user_only: true,
        },
      });
    } else {
      AI_updateTask.call({
        urlParams: { id: props?.card?.id },
        params: {
          user_id: getUserData?.data?.user?.id,
          task_priority_id: item.id,
          project_id: props?.card?.project_id,
        },
      });
    }
  };

  const handleDeleteTask = (status) => {
    // status , boardid, cardId, user_id, project_id, index
    if (status === true) {
      props?.removeCard(
        props?.card?.board_id, // board_id,
        values?.id, // id (Task id)
        getUserData?.data?.user?.id, // user_id,
        props?.card?.project_id, // project_id,
        props?.card?.index // index
      );
    }
    setOpenStatus(false);
  };
  const handleDeleteTag = (status, label) => {
    // status , boardid, cardId, user_id, project_id, index
    if (status) {
      handleDeleteLabel(label);
      setOpenTagDialog(false);
    }
    setOpenTagDialog(false);
  };

  const handleOpenConfirmDailog = () => {
    setOpenStatus(true);
  };
  const handleShareTask = (e) => {
    const currentURL = window?.location?.href;
    navigator?.clipboard?.writeText(currentURL)
      .then(() => {
        // alert("Task link copied to clipboard!");
        setOpen(true); // Show the toast

      })
      .catch((error) => {
        console.error("Error copying to clipboard: ", error);
      });
  };

  async function handleFileUpload(event) {
    let file = event.target.files[0];
    const emptyExtensionCheck = file.name.includes(".");
    let fileExtension = emptyExtensionCheck
      ? file?.name?.split(".").pop().toLowerCase()
      : "txt";

    setFileValues((prevState) => [...prevState, file]);

    // Append each file object to formData
    formData.append("task_files", file);

    const payload = {};

    let old_task_files = [];

    if (props?.card?.task_files && props?.card?.task_files?.length > 0) {
      await Promise.all(
        props?.card?.task_files?.map(async (file, index) => {
          old_task_files?.push(file);
        })
      );
      formData.append("old_task_files", old_task_files);
    }
    if (fileValues && fileValues.length > 0) {
      // Append each file object to formData
      fileValues.forEach((file, index) => {
        formData.append("task_files", file);
      });
    }
    AI_uploadTaskFiles.call({
      headers: {
        "Content-Type": "multipart/form-data",
      },
      urlParams: {
        id: props?.card?.id,
      },
      params: formData,
    });

    return store.dispatch({
      type: SEND_NOTIFICATION,
      payload: {
        message: " File Uploaded Successfully ",
        variant: "success",
      },
    });
  }
  async function handleDragFileUpload(event) {
    let files = event.target.files;

    for (let file of files) {
      formData.append("task_files", file);
    }

    let old_task_files = [];

    if (props?.card.task_files && props?.card.task_files?.length > 0) {
      await Promise.all(
        props?.card?.task_files?.map(async (file) => {
          old_task_files?.push(file);
        })
      );
      formData.append("old_task_files", old_task_files);
    }

    AI_uploadTaskFiles.call({
      headers: {
        "Content-Type": "multipart/form-data",
      },
      urlParams: {
        id: props?.card?.id,
      },
      params: formData,
    });

    store.dispatch({
      type: SEND_NOTIFICATION,
      payload: {
        message: "File Uploaded Successfully",
        variant: "success",
      },
    });
  }

  const handleDeleteFile = async (fileUrl, id) => {
    let old_task_files = [];
    const indexOfUrlTodelete = props?.card?.task_files_url?.findIndex(
      (file) => {
        if (file === fileUrl) {
          return fileUrl;
        }
      }
    );
    const deleteFile = props?.card?.task_files[indexOfUrlTodelete];
    if (props?.card?.task_files.length > 0) {
      await Promise.all(
        props?.card?.task_files?.map(async (file, index) => {
          if (index !== indexOfUrlTodelete) {
            old_task_files.push(file);
          }
        })
      );
      formData.append("old_task_files", old_task_files);
    }
    formData.append("deleted_task_files", deleteFile);
    AI_uploadTaskFiles.call({
      headers: {
        "Content-Type": "multipart/form-data",
      },
      urlParams: {
        id: props?.card?.id,
      },
      params: formData,
    });
    handlePopoverClose(id);
    return store.dispatch({
      type: SEND_NOTIFICATION,
      payload: {
        message: " File Deleted Successfully ",
        variant: "success",
      },
    });
  };

  const handleOpenDeletePopover = (event, file, id) => {
    setDeleteFilePopover({
      open: true,
      id: id,
    });
    setDeleteFileShowEl(event.currentTarget);
  };

  const urlToName = (file) => {
    let modifiedFile;
    if (file.includes("%28")) {
      modifiedFile = decodeURIComponent(file)
        .replace(/%28/g, "(")
        .replace(/%29/g, ")");
      return modifiedFile;
    } else if (file.includes("%2525")) {
      modifiedFile = decodeURIComponent(file)
        .replace(/%252528/g, "(")
        .replace(/%252529/g, ")");
      return modifiedFile;
    }
    return file;
  };

  const handleToggleShowAll = () => {
    setShowAll(!showAll);
  };

  const handlePopoverClose = (id) => {
    setDeleteFilePopover({
      open: false,
      id: id,
    });
    setDeleteFileShowEl(null);
  };

  const onDrop = useCallback(
    (acceptedFiles) => {
      formData.delete("old_task_files");
      formData.delete("task_files");
      if(typeof globalAttchment === "string" && globalAttchment === "global"){
        handleDragFileUpload({ target: { files: acceptedFiles } });
      }
    },
    [props,globalAttchment]
  );

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files);
    const pasteFiles = Array.from(event);
    const newSelectedFiles = [];

    setAllCommentFile((prevState) => [...prevState, event.target.files[0]]);

    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        newSelectedFiles.push({
          id: index,
          src: e.target.result,
          name: file.name,
        });
        if (newSelectedFiles.length === files.length) {
          setSelectedFile((prev) => [...prev, ...newSelectedFiles]);
        }
      };
      reader.readAsDataURL(file);
    });
  };
  useEffect(()=>{
    if(globalAttchment === false){
      setGlobalAttchment(false)
    }
  },[globalAttchment])
const handlePaste = async (e, data, type) => {
  setGlobalAttchment(data);

  if (!type) return;

  const clipboardItems = e?.clipboardData?.items;
  if (!clipboardItems || clipboardItems.length === 0) return;

  const files = [];
  for (let i = 0; i < clipboardItems.length; i++) {
    const item = clipboardItems[i];
    if (item.kind === "file") {
      let file = item.getAsFile();
      if (file) {
        const uniqueName = `${Date.now()}-${i}.png`;

        const renamedFile = new File([file], uniqueName, {
          type: file.type,
          lastModified: Date.now(),
        });

        files.push(renamedFile);
      }
    }
  }

  if (files.length > 0) {
    const base64Files = await Promise.all(
      files.map(async (file, index) => ({
        id: Date.now() + index,
        src: await convertToBase64(file),
        name: file.name,
      }))
    );

    const srcArray = base64Files.map((file) => file.src);

    if (type === "edit") {
      setSelectedUpdateFile((prev) => [...prev, ...srcArray]);
      setAllCommentUpdateFile((prev) => [...prev, ...files]);
    } else if (type === "add") {
      setSelectedFile((prev) => [...prev, ...base64Files]);
      setAllCommentFile((prev) => [...prev, ...files]);
    }

    // console.log("📁 Pasted Files:", files);
  } else {
    // console.log("⚠️ No files found in clipboard.");
  }
};


const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
    });
};

  const handleIconClick = () => {
    document.getElementById("file-input").click();
  };

  const CommentFileUpdate = (event) => {
    const files = Array.from(event.target.files);
    const updateFiles = [];

    setAllCommentUpdateFile((prevState) => [
      ...prevState,
      event.target.files[0],
    ]);

    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        updateFiles.push(e.target.result);
        if (updateFiles.length === files.length) {
          setSelectedUpdateFile((prev) => [...prev, ...updateFiles]);
          setSelectedUpdateFilePath((prev) => [...prev, ...updateFiles]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const CommentIconEdit = () => {
    document.getElementById("update-input").click();
  };
  const [anchorElComment, setAnchorElComment] = useState(null);
  const [anchorElCommentAdd, setAnchorElCommentAdd] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(null);
  const [selectedAddImageIndex, setSelectedAddImageIndex] = useState(null);

  // const handleImageClick = (event, index) => {
  //   setAnchorElComment(anchorElComment ? null : event.currentTarget);
  //   setSelectedImageIndex(index);
  // };

  // const handleRemoveImage = (index) => {
  //   setSelectedUpdateFile((prevFiles) =>
  //     prevFiles.filter((_, i) => i !== index)
  //   );
  //   setAllCommentUpdateFile((prevFiles) =>
  //     prevFiles.filter((_, i) => i !== index)
  //   );
  //   setSelectedUpdateFilePath((prevFiles) =>
  //     prevFiles.filter((_, i) => i !== index)
  //   );
  //   setAnchorElComment(null);
  //   setAnchorEl(null);
  // };
  const handleImageClick = (event, index) => {
    setAnchorElComment(anchorElComment ? null : event.currentTarget);
    setSelectedImageIndex(index); // Select the clicked image
  };

  const handleRemoveImage = (index) => {
    setSelectedUpdateFile((prevFiles) =>
      prevFiles.filter((_, i) => i !== index)
    );
    setAllCommentUpdateFile((prevFiles) =>
      prevFiles.filter((_, i) => i !== index)
    );
    setSelectedUpdateFilePath((prevFiles) =>
      prevFiles.filter((_, i) => i !== index)
    );
    setAnchorElComment(null);
    setAnchorEl(null);
  };

  // Effect to listen for Delete key only when an image is selected
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Check if Delete key is pressed and an image is selected
      if (event.key === "Delete" && selectedImageIndex !== null) {
        handleRemoveImage(selectedImageIndex); // Remove selected image
      }
    };

    // Attach the event listener
    document.addEventListener("keydown", handleKeyDown);

    // Clean up the event listener when the component unmounts
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedImageIndex]); // Re-run effect if selected image index changes


  const handleAddImageClick = (event, index) => {
    setAnchorElCommentAdd(anchorElCommentAdd ? null : event.currentTarget);
    setSelectedAddImageIndex(index);
  };

  const handleRemoveAddImage = (index) => {
    setSelectedFile((prevFiles) => prevFiles.filter((_, i) => i !== index));
    setAllCommentFile((prevFiles) => prevFiles.filter((_, i) => i !== index));
    
    setAnchorElCommentAdd(null);
    setAnchorEl(null);
  };

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Delete" && selectedAddImageIndex !== null) {
        handleRemoveAddImage(selectedAddImageIndex);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedAddImageIndex]);

  const openAttachmentViewer = (index) => {
    setAttachmentIndex(index);
    setOpenViewer(true);
  };
  const closeAttachment = () => {
    setAttachmentIndex(null);
    setOpenViewer(false);
  };
  const openFilesViewer = (index, imageSrc) => {
    setImageSrc(imageSrc);
    setCommentImgOpenViewer(true);
  };

  const handleMoveToArchived = async () => {
    try {
      await AI_deleteTask.call({
        urlParams: { id: values.id },
        params: {
          is_archive: 1,
          board_id: props?.card?.board_id,
          project_id: props?.card?.project_id,
          user_id: getUserData?.data?.user?.id,
          index: props?.card?.index,
        },
      });
      let parsed_me_mode = JSON.parse(me_mode);
      let pro;
      if (parsed_me_mode !== null) {
        if (parsed_me_mode && parsed_me_mode.length > 0) {
          pro = parsed_me_mode.find((project) => {
            return project.id === Number(project_id);
          });
        }
      }
    } catch (error) {
      console.log("error>>", error);
    }
  };

  const handleSendToBoard = () => {
    let parsed_me_mode = JSON.parse(me_mode);
    let pro;
    if (parsed_me_mode !== null) {
      if (parsed_me_mode && parsed_me_mode.length > 0) {
        pro = parsed_me_mode.find((project) => {
          return project.id === Number(project_id);
        });
      }
    }
    if (pro?.user_only !== null && pro?.user_only === true) {
      AI_undoArchivedTask.call({
        urlParams: { id: props?.card?.id },
        params: {
          index: props?.card?.index,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
          board_id: props?.card?.project_board?.id,
          user_only: true,
        },
      });
    } else {
      AI_undoArchivedTask.call({
        urlParams: { id: props?.card?.id },
        params: {
          index: props?.card?.index,
          user_id: getUserData?.data?.user?.id,
          project_id: props?.card?.project_id,
          board_id: props?.card?.project_board?.id,
        },
      });
    }
  };

  const handleStatusChange = (val) => {
    if (val !== null && val !== undefined && val !== "") {
      setBoard(val);
    } else {
      setBoard({});
    }
  };

  const handlePositionChange = (val) => {
    if (val !== null && val !== undefined && val !== "") {
      setPostition(val);
    } else return;
  };

  const handleMoveTaskInStatus = () => {
    if (Object.keys(board).length !== 0 && position) {
      if (pro?.user_only) {
        AI_updateTask.call({
          urlParams: { id: props?.card?.id },
          params: {
            new_index: position,
            new_board_id: board?.id,
            user_id: getUserData?.data?.user?.id,
            project_id: props?.card?.project_id,
            user_only: true,
          },
        });
      } else {
        AI_updateTask.call({
          urlParams: { id: props?.card?.id },
          params: {
            new_index: position,
            new_board_id: board?.id,
            user_id: getUserData?.data?.user?.id,
            project_id: props?.card?.project_id,
          },
        });
      }
    }
  };
  const createMarkup = (text, classes) => {
    if (!text || typeof text !== "string") return { __html: "" };
  
    const mentionRegex = /@\[[^\]]+\]/g;
    // const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urlRegex = /\b(https?:\/\/[^\s<]+[^\s<.,!?)\]])/g;

  
    const escapeHTML = (str) => 
      str.replace(/[&<>"']/g, (char) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] || char)
      );
  
    const sanitizedText = escapeHTML(text)
      ?.replace(/(\r\n|\n|\r)/g, "<br />")
      ?.replace(mentionRegex, (mention) => {
        const cleanedMention = mention.replace(/@\[(.*)\]/, "@$1");
        return `<span class="${classes.mention}">${cleanedMention}</span>`;
      })
      ?.replace(urlRegex, (url) => {
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="${classes.link}">${url}</a>`;
      });
  
    return { __html: sanitizedText };
  };
  const handleMention = (event, newValue, newPlainTextValue, mentions) => {
    setComment(event.target.value);
  };
  const [browser, setBrowser] = React.useState("");
  React.useEffect(() => {
    const userAgent = navigator.userAgent;

    if (userAgent.includes("Chrome")) {
      setBrowser("Chrome");
    } else if (userAgent.includes("Firefox")) {
      setBrowser("Firefox");
    } else if (userAgent.includes("Safari") && !userAgent.includes("Chrome")) {
      setBrowser("Safari");
    } else if (userAgent.includes("MSIE") || userAgent.includes("Trident")) {
      setBrowser("Internet Explorer");
    } else {
      setBrowser("Unknown Browser");
    }
  }, [browser]);

  React.useEffect(() => {
    if (getUserData && getUserData?.data?.user?.id) {
      AI_getPriority.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
      // AI_getEmployeeList.call();
      // AI_employeeWithName.call();

      AI_getEmployeeByProjectList.call({
        params: {
          project_id: project_id,
        },
      });
      AI_getLabels.call({
        params: {
          project_id: project_id,
          user_id: getUserData?.data?.user?.id,
        },
      });
    }
  }, [getUserData]);
const handleClose = () =>{
  setOpen(false)
}
const convertToIST = (utcDateString) => {
  const date = new Date(utcDateString);
  const options = { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" };
  
  return new Intl.DateTimeFormat("en-IN", options).format(date);
};
const [openDrawer,setOpenDrawer] = useState(false);

const handleOpenDrawer = ()=>{
  if(props?.open){
    const timer = setTimeout(()=> setOpenDrawer(true),400);

    return ()=> clearTimeout(timer)
  }else{
    setOpenDrawer(false);
  }
}

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((t) => t + 1); // Force re-render every second
    }, 1000);

    return () => clearInterval(interval);
  }, []);

useEffect(()=>{
  if(props?.open){
    handleOpenDrawer()
  }
},[props?.open])
  return (
    <>
      <Drawer
        classes={{
          // height:"100%",
          paper: classes.dialog,
        }}
        onClose={() => props?.onClose(false)}
        open={openDrawer}
        // scroll={"body"}
        // variant={""}
        anchor="right"
        key={props?.card?.id}
      >
      { props?.loading ?  
        <LinearProgress style={{position: "absolute", top: "50%", right: "50%", width: "50px", height: "10px"}}/>
        : 
        <>
          <Box
            className={classes.drawerHeaderContainer}
            // style={{ display: 'flex', justifyContent: 'flex-end', paddingRight: '20px' }}
          >
            <Box className={classes.closeDetailsDrawer}>
            <ChevronRightIcon
              className={classes.chevronRightIcon}
              onClick={() => props?.onClose(false)}
            />
          </Box>
            <Box className={classes.editableSection}>
              <DialogTitle className={classes.dialogTitle}>
                <div className={classes.hrDilaogTitle}>
                  <DraftEdior />
                  {(() => {
                    const titleVal = title || props?.card?.title || "";
                    const len = titleVal.length;
                    // Scale font down for long titles so each row fits more text
                    const fontSize = len > 120 ? 13 : len > 80 ? 15 : len > 50 ? 17 : 20;
                    return (
                      <KanbanTextField
                        className={classes.KanbanTextField}
                        value={titleVal}
                        onChange={(e) => setTitle(e.target.value)}
                        onBlur={() => updateTitle(title)}
                        multiline={true}
                        inputProps={{
                          readOnly: false,
                          style: {
                            fontSize: `${fontSize}px`,
                            fontWeight: "600",
                          },
                        }}
                      />
                    );
                  })()}
                </div>
              </DialogTitle>

              <Box className={classes.editSaveButton}>
                {!manageEditFlag && (
                  <Button
                    startIcon={<DraftEditorIcon style={{ color: "rgb(var(--color-primary))" }} />}
                    variant="contained"
                    style={{ height: "2rem" }}
                    onClick={() => setManageEditFlag(!manageEditFlag)}
                  >
                    Edit
                  </Button>
                )}
                {manageEditFlag && (
                  <div className={classes.saveDescriptionBtn}>
                    <Button
                      variant="contained"
                      style={{ height: "2rem" }}
                      onClick={() => handleTaskDescriptionAction()}
                    >
                      Save
                    </Button>
                    <span onClick={() => setManageEditFlag(!manageEditFlag)}>
                      Cancel
                    </span>
                  </div>
                )}
              </Box>
            </Box>
          </Box>

          <Box className={classes.contentSection}>
            <div className={clsx(classes.hrDilaogTitle, classes.manageEditBtn)}>
              <div className={classes.hrDilaogTitle}></div>
            </div>
            <div>{/* { bugText.blocks} */}</div>
            <Box className={classes.draftEditorEditable}>
              {!values?.description && !manageEditFlag ? (
                <div className={classes.descContainer}>
                  <Typography className={classes.noDescAvailable}>
                    No description available at the moment. Click &ldquo;Edit&rdquo; to add one.
                  </Typography>
                </div>
              ) : (
                <div className={!manageEditFlag ? "manageReadOnlyEditor" : "taskDetailEditor"}>
                  <DraftEditor
                    className={classes.draftEdit}
                    notes={openNotes.notes || values?.description}
                    setDraft={setBugText}
                    readOnly={!manageEditFlag}
                    setIsreadOnly={(e) => setReadOnlyNotes(e)}
                    switchStatus={false}
                  />
                </div>
              )}
            </Box>
          </Box>
          {/* {DRAWER HEADER END} */}

          <Box className={classes.privilligeContainer}>
            {/* ─── Each property is a flex row: label left, value right ─── */}
            <Box sx={{ flex: 1, minWidth: 0, marginLeft: "29px" }}>

              {/* STATUS */}
              <Box className={classes.propRow}>
                <Button className={classes.propLabelBtn} onClick={(event) => setStatusAnchorEl(event.currentTarget)} startIcon={<Status />}>
                  Status
                </Button>
                <Box className={classes.propValue}>
                  <span style={{ fontSize: "14px", fontWeight: "500", cursor: "pointer" }} onClick={(event) => setStatusAnchorEl(event.currentTarget)}>
                    {board?.title}
                  </span>
                </Box>
              </Box>

              {/* ASSIGN */}
              <Box className={classes.propRow}>
                <Button className={classes.propLabelBtn} onClick={(event) => setAnchorMember(event.currentTarget)} startIcon={<Assign />}>
                  Assign
                </Button>
                <Box className={classes.propValue}>
                  {props?.card?.project_task_assignments?.map((item, index) => {
                    const avatarBgColor = getColorFromId(item?.employee_id);
                    return (
                      <CommonToolTip key={index} title={item?.employee?.first_name}>
                        <Avatar src={item?.employee?.image_url} sx={{ bgcolor: avatarBgColor.bgColor, color: avatarBgColor.textColor, width: 25, height: 25, marginLeft: index !== 0 ? "-8px" : "0px", zIndex: 3 - index, border: item?.is_working ? "2.5px solid rgb(var(--color-tone-green))" : "2px solid rgb(var(--color-surface))", transition: "transform 0.3s ease, box-shadow 0.3s ease", "&:hover": { transform: "scale(1.1)", boxShadow: "0 4px 12px rgb(var(--color-black) / 0.2)" } }}>
                          {item?.employee?.first_name ? item.employee.first_name[0].toUpperCase() : ""}
                        </Avatar>
                      </CommonToolTip>
                    );
                  })}
                  <Button onClick={(event) => setAnchorMember(event.currentTarget)} className={classes.add_more} startIcon={<AddMore />}>
                    {props?.card?.project_task_assignments?.length > 0 ? "Add more" : "Add a member"}
                  </Button>
                </Box>
              </Box>

              {/* PRIORITY */}
              <Box className={classes.propRow}>
                <Button className={classes.propLabelBtn} onClick={(event) => setAnchorPriority(event.currentTarget)} startIcon={<Priority />}>
                  Priority
                </Button>
                <Box className={classes.propValue}>
                  <Box onClick={(event) => setAnchorPriority(event.currentTarget)} sx={{ cursor: "pointer", px: 1.5, height: "26px", borderRadius: "25px", display: "flex", alignItems: "center", fontWeight: 600, fontSize: "13px", color: values?.task_priority_id ? (isLightColor(selectPriority(values.task_priority_id).color) ? "rgb(var(--color-black))" : "rgb(var(--color-white))") : "rgb(var(--color-surface))", backgroundColor: selectPriority(values?.task_priority_id).color }}>
                    {selectPriority(values?.task_priority_id).priority}
                  </Box>
                </Box>
              </Box>

              {/* TAGS — flex-start so chips can wrap without pushing the label */}
              <Box className={classes.propRow} sx={{ alignItems: "flex-start" }}>
                <Button ref={tagsButtonRef} className={classes.propLabelBtn} onClick={() => setAnchorEl(tagsButtonRef.current)} startIcon={<Tags />} sx={{ mt: "3px" }}>
                  Tags
                </Button>
                <Box className={classes.propValue} sx={{ flexWrap: "wrap" }}>
                  {props?.card?.task_label_relations?.map((item, index) => {
                    if (!item?.task_label) return null;
                    const textColor = getDarkerColor(item.task_label.color);
                    return (
                      <Chip key={index} onClick={() => setAnchorEl(tagsButtonRef.current)} label={item.task_label.title} className={classes.tag} style={{ backgroundColor: `${item.task_label.color}65`, color: textColor, fontSize: "12px", fontWeight: "700" }} />
                    );
                  })}
                </Box>
              </Box>

              {/* DUE DATE */}
              <Box className={classes.propRow}>
                <Button className={classes.propLabelBtn} onClick={(event) => setDueDateAnchorEl(event.currentTarget)} startIcon={<ClockIcon style={{ width: 16, height: 16, flexShrink: 0 }} />} style={{ whiteSpace: "nowrap" }}>
                  Due Date
                </Button>
                <Box className={classes.propValue}>
                  {dueDateValue && (() => {
                    const isOverdue = new Date(dueDateValue) < new Date();
                    return (
                      <>
                        <Chip icon={<ClockIcon style={{ width: 13, height: 13, marginLeft: "8px" }} />} label={new Date(dueDateValue).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} onClick={(event) => setDueDateAnchorEl(event.currentTarget)} onDelete={removeDueDate} deleteIcon={<Tooltip title="Remove due date"><CloseIcon style={{ width: 14, height: 14 }} /></Tooltip>} style={{ backgroundColor: isOverdue ? "rgb(var(--color-tone-red-soft))" : "rgb(var(--color-tone-green-soft))", color: isOverdue ? "rgb(var(--color-tone-red))" : "rgb(var(--color-tone-green))", fontWeight: 600, fontSize: "12px", height: "26px", border: `1px solid ${isOverdue ? "rgb(var(--color-tone-red) / 0.5)" : "rgb(var(--color-tone-green) / 0.5)"}`, cursor: "pointer" }} />
                        {isOverdue && <span style={{ fontSize: "11px", fontWeight: 700, color: "rgb(var(--color-tone-red))", background: "rgb(var(--color-tone-red-soft))", border: "1px solid rgb(var(--color-tone-red) / 0.5)", borderRadius: "4px", padding: "1px 6px", letterSpacing: "0.5px" }}>OVERDUE</span>}
                      </>
                    );
                  })()}
                </Box>
              </Box>

              {/* MARK AS DONE — below Due Date, semantically related to task completion */}
              <Box className={classes.propRow}>
                <Button
                  className={classes.propLabelBtn}
                  onClick={handleToggleCompleted}
                  startIcon={
                    values?.is_completed
                      ? <CheckCircleIcon style={{ color: "rgb(var(--color-tone-green))" }} />
                      : <RadioButtonUncheckedIcon style={{ color: "rgb(var(--color-muted))" }} />
                  }
                  style={{ whiteSpace: "nowrap", color: values?.is_completed ? "rgb(var(--color-tone-green))" : "rgb(var(--color-muted))", fontWeight: values?.is_completed ? 600 : 400 }}
                >
                  {values?.is_completed ? "Completed" : "Mark as Done"}
                </Button>
                <Box className={classes.propValue} />
              </Box>

              {/* Popovers — MUI portal-rendered, position is controlled by anchorEl state */}
                {memberShow && (
                  <Popover
                    anchorEl={anchorMember}
                    open={memberShow}
                    onClose={() => setAnchorMember(null)}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    className={classes.popover__boardMemberContentainer}
                  >
                    <div className={classes.main_container}>
                      <div style={{ boxShadow: "none" }}>
                        {/* <div className={classes.popover__wrapper}> */}
                        <div className={classes.popover__boardMemberContent}>
                          <div className={classes.popover_label_heading}>
                            <span className={classes.boardMemberTitleContainer}>
                              Add Member
                            </span>
                            <CloseIcon
                              onClick={() => setAnchorMember(null)}
                              style={{
                                cursor: "pointer",
                                width: "20px",
                                height: "20px",
                              }}
                            />
                          </div>
                          <div className={classes.label_heading_loader}>
                          {
                              allBoardsReduxData?.loading ||
                              allTaskReduxData?.loading 
                              ? 
                              (
                                <LinearProgress
                                style={{
                                  position:"absolute",
                                  bottom:"5%",
                                  marginLeft:"15px",
                                  width: "90%",
                                  height: "5px",
                                }}
                              />
                              ) : ""
                            }       
                          </div>
                            <div className={classes.main_memberList}>
                              <div style={{ marginTop: "-15px" }}>
                                <CommonTexField
                                  value={memberSearchString}
                                  ref={input}
                                  defaultValue={memberSearchString}
                                  name="name"
                                  placeholder="Search member"
                                  onChange={(e) => {
                                    filterBoardMemberAction(e.target.value);
                                  }}
                                />
                              </div>

                              <span className={classes.boardMemberLabel}>
                                Project Members
                              </span>
                              <div className={classes.colorPalette}>
                                <Grid container>
                                  {projectEmployeesList.map((item, index) => {
                                    let foundEmp = assignedMembers.includes(
                                      item.employee.id
                                    );
                                    const avatarBgColor = getColorFromId(
                                      item?.employee_id
                                    );
                                    return (
                                      <Grid
                                        item
                                        className={classes.boardMemberItem}
                                      >
                                        <>
                                          <div
                                            style={{ background: "none" }}
                                            onClick={() => {
                                              handleCheckboxChange(item, {
                                                target: { checked: !foundEmp },
                                              });
                                            }}
                                            className={classes.boardMemberItem}
                                          >
                                            <Avatar
                                              src={item?.employee?.image_url}
                                              sx={{
                                                bgcolor: avatarBgColor.bgColor,
                                                color: avatarBgColor.textColor,
                                                width: 32,
                                                height: 32,
                                              }}
                                            >
                                              {item?.employee?.first_name[0].toUpperCase() ||
                                                "U"}
                                            </Avatar>

                                            <span>
                                              {item?.employee?.first_name}{" "}
                                              {item?.employee?.last_name}
                                            </span>
                                          </div>

                                          <Checkbox
                                            color="primary"
                                            value={item?.employee?.id}
                                            checked={foundEmp}
                                            onChange={(event) =>
                                              handleCheckboxChange(item, event)
                                            }
                                          />
                                        </>
                                      </Grid>
                                    );
                                  })}
                                  {projectEmployeesList.length == 0 && (
                                    <div className={classes.noResultsFound}>
                                      {" "}
                                      No results{" "}
                                    </div>
                                  )}
                                </Grid>
                              </div>
                            </div>
                          
                        </div>
                      </div>
                    </div>
                  </Popover>
                )}

                {priorityShow && (
                  <Popover
                    anchorEl={anchorPriority}
                    open={priorityShow}
                    onClose={() => setAnchorPriority(null)}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    className={classes.priorityPopoverContainer}
                  >
                    <div className={classes.main_container}>
                      <Paper elevation={4}>
                        <div className={classes.popover__content}>
                          <div className={classes.label_heading}>
                            <p style={{ fontSize: "15px" }}>
                              <b> Priority</b>
                            </p>
                            <CloseIcon
                              onClick={() => setAnchorPriority(null)}
                              style={{
                                cursor: "pointer",
                                width: "15px",
                                height: "15px",
                              }}
                            />
                          </div>
                          <div className={classes.label_heading_loader}>
                          {
                              allBoardsReduxData?.loading ||
                              allTaskReduxData?.loading 
                              ? 
                              (
                                <LinearProgress
                                style={{
                                  width: "100%",
                                  height: "5px",
                                }}
                              />
                              ) : ""
                            }       
                          </div>
                          <div>
                              <div className={classes.colorPalette}>
                                  <Grid container>
                                  {(priorities || []).map((item, index) => (
                                    <Grid
                                      item
                                      xs={12}
                                      style={{ width: "100%" }}
                                      className={classes.label_grid}
                                    >
                                      <Radio
                                        color="primary"
                                        value={item.id}
                                        checked={
                                          props?.card.task_priority_id ==
                                          item.id
                                        }
                                        onChange={(e) => {
                                          handlePriorityChange(item);
                                        }}
                                      />
                                      <span
                                        onClick={() => {
                                          handlePriorityChange(item);
                                          setValues({
                                            ...values,
                                            task_priority_id: item.id,
                                          });
                                        }}
                                        key={index}
                                        className={clsx(
                                          classes.colorPaletteSpan
                                        )}
                                        style={{
                                          alignSelf: "center",
                                          width: "fit-content",
                                          height: "20px",
                                          textAlign: "center",
                                          backgroundColor: item.color,
                                          color:
                                            item?.title === "Critical"
                                              ? "rgb(var(--color-white))"
                                              : "rgb(var(--color-black))",
                                          cursor: "pointer",
                                        }}
                                      >
                                        {item.title}
                                        {selectedColor === item ? (
                                          <CheckOutlinedIcon
                                            className={classes.iconSm}
                                          />
                                        ) : (
                                          ""
                                        )}
                                      </span>
                                    </Grid>
                                  ))}
                                </Grid>
                              </div>
                          </div>
                        </div>
                      </Paper>
                    </div>
                  </Popover>
                )}

                {labelShow && (
                  <Popover
                    anchorEl={tagsButtonRef.current}
                    open={labelShow}
                    onClose={() => setAnchorEl(null)}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    className={classes.popover_main_container}
                  >
                    <div className={classes.main_container}>
                      <Paper
                        elevation={4}
                        style={{ height: "35vh", width: "20vw" }}
                      >
                        {/* <div className={classes.popover__wrapper}> */}
                        <div className={classes.popover__contentContainer}>
                          <div className={classes.label_heading}>
                            <p
                              style={{
                                fontSize: "15px",
                                position: "relative",
                                top: "10px",
                              }}
                            >
                              {/* <b> {isLabelEdit?.id ? "Create New Label" : ""}</b> */}
                              Create New Tag
                            </p>
                            <CloseIcon
                              onClick={() => setAnchorEl(null)}
                              style={{
                                cursor: "pointer",
                                width: "15px",
                                height: "15px",
                                marginTop: "15px",
                              }}
                            />
                          </div>
                          <div className={classes.label_heading_loader}>
                          {
                              allBoardsReduxData?.loading ||
                              allTaskReduxData?.loading
                              ? 
                              (
                                <LinearProgress
                                style={{
                                  position:"absolute",
                                  // left:"10%",
                                  marginLeft:"15px",
                                 marginTop:"10px",
                                  width: "90%",
                                  height: "5px",
                                }}
                              />
                              ) : ""
                            }       
                          </div>
                            <div>
                              {/* label__input */}
                              <div className={classes.labelInputTextField}>
                                <CommonTexField
                                  value={label}
                                  ref={input}
                                  defaultValue={label}
                                  name="name"
                                  label="Tag name"
                                  placeholder="Name of label"
                                  onChange={(e) => {
                                    setLabel(e.target.value);
                                  }}
                                />
                              </div>
                              <Typography
                                variant="caption"
                                style={{ marginLeft: "10px" }}
                              >
                                Select Color
                              </Typography>

                              <div className={classes.colorPaletteTags}>
                                {colors.map((item, index) => (
                                  <span
                                    onClick={() => setSelectedColor(item)}
                                    key={index}
                                    className={clsx(
                                      selectedColor === item
                                        ? classes.colorPaletteTagSpanSelected
                                        : classes.colorPaletteTagSpan
                                    )}
                                    style={{
                                      backgroundColor: item,
                                      cursor: "pointer",
                                    }}
                                  >
                                    {/* {selectedColor === item ? (
                                  <CheckOutlinedIcon
                                    className={classes.iconSm}
                                  />
                                ) : (
                                  ""
                                )} */}
                                  </span>
                                  /* {selectedColor === item ? <Check className="icon__sm" /> : ""} */
                                ))}
                              </div>
                              <Button
                                fullWidth
                                className={classes.card_Pallette_button}
                                size="small"
                                style={{ marginBottom: "8px" }}
                                onClick={() => {
                                  if (label !== "") {
                                    if (selectedColor === "") {
                                      alert("Please select color for label.");
                                    } else {
                                      handleAddLabel();
                                    }
                                  } else return;
                                }}
                              >
                                {isLabelEdit?.id ? "Update" : "Create Tag"}
                              </Button>

                              <Grid container>
                                {labelList &&
                                  labelList.map((label) => {
                                    const textColor = isLightColor(label.color)
                                      ? "rgb(var(--color-black) / 0.8)"
                                      : "rgb(var(--color-on-primary))";

                                    return (
                                      <Grid
                                        item
                                        xs={12}
                                        className={classes.label_grid}
                                      >
                                        {/* <Checkbox
                                      color="primary"
                                      checked={props?.card?.task_label_relations?.some(
                                        (taskLabelRelation) =>
                                          taskLabelRelation.label_id ===
                                          label.id
                                      )}
                                      onChange={(e) => {
                                        handleLabelUse(label, e.target.checked);
                                      }}
                                    /> */}
                                        <FormControlLabel
                                          control={
                                            <Checkbox
                                              style={{ display: "none" }}
                                              color="primary"
                                              checked={props?.card?.task_label_relations?.some(
                                                (taskLabelRelation) =>
                                                  taskLabelRelation.label_id ===
                                                  label.id
                                              )}
                                              onChange={(e) => {
                                                handleLabelUse(
                                                  label,
                                                  e.target.checked
                                                );
                                              }}
                                            />
                                          }
                                          label={label.name} // You can replace `label.name` with any text/content you want to display
                                        />
                                        <div className={classes.labelContainer}>
                                          <span
                                            className={classes.labelRow}
                                            onClick={(e) => {
                                              handleLabelUse(
                                                label,
                                                !props?.card?.task_label_relations?.some(
                                                  (taskLabelRelation) =>
                                                    taskLabelRelation.label_id ===
                                                    label.id
                                                )
                                              );
                                            }}
                                            style={{
                                              backgroundColor: label.color,
                                              minWidth: "max-content",
                                              display: "flex",
                                              justifyContent: "center",
                                              alignItems: "center",
                                              alignItems: "center",
                                              padding: "10px",
                                              color: textColor,
                                            }}
                                          >
                                            {label?.title}
                                          </span>

                                          <CommonToolTip title="Edit">
                                            <IconButton
                                              style={{
                                                bottom: "4.5px",
                                              }}
                                              onClick={() =>
                                                handleEditLabel(label)
                                              }
                                              color="info"
                                            >
                                              <EditSvg
                                                height={18}
                                                width={18}
                                                color="primary"
                                              />
                                            </IconButton>
                                          </CommonToolTip>

                                          {/* {isLabelEdit?.id && ( */}
                                          <Delete
                                            fullWidth
                                            // className={classes.card_button}
                                            size="small"
                                            style={{
                                              justifyContent: "center",
                                              alignItems: "center",
                                              alignItems: "center",
                                              width: "20px",
                                              height: "30px",
                                              marginBottom: "8px",
                                              cursor: "pointer",
                                            }}
                                            onClick={() => {
                                              // handleDeleteLabel(label);
                                              setOpenTagDialog({
                                                open: true,
                                                label: label,
                                              });
                                            }}
                                          />
                                          {/* )}  */}
                                        </div>
                                      </Grid>
                                    );
                                  })}
                              </Grid>
                              <div></div>
                            </div>
                        </div>
                      </Paper>

                      {/* </div> */}
                    </div>
                  </Popover>
                )}

                {statusShow && (
                  <Popover
                    anchorEl={statusAnchorEl}
                    open={statusShow}
                    onClose={() => setStatusAnchorEl(null)}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    className={classes.popover_main_container}
                  >
                    <div className={classes.main_container}>
                      <Paper elevation={4}>
                        <div className={classes.popover__content_Status}>
                          <div className={classes.label_heading}>
                            <p style={{ fontSize: "15px" }}>
                              <b> Move Task </b>
                            </p>
                            <CloseIcon
                              onClick={() => setStatusAnchorEl(null)}
                              style={{
                                cursor: "pointer",
                                width: "20px",
                                height: "20px",
                              }}
                            />
                          </div>
                          <div className={classes.label_heading_loader}>
                          {
                              allBoardsReduxData?.loading ||
                              allTaskReduxData?.loading
                              ? 
                              (
                                <LinearProgress
                                style={{
                                  position:"absolute",
                                  // left:"10%",
                                  marginLeft:"15px",
                                 marginTop:"10px",
                                  width: "90%",
                                  height: "5px",
                                }}
                              />
                              ) : ""
                            }       
                          </div>
                         
                            <div className={classes.auto_btn_container}>
                              <div className={classes.status_menu}>
                                <CommonAutocomplete
                                  value={
                                    Object.keys(board).length !== 0
                                      ? board
                                      : null
                                  }
                                  name="boards"
                                  options={props?.boardList}
                                  onChange={(event, newValue) => {
                                    handleStatusChange(newValue);
                                  }}
                                  className={classes.autocomplete_status}
                                  getOptionLabel={(option) => option.title}
                                  inputPlaceholder="Boards"
                                />
                                <CommonAutocomplete
                                  value={position !== 1 ? position : 1}
                                  name="position"
                                  options={
                                    Object.keys(board).length !== 0
                                      ? positionList
                                      : []
                                  }
                                  onChange={(event, newValue) => {
                                    handlePositionChange(newValue);
                                  }}
                                  className={classes.autocomplete_status_index}
                                  getOptionLabel={(option) => option}
                                  inputPlaceholder="Position"
                                />
                              </div>

                              <Button
                                fullWidth
                                className={classes.status_button}
                                size="small"
                                style={{
                                  marginTop: "10px",
                                  justifyContent: "center",
                                }}
                                onClick={() => {
                                  handleMoveTaskInStatus();
                                }}
                              >
                                Move
                              </Button>
                            </div>
                          
                        </div>
                      </Paper>
                    </div>
                  </Popover>
                )}

              {Boolean(dueDateAnchorEl) && (
                <Popover
                  anchorEl={dueDateAnchorEl}
                  open={Boolean(dueDateAnchorEl)}
                  onClose={() => setDueDateAnchorEl(null)}
                  anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
                >
                  <div style={{ padding: "16px", minWidth: "280px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                      <span style={{ fontWeight: 600, fontSize: "14px" }}>Set Due Date</span>
                      <CloseIcon
                        onClick={() => setDueDateAnchorEl(null)}
                        style={{ cursor: "pointer", width: 16, height: 16 }}
                      />
                    </div>
                    <input
                      type="datetime-local"
                      defaultValue={
                        dueDateValue
                          ? new Date(dueDateValue.getTime() - dueDateValue.getTimezoneOffset() * 60000)
                              .toISOString()
                              .slice(0, 16)
                          : ""
                      }
                      onChange={(e) => {
                        const picked = e.target.value ? new Date(e.target.value) : null;
                        setDueDateValue(picked);
                      }}
                      style={{
                        width: "100%",
                        padding: "8px",
                        border: "1px solid rgb(var(--color-border))",
                        borderRadius: "4px",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                    <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                      <Button
                        variant="contained"
                        size="small"
                        style={{ background: "rgb(var(--color-primary))", flex: 1 }}
                        onClick={() => saveDueDate(dueDateValue)}
                      >
                        Save
                      </Button>
                      {dueDateValue && (
                        <Button
                          variant="outlined"
                          size="small"
                          style={{ flex: 1 }}
                          onClick={removeDueDate}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>
                </Popover>
              )}

            </Box>

            <Box className={classes.privilligeLastSection}>
              <div className={classes.clockMainContainer}>
              {
                                     (( currentWorkingTasks?.is_working === true) ? (
                                       <PauseCircleIcon
                                         className={classes.iconStyle}
                                         onClick={(e) =>
                                           handleClickPause(
                                             e,
                                             props.card?.project_task_assignments,
                                             getUserData,
                                             // props
                                           )
                                         }
                                       />
                                     ) : (
                                       <PlayCircleIcon
                                         className={classes.iconStyle}
                                         onClick={(e) =>
                                           handleClick(
                                             e,
                                             props.card?.project_task_assignments,
                                             getUserData
                                           )
                                         }
                                       />
                                     ))}
                     { currentWorkingTasks?.is_working === true &&
                                       <>
                                         <ClockIcon
                                           style={{marginLeft:"8px",
                                            marginRight:"5px",
                                            // marginRight:"5px",
                                             position:"relative",
                                             height: "17px",
                                             width: "17px",
                                           }}
                                           />
                                         {/* <div className={classes.taskTimer}> */}
                                         {getElapsedFormattedTime()?.split(" ")[1]}
                                         {/* </div> */}
                                     
                                       </>
   
                     }

              </div>
                    

                     {/* ) */}
                     {/* } */}
                                   
              <Button
                className={classes.share_task}
                onClick={(e) => handleShareTask(e)}
                startIcon={<SendIcon />}
              >
                Share Task
              </Button>
              <Button
                className={classes.card_button}
                onClick={() => handleOpenConfirmDailog()}
                startIcon={<Delete />}
              >
                Delete Task
              </Button>
              <Box className={classes.archivedButton}>
                {props?.card?.is_archive == "0" ? (
                  <Button
                    className={classes.card_button}
                    onClick={() => handleMoveToArchived()}
                    startIcon={<ArchiveOutlinedIcon />}
                  >
                    Archive
                  </Button>
                ) : (
                  <Button
                  style={{width:"max-content"}}
                    className={classes.card_button}
                    startIcon={<ReplayIcon />}
                    onClick={() => handleSendToBoard()}
                  >
                    Send to board
                  </Button>
                )}
              </Box>
            </Box>

          </Box>

          <Box className={classes.attachmentMainContainer}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <AttachmentIcon style={{ fontSize: "1.1rem", color: "rgb(var(--color-muted))" }} />
                <Typography variant="h6" style={{ fontSize: "1rem", fontWeight: 600, color: "rgb(var(--color-text))" }}>
                  Attachments
                </Typography>
                {props?.card?.task_files_url?.length > 0 && (
                  <Typography style={{ fontSize: "12px", color: "rgb(var(--color-muted))" }}>
                    ({props?.card?.task_files_url?.length})
                  </Typography>
                )}
              </div>
            </div>
            <div className={classes.dropzoneContainer}>
              <Dropzone onDrop={onDrop} accept={"image/*"} />
            </div>
          </Box>

          <Box className={classes.mainAttachmentContainer}>
            <Box className={classes.attachmentContainer}>
              <div className={classes.fileContainer}>
                {props?.card?.task_files_url &&
                  [...props?.card?.task_files_url]
                    .reverse()
                    .slice(0, showAll ? props?.card?.task_files_url?.length : 5)
                    .map((file, reverseIndex) => {
                      const originalIndex = props?.card?.task_files_url?.length - 1 - reverseIndex;
                      const decodeUrl = file ? decodeURIComponent(file) : undefined;
                      if (!decodeUrl) return null;

                      const slashSplit = decodeUrl.split("/");
                      const indexOFname = slashSplit.findIndex((n) => n?.includes(".") && n?.includes("?"));
                      if (indexOFname === -1) return null;

                      const qSplit = slashSplit[indexOFname]?.split("?");
                      if (!qSplit?.[0]) return null;

                      const fileName = qSplit[0];
                      const ext = fileName.split(".").pop().toLowerCase();
                      const rawName = fileName.split("-").slice(1).join("-") || fileName;
                      const displayName = rawName.length > 22 ? rawName.slice(0, 22) + "…" : rawName;

                      const isImage = ["jpg", "jpeg", "png", "webp", "gif", "svg", "avif"].includes(ext);
                      const isVideo = ["mp4", "mkv", "webm", "m4v", "mov"].includes(ext);

                      // Colour-coded extension badge
                      const extColors = {
                        pdf: { bg: "rgb(var(--color-tone-red-soft))", color: "rgb(var(--color-tone-red))" },
                        xlsx: { bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" },
                        xls:  { bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" },
                        csv:  { bg: "rgb(var(--color-tone-green-soft))", color: "rgb(var(--color-tone-green))" },
                        doc:  { bg: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))" },
                        docx: { bg: "rgb(var(--color-tone-blue-soft))", color: "rgb(var(--color-tone-blue))" },
                        zip:  { bg: "rgb(var(--color-tone-yellow-soft))", color: "rgb(var(--color-tone-orange))" },
                        mp4:  { bg: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))" },
                        mov:  { bg: "rgb(var(--color-tone-purple-soft))", color: "rgb(var(--color-tone-purple))" },
                      };
                      const badge = extColors[ext] || { bg: "rgb(var(--color-page))", color: "rgb(var(--color-muted))" };

                      return (
                        <div key={reverseIndex} className={classes.fileItems}>
                          {/* Compact icon/badge */}
                          {isImage ? (
                            <Box
                              component="img"
                              src={file}
                              alt={displayName}
                              onError={(e) => { e.target.onerror = null; e.target.src = commonFileIcon; }}
                              onClick={() => !isVideo && openAttachmentViewer(originalIndex)}
                              sx={{ width: 22, height: 22, borderRadius: "3px", objectFit: "cover", flexShrink: 0, border: "1px solid rgb(var(--color-border))", cursor: isVideo ? "default" : "pointer" }}
                            />
                          ) : (
                            <Box
                              onClick={() => !isVideo && openAttachmentViewer(originalIndex)}
                              sx={{
                                width: 28, height: 20, borderRadius: "3px", flexShrink: 0,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                backgroundColor: badge.bg,
                                cursor: isVideo ? "default" : "pointer",
                              }}
                            >
                              <Typography sx={{ fontSize: "8px", fontWeight: 700, color: badge.color, textTransform: "uppercase", letterSpacing: "0.2px", lineHeight: 1 }}>
                                {ext.slice(0, 4)}
                              </Typography>
                            </Box>
                          )}

                          {/* Truncated filename */}
                          <Tooltip title={rawName}>
                            <Typography sx={{ flex: 1, minWidth: 0, fontSize: "12px", color: "rgb(var(--color-text))", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {displayName}
                            </Typography>
                          </Tooltip>

                          {/* Compact action icons */}
                          <Box sx={{ display: "flex", alignItems: "center", gap: "0px", flexShrink: 0, ml: "auto" }}>
                            {!isVideo && (
                              <Tooltip title="Preview">
                                <IconButton size="small" onClick={() => openAttachmentViewer(originalIndex)} sx={{ p: "2px", color: "rgb(var(--color-muted))", "&:hover": { color: "rgb(var(--color-primary))" } }}>
                                  <FullScreen style={{ width: 13, height: 13 }} />
                                </IconButton>
                              </Tooltip>
                            )}
                            <Tooltip title="Download">
                              <IconButton size="small" component="a" href={file} target="_blank" rel="noreferrer" download sx={{ p: "2px", color: "rgb(var(--color-muted))", "&:hover": { color: "rgb(var(--color-primary))" } }}>
                                <Download style={{ width: 13, height: 13 }} />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton
                                size="small"
                                aria-describedby={`del-${reverseIndex}`}
                                onClick={(e) => handleOpenDeletePopover(e, file, originalIndex)}
                                sx={{ p: "2px", color: "rgb(var(--color-muted))", "&:hover": { color: "rgb(var(--color-danger))" } }}
                              >
                                <DeleteFile style={{ width: 13, height: 13 }} />
                              </IconButton>
                            </Tooltip>
                          </Box>

                          {/* Delete confirm popover */}
                          {deleteFilePopover.id === originalIndex && deleteFilePopover.open && (
                            <Popover
                              id={`del-${reverseIndex}`}
                              anchorEl={deleteFileShowEl}
                              open={deleteFilePopover.id === originalIndex && deleteFilePopover.open}
                              onClose={() => handlePopoverClose(originalIndex)}
                              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                              transformOrigin={{ vertical: "top", horizontal: "right" }}
                            >
                              <Box sx={{ p: 2, width: 220 }}>
                                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
                                  <Typography sx={{ fontWeight: 600, fontSize: 13 }}>Delete attachment?</Typography>
                                  <IconButton size="small" onClick={() => handlePopoverClose(originalIndex)}>
                                    <CloseIcon sx={{ width: 14, height: 14 }} />
                                  </IconButton>
                                </Box>
                                <Typography sx={{ fontSize: 12, color: "rgb(var(--color-muted))", mb: 1.5 }}>
                                  This is permanent and cannot be undone.
                                </Typography>
                                <Button
                                  fullWidth size="small" variant="contained"
                                  sx={{ background: "rgb(var(--color-danger))", color: "rgb(var(--color-surface))", "&:hover": { background: "rgb(var(--color-tone-red))" } }}
                                  onClick={() => handleDeleteFile(file, originalIndex)}
                                >
                                  Delete
                                </Button>
                              </Box>
                            </Popover>
                          )}
                        </div>
                      );
                    })}
              </div>
            </Box>
          </Box>
          {props?.card?.task_files_url?.length > 5 && (
            <Box sx={{ ml: "40px", mt: "4px" }}>
              <Button
                onClick={handleToggleShowAll}
                size="small"
                sx={{ fontSize: "12px", color: "rgb(var(--color-primary))", textTransform: "none", p: 0 }}
              >
                {showAll ? "Show less" : `Show ${props?.card?.task_files_url?.length - 5} more…`}
              </Button>
            </Box>
          )}

          <div
            className={
              //  classes.activity_container_innitial
              classes.activity_container
            }
          >
            <div
              className={classes.hrDilaogTitle}
              style={{ marginLeft: "46px" }}
            >
              <Comment />
              <Typography
                variant="h5"
                style={{
                  padding: "7.5px 8px 7.5px 12px",
                  fontSize: "1.2rem",
                }}
              >
                Comments
              </Typography>
            </div>
            <div className={classes.hrDilaogTitle}>
              {details ? (
                <Button
                  startIcon={<VisibilityIcon />}
                  style={{ fontWeight: "600" }}
                  className={classes.details_btn}
                  variant="contained"
                  onClick={(e) => handleDetailToggle(e)}
                >
                  Activities
                </Button>
              ) : (
                <Button
                  style={{ fontWeight: "600" }}
                  startIcon={<VisibilityOffIcon />}
                  className={classes.details_btn}
                  variant="contained"
                  onClick={(e) => handleDetailToggle(e)}
                >
                  Activities
                </Button>
              )}
            </div>
          </div>

          <Box className={classes.commentContainer}>
            <Box className={classes.commentSubContainer}>
              <Box className={classes.textFieldSection}>
                <div
                  className={classes.hrDilaogTitle}
                  style={{ gap: "10px", alignItems: "start" }}
                >
                  <Avatar
                    src={getUserData?.data?.user?.image_url}
                    sx={{
                      bgcolor: "rgb(var(--color-tone-orange))",
                      width: 32,
                      height: 32,
                    }}
                  >
                    {getUserData?.data?.user?.employee?.first_name[0].toUpperCase() ||
                      "U"}
                  </Avatar>
                  <Paper
                    elevation={0}
                    className={classes.comment_paper}
                    style={{ marginBottom: "10px", padding: "0px" }}
                  >
                    <input
                      id="file-input"
                      type="file"
                      accept="image/*,video/*"
                      style={{ display: "none" }}
                      onChange={handleFileSelect}
                    />
                    {
                      <MentionTextField
                        style={{
                          alignItems: "start",
                          width: "auto",
                          backgroundColor: "rgb(var(--color-surface))",
                          borderRadius: "4px",
                        }}
                        multiline={true}
                        mentions={mentions}
                        setMentions={setMentions}
                        value={comment}
                        transformedData={transformedData}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder={"Write a comment ... "}
                        handlePasteImage={(e,data)=>handlePaste(e,data,"add")}
                        endAdornment={
                          <IconButton onClick={handleIconClick}>
                            <AttachmentIcon />
                          </IconButton>
                        }
                        // InputProps={{
                        //   endAdornment: (
                        //    <>
                        //     <InputAdornment position="end" className={classes.handleMargin}>
                        //       <IconButton onClick={CommentIconEdit}>
                        //         <AttachmentIcon />
                        //       </IconButton>
                        //     </InputAdornment>
                        //     </>
                        //   ),
                        // }}
                        users={transformedData}
                        renderUserSuggestion={(
                          suggestion,
                          search,
                          highlightedDisplay
                        ) => (
                          <div className="usersuggestion">
                            {highlightedDisplay}
                          </div>
                        )}
                        renderTagSuggestion={(
                          suggestion,
                          search,
                          highlightedDisplay
                        ) => (
                          <div className="tagsuggestion">
                            {highlightedDisplay}
                          </div>
                        )}
                        setAllCommentFile={setAllCommentFile}
                        allCommentFile={allCommentFile}
                        handleFileSelect={handleFileSelect}
                      />
                    }

                  </Paper>
                </div>
        <Box className={classes.fileUploadContainer}>
      {selectedFile.map((file, index) => {
        // Detect file type
        const fileExt = file.name.split(".").pop().toLowerCase();
        const isImage = ["jpg", "jpeg", "png", "gif", "bmp", "webp", "svg"].includes(fileExt);
        const isVideo = ["mp4", "webm", "ogg", "mov", "mkv", "avif", "m4v"].includes(fileExt);

        return (
          <div key={index} style={{ position: "relative", display: "inline-block", marginRight: "3px" }}>
            <Box
              sx={{

                position: "relative",
                minWidth: "70px",
                maxWidth: "70px",
                minHeight: "70px",
                maxHeight: "70px",
                objectFit: "cover",
                overflow: "hidden",
                borderRadius: "5px",
                "&:hover .hoverOverlay": {
                  top: 0, // Slide down effect on hover
                },
              }}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Hover Overlay with Delete Button */}
              <Box
                sx={{
                  position: "absolute",
                  top: hoveredIndex === index ? 0 : "100%", 
                  left: 0,
                  width: "100%",
                  height: "100%",
                  backgroundColor: "rgb(var(--color-black) / 0.7)", 
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  transition: "top 0.3s ease-in-out",
                  zIndex:999999
                }}
              >
                <IconButton
                  sx={{ color: "rgb(var(--color-white))" }}
                  onClick={() => handleRemoveAddImage(index)}
                >
                  <DeleteFile fontSize="small" />
                </IconButton>
              </Box>

              {/* Image Handling */}
              {isImage && (
                <img
                  src={file.src}
                  style={{
                    display: "block",
                    objectFit: "cover",
                    minWidth: "70px",
                    minHeight: "70px",
                    maxHeight: "70px",
                    maxWidth: "70px",
                  }}
                  alt={`img - ${file.id}`}
                />
              )}

              {/* Video Handling */}
              {isVideo && (
                <CardMedia
                  component="video"
                  controls
                  sx={{
                    width: "70px",
                    height: "70px",
                    objectFit: "cover",
                    borderRadius: "5px",
                  }}
                >
                  <source src={file.src} type={`video/${fileExt}`} />
                  Your browser does not support the video tag.
                </CardMedia>
              )}

              {/* File Handling (PDF, DOCX, etc.) */}
              {!isImage && !isVideo && (
                <Box
                  sx={{
                    cursor: "pointer",
                    width: "70px",
                    height: "70px",
                    objectFit: "cover",
                    border: "1px solid rgb(var(--color-border))",
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: "5px",
                    backgroundColor: "rgb(var(--color-page))",
                    fontSize: "12px",
                    fontWeight: "bold",
                  }}
                >
                  📄 {file.name.split(".").pop().toUpperCase()}
                </Box>
              )}
            </Box>

            <Popper
              open={anchorElCommentAdd !== null && selectedAddImageIndex === index}
              anchorEl={anchorElCommentAdd}
              placement="bottom"
              onClose={() => setAnchorEl(null)}
              className={classes.popperMain}
            />
          </div>
        );
      })}
    </Box>
              </Box>
              <Box className={classes.saveCommentButton}>
                <Button
                  variant="contained"
                  disabled={!comment.trim() && selectedFile.length === 0} // Disable condition
                  onClick={handlePostComment}
                  style={{ minHeight: "2rem", padding: "0.5rem" }}
                >
                  <SendIcon />
                </Button>
              </Box>
            </Box>
            <div className={classes.commentSection}>
              {/* Actions */}
              {getActions?.data?.actions?.length > 0 &&
                getActions?.data?.actions?.map((action, index) => {
                  const actionFiles = [];
                  const arrayOfFiles = actionFiles?.push(action?.id);
                  const isEditDeleteOpen = action?.id === actionId;
                  const isEdited = action.createdAt !== action.updatedAt;
                  if (action.comment === "" || action.comment) {
                    const avatarBgColor = getColorFromId(action.user_id);
                    return (
                      <div className={classes.comment_box}>
                        <Avatar
                          src={action?.employee?.image}
                          sx={{
                            bgcolor: avatarBgColor.bgColor,
                            color: avatarBgColor.textColor,
                            width: 32,
                            height: 32,
                          }}
                        >
                          {action?.employee?.first_name[0].toUpperCase()}
                        </Avatar>
                        <div className={classes.comment_container}>
                          <Box
                            className={
                              browser === "Firefox"
                                ? classes.mainSubContContainerFireFox
                                : classes.mainSubContContainer
                            }
                          >
                            <Box className={classes.commentSubContOne}>
                              <b
                                style={{
                                  fontWeight: 700,
                                  fontSize: "14px",
                                  marginRight: "6px",
                                }}
                              >
                                {action?.employee?.first_name +
                                  " " +
                                  action?.employee?.last_name}
                              </b>
                              <span
                                style={{ color: "rgb(var(--color-muted))", fontSize: "12px" ,display:"block" }}
                              >
                                {/* {moment(action.updatedAt).format(
                                "DD MMM YYYY [at] HH:mm"
                              )} */}
                                {(() => {
  const updatedDate = moment.utc(action?.updatedAt).local(); 
  const today = moment().startOf("day");
  const yesterday = moment().subtract(1, "days").startOf("day");

  if (updatedDate.isSame(today, "day")) {
    return "Today";
  } else if (updatedDate.isSame(yesterday, "day")) {
    return "Yesterday";
  } else {
    return updatedDate.format("DD MMM YYYY");
  }
})()} {convertToIST(action?.updatedAt)}

                                {isEdited ? "  (edited) " : ""}
                              </span>
                            </Box>
                            <Box className={classes.commentSubContTwo}>
                              <span className={classes.editDeleteContainer}>
                                {!isEdittingComment &&
                                  getUserData?.data?.user?.id ==
                                    action?.user_id &&
                                  getUserData?.data?.user?.id ==
                                    action?.user_id &&
                                  isEditDeleteOpen && (
                                    <ClickAwayListener
                                      onClickAway={() =>
                                        openEditDeleteButton(null)
                                      }
                                    >
                                      <Box
                                        className={
                                          classes.commentActionContainer
                                        }
                                      >
                                        <div className={classes.comment_action}>
                                          <Button
                                            startIcon={
                                              <EditSvg
                                                style={{
                                                  height: "18px",
                                                  position: "relative",
                                                  left: "5px",
                                                }}
                                              />
                                            }
                                            className={
                                              classes.action_edit_title
                                            }
                                            onClick={() => {
                                              setNewComment(action.comment?.replace(/\r/g, ""));
                                              setIsEdittingComment(action.id);
                                              setSelectedUpdateFile(
                                                action?.comment_file_url || []
                                              );
                                              setSelectedUpdateFilePath(
                                                action?.comment_file || []
                                              );
                                              setAnchorElComment(null);
                                              setSelectedImageIndex(null);
                                            }}
                                          >
                                            Edit
                                          </Button>
                                          <Button
                                            startIcon={<Delete />}
                                            className={classes.action_title}
                                            onClick={() =>
                                              handleDeleteComment(action)
                                            }
                                          >
                                            Delete
                                          </Button>
                                        </div>
                                      </Box>
                                    </ClickAwayListener>
                                  )}

                                {!isEdittingComment &&
                                  getUserData?.data?.user?.id ==
                                    action?.user_id &&
                                  getUserData?.data?.user?.id ==
                                    action?.user_id && (
                                    <ThreeDot
                                      style={{ cursor: "pointer" }}
                                      onClick={() =>
                                        openEditDeleteButton(action.id)
                                      }
                                      onDoubleClick={() =>
                                        openEditDeleteButton(null)
                                      }
                                    />
                                  )}
                              </span>
                            </Box>
                          </Box>

                          {isEdittingComment == action.id ? (
                            <>
                              <Paper
                                className={classes.comment_paper_mention}
                                style={{ marginBottom: "10px" }}
                              >
                                <input
                                  id="update-input"
                                  type="file"
                                  accept="image/*"
                                  style={{ display: "none" }}
                                  onChange={CommentFileUpdate}
                                />
                                {
                                  <MentionTextField
                                    style={{
                                      alignItems: "start",
                                      width: "auto",
                                      backgroundColor: "rgb(var(--color-surface))",
                                      borderRadius: "4px",
                                    }}
                                    multiline={true}
                                    mentions={mentions}
                                    setMentions={setMentions}
                                    value={newComment}
                                    transformedData={transformedData}
                                    onChange={(e) =>
                                      setNewComment(e.target.value)
                                    }
                                    handlePasteImage={(e,data)=>handlePaste(e,data,"edit")}
                                    placeholder={"Write a comment ... "}
                                    endAdornment={
                                      <IconButton onClick={CommentIconEdit}>
                                        <AttachmentIcon />
                                      </IconButton>
                                    }
                                    users={transformedData}
                                    renderUserSuggestion={(
                                      suggestion,
                                      search,
                                      highlightedDisplay
                                    ) => (
                                      <div className="usersuggestion">
                                        {highlightedDisplay}
                                      </div>
                                    )}
                                    renderTagSuggestion={(
                                      suggestion,
                                      search,
                                      highlightedDisplay
                                    ) => (
                                      <div className="tagsuggestion">
                                        {highlightedDisplay}
                                      </div>
                                    )}
                                    setAllCommentFile={setAllCommentFile}
                                    allCommentFile={allCommentFile}
                                    handleFileSelect={handleFileSelect}
                                  />
                                }

                                {selectedUpdateFile.length > 0 && (
                                  <>
                                   {selectedUpdateFile.map((itemSrc, index) => {
                                  // you can add more extention if need to allow to upload
                                  const validImageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
                                  const validVideoExtensions = ['.mp4', '.webm', '.ogg', '.mov', '.mkv'];

                                  // Get file extension
                                  const fileExt = '.' + itemSrc.split('?')[0].split('.').pop().toLowerCase();


                                  return (
                                    <div key={index} style={{ width: "100%" }}>
                                      {selectedImageIndex === index && (
                                        <>
                                          <Button
                                            style={{
                                              position: "absolute",
                                              display: "flex",
                                              justifyContent: "flex-end",
                                              alignItems: "end",
                                              height: "10px",
                                              width: "10px",
                                              color: "rgb(var(--color-tone-red))",
                                              zIndex: 1,
                                            }}
                                            onClick={() => handleRemoveImage(index)}
                                          >
                                            <DeleteFile style={{ position: "relative", top: "12px", left: "42px" }} />
                                          </Button>
                                        </>
                                      )}

                                      {validImageExtensions.includes(fileExt) && (
                                        <Tooltip title="Click to view image">
                                          <img
                                            src={itemSrc}
                                            className={selectedImageIndex === index ? classes.ImageSelect : classes.commentImage}
                                            style={{ width: "100%", transform: "scale(0.9)" }}
                                            alt="pic"
                                            onClick={(e) => handleImageClick(e, index)} // Click to select image
                                          />
                                        </Tooltip>
                                      )}

                                      {/* Video Rendering */}
                                      {validVideoExtensions.includes(fileExt) && (

                                        <>
                                        <Button
                                            style={{
                                              position: "absolute",
                                              display: "flex",
                                              justifyContent: "flex-end",
                                              alignItems: "end",
                                              height: "10px",
                                              width: "10px",
                                              color: "rgb(var(--color-tone-red))",
                                              zIndex: 1,
                                            }}
                                            onClick={() => handleRemoveImage(index)}
                                          >
                                            <DeleteFile style={{ position: "relative", top: "12px", left: "42px" }} />
                                          </Button>
                                        <Tooltip title="Click to play video">
                                          <CardMedia
                                            // onClick={() => handleRemoveImage(index)}
                                            component="video"
                                            controls
                                            style={{
                                              cursor: "pointer",
                                              width: "100%", 
                                              height: "100%",
                                              objectFit: "cover",
                                              minHeight:"100px",
                                              minWidth:"100px",
                                              maxHeight:"100px",
                                              maxWidth:"100px",
                                              marginBottom:"5px",
                                              marginTop:"5px",
                                              // paddingTop:"5px",
                                              borderRadius:"5px"
                                              // width: "100%",
                                              // maxHeight: "250px",
                                              // objectFit: "cover",
                                              // borderRadius: "5px",
                                            }}
                                          >
                                            <source src={itemSrc} type={`video/${fileExt.replace('.', '')}`} />
                                            Your browser does not support the video tag.
                                          </CardMedia>
                                        </Tooltip>
                                        
                                        </>
                                      )}

                                    {/* File (PDF, DOCX, etc.) Rendering */}
                                    {!validImageExtensions.includes(fileExt) && !validVideoExtensions.includes(fileExt) && (
                                      <Tooltip title="Click to open file">
                                        <>
                                        <Button
                                          style={{
                                            position: "absolute",
                                            display: "flex",
                                            justifyContent: "flex-end",
                                            alignItems: "end",
                                            height: "10px",
                                            width: "10px",
                                            color: "rgb(var(--color-tone-red))",
                                            zIndex: 1,
                                          }}
                                          onClick={() => handleRemoveImage(index)}
                                        >
                                          <DeleteFile style={{ position: "relative", top: "12px", left: "42px" }} />
                                        </Button>
                                        <div
                                          key={index}
                                          className={classes.fileIcon}
                                          // onClick={() => window.open(itemSrc, "_blank")} // Open non-image file in new tab
                                          // onClick={() => handleRemoveImage(index)}
                                          style={{
                                            cursor: "pointer",
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            minHeight: "100px",
                                            minWidth: "100px",
                                            maxHeight: "100px",
                                            maxWidth: "100px",
                                            border: "1px solid rgb(var(--color-border))",
                                            display: "flex",
                                            // marginTop:"5px",
                                            marginBottom:"5px",
                                            justifyContent: "center",
                                            alignItems: "center",
                                            borderRadius: "5px",
                                            backgroundColor: "rgb(var(--color-page))",
                                          }}
                                        >
                                          <FileCopy/>
                                        </div>
                                        
                                        </>
                                      </Tooltip>
                                    )}

                                    <Popper
                                      open={anchorElComment !== null && selectedImageIndex === index}
                                      anchorEl={anchorElComment}
                                      placement="bottom"
                                      onClose={() => setAnchorEl(null)}
                                      className={classes.popperMain}
                                    />
                                  </div>
                                );
                              })}

                                  </>
                                )}
                              </Paper>
                              <div style={{ display: "flex", gap: "10px" }}>
                                <Button
                                  variant="contained"
                                  style={{ height: "2rem" }}
                                  // disabled={!newComment.trim("") }
                                  onClick={() => handleUpdateComment(action,selectedUpdateFile)}
                                >
                                  Save
                                </Button>
                                <Button
                                  className={classes.card_discard_button}
                                  variant="contained"
                                  onClick={() => {
                                    setIsEdittingComment(null);
                                    setNewComment("");
                                    setSelectedUpdateFile([]);
                                    setSelectedUpdateFilePath([]);
                                  }}
                                >
                                  Discard Changes
                                </Button>
                              </div>
                            </>
                          ) : (
                            <Paper
                              elevation={0}
                              className={classes.mention_comment_paper}
                            >
                              <span
                                dangerouslySetInnerHTML={createMarkup(
                                  action.comment,
                                  classes
                                )}
                                onClick={() => openEditDeleteButton(action.id)}
                              />
                              {/* (!isEdittingComment && editDelete)&&
                            getUserData?.data?.user?.id == action?.user_id && */}


                              {action?.comment_file_url && (
                                <div >
                                  {action?.comment_file_url && (
                                    <div className={classes.commentImageDiv}>
                                      {action?.comment_file_url?.map((itemSrc, index) => {
                                // Define valid video extensions
                                const validImageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];
                                const validVideoExtensions = ['.mp4', '.webm', '.ogg','.mov','.mkv'];

                                // Get file extension
                                const fileExt = '.' + itemSrc.split('?')[0].split('.').pop().toLowerCase();

                                if (validVideoExtensions.includes(fileExt)) {
                                  // If the file is a video, render the video component
                                  return (
                                    <div key={index} style={{ position: "relative" }}>
                                      <>
                                      <CardMedia
                                          component="video"
                                          // className={classes.img}
                                          src={itemSrc}
                                          title="Video"
                                          controls
                                          style={{
                                            cursor: "pointer",
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            minHeight:"100px",
                                            minWidth:"100px",
                                            maxHeight:"100px",
                                            maxWidth:"100px",
                                            borderRadius:"5px"
                                          }}
                                        />
{/*                                 
                                <IconButton
                                  size="small"
                                  sx={{
                                    position: "absolute",
                                    top: 37,
                                    left:10,
                                    // right: 5, // Adjust positioning if needed
                                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                                    padding: "2px", // Reduce padding for a smaller button
                                  }}
                                  onClick={(e) => handleOpenDeletePopover(
                                    e,
                                  )}
                                >
                                  <DeleteIcon sx={{ color: "rgb(var(--color-white))", fontSize: "14px" }} /> 
                                </IconButton> */}
                              </>
            </div>
          );
        } else if (validImageExtensions.includes(fileExt)) {
          const fileName = itemSrc.split('/').pop().split('?')[0];
          
          return (
            <div style={{ display: "inline-block" }}>
  <Tooltip title={fileName} arrow>
    <img
      key={index}
      src={itemSrc}
      className={classes.commentImage}
      alt="pic"
      style={{
        cursor: "pointer",
        width: "100%",
        height: "100%",
        objectFit: "cover",
        minHeight: "100px",
        minWidth: "100px",
        maxHeight: "100px",
        maxWidth: "100px",
      }}
      onClick={() => openFilesViewer(index, itemSrc)} 
      />
  </Tooltip>
</div>
          );
        } else {
          const fileName = itemSrc.split('/').pop().split('?')[0];
          // For non-image, non-video files, show a file icon
          return (
            <>
            {/* {
              !itemSrc.match(/\.(jpg|jpeg|png|gif|bmp|mkv|mov|mp4)$/i) && 
           <div
           style={{
            position:"absolute",
            fontSize:"2px",
            width:"20px",
            height:"20px"
           }}
           >not previewable</div> 
            } */}
            <>
           
                              
            <div
                key={index}
                className={classes.fileIcon}
                style={{
                  cursor: "pointer",
                  width: "100%", 
                  height: "100%",
                  objectFit: "cover",
                  minHeight: "100px",
                  minWidth: "100px",
                  maxHeight: "100px",
                  maxWidth: "100px",
                }}
              >
                    <Tooltip title={fileName} arrow> 
                      <div style={{display:"flex",alignItems:"center",flexDirection:"row",marginLeft:"5px"}} >
                     <h6>📄{fileName && fileName?.split(".")?.pop()?.toUpperCase()}</h6>
                      </div>
                    </Tooltip>
                    <DownloadIcon 
                      onClick={() => window.open(itemSrc, "_blank")}
                      sx={{ fontSize: "14px" , position:"relative" , left:"15px" , bottom:"35px", color:"rgb(var(--color-text))" }} /> 
              </div>
            </>
            </>
          );
        }
      })}
                                     
                                    </div>
                                  )}
                                </div>
                              )}
                            </Paper>
                          )}
                        </div>
                      </div>
                    );
                  } else if (details) {
                    let actionStatement = getStatementFromType(action);
                    const avatarBgColor = getColorFromId(action.user_id);
                    return (
                      <div className={classes.Actions_Container}>
                        <div className={classes.action_avtar}>
                          <Avatar
                            src={action?.employee?.image_url}
                            sx={{
                              bgcolor: avatarBgColor.bgColor,
                              color: avatarBgColor.textColor,
                              marginRight: "10px",
                              width: 32,
                              height: 32,
                            }}
                          >
                            {action?.employee?.first_name[0].toUpperCase() ||
                              "U"}
                          </Avatar>
                        </div>
                        <div>
                          <span style={{ width: "30rem", display: "flex" }}>
                            <b
                              style={{
                                fontWeight: 700,
                                fontSize: "14px",
                                marginRight: "6px",
                                color: "rgb(var(--color-tone-green))",
                              }}
                            >
                              {action?.employee?.first_name +
                                " " +
                                action?.employee?.last_name}
                            </b>
                            <Typography>{actionStatement}</Typography>
                          </span>

                          <span style={{ color: "rgb(var(--color-muted))", fontSize: "12px" , display:"block"}}>
                            {/* {moment(action.createdAt).format(
                            "DD MMM YYYY [at] HH:mm"
                          )} */}
                           {(() => {
                              const updatedDate = moment.utc(action?.updatedAt).local(); 
                              const today = moment().startOf("day");
                              const yesterday = moment().subtract(1, "days").startOf("day");

                              if (updatedDate.isSame(today, "day")) {
                                return "Today";
                              } else if (updatedDate.isSame(yesterday, "day")) {
                                return "Yesterday";
                              } else {
                                return updatedDate.format("DD MMM YYYY");
                              }
                            })()}

                            {action.createdAt === action.updatedAt
                              ? ""
                              : "Comment Edited"}
                          </span>
                        </div>
                      </div>
                    );
                  }
                })}
            </div>
          </Box>

          <DialogContent className={classes.dialog_content}>
            <div className={clsx(classes.task_container, "manageTextBox")}>
              {/*  Attachments   */}
            </div>

            <ConfirmDeleteDialog
              openStatus={openStatus}
              confirmAction={(status) => {
                // status , boardid, cardId, user_id, project_id, index
                handleDeleteTask(status);
              }}
              confirmText=" Are you sure you want to delete this Task ? "
              headingText="Delete Task"
            />
            <ConfirmDeleteDialog
              openStatus={openTagDialog.open}
              confirmAction={(status) => {
                handleDeleteTag(status, openTagDialog.label);
              }}
              confirmText="Are you sure you want to delete this Tag?"
              headingText="Delete Tag"
            />

            <div className="check__list mt-2"></div>
          </DialogContent>
          <DialogActions></DialogActions>
        </>
      }</Drawer>
      {openViewer && (
        <AttachmentViewer
          onClose={closeAttachment}
          attachments={props?.card?.task_files_url}
          defaultIndex={attackmentIndex}
        />
      )}
      <Dialog
        open={openCommentImg}
        onClose={() => setCommentImgOpenViewer(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          style={{ display: "flex", justifyContent: "space-between" }}
        >
          <a
            style={{ position: "relative", top: "10px", color: "rgb(var(--color-muted))" }}
            href={imageSrc}
          >
            <DownloadIcon />
          </a>
          <IconButton
            edge="end"
            color="inherit"
            onClick={() => setCommentImgOpenViewer(false)}
            aria-label="close"
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {imageSrc && (
            <img
              src={imageSrc}
              alt="Selected"
              style={{ width: "100%", height: "auto" }}
            />
          )}
        </DialogContent>
      </Dialog>
       {confirmMessage && (
                  <ConfirmDeleteDialog
                    openStatus={confirmMessage}
                    confirmAction={handleProjectTaskWorkingMember}
                    confirmText={
                      logout
                        ? `Are you sure you want to stop tracking time on this task?`
                        : `Are you sure you want to change your current working task?`
                    }
                    logout={logout}
                    showPunchInDropdown={true}
                    showClockIcon={false}
                    setModalShow={false}
                    openWorkingProject={openWorkingProject}
                    icon={
                      <WorkingProject
                        className={classes.workingPgIcon}
                        style={{
                          height: "64px",
                          width: "64px",
                          color: "rgb(var(--color-on-primary))",
                          border: "0 solid rgb(var(--color-surface))",
                          borderRadius: "50%",
                          backgroundColor: "rgb(var(--color-primary))",
                          padding: "8px",
                        }}
                      />
                    }
                    btnLable="Submit"
                    loading={setWorkingProject.loading}
                    onSelectTimeField={handleChangeInDropDown}
                    selectedFieldValue={selectedFieldTime}
                    projectStartTime={
                      getUserData?.data?.user?.employee?.punch_in_time
                    }
                    endTime={endTime}
                  />
                )}
                  <Snackbar
        open={open}
        autoHideDuration={2000} disableWindowBlurListener
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'top',   // Position from the top
          horizontal: 'right' // Position from the right
        }}
      >
        <Alert onClose={handleClose} severity="success">
          Task link copied to clipboard!
        </Alert>
      </Snackbar>
    </>
  );
}
