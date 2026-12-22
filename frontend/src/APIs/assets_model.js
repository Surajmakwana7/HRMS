import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getModelsList = apiBase.createListInstance({
    endpoint: "/model/",
    method: "get",
    reducer: "assetModelsReducer",
    key: "id",
    reduxKey: "ModelsData",
    listPath:"data.rows",
    action: "GET_MODELS_LIST",
    onSuccess: (data) => data.model
});

export const AI_deleteModels = apiBase.createInstance({
    endpoint: "/model",
    method: "delete",
    reducer: "assetModelsReducer",
    reduxKey: "deleteModelsData",
    action: "DELETE_MODELS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getModelsList.deleteAction(
            data.deleted_id
        )
    }
});

export const AI_addModel = apiBase.createInstance({
    endpoint: "/model",
    method: "post",
    reducer: "assetModelsReducer",
    reduxKey: "addModelsData",
    action: "ADD_MODELS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getModelsList.updateAction(
            data.model
        )
    }
});

export const AI_updateModel = apiBase.createInstance({
    endpoint: "/model/{id}",
    method: "put",
    reducer: "assetModelsReducer",
    reduxKey: "updateModelsData",
    action: "UPDATE_MODELS",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getModelsList.updateAction(
            [
                data.model
            ]
        )
    }
});

