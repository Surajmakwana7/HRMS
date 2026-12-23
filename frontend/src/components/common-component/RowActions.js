import * as React from "react";
import { IconButton, ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import CommonToolTip from "components/common-component/Tooltip";

/**
 * The 3-dots menu at the end of a table row.
 * `actions`: [{ label, icon, onClick, danger }]. Falsy entries are skipped, so
 * callers can write `canEdit && { ... }`.
 */
export default function RowActions({ actions, name }) {
  const [anchor, setAnchor] = React.useState(null);
  const items = actions.filter(Boolean);
  if (!items.length) return null;

  // Rows can be clickable, and React bubbles menu clicks to the row even
  // though the menu is rendered outside it.
  const stop = (e) => e.stopPropagation();

  return (
    <>
      <CommonToolTip title="Actions">
        <IconButton
          aria-label={name ? `Actions for ${name}` : "Actions"}
          aria-haspopup="menu"
          onClick={(e) => {
            stop(e);
            setAnchor(e.currentTarget);
          }}
        >
          <MoreVertIcon />
        </IconButton>
      </CommonToolTip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClick={stop}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        {items.map(({ label, icon, onClick, danger }) => (
          <MenuItem
            key={label}
            onClick={() => {
              setAnchor(null);
              onClick();
            }}
            sx={danger ? { color: "rgb(var(--color-tone-red))" } : undefined}
          >
            <ListItemIcon sx={danger ? { color: "inherit" } : undefined}>{icon}</ListItemIcon>
            <ListItemText>{label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
