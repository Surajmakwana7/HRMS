import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getLeaveBalanceList = apiBase.createListInstance({
  endpoint: "/leave-balance",
  method: "get",
  reducer: "leaveBalanceReducer",
  key: "id",
  reduxKey: "LeaveBalanceData",
  listPath: "data.rows",
  action: "GET_LEAVE_BALANCE_LIST",
  onSuccess: (data) => data.leaveBalance,
});

export const AI_updateLeaveBalance = apiBase.createInstance({
  endpoint: "/leave-balance",
  method: "put",
  reducer: "leaveBalanceReducer",
  reduxKey: "updateLeaveBalanceData",
  action: "UPDATE_LEAVE_BALANCE",
  middleware: notificationMiddleWare,
  listPath: "data.rows",
  onSuccess: (data) => {
    AI_getLeaveBalanceList.updateAction(data.leaveBalance);
  },
});

export const AI_getLeaveBalanceSheet = apiBase.createListInstance({
  endpoint: "/leave-balance-sheet",
  method: "get",
  reducer: "leaveBalanceReducer",
  key: "id",
  reduxKey: "LeaveBalanceSheetData",
  listPath: "data.rows",
  action: "GET_LEAVE_BALANCE_SHEET",
  onSuccess: (data) => data.leaveBalance,
});

export const AI_recomputeLeaveBalance = apiBase.createInstance({
  endpoint: "/leave-balance-recompute",
  method: "put",
  reducer: "leaveBalanceReducer",
  reduxKey: "recomputeLeaveBalanceData",
  action: "RECOMPUTE_LEAVE_BALANCE",
  middleware: notificationMiddleWare,
});

export const AI_LeaveBalanceEmployee = apiBase.createListInstance({
  endpoint: "/excel-leave-employee/{id}",
  method: "get",
  reducer: "leaveBalanceReducer",
  // key: "id",
  reduxKey: "LeaveBalanceEmployeeData",
  // listPath: "data.rows",
  action: "GET_LEAVE_BALANCE_EMPLOYEE",
  onSuccess: (data) => data,
});
