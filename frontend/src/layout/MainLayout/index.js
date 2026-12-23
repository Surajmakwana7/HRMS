import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';

// material-ui
import { Box, Toolbar } from '@mui/material';

// project import
import Drawer from './Drawer';
import Header from './Header';
import useOpenParty from './useOpenParty';
import { openDrawer, store } from 'store';
import { AI_getUserData } from 'APIs/user';
import { ChromeTheme } from 'themes';
import MissedPunchAlertModal from 'pages/MissedPunchAlert/MissedPunchAlertModal';
import AskHR from 'components/AskHR/AskHR';

// ==============================|| MAIN LAYOUT ||============================== //

const MainLayout = () => {
    const dispatch = useDispatch()
    useOpenParty();

    // Straight after login nothing has loaded the user yet.
    useEffect(() => {
        const user = store.getState()?.userReducer?.userData;
        if (!user?.data && !user?.loading) AI_getUserData.call();
    }, []);

    const { drawerOpen } = useSelector((state) => state.menu);

    // drawer toggler
    const [open, setOpen] = useState(drawerOpen);
    const handleDrawerToggle = () => {
        setOpen(!open);
        dispatch(openDrawer({ drawerOpen: !open }));
    };

    const handleMouseLeave = () => {
        setOpen(false);
        dispatch(openDrawer({ drawerOpen: false }));
    };

    useEffect(() => {
        if (open !== drawerOpen) setOpen(drawerOpen);
    }, [drawerOpen]);
    
    return (
        <Box sx={{ display: 'flex', width: '100%', minHeight: '100vh', bgcolor: 'background.paper' }}>
            <ChromeTheme>
                <Header open={open} handleDrawerToggle={handleDrawerToggle} />
                <Drawer open={open} handleMouseLeave={handleMouseLeave} handleDrawerToggle={handleDrawerToggle} />
            </ChromeTheme>
            <Box sx={{ minWidth: 0, flex: '1 1 0', display: 'flex', flexDirection: 'column' }}>
                <Toolbar />
                <Box
                    component="main"
                    sx={{
                        flex: '1 0 auto',
                        mt: { md: 1 }, // the desktop header is taller than its spacer
                        p: { xs: 2, sm: 3 },
                        pb: { xs: 10, sm: 11 },
                        bgcolor: 'background.default'
                    }}
                >
                    <Outlet />
                </Box>
            </Box>
            <MissedPunchAlertModal />
            <AskHR />
        </Box>
    );
};

export default MainLayout;
