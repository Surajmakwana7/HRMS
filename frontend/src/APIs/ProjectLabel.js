import { apiBase } from "APIs/index";
import { notificationMiddleWare } from "utils/NotificationMiddleWare";

export const AI_getLabels = apiBase.createListInstance({
  endpoint: "/label",
  method: "get",
  reducer: "labelReducer",
  key: "id",
  reduxKey: "labelData",
  action: "GET_LABEL_LIST",
  onSuccess: (data) => data,
});

export const AI_addLabel = apiBase.createInstance({
  endpoint: "/label",
  method: "post",
  reducer: "labelReducer",
  reduxKey: "addLabelData",
  action: "ADD_LABEL",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_updateLabel = apiBase.createInstance({
  endpoint: "/label/{id}",
  method: "put",
  reducer: "labelReducer",
  reduxKey: "updateLabelData",
  action: "UPDATE_LABEL",
  // middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

export const AI_deleteLabel = apiBase.createInstance({
  endpoint: "/label/{id}",
  method: "delete",
  reducer: "labelReducer",
  reduxKey: "updateLabelData",
  action: "DELETE_LABEL",
  middleware: notificationMiddleWare,
  // onSuccess: (data) => {
  //   AI_getBoards.updateAction(data.board);
  // },
});

