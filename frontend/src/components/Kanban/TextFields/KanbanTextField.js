import React, { forwardRef } from 'react';
import { TextField, FormControl, InputAdornment } from "@mui/material";
import { makeStyles } from "@mui/styles";
import CommonToolTip from "components/common-component/Tooltip";

const useStyle = makeStyles((theme) => ({
  sur_input_cls: {
    // marginTop: "5px !important",
    width: "100%",
    hight:"10px",
    display: "block",
    "&>div": {
      width: "100%",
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
        "&>div": {
          "&>fieldset": {
            border: "unset",
          },
          "&>input": {
            fontSize: "12.25px",
            fontWeight: "100",
            color: "rgb(var(--color-text))",
            "&:focus": {
              background: "rgb(var(--color-surface))",
            },
          },
          "&>textarea": {
            fontSize: "22px",
            fontWeight: "600",
            color: "rgb(var(--color-text))",
            wordBreak:"break-all"
            // "&:focus": {
            //   background: "white",
            // },
          },
        },
      },
    },
  },
  "@global": {
    ".MuiAutocomplete-root .Mui-disabled, .MuiTextField-root .Mui-disabled": {
      "-webkit-text-fill-color": "currentcolor !important",
      color: "inherit !important",
    },
  },
}));

const KanbanTextField = forwardRef(({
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
  allowAccess,
  ...props
}, ref) => {
  const classes = useStyle();
  const sanitizedValue =
    typeof value === "string" ? value.replace(/(<([^>]+)>)/gi, "") : value;

  return (
    <div className={classes.sur_input_cls}>
      <FormControl fullWidth>
        <CommonToolTip title={tooltip}>
          <p style={{ fontSize: "15px" }}>
            {label}{" "}
            {required && (
              <span style={{ color: "rgb(var(--color-tone-red))", marginLeft: "5px" }}>*</span>
            )}
          </p>
        </CommonToolTip>
        <TextField
          inputRef={ref} 
          variant="outlined"
          type={type}
          fullWidth
          required={required}
          disabled={isloading || disabled}
          defaultValue={defaultValue}
          error={error}
          onBlur={onBlur}
          helperText={helperText}
          multiline={multiline}
          maxRows={maxRows}
          placeholder={placeholder}
          rows={rows}
          size="small"
          value={sanitizedValue}
          readOnly={readOnly}
          InputProps={{
            readOnly: true,
            endAdornment: (
              <InputAdornment 
                position="end"
                style={{
                  fontSize:"18px",
                  fontWeight:"semi-bold"
                }}
              >
                {taskCount}
              </InputAdornment>
            ),
          }}
          inputProps={{ readOnly }}
          {...props}
        />
      </FormControl>
    </div>
  );
});

export default KanbanTextField;
