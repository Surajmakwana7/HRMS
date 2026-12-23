import {
  Autocomplete,
  FormControl,
  FormHelperText,
  FormLabel,
} from "@mui/material";
import CommonTexField from "./textField";
import { makeStyles } from "@mui/styles";

const useStyle = makeStyles((theme) => ({
  commmonAutoComplete_cls: {
    // marginTop: "20px !important",
    "&>div": {
      width: "100%",
      "&>label": {
        color: theme.palette.text.primary,
        "&>p": {
          marginBottom: -20,
          fontSize: 12,
          // lineHeight: "22px",
          display: "flex",
        },
      },
    },
  },
  commmonAutoComplete_label:{
    fontSize:"15px !important"
  }
}));

export default function CommonAutocomplete({
  id,
  name,
  size = "small",
  label,
  fullWidth = true,
  value,
  options,
  inputLabel,
  requiredInput = false,
  inputPlaceholder = "",
  onChange = () => {},
  getOptionLabel = () => {},
  renderInput,
  helperText,
  error = false,
  style,
  disabled = false,
  required = false,
  ...rest
}) {
  const classes = useStyle();

  return (
    <div className={classes.commmonAutoComplete_cls}>
      <FormControl style={style}>
        <FormLabel>
          <p className={classes.commmonAutoComplete_label}>
            {label}
            {required && (
              <span style={{ color: "rgb(var(--color-tone-red))", marginLeft: "5px" }}>*</span>
            )}
          </p>
        </FormLabel>
        <Autocomplete
          fullWidth={fullWidth}
          size={size}
          name={name || id}
          id={id || name}
          value={value}
          disabled={disabled}
          options={options}
          getOptionLabel={getOptionLabel}
          onChange={onChange}
          renderInput={(params) =>
            renderInput || (
              <CommonTexField
                {...params}
                required={requiredInput}
                label={inputLabel}
                placeholder={inputPlaceholder}
                error={error}
              />
            )
          }
          {...rest}
        />
        <FormHelperText sx={{ color: error ? "rgb(var(--color-tone-red))" : "", margin: "3px 0 0" }}>
          {helperText}
        </FormHelperText>
      </FormControl>
    </div>
  );
}
