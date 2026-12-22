import { apiBase } from "APIs/index";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";

export const AI_get_taskActions = apiBase.createListInstance({
    endpoint: "/task-actions",
    method: "get",
    reducer: "commonReducer",
    key: "id",
    // middleware : notificationMiddleWare,
    reduxKey: "getTaskActions",
    action: "GET_ALL_TASK_ACTIONS",
    onSuccess : (data) => data
});
export const AI_get_projectTimeLogs = apiBase.createListInstance({
    endpoint: "/project-time-logs",
    method: "get",
    reducer: "commonReducer",
    key: "id",
    // middleware : notificationMiddleWare,
    reduxKey: "getAllProjectActions",
    action: "GET_ALL_PROJECT_ACTIONS",
    onSuccess : (data) => data
});
