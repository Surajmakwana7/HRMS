import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// For get address list
export const AI_getAddressList = apiBase.createListInstance({
    endpoint: "/address/{id}/",
    method: "get",
    reducer: "addressReducer",
    key: "id",
    reduxKey: "AddressData",
    action: "GET_ADDRESS_LIST",
    listPath:"data.rows",
    onSuccess: (data) => data.address
});


// For delete address from list
export const AI_deleteAddress = apiBase.createInstance({
    endpoint: "/address",
    method: "delete",
    reducer: "addressReducer",
    reduxKey: "deleteAddressData",
    action: "DELETE_ADDRESS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getAddressList.deleteAction(
            data?.deleted_id
        )
    }
});

// For add address
export const AI_addAddress = apiBase.createInstance({
    endpoint: "/address",
    method: "post",
    reducer: "addressReducer",
    reduxKey: "addAddressData",
    action: "ADD_ADDRESS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getAddressList.updateAction(
            data.address
        )
    }
});
 
// For update address
export const AI_updateAddress = apiBase.createInstance({
    endpoint: "/address/{id}",
    method: "put",
    reducer: "addressReducer",
    reduxKey: "updateAddressData",
    action: "UPDATE_ADDRESS",
    middleware : notificationMiddleWare,
    listPath:"data.rows",
    onSuccess: (data) => {
        AI_getAddressList.updateAction(
            [
                data.address
            ]
        )
    }
});

