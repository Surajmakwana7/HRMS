import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getHolidaysList = apiBase.createInstance({
  endpoint: "/get-holidays",
  method: "get",
  reducer: "holidaysReducer",
  key: "id",
  reduxKey: "HolidaysData",
  action: "GET_HOLIDAYS_LIST",
  onSuccess: (data) => data.data,
});

export const AI_addHolidays = apiBase.createInstance({
    endpoint: "/holidays",
    method: "post",
    reducer: "holidaysReducer",
    reduxKey: "HolidaysData",
    action: "ADD_HOLIDAYS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => data.data
});

export const AI_updateHolidays = apiBase.createInstance({
    endpoint: "/holidays/{id}",
    method: "put",
    reducer: "holidaysReducer",
    reduxKey: "HolidaysData",
    action: "UPDATE_HOLIDAYS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => data.data
});

