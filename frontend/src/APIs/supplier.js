import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

export const AI_getSupplierList = apiBase.createListInstance({
  endpoint: "/supplier/",
  method: "get",
  reducer: "supplierReducer",
  key: "id",
  reduxKey: "SupplierData",
  listPath: "data.rows",
  action: "GET_SUPPLIER_LIST",
  onSuccess: (data) => data.supplier,
});

export const AI_deleteSupplier = apiBase.createInstance({
    endpoint: "/supplier",
    method: "delete",
    reducer: "supplierReducer",
    reduxKey: "deleteSupplierData",
    action: "DELETE_SUPPLIER",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getSupplierList.deleteAction(
            data.deleted_id
        )
    }
});

export const AI_addSupplier = apiBase.createInstance({
    endpoint: "/supplier",
    method: "post",
    reducer: "supplierReducer",
    reduxKey: "addSupplierData",
    action: "ADD_SUPPLIER",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getSupplierList.updateAction(
            data.supplier
        )
    }
});

export const AI_updateSupplier = apiBase.createInstance({
    endpoint: "/supplier/{id}",
    method: "put",
    reducer: "supplierReducer",
    reduxKey: "updateSupplierData",
    action: "UPDATE_SUPPLIER",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getSupplierList.updateAction(
            [
                data.supplier
            ]
        )
    }
});

