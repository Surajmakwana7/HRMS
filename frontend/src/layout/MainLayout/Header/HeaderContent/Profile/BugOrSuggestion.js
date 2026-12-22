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
import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import QuestionMarkIcon from "@mui/icons-material/QuestionMark";
import { AI_submit_bug_or_suggetion } from "APIs/user";

const useStyle = makeStyles((theme) => ({
  marginLeft: {
    marginLeft: "20px",
  },
  dialog: {
    position: "absolute",
    top: 50,
    width: 500,
    [theme.breakpoints.between("xs", "sm")]: {
      width: "80%",
    },
  },
  hrDialogTitle: {
    display: "flex",
    gap: "10px",
  },
  hrDialogSubTitle: {
    textAlign: "left",
  },
  hrClosebtn: {
    position: "absolute",
    right: 8,
    top: 8,
    color: theme.palette.grey[500],
  },
}));
const BugOrSuggestionPopUp = (props) => {
  const classes = useStyle();
  const { openStatus = false, handleCloseAction = () => {} } = props;
  const submitResponse = useInstance(AI_submit_bug_or_suggetion);
  const [bugText, setBugText] = React.useState(null);
  const handleSubmit = () => {
    AI_submit_bug_or_suggetion.call({
      params: {
        text: bugText,
      },
    });
  };

  useAIEventHandler(AI_submit_bug_or_suggetion, {
    onSuccess: () => {
      handleCloseAction();
    },
  });

  return (
    <Dialog
      open={openStatus}
      onClose={() => handleCloseAction()}
      classes={{ paper: classes.dialog }}
      fullWidth
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <DialogTitle>
          <div className={classes.hrDialogTitle}>
            <QuestionMarkIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              Suggestion
            </Typography>
          </div>
          <IconButton
            aria-label="close"
            onClick={() => handleCloseAction()}
            className={classes.hrClosebtn}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <CommonTexField
            placeholder="Greetings, Code Guru! Bugs are the riddles we didn't want to solve. Report 'em, and we'll crack the code. Have a riddle-breaking idea? Share it, and we'll write some code jokes! Let's code and laugh!"
            multiline
            rows={5}
            value={bugText}
            onChange={(e) => {
              setBugText(e.target.value);
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            variant="contained"
            loading={submitResponse.loading}
            type="submit"
            disabled={!bugText || (bugText && !bugText.trim())}
          >
            Submit
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default BugOrSuggestionPopUp;
