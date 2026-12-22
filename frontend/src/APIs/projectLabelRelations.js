import { apiBase } from "APIs/index";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";

export const AI_getLabelRelations = apiBase.createListInstance({
  endpoint: "/task-label-relations",
  method: "get",
  reducer: "labelReducer",
  key: "id",
  reduxKey: "getLabelRelationData",
  action: "GET_LABEL_RELATION_LIST",
  onSuccess: (data) => data,
});

export const AI_addLabelRelations = apiBase.createInstance({
  endpoint: "/task-label-relations",
  method: "post",
  reducer: "labelReducer",
  reduxKey: "addLabelRelationData",
  action: "ADD_LABEL_RELATION",
});

export const AI_deleteLabelRelations = apiBase.createInstance({
  endpoint: "/task-label-relations/{id}",
  method: "delete",
  reducer: "labelReducer",
  reduxKey: "deleteLabelRelationData",
  action: "DELETE_LABEL_RELATION",
//   middleware: notificationMiddleWare,
});

