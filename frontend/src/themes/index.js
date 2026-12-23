import PropTypes from 'prop-types';
import { useMemo } from 'react';

// material-ui
import { Box, CssBaseline, GlobalStyles, StyledEngineProvider } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';

// project import
import Palette from './palette';
import Typography from './typography';
import CustomShadows from './shadows';
import componentsOverride from './overrides';
import { buildCssVariables } from './cssVariables';
import { ThemeSettingsProvider, useThemeSettings } from './ThemeSettings';

const buildTheme = (mode) => {
    const { palette } = Palette(mode);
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

const useBuiltTheme = (mode) =>
    useMemo(
        () => ({
            theme: buildTheme(mode),
            cssVariables: { ...buildCssVariables(mode), colorScheme: mode }
        }),
        [mode]
    );

// ==============================|| DEFAULT THEME - MAIN  ||============================== //

function ThemedApp({ children }) {
    const { mode } = useThemeSettings();
    const { theme, cssVariables } = useBuiltTheme(mode);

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
    const { mode } = useThemeSettings();
    const { theme, cssVariables } = useBuiltTheme(mode);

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
