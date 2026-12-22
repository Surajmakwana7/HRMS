// What a finished task looks like: what happened, and where to check it.
//
// The button names its destination rather than saying "verify here" on
// every card — a button that always says the same thing stops being read.
// A task with nowhere useful to go gets no button at all.
import React from "react";
import { Box, Typography } from "@mui/material";

const ORANGE = "#E27534";
const GREEN = "#2E7D4F";

export default function DoneCard({ action, navigate }) {
  if (!action) return null;

  return (
    <Box sx={{ alignSelf: "flex-start", width: "88%", mt: 0.75, bgcolor: "#fff",
               border: "1px solid #CFE6D4", borderLeft: `3px solid ${GREEN}`,
               borderRadius: "12px", p: 1.5,
               display: "flex", flexDirection: "column", gap: 1.1 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Box component="span" aria-hidden="true" sx={{ fontSize: 15, lineHeight: 1 }}>✅</Box>
        <Typography variant="caption"
                    sx={{ fontWeight: 700, color: "#1F1B18", flexGrow: 1, fontSize: 13 }}>
          {action.label}
        </Typography>
        {action.status && (
          <Typography variant="caption"
                      sx={{ fontSize: 10, fontWeight: 600, color: GREEN, bgcolor: "#EAF5ED",
                            px: 1, py: 0.3, borderRadius: 5, whiteSpace: "nowrap" }}>
            {action.status}
          </Typography>
        )}
      </Box>

      {action.detail && (
        <Typography variant="caption" sx={{ color: "#5C5450", pl: 3.1 }}>
          {action.detail}
        </Typography>
      )}

      {action.href && (
        <Box component="button" type="button"
             onClick={() => navigate(action.href)}
             sx={{ ml: 3.1, alignSelf: "flex-start", border: 0, cursor: "pointer",
                   bgcolor: ORANGE, color: "#fff", fontSize: 12, fontWeight: 600,
                   px: 1.6, py: 0.8, borderRadius: "8px", fontFamily: "inherit",
                   "&:hover": { bgcolor: "#C9601F" } }}>
          {action.cta || "Check it"} →
        </Box>
      )}
    </Box>
  );
}
