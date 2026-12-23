// material-ui
import { alpha } from '@mui/material/styles';
import { BASE } from './colors';

// ==============================|| DEFAULT THEME - CUSTOM SHADOWS  ||============================== //

const CustomShadows = (theme) => ({
    button: `0 2px ${alpha(BASE.black, 0.04)}`,
    text: `0 -1px 0 ${alpha(BASE.black, 0.12)}`,
    z1: `0px 2px 8px ${alpha(theme.palette.grey[900], 0.15)}`
    // only available in paid version
});

export default CustomShadows;
