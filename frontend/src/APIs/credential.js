import { notificationMiddleWare } from "utils/NotificationMiddleWare";
import { apiBase } from "./index";

export const AI_getAllCredential = apiBase.createListInstance({
  endpoint: "/get-credential/",
  method: "get",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "getCredentialData",
  action: "GET_CREDENTIAL_DATA",
  onSuccess: (data) => data.credential,
  listPath: "data.rows",
});

export const AI_pinCredential = apiBase.createListInstance({
  endpoint: "/pin-credential/",
  method: "put",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "pinCredential",
  action: "SET_PINNED_CREDENTIALS",
  onSuccess: (data) => data.credential,
  listPath: "data.rows",
});

export const AI_pinCredentialShare = apiBase.createListInstance({
  endpoint: "/pin-credential-sharing/",
  method: "put",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "pinCredential",
  action: "SET_PINNED_CREDENTIALS",
  onSuccess: (data) => data.credential,
  listPath: "data.rows",
});


export const AI_createCredential = apiBase.createInstance({
  endpoint: "/create-credential/",
  method: "post",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "createCredentialData",
  action: "CREATE_CREDENTIAL_DATA",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getAllCredential.updateAction(data.credential);
  },
});

export const AI_updateCredential = apiBase.createInstance({
  endpoint: "/update-credential/{id}",
  method: "put",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "updateCredentialData",
  action: "UPDATE_CREDENTIAL_DATA",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getAllCredential.updateAction(data.credential);
  },
});

export const AI_deleteCredential = apiBase.createInstance({
  endpoint: "/delete-credential",
  method: "delete",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "deleteCredentialData",
  action: "DELETE_CREDENTIAL_DATA",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getAllCredential.deleteAction(data.credential);
  },
});

export const AI_shareCredential = apiBase.createInstance({
  endpoint: "/share-credential/",
  method: "post",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "shareCredentialData",
  action: "SHARE_CREDENTIAL_DATA",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getAllCredential.updateAction(data.credential);
  },
});

export const AI_removeCredentialAccess = apiBase.createInstance({
  endpoint: "/remove-credential-access/{id}",
  method: "post",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "removeCredentialAccess",
  action: "REMOVE_CREDENTIAL_ACCESS",
  middleware: notificationMiddleWare,
  onSuccess: (data) => {
    AI_getAllCredential.updateAction(data.credential);
  },
});

export const AI_sharedCredentialData = apiBase.createInstance({
  endpoint: "/shared-credential-list",
  method: "get",
  reducer: "credentialReducer",
  key: "id",
  reduxKey: "sharedCredentialData",
  action: "SHARED_CREDENTIAL_DATA",
  onSuccess: (data) => data.credential,
  listPath: "data.rows",
});
