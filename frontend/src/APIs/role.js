import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";
import { paginationMiddleware } from "utils/PaginationMiddleWare";

// For get list of role list
export const AI_getRoleList = apiBase.createListInstance({
  endpoint: "/show-role/",
  method: "get",
  reducer: "roleReducer",
  key: "id",
  reduxKey: "roleData",
  action: "GET_ROLE_LIST",
  onSuccess: (data) => data.all_role,
  listPath: "data.rows",
});

// For add role
export const AI_addRole = apiBase.createInstance({
  endpoint: "/role",
  method: "post",
  reducer: "roleReducer",
  reduxKey: "addRoleData",
  action: "ADD_ROLE",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getRoleList.updateAction(data.add_role);
  },
});

// For update role
export const AI_updateRole = apiBase.createInstance({
  endpoint: "/role/{id}",
  method: "put",
  reducer: "roleReducer",
  reduxKey: "updateRoleData",
  action: "UPDATE_ROLE",
  middleware: notificationMiddleWare,
  listPath: "data.rows",
  onSuccess: (data) => {
    AI_getRoleList.updateAction([data.role]);
  },
});

// For delete role from list
export const AI_deleteRole = apiBase.createInstance({
  endpoint: "/role",
  method: "delete",
  reducer: "roleReducer",
  reduxKey: "deleteRoleData",
  action: "DELETE_ROLE",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getRoleList.deleteAction([parseInt(data.deleted_id)]);
  },
});

export const AI_getParentRoleList = apiBase.createListInstance({
  endpoint: "/parent-role/",
  method: "get",
  reducer: "roleReducer",
  key: "id",
  reduxKey: "parentRoleData",
  action: "GET_PARENT_ROLE_LIST",
  onSuccess: (data) => data.parent_role_list,
  middleware: paginationMiddleware,
});

export const AI_getSeniorRoleList = apiBase.createListInstance({
  endpoint: "/senior-role/",
  method: "post",
  reducer: "roleReducer",
  key: "id",
  reduxKey: "seniorRoleList",
  action: "GET_SENIOR_ROLE_LIST",
  onSuccess: (data) => data.senior_role,
});

export const AI_assignSenior = apiBase.createListInstance({
  endpoint: "/assign_senior/",
  method: "post",
  reducer: "roleReducer",
  key: "id",
  reduxKey: "assignSenior",
  action: "ASSIGN_SENIOR_",
  onSuccess: (data) => data,
  middleware: notificationMiddleWare,
});

export const AI_getAssignSenior = apiBase.createListInstance({
  endpoint: "/assign_senior/{id}",
  method: "get",
  reducer: "roleReducer",
  key: "id",
  reduxKey: "getAssignSenior",
  action: "GET_ASSIGN_SENIOR_",
  onSuccess: (data) => data,
});

export const AI_updateAssignSenior = apiBase.createListInstance({
  endpoint: "/assign_senior/",
  method: "put",
  reducer: "roleReducer",
  key: "id",
  reduxKey: "updateAssignSenior",
  action: "UPDATE_ASSIGN_SENIOR_",
  middleware: notificationMiddleWare,
  onSuccess: (data) => data,
});
