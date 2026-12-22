import PropTypes from 'prop-types';
import { useMemo } from 'react';

// material-ui
import { Box, CssBaseline, GlobalStyles, StyledEngineProvider } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { useLocation } from 'react-router-dom';

// project import
import Palette from './palette';
import Typography from './typography';
import CustomShadows from './shadows';
import componentsOverride from './overrides';
import { buildCssVariables } from './cssVariables';
import { ThemeSettingsProvider, useThemeSettings } from './ThemeSettings';

// Pages that no longer hardcode light backgrounds. The content of the rest stays
// light until they are converted; add a path here once its page is done.
const DARK_READY_PATHS = [
    '/', '/login', '/forgot-password',
    '/emplyoee', '/emplyoee/add', '/project', '/projects', '/departments', '/roles',
    '/leave', '/leave-request-details', '/holidays', '/live-attendance',
    '/handover-dashboard', '/admin_handover_dashboard'
];

const buildTheme = (mode, themeName) => {
    const { palette } = Palette(mode, themeName);
    const theme = createTheme({
        breakpoints: {
            values: {
                xs: 0,
                sm: 768,
                md: 1024,
                lg: 1266,
                xl: 1536
            }
        },
        direction: 'ltr',
        mixins: {
            toolbar: {
                minHeight: 60,
                paddingTop: 8,
                paddingBottom: 8
            }
        },
        palette,
        customShadows: CustomShadows({ palette }),
        typography: Typography(`'Public Sans', sans-serif`)
    });
    theme.components = componentsOverride(theme);
    return theme;
};

const useBuiltTheme = (mode, themeName) =>
    useMemo(
        () => ({
            theme: buildTheme(mode, themeName),
            cssVariables: { ...buildCssVariables(themeName, mode), colorScheme: mode }
        }),
        [mode, themeName]
    );

// ==============================|| DEFAULT THEME - MAIN  ||============================== //

function ThemedApp({ children }) {
    const { mode: savedMode, themeName } = useThemeSettings();
    const { pathname } = useLocation();
    const mode = DARK_READY_PATHS.includes(pathname.replace(/\/+$/, '') || '/') ? savedMode : 'light';
    const { theme, cssVariables } = useBuiltTheme(mode, themeName);

    return (
        <StyledEngineProvider injectFirst>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <GlobalStyles
                    styles={{
                        ':root': cssVariables,
                        // The leave date picker's arrows are black images.
                        ...(mode === 'dark' && { '.Calendar__monthArrow': { filter: 'invert(1)' } })
                    }}
                />
                {children}
            </ThemeProvider>
        </StyledEngineProvider>
    );
}

ThemedApp.propTypes = {
    children: PropTypes.node
};

/** Sidebar and header: always in the chosen mode, even beside a light page. */
export function ChromeTheme({ children }) {
    const { mode, themeName } = useThemeSettings();
    const { theme, cssVariables } = useBuiltTheme(mode, themeName);

    return (
        <ThemeProvider theme={theme}>
            <Box style={cssVariables} sx={{ display: 'contents', color: 'text.primary' }}>
                {children}
            </Box>
        </ThemeProvider>
    );
}

ChromeTheme.propTypes = {
    children: PropTypes.node
};

export default function ThemeCustomization({ children }) {
    return (
        <ThemeSettingsProvider>
            <ThemedApp>{children}</ThemedApp>
        </ThemeSettingsProvider>
    );
}

ThemeCustomization.propTypes = {
    children: PropTypes.node
};
