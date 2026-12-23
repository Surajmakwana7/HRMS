// ==============================|| OVERRIDES - TABLE ||============================== //

// One look for every table: rounded card, tinted header, quiet dividers, row hover.
export default function TableCell(theme) {
    const { background, divider, text } = theme.palette;
    return {
        MuiPaper: {
            styleOverrides: {
                root: {
                    '&.MuiTableContainer-root, &:has(> .MuiTableContainer-root):not(.MuiDialog-paper)': {
                        border: `1px solid ${divider}`,
                        borderRadius: 12,
                        boxShadow: 'var(--card-shadow)'
                    },
                    '&:has(> .MuiTableContainer-root):not(.MuiDialog-paper)': {
                        overflow: 'hidden'
                    }
                }
            }
        },
        // DataGrid fades the divider to near white by default; use it as is.
        MuiDataGrid: {
            styleOverrides: {
                root: {
                    backgroundColor: background.paper,
                    borderColor: divider,
                    '& .MuiDataGrid-withBorderColor, & .MuiDataGrid-cell': { borderColor: divider }
                }
            }
        },
        MuiTableHead: {
            styleOverrides: {
                root: {
                    backgroundColor: background.default
                }
            }
        },
        MuiTableRow: {
            styleOverrides: {
                root: {
                    // Opaque, so pinned columns that inherit it still hide what scrolls under them.
                    '&.MuiTableRow-hover:hover': {
                        backgroundColor: background.default
                    }
                }
            }
        },
        MuiTableCell: {
            styleOverrides: {
                root: {
                    fontSize: '0.875rem',
                    padding: '12px 16px',
                    borderColor: divider
                },
                head: {
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    color: text.secondary,
                    whiteSpace: 'nowrap'
                }
            }
        }
    };
}
