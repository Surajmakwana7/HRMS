import React, { useEffect, useState } from "react";
import Confetti from "react-confetti";
import {
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import Button from "@mui/material/Button";
import { AI_first_login, AI_getUserData } from "APIs/user";
import { makeStyles } from "@mui/styles";
const useStyle = makeStyles((theme) => ({
  hrDialog: {
    maxWidth: "50%",
    margin: "auto",
    position: "relative",
    // zIndex: 1,
  },
  hrDialogAction: {
    justifyContent: "center",
  },
  confetti: {
    position: "absolute",
    top: 0,
    left : 0,
    zIndex: 13001,
  },
}));
const Celebration = ({ first_login }) => {
  const [open, setOpen] = useState(first_login);
  const classes = useStyle();
  const handleClose = () => {
    AI_first_login.call();
    setOpen(false);
  };
  useEffect(() => {
    AI_getUserData.call();
  }, [open]);
  return (
    <div>
      <>
        {open && (
          <div className={classes.confetti}>
          <Confetti
            width={window.innerWidth}
            height={window.innerHeight}
            recycle={false}
            numberOfPieces={2000}
            shapes={["square", "circle", "triangle", "heart", "star"]}
            friction={0.99}
          />
          </div>
        )}
        <Dialog open={open} className={classes.hrDialog}>
          <DialogTitle>
            <div>
              <h1>Welcome to SURHRMS!</h1>
            </div>
          </DialogTitle>
          <DialogContent>
            Congratulations on joining our elite squad of bug hunters! Together,
            we shall squash every software gremlin that dares to challenge our
            code. Get your debugging gear ready, and let the hunt begin!
          </DialogContent>
          <DialogActions className={classes.hrDialogAction}>
            <Button variant="contained" onClick={() => handleClose()}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </>
    </div>
  );
};

export default Celebration;
