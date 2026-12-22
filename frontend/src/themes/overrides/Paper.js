// ==============================|| OVERRIDES - PAPER ||============================== //

// MUI lightens dark cards with an overlay; drop it so they stay on `surface`.
export default function Paper() {
    return {
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none'
                }
            }
        }
    };
}
