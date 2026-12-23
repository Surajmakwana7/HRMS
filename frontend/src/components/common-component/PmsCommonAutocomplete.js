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
    borderRadius:"30px",
    "&>div": {
      marginTop:"-27px",
      width: "100%",
      "&>label": {
        color: "rgb(var(--color-text))",
        "&>p": {
          // marginBottom: -20,
          fontSize: 12,
          // lineHeight: "22px",
          display: "flex",
        },
      },
      "&>div":{
      "&>div":{
        marginTop:"0px !important",
        "&>div":{
          "&>div":{
            "&>div":{
              borderRadius:"30px"
            }
          }
        }
      }
    }
    
    },
  },
  commmonAutoComplete_label:{
    fontSize:"15px !important"
  }
}));

export default function PmsCommonAutoComplete({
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
          sx={{
            '& .MuiInputBase-input': {
              color: 'rgb(var(--color-text))', // Change input text color
            },
            '& .MuiInputBase-input::placeholder': {
              color: 'rgb(var(--color-text))',
              opacity: 1,
            },
          }}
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
