import * as React from "react";
import {
  Typography,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
} from "@mui/material";
import { makeStyles } from "@mui/styles";

import { useInstance } from "easy-redux-http-call";
import { useEffect } from "react";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import { Divider, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import Diversity3OutlinedIcon from "@mui/icons-material/Diversity3Outlined";
import CommonButton from "components/common-component/Button";
import CommonTexField from "components/common-component/textField";
import { AI_findParty, AI_getItem, AI_partyResponse } from "APIs/partyOrder";
import LunchDiningIcon from "@mui/icons-material/LunchDining";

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
const PartyResponsePopUp = (props) => {
  const classes = useStyle();
  const { openStatus = false, handleCloseAction = () => {}, userId } = props;
  const getItemList = useInstance(AI_getItem);
  const findPartyData = useInstance(AI_findParty);
  const submitResponse = useInstance(AI_partyResponse);

  const [selectedData, setSelectedData] = React.useState(null);
  const handleSubmit = () => {
    AI_partyResponse.call({
      params: {
        item_id: parseInt(selectedData),
        user_id: userId,
        party_id: getItemList?.data?.data[0]?.party_id,
      },
    });
  };

  useEffect(() => {
    if (findPartyData?.data && findPartyData?.data?.item_id) {
      setSelectedData(findPartyData.data.item_id);
    }
  }, [findPartyData]);

  useEffect(() => {
    if (openStatus) {
      AI_getItem.call();
    }
  }, [openStatus]);

  const handleChange = (e) => {
    setSelectedData(e.target.value);
  };

  useAIEventHandler(AI_partyResponse, {
    onSuccess: () => {
      AI_findParty.call();
      AI_getItem.refetchAction();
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
            <LunchDiningIcon />
            <Typography variant="h4" className={classes.hrDialogSubTitle}>
              {getItemList?.data?.title}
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
          <FormControl>
            <RadioGroup
              className={classes.radioheader}
              row
              aria-labelledby="demo-controlled-radio-buttons-group"
              name="gender"
              value={selectedData}
              label="Gender"
              onChange={(e) => handleChange(e)}
            >
              {(getItemList?.data?.data || []).slice(0, -1).map((data) => (
                <FormControlLabel
                  key={data.id}
                  value={data.id}
                  control={<Radio value={data.id} />}
                  label={data.item_name}
                />
              ))}
            </RadioGroup>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button variant="outlined" onClick={() => handleCloseAction()}>
            Cancel
          </Button>
          <CommonButton
            variant="contained"
            loading={submitResponse.loading}
            disabled={!selectedData}
            type="submit"
          >
            Submit
          </CommonButton>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default PartyResponsePopUp;
