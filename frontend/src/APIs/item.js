import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getItemList = apiBase.createListInstance({
  endpoint: "/item/",
  method: "get",
  reducer: "itemReducer",
  key: "id",
  reduxKey: "ItemData",
  listPath: "data.rows",
  action: "GET_ITEM_LIST",
  onSuccess: (data) => data.item,
});

export const AI_deleteItem = apiBase.createInstance({
    endpoint: "/item",
    method: "delete",
    reducer: "itemReducer",
    reduxKey: "deleteItemData",
    action: "DELETE_ITEM",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getItemList.deleteAction(
            data.deleted_id
        )
    }
});

export const AI_addItem = apiBase.createInstance({
    endpoint: "/item",
    method: "post",
    reducer: "itemReducer",
    reduxKey: "addItemData",
    action: "ADD_ITEM",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getItemList.updateAction(
            data.item
        )
    }
});

export const AI_updateItem = apiBase.createInstance({
    endpoint: "/item/{id}",
    method: "put",
    reducer: "itemReducer",
    reduxKey: "updateItemData",
    action: "UPDATE_ITEM",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getItemList.updateAction(
            [
                data.item
            ]
        )
    }
});

