import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// For get list of nominee
export const AI_getNomineeList = apiBase.createListInstance({
    endpoint: "/nominee/{id}/",
    method: "get",
    reducer: "nomineeReducer",
    key: "id",
    reduxKey: "NomineeData",
    action: "GET_NOMINEE_LIST",
    listPath:"data.rows",
    onSuccess: (data) => data.nominee
});

// For delete nominee from list
export const AI_deleteNominee = apiBase.createInstance({
    endpoint: "/nominee",
    method: "delete",
    reducer: "nomineeReducer",
    reduxKey: "deleteNomineeData",
    action: "DELETE_NOMINEE",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getNomineeList.deleteAction(
            data.deleted_id
        )
    }
});

// For add nominee
export const AI_addNominee = apiBase.createInstance({
    endpoint: "/nominee",
    method: "post",
    reducer: "nomineeReducer",
    reduxKey: "addNomineeData",
    action: "ADD_NOMINEE",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getNomineeList.updateAction(
            data.nominee
        )
    }
});
 
// For update nominee
export const AI_updateNominee = apiBase.createInstance({
    endpoint: "/nominee/{id}",
    method: "put",
    reducer: "nomineeReducer",
    reduxKey: "updateNomineeData",
    action: "UPDATE_NOMINEE",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getNomineeList.updateAction(
            [
                data.nominee
            ]
        )
    }
});

