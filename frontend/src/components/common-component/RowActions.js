import * as React from "react";
import { IconButton } from "@mui/material";
import CommonToolTip from "components/common-component/Tooltip";

/**
 * The action icons at the end of a table row, all visible; the label is the tooltip.
 * `actions`: [{ label, icon, onClick, danger }]. Falsy entries are skipped, so
 * callers can write `canEdit && { ... }`.
 */
export default function RowActions({ actions, name }) {
  const items = actions.filter(Boolean);
  if (!items.length) return null;

  return (
    <div className="inline-flex flex-nowrap align-middle items-center">
      {items.map(({ label, icon, onClick, danger }) => (
        <CommonToolTip key={label} title={label}>
          <IconButton
            size="small"
            aria-label={name ? `${label}: ${name}` : label}
            onClick={(e) => {
              e.stopPropagation(); // rows can be clickable
              onClick();
            }}
            sx={{ color: danger ? "rgb(var(--color-tone-red))" : "rgb(var(--color-muted))" }}
          >
            {icon}
          </IconButton>
        </CommonToolTip>
      ))}
    </div>
  );
}
