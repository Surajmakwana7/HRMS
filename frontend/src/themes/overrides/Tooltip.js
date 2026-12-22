// ==============================|| OVERRIDES - TOOLTIP ||============================== //

// MUI's tooltip background follows the grey scale, which is reversed in dark mode.
export default function Tooltip(theme) {
    if (theme.palette.mode !== 'dark') return {};
    return {
        MuiTooltip: {
            styleOverrides: {
                tooltip: { backgroundColor: theme.palette.divider, color: theme.palette.text.primary },
                arrow: { color: theme.palette.divider }
            }
        }
    };
}
