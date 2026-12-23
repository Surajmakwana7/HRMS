// What a finished task looks like: what happened, and where to check it.
//
// The button names its destination rather than saying "verify here" on
// every card — a button that always says the same thing stops being read.
// A task with nowhere useful to go gets no button at all.
import React from "react";
import { Box, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

export default function DoneCard({ action, navigate }) {
  if (!action) return null;

  return (
    <Box sx={{ alignSelf: "flex-start", width: "100%", mt: 0.75, bgcolor: "background.paper",
               border: "1px solid", borderColor: "success.light",
               borderRadius: "12px", p: 1.5,
               display: "flex", flexDirection: "column", gap: 1.1 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <CheckCircleIcon aria-hidden="true" sx={{ fontSize: 18, color: "success.dark" }} />
        <Typography variant="caption"
                    sx={{ fontWeight: 700, color: "text.primary", flexGrow: 1, fontSize: 13 }}>
          {action.label}
        </Typography>
        {action.status && (
          <Typography variant="caption"
                      sx={{ fontSize: 11, fontWeight: 600, color: "success.darker", bgcolor: "success.lighter",
                            px: 1, py: 0.3, borderRadius: 5, whiteSpace: "nowrap" }}>
            {action.status}
          </Typography>
        )}
      </Box>

      {action.detail && (
        <Typography variant="caption" sx={{ color: "text.secondary", pl: 3.1 }}>
          {action.detail}
        </Typography>
      )}

      {action.href && (
        <Box component="button" type="button"
             onClick={() => navigate(action.href)}
             sx={{ ml: 3.1, alignSelf: "flex-start", border: 0, cursor: "pointer",
                   bgcolor: "rgb(var(--color-primary))", color: "rgb(var(--color-on-primary))", fontSize: 12, fontWeight: 600,
                   px: 1.6, py: 0.8, borderRadius: "8px", fontFamily: "inherit",
                   "&:hover": { bgcolor: "rgb(var(--color-primary-strong))" } }}>
          {action.cta || "Check it"} →
        </Box>
      )}
    </Box>
  );
}
