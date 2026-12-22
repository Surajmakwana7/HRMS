import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// For get list of work details
export const AI_getWorkList = apiBase.createListInstance({
    endpoint: "/work/{id}/",
    method: "get",
    reducer: "workReducer",
    key: "id",
    reduxKey: "WorkData",
    action: "GET_WORK_LIST",
    listPath:"data.rows",
    onSuccess: (data) => data.work_detail
});

// For delete work from list
export const AI_deleteWork = apiBase.createInstance({
    endpoint: "/work",
    method: "delete",
    reducer: "workReducer",
    reduxKey: "deleteWorkData",
    action: "DELETE_WORK",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getWorkList.deleteAction(
            data.deleted_id
        )
    }
});

// For add work details
export const AI_addWork = apiBase.createInstance({
    endpoint: "/work",
    method: "post",
    reducer: "workReducer",
    reduxKey: "addWorkData",
    action: "ADD_WORK",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getWorkList.updateAction(
            data.work_detail
        )
    }
});

// For update work details
export const AI_updateWork = apiBase.createInstance({
    endpoint: "/work/{id}",
    method: "put",
    reducer: "workReducer",
    reduxKey: "updateWorkData",
    action: "UPDATE_WORK",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getWorkList.updateAction(
            [
                data.work_detail
            ]
        )
    }
});

