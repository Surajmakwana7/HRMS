import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getAssetsList = apiBase.createListInstance({
    endpoint: "/assets/",
    method: "get",
    reducer: "assetsReducer",
    key: "id",
    reduxKey: "AssetsData",
    listPath:"data.rows",
    action: "GET_ASSETS_LIST",
    onSuccess: (data) => data.assets
});

export const AI_deleteAssets = apiBase.createInstance({
    endpoint: "/assets",
    method: "delete",
    reducer: "assetsReducer",
    reduxKey: "deleteAssetsData",
    action: "DELETE_ASSETS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getAssetsList.deleteAction(
            data.deleted_id
        )
    }
});

export const AI_addAssets = apiBase.createInstance({
    endpoint: "/assets",
    method: "post",
    reducer: "assetsReducer",
    reduxKey: "addAssetsData",
    action: "ADD_ASSETS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getAssetsList.updateAction(
            data.assets
        )
    }
});

export const AI_updateAssets = apiBase.createInstance({
    endpoint: "/assets/{id}",
    method: "put",
    reducer: "assetsReducer",
    reduxKey: "updateAssetsData",
    action: "UPDATE_ASSETS",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getAssetsList.updateAction(
            [
                data.assets
            ]
        )
    }
});

