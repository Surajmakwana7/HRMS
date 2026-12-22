import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getBrandList = apiBase.createListInstance({
  endpoint: "/brand/",
  method: "get",
  reducer: "brandReducer",
  key: "id",
  reduxKey: "BrandData",
  listPath: "data.rows",
  action: "GET_BRAND_LIST",
  onSuccess: (data) => data.brand,
});

export const AI_deleteBrand = apiBase.createInstance({
    endpoint: "/brand",
    method: "delete",
    reducer: "brandReducer",
    reduxKey: "deleteBrandData",
    action: "DELETE_BRAND",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getBrandList.deleteAction(
            data.deleted_id
        )
    }
});

export const AI_addBrand = apiBase.createInstance({
    endpoint: "/brand",
    method: "post",
    reducer: "brandReducer",
    reduxKey: "addBrandData",
    action: "ADD_BRAND",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getBrandList.updateAction(
            data.brand
        )
    }
});

export const AI_updateBrand = apiBase.createInstance({
    endpoint: "/brand/{id}",
    method: "put",
    reducer: "brandReducer",
    reduxKey: "updateBrandData",
    action: "UPDATE_BRAND",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getBrandList.updateAction(
            [
                data.brand
            ]
        )
    }
});

