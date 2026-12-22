import React, { useEffect, useState } from "react";
import { Button } from "../../../../node_modules/@mui/material/index";

import AddBoxIcon from "@mui/icons-material/AddBox";
import KanbanTextField from "../TextFields/KanbanTextField";
import { makeStyles } from "../../../../node_modules/@mui/styles/index";
import { AI_addTask } from "APIs/projectTask";
import { useInstance } from "../../../../node_modules/easy-redux-http-call/dist/index";
import CommonButton from "components/common-component/Button";
const useStyles = makeStyles((theme) => ({
  editable: {
    // marginRight:"30px",
    width:"100%",
    height: "auto",
    width:"100%",
    // display:"flex",
    justifyContent:"center"
  },
  editable__input: {
    width:"100%",
    display: "flex",
    justifyContent:"center",
    flexDirection: "column",
    padding: "10px 12px 0px 12px",
  },
  btn__control: {
    display: "flex",
    gap: "5px",
    padding: "10px",
    justifyContent:"center",
    alignItems: "center",
    paddingInline: "0.1rem",
  },
  add_task_section: {
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    padding: "7.5px 8px 7.5px 12px",
    "& >button": {
      color: "#2C2C2C",
      "& .MuiButton-startIcon": {
        "& > *:nth-of-type(1)": {
          fontSize: "28px",
        },
      },
    },
  },
  AddBoxIcon: {
    color: "#28AD45",
  },
  addButton:{
    backgroundColor: 'transparent', 
    boxShadow: 'none',
    '&:hover': {
      backgroundColor: 'transparent', 
      boxShadow: 'none', 
    },
  
  }
}));
const Editable = (props) => {
  const {
    name,
    btnName,
    placeholder,
    onSubmit,
    onFocus,
    onBlur,
    show,
    setShow,
  } = props;
  const classes = useStyles();
  // const [show, setShow] = useState(false);
  const AddtaskReduxstate = useInstance(AI_addTask);
  const [text, setText] = useState("");
  const handleOnSubmit = (e) => {
    e.preventDefault();
    if (text && onSubmit) {
      setText("");
      onSubmit(text);
    }
    // setShow(false);
  };
  useEffect(() => {
    if (AddtaskReduxstate.event === "success") {
      setShow(false);
    }
  }, [AddtaskReduxstate.loading]);
  return (
    <div className={classes.editable}>
      {show ? (
        <form onSubmit={handleOnSubmit}>
          <div className={classes.editable__input}>
            <KanbanTextField
              placeholder={placeholder}
              autoFocus
              name={name}
              id={name}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleOnSubmit(e);
                }
              }}
            />
          </div>
            <div className={classes.btn__control}>
              <CommonButton
                variant="contained"
                loading={AddtaskReduxstate.loading}
                type="submit"
                size="small"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleOnSubmit(e);
                  }
                }}
              >
                {`${btnName}` || "Add"}
              </CommonButton>
              <Button
                variant="outlined"
                onClick={() => {
                  setShow(false);
                }}
                size="small"
              >
                Cancel
              </Button>
            </div>
        </form>
      ) : (
        <div className={classes.add_task_section}>
          <Button
            onClick={() => {
              setShow(true);
            }}
            startIcon={<AddBoxIcon className={classes.AddBoxIcon} />}
            className={classes.addButton}
          >
            {name || "Add"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default Editable;
