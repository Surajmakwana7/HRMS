import React from "react";
import { SvgIcon } from "@mui/material";

function PrimaryIcon({ width, height, icon, cursor, color }) {
  return (
    <SvgIcon style={{ width, height, cursor }} color={color}>
      {icon}
    </SvgIcon>
  );
}

export default PrimaryIcon;
