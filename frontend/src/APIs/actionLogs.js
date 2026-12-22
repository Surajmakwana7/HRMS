import { apiBase } from "APIs/index";

// For get logs
export const AI_getActionLogs = apiBase.createListInstance({
  endpoint: "/user-logs/",
  method: "get",
  reducer: "showActionLogsReducer",
  key: "id",
  reduxKey: "ActionLogsData",
  action: "GET_LOGS_LIST",
  onSuccess: (data) => data,
});

export const AI_deleteActionLogs = apiBase.createListInstance({
  endpoint: "/user-logs/",
  method: "delete",
  reducer: "showActionLogsReducer",
  key: "id",
  reduxKey: "deleteActionLogsData",
  action: "GET_LOGS_LIST",
  onSuccess: (data) => data,
});