import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// List records for a given month/year
export const AI_getExcelLeaveList = apiBase.createListInstance({
  endpoint: "/excel-leave",
  method: "get",
  reducer: "excelLeaveBalanceReducer",
  key: "id",
  reduxKey: "ExcelLeaveData",
  listPath: "data",
  action: "GET_EXCEL_LEAVE_LIST",
  onSuccess: (data) => data,
});

// Inline update a single record
export const AI_updateExcelLeave = apiBase.createInstance({
  endpoint: "/excel-leave/{id}",
  method: "put",
  reducer: "excelLeaveBalanceReducer",
  reduxKey: "updateExcelLeaveData",
  action: "UPDATE_EXCEL_LEAVE",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getExcelLeaveList.updateAction(data.data);
  },
});

// Upload history
export const AI_getExcelLeaveUploads = apiBase.createListInstance({
  endpoint: "/excel-leave/uploads",
  method: "get",
  reducer: "excelLeaveBalanceReducer",
  key: "id",
  reduxKey: "ExcelLeaveUploadsData",
  listPath: "data",
  action: "GET_EXCEL_LEAVE_UPLOADS",
  onSuccess: (data) => data,
});

// Discrepancies list
export const AI_getExcelLeaveDiscrepancies = apiBase.createListInstance({
  endpoint: "/excel-leave/discrepancies",
  method: "get",
  reducer: "excelLeaveBalanceReducer",
  key: "id",
  reduxKey: "ExcelLeaveDiscrepanciesData",
  listPath: "data",
  action: "GET_EXCEL_LEAVE_DISCREPANCIES",
  onSuccess: (data) => data,
});

// Resolve a discrepancy
export const AI_resolveDiscrepancy = apiBase.createInstance({
  endpoint: "/excel-leave/discrepancies/{id}/resolve",
  method: "put",
  reducer: "excelLeaveBalanceReducer",
  reduxKey: "resolveDiscrepancyData",
  action: "RESOLVE_DISCREPANCY",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getExcelLeaveDiscrepancies.updateAction(data);
  },
});
