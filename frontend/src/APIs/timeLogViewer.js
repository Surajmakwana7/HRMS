// import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_TimeLogDetails = apiBase.createListInstance({
  endpoint: "/project-time-spent",
  method: "get",
  reducer: "timeLogReducer",
  key: "id",
  reduxKey: "timelogviewer",
  action: "GET_TIME_LOG_DETAILS",
  listPath: "data.rows",
  onSuccess: (data) => data
});

export const AI_EmployeeWiseLogs = apiBase.createListInstance({
  endpoint: "/employee-wise-logs",
  method: "get",
  reducer: "timeLogReducer",
  key: "id",
  reduxKey: "getEmployeeLogs",
  action: "GET_EMPLOYEE_WISE_LOGS",
  listPath: "data.rows",
  onSuccess: (data) => {
    return data;
  },
});

export const AI_ProjectWiseLogs = apiBase.createListInstance({
  endpoint: "/project-wise-logs",
  method: "get",
  reducer: "timeLogReducer",
  key: "id",
  reduxKey: "getProjectLogs",
  action: "GET_PROJECT_WISE_LOGS",
  listPath: "data.rows",
  onSuccess: (data) => {
    return data;
  },
});

export const AI_TaskWiseLogs = apiBase.createListInstance({
  endpoint: "/project-task-wise-logs",
  method: "get",
  reducer: "timeLogReducer",
  key: "id",
  reduxKey: "getTaskLogs",
  action: "GET_TASK_WISE_LOGS",
  listPath: "data.rows",
  onSuccess: (data) => {
    return data;
  },
});
