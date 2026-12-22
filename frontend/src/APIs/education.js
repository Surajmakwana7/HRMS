import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// For get list of eduction details
export const AI_getEducationList = apiBase.createListInstance({
    endpoint: "/eduction/{id}/",
    method: "get",
    reducer: "educationReducer",
    key: "id",
    reduxKey: "EducationData",
    action: "GET_EDUCATION_LIST",
    listPath:"data.rows",
    onSuccess: (data) => data.eduction
});

// For delete education details from list
export const AI_deleteEducation = apiBase.createInstance({
    endpoint: "/eduction/{id}",
    method: "delete",
    reducer: "educationReducer",
    reduxKey: "deleteEducationData",
    action: "DELETE_EDUCATION",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getEducationList.deleteAction(
            data.deleted_id
        )
    }
});

// For add education details
export const AI_addEducation = apiBase.createInstance({
    endpoint: "/eduction",
    method: "post",
    reducer: "educationReducer",
    reduxKey: "addEducationData",
    action: "ADD_EDUCATION",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getEducationList.updateAction(
            data.eduction
        )
    }
});

// For update education details
export const AI_updateEducation = apiBase.createInstance({
    endpoint: "/eduction/{id}",
    method: "put",
    reducer: "educationReducer",
    reduxKey: "updateEducationData",
    action: "UPDATE_EDUCATION",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getEducationList.updateAction(
            [
                data.eduction
            ]
        )
    }
});

