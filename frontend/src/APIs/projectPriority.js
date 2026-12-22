import { apiBase } from "APIs/index";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";

export const AI_getPriority = apiBase.createListInstance({
  endpoint: "/priority",
  method: "get",
  reducer: "priorityReducer",
  key: "id",
  reduxKey: "priorityData",
  listPath: "data.priority_list",
  action: "GET_PRIORITY_LIST",
  onSuccess: (data) => data,
});
