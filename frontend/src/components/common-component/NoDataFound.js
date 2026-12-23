import React from "react";
import InboxOutlinedIcon from "@mui/icons-material/InboxOutlined";

export default function NoDataFound() {
  return (
    <div className="flex flex-col items-center py-12 text-center text-muted">
      <InboxOutlinedIcon fontSize="large" />
      <p className="m-0 mt-2 text-sm">No records found</p>
    </div>
  );
}
