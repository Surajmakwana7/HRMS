import React, { forwardRef, useEffect, useState } from "react";
import { FormControl, ClickAwayListener, IconButton } from "@mui/material";
import { makeStyles } from "@mui/styles";
import { MentionsInput, Mention } from "react-mentions";

const useStyle = makeStyles((theme) => ({
  sur_input_cls: {
    spellcheck: "false",
    display: "flex",
    flexDirection: "row",
    width: "120%",
    alignItems: "center",
    borderBottom: "1px solid rgb(var(--color-border))",
    "&>div": {
      width: "100%",
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between",
      "&>p": {
        margin: 0,
        fontSize: 12,
        lineHeight: "22px",
        display: "flex",
      },
      "&>div": {
        "&>p": {
          marginLeft: "0px",
          color: "rgb(var(--color-tone-red))",
        },
        "&>div>ul": {
          // boxShadow: "0px 2px 4px rgba(0, 0, 0, 0.7)",
          backgroundColor: "rgb(var(--color-surface))",
          maxHeight: "150px",
          overflow: "auto",
          fontSize: "14px",
          borderRadius: "5px",
        },
        "&>div>ul>li": {
          marginTop: "2px",
          padding: "10px",
          paddingLeft: "10px",
          paddingRight: "100px",
          borderRadius: "5px",
          "&:hover": {
            // backgroundColor: "#E3E3E3",
          },
        },
        "&>div": {
          border: "none !important",
          "&>input, &>textarea": {
            spellcheck: "false", // Disable spellcheck
            backgroundColor: "rgb(var(--color-tone-orange-soft))",
            border: "none",
            outline: "none",
            borderRadius: "4px",
            resize: "none", // For textarea to prevent resizing
            fontSize: "1.131rem",
            color: "rgb(var(--color-text))",
            lineHeight: "unset", // Unset global line-height
          },
          "&>input::placeholder, &>textarea::placeholder": {
            fontWeight: "bold",
          },
        },
      },
    },
  },
  adornment: {
    marginLeft: "8px",
    display: "flex",
    justifyContent: "end",
  },
  Mentions: {
    fontWeight: "inherit !important",
    spellcheck: "false", // Disable spellcheck
    width: "10px",
    position: "relative",
    left: "1px",
    zIndex: 2,
    background: "rgb(var(--color-primary-soft))",
    color: "rgb(var(--color-primary))",
  },
  MentionsInput: {
    width: "450px !important",
    marginBottom: "20px",
    marginTop: "10px",
    marginLeft: "10px",
    backgroundColor: "rgb(var(--color-tone-orange-soft))",
  },
  handleOutline: {
    // border: "1px solid rgba(255, 165, 0, 0.7)",
    borderBottom: "1px solid rgb(var(--color-border))",
    borderWidth: "2.5px",
    display: "flex",
    flexDirection: "row",
    width: "120%",
    alignItems: "center",
    "&>div": {
      width: "100%",
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: "2.5px",
      "&>p": {
        margin: 0,
        fontSize: 12,
        lineHeight: "22px",
        display: "flex",
      },
      "&>div": {
        "&>p": {
          marginLeft: "0px",
          color: "rgb(var(--color-tone-red))",
        },
        "&>div>ul": {
          boxShadow: "0px 2px 4px rgb(var(--color-black) / 0.7)",
          backgroundColor: "rgb(var(--color-surface))",
          maxHeight: "150px",
          overflow: "auto",
          fontSize: "14px",
          borderRadius: "5px",
        },
        "&>div>ul>li": {
          marginTop: "2px",
          padding: "10px",
          paddingLeft: "10px",
          paddingRight: "100px",
          borderRadius: "5px",
          "&:hover": {
            // backgroundColor: "#E3E3E3",
          },
        },
        "&>div": {
          border: "none !important",
          "&>input, &>textarea": {
            spellcheck: "false", // Disable spellcheck
            backgroundColor: "rgb(var(--color-tone-orange-soft))",
            border: "none",
            outline: "none",
            borderRadius: "4px",
            resize: "none", // For textarea to prevent resizing
            fontSize: "1.131rem",
            color: "rgb(var(--color-text))",
            lineHeight: "unset", // Unset global line-height
          },
          "&>input::placeholder, &>textarea::placeholder": {
            fontWeight: "bold",
          },
        },
      },
    },
  },
}));

const MentionTextField = forwardRef(
  (
    {
      required = false,
      disabled = false,
      type = "text",
      defaultValue,
      error = false,
      helperText,
      multiline = false,
      maxRows,
      placeholder,
      rows,
      startAdornment = "",
      endAdornment,
      readOnly = false,
      isloading = false,
      sx,
      value = "",
      onBlur,
      label = "",
      tooltip = "",
      taskCount,
      users = [],
      requestTag = () => {},
      mentions,
      handlePasteImage = () => {},
      setMentions,
      onChange,
      renderUserSuggestion,
      renderTagSuggestion,
      handleAttachmentIconClick,
      setAllCommentFile,
      handleFileSelect,
      ...props
    },
    ref
  ) => {
    const classes = useStyle();

    const [border, setBorder] = useState(false);
    const [mention, setMention] = useState([]);
    // const [pastedImages, setPastedImages] = useState([]);
    const handleAdd = (id, display, startPos, endPos) => {
      setMention((prev) => {
        if (prev.includes(id)) return prev;
        return [...prev, id];
      });
      if (setMentions) {
        setMentions((prev) => {
          if (prev.includes(id)) return prev;
          return [...prev, id];
        });
      }
    };

    const handleClickAway = (e) => {
      setBorder(false);
      handlePasteImage([],"global")
    };

const handleFocus = (e)=>{
  handlePasteImage(e,false)
}
const handlePasteFlag = () => {
  setBorder(true)
  handlePasteImage("",true)
}
    return (
      <ClickAwayListener onClickAway={(e) => handleClickAway()}>
        <div className={border ? classes.handleOutline : classes.sur_input_cls}>
          <FormControl fullWidth>
            
            <MentionsInput
              onFocus={() => handlePasteFlag()}
              className={classes.MentionsInput}
              value={value}
              onChange={onChange}
              singleLine={!multiline}
              style={{
                control: {
                  fontSize: "1.131rem",
                  fontWeight: "600",
                  color: "rgb(var(--color-text))",
                  lineHeight: "unset", // Unset global line-height
                },
                highlighter: {
                  overflow: "hidden",
                },
                input: {
                  border: "0px solid",
                  borderColor: "unset",
                  borderRadius: "4px",
                  padding: "10px",
                  outline: "none",
                  boxShadow: "none",
                  overflow: "hidden",
                  height: multiline ? "auto" : "40px", // Adjust height based on multiline
                  lineHeight: "unset", // Unset global line-height
                },
              }}
              onPaste={(e)=>handleFocus(e)}
              inputRef={ref}
              disabled={isloading || disabled}
              placeholder={placeholder}
              // onPaste={handleFileSelect}
              {...props}
            >
              <Mention
                className={classes.Mentions}
                onAdd={(id, display, startPos, endPos) =>
                  handleAdd(id, display, startPos, endPos)
                }
                trigger="@"
                data={users}
                renderSuggestion={renderUserSuggestion}
                markup="@[__display__]"
                appendSpaceOnAdd
              />
            </MentionsInput>
              {endAdornment && (
                <div className={classes.adornment}>{endAdornment}</div>
              )}
    


            {helperText && <p>{helperText}</p>}
            {taskCount && (
              <div
                style={{
                  fontSize: "18px",
                  fontWeight: "semi-bold",
                  marginTop: "10px",
                }}
              >
                {taskCount}
              </div>
            )}
          </FormControl>
        </div>
      </ClickAwayListener>
    );
  }
);

export default MentionTextField;
