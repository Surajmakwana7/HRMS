import React from "react";
import { Box } from "@mui/material";
import { STATUS_COLORS, STATUS_LABELS } from "APIs/knowledgeTransfer";

/** Soft status colours from the theme, readable in light and dark. */
export default function StatusPill({ color, label, status }) {
  const tone = color || STATUS_COLORS[status] || "default";
  const plain = tone === "default";
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block", px: 1.25, py: 0.25, borderRadius: 4,
        fontSize: 12, fontWeight: 600, lineHeight: "20px", whiteSpace: "nowrap",
        border: "1px solid",
        borderColor: plain ? "divider" : `${tone}.light`,
        bgcolor: plain ? "background.default" : `${tone}.lighter`,
        color: plain ? "text.secondary" : `${tone}.darker`,
      }}
    >
      {label || STATUS_LABELS[status] || status}
    </Box>
  );
}
