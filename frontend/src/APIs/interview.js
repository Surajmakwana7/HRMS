import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "./index";

// router.delete("/delete-interview/:id", controller.delete_interview);

export const AI_interviewList = apiBase.createListInstance({
  endpoint: "/interview",
  method: "get",
  reducer: "interviewReducer",
  key: "id",
  reduxKey: "interViewList",
  action: "GET_INTERVIEW",
  listPath: "data.rows",
  onSuccess: (data) => data.interview,
});

export const AI_pastinterviewList = apiBase.createListInstance({
  endpoint: "/past-interview",
  method: "get",
  reducer: "interviewReducer",
  key: "id",
  reduxKey: "interViewList",
  action: "GET_INTERVIEW",
  listPath: "data.rows",
  onSuccess: (data) => data.interview,
});

export const AI_createInterView = apiBase.createListInstance({
  endpoint: "/create-interview",
  method: "post",
  reducer: "interviewReducer",
  key: "id",
  reduxKey: "addInterView",
  action: "CREATE_INTERVIEW",
  listPath: "data.rows",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_interviewList.updateAction([data.interview]);
  },
});

export const AI_updateInterView = apiBase.createListInstance({
  endpoint: "/update-interview/{id}",
  method: "put",
  reducer: "interviewReducer",
  key: "id",
  reduxKey: "updateInterView",
  action: "UPDATE_INTERVIEW",
  listPath: "data.rows",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_interviewList.updateAction([data.interview]);
  },
});

export const AI_feedBackFromEmployee = apiBase.createListInstance({
  endpoint: "/feedback-from-employee/{id}",
  method: "put",
  reducer: "interviewReducer",
  key: "id",
  reduxKey: "feedBackFromEmployee",
  action: "FEEDBACK_FROM_EMPLOYEE",
  listPath: "data.rows",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_interviewList.updateAction([data.interview]);
  },
});

export const AI_deleteInterview = apiBase.createInstance({
  endpoint: "/delete-interview",
  method: "delete",
  reducer: "employeeReducer",
  reduxKey: "deleteEmployeeData",
  action: "DELETE_INTERVIEW",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_interviewList.deleteAction(data.deleted_id);
  },
});

export const AI_sendInterviewEmail = apiBase.createListInstance({
  endpoint: "/send-interview-email/{id}",
  method: "post",
  reducer: "interviewReducer",
  key: "id",
  reduxKey: "sendInterviewEmail",
  action: "SEND_INTERVIEW_EMAIL",
  listPath: "data.rows",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_interviewList.updateAction([data.interview]);
  },
});
