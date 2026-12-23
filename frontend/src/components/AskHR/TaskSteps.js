// The plan, as it happens.
//
// The steps are the tool calls the model actually asked for, never a guess
// at what it might do, so nothing shows until it has committed. That costs
// a few seconds of "Working out what to do" at the start, and buys a list
// that is never wrong.
import React from "react";
import { Box, CircularProgress, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import PriorityHighIcon from "@mui/icons-material/PriorityHigh";

function Dot({ state }) {
  if (state === "done") {
    return (
      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: "success.dark",
                 display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <CheckIcon sx={{ fontSize: 11, color: "background.paper" }} />
      </Box>
    );
  }
  if (state === "failed") {
    return (
      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: "warning.dark",
                 display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <PriorityHighIcon sx={{ fontSize: 11, color: "background.paper" }} />
      </Box>
    );
  }
  if (state === "running") {
    return <CircularProgress size={14} thickness={5} sx={{ color: "rgb(var(--color-link))", flexShrink: 0 }} />;
  }
  return (
    <Box sx={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
               border: "2px solid", borderColor: "divider", boxSizing: "border-box" }} />
  );
}

export default function TaskSteps({ steps, finished = false }) {
  const working = !steps?.length;

  return (
    <Box sx={{ alignSelf: "flex-start", width: "88%",
               bgcolor: finished ? "background.default" : "background.paper",
               border: "1px solid", borderColor: "divider", borderRadius: "14px 14px 14px 4px",
               p: 1.5, display: "flex", flexDirection: "column", gap: 1 }}>
      {working ? (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.1 }}>
          <CircularProgress size={14} thickness={5} sx={{ color: "rgb(var(--color-link))" }} />
          <Typography variant="caption" sx={{ fontWeight: 600, color: "text.primary" }}>
            Working out what to do…
          </Typography>
        </Box>
      ) : (
        <>
          <Typography variant="caption"
                      sx={{ fontWeight: 700, color: "text.secondary" }}>
            {finished ? "What I did" : "Performing your task"}
          </Typography>
          {steps.map((step) => (
            <Box key={step.index}
                 sx={{ display: "flex", alignItems: "center", gap: 1.1,
                       opacity: step.state === "pending" ? 0.45 : 1 }}>
              <Dot state={step.state} />
              <Typography variant="caption"
                          sx={{ color: step.state === "running" ? "text.primary" : "text.secondary",
                                fontWeight: step.state === "running" ? 600 : 400 }}>
                {step.label}
              </Typography>
            </Box>
          ))}
        </>
      )}
    </Box>
  );
}
