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

const ORANGE = "#E27534";
const GREEN = "#2E7D4F";
const AMBER = "#D08A1E";

function Dot({ state }) {
  if (state === "done") {
    return (
      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: GREEN,
                 display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <CheckIcon sx={{ fontSize: 11, color: "#fff" }} />
      </Box>
    );
  }
  if (state === "failed") {
    return (
      <Box sx={{ width: 16, height: 16, borderRadius: "50%", bgcolor: AMBER,
                 display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <PriorityHighIcon sx={{ fontSize: 11, color: "#fff" }} />
      </Box>
    );
  }
  if (state === "running") {
    return <CircularProgress size={14} thickness={5} sx={{ color: ORANGE, flexShrink: 0 }} />;
  }
  return (
    <Box sx={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0,
               border: "2px solid #D8CEC5", boxSizing: "border-box" }} />
  );
}

export default function TaskSteps({ steps, finished = false }) {
  const working = !steps?.length;

  return (
    <Box sx={{ alignSelf: "flex-start", width: "88%",
               bgcolor: finished ? "#FAF7F4" : "#fff",
               border: "1px solid #E8E0D9", borderRadius: "14px 14px 14px 4px",
               p: 1.5, display: "flex", flexDirection: "column", gap: 1 }}>
      {working ? (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.1 }}>
          <CircularProgress size={14} thickness={5} sx={{ color: ORANGE }} />
          <Typography variant="caption" sx={{ fontWeight: 600, color: "#1F1B18" }}>
            Working out what to do…
          </Typography>
        </Box>
      ) : (
        <>
          <Typography variant="caption"
                      sx={{ fontWeight: 700, letterSpacing: ".06em", color: "#8A7E76",
                            textTransform: "uppercase", fontSize: 10 }}>
            {finished ? "What I did" : "Performing your task"}
          </Typography>
          {steps.map((step) => (
            <Box key={step.index}
                 sx={{ display: "flex", alignItems: "center", gap: 1.1,
                       opacity: step.state === "pending" ? 0.45 : 1 }}>
              <Dot state={step.state} />
              <Typography variant="caption"
                          sx={{ color: step.state === "running" ? "#1F1B18" : "#5C5450",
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
