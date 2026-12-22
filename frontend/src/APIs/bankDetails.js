import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "APIs/index";

// For get list of bankdetails
export const AI_getBankDetailsList = apiBase.createListInstance({
    endpoint: "/bankdetails/{id}",
    method: "get",
    reducer: "bankDetailsReducer",
    key: "id",
    reduxKey: "bankdetailsData",
    action: "GET_BANKDETAILS_LIST",
    onSuccess: (data) => data.bank_details
});

// For add bankdetails
export const AI_addBankDetails = apiBase.createInstance({
    endpoint: "/bankdetails",
    method: "post",
    reducer: "bankDetailsReducer",
    reduxKey: "addBankdetailsData",
    action: "ADD_BANKDETAILS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getBankDetailsList.updateAction(
            data.bank_details
        )
    }
});

// For update bankdetails
export const AI_updateBankDetails = apiBase.createInstance({
    endpoint: "/bankdetails/{id}",
    method: "put",
    reducer: "bankDetailsReducer",
    reduxKey: "updateBankdetailsData",
    action: "UPDATE_BANKDETAILS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getBankDetailsList.updateAction(
            [
                data.bank_details
            ]
        )
    }
});

// For delete bankdetails from list
export const AI_deleteBankDetails = apiBase.createInstance({
    endpoint: "/bankdetails",
    method: "delete",
    reducer: "bankDetailsReducer",
    reduxKey: "deleteBankdetailsData",
    action: "DELETE_BANKDETAILS",
    middleware : notificationMiddleWare,
    onSuccess: (data) => {
        AI_getBankDetailsList.deleteAction(
            data.deleted_id
        )
    }
});


