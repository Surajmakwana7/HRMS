import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// For get list of document
export const AI_getDocumentList = apiBase.createListInstance({
    endpoint: "/document/{id}",
    method: "get",
    reducer: "documentReducer",
    key: "id",
    reduxKey: "DocumentData",
    action: "GET_DOCUMENT_LIST",
    // onSuccess: (data) => data.document
});

// For delete document from list
export const AI_deleteDocument = apiBase.createInstance({
    endpoint: "/document",
    method: "delete",
    reducer: "documentReducer",
    reduxKey: "deleteDocumentData",
    action: "DELETE_DOCUMENT",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getDocumentList.deleteAction(
            data.deleted_id
        )
    }
});

// For add document
export const AI_addDocument = apiBase.createInstance({
    endpoint: "/document",
    method: "post",
    reducer: "documentReducer",
    reduxKey: "addDocumentData",
    action: "ADD_DOCUMENT",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getDocumentList.updateAction(
            data.document
        )
    }
});

// For update document
export const AI_updateDocument = apiBase.createInstance({
    endpoint: "/document/{id}",
    method: "put",
    reducer: "documentReducer",
    reduxKey: "updateDocumentData",
    action: "UPDATE_DOCUMENT",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getDocumentList.updateAction(
            [
                data.document
            ]
        )
    }
});

