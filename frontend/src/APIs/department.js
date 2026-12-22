import { apiBase } from "APIs/index";
import { store } from "store";
import { SEND_NOTIFICATION } from "reducers/NotificationReducer";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { paginationMiddleware } from "utils/PaginationMiddleWare";

// For get department list
export const AI_getDepartmentList = apiBase.createListInstance({
    endpoint: "/show-department/",
    method: "get",
    reducer: "departmentReducer",
    key: "id",
    reduxKey: "DepartmentData",
    action: "GET_DEPARTMENT_LIST",
    listPath:"data.rows",
    onSuccess: (data) => data.department_list,
});

export const AI_getDepartmentListDropDown = apiBase.createListInstance({
    endpoint: "/show-department/",
    method: "get",
    reducer: "departmentReducer",
    key: "id",
    reduxKey: "DepartmentData",
    action: "GET_DEPARTMENT_LIST_DROP_DOWN",
    listPath:"data.rows",
    onSuccess: (data) => data.department_list,
    middleware : paginationMiddleware
});

// For add department
export const AI_addDepartment = apiBase.createInstance({
    endpoint: "/department",
    method: "post",
    reducer: "departmentReducer",
    reduxKey: "addDepartmentData",
    action: "ADD_DEPARTMENT",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getDepartmentList.updateAction(
            data.department
        )
    }
});


// For update demaprtment 
export const AI_updateDepartment = apiBase.createInstance({
    endpoint: "/department/{id}",
    method: "put",
    reducer: "departmentReducer",
    reduxKey: "updateDepartmentData",
    action: "UPDATE_DEPARTMENT",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getDepartmentList.updateAction(  
            [
                data.department
            ]
        )
    }
});

// For delete department from list
export const AI_deleteDepartment = apiBase.createInstance({
    endpoint: "/department",
    method: "delete",
    reducer: "departmentReducer",
    reduxKey: "deleteDepartmentData",
    action: "DELETE_DEPARTMENT",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getDepartmentList.deleteAction(
            data.deleted_id
        )
    }
});
