import { useEffect } from "react";
import { useInstance } from "easy-redux-http-call";
import { AI_findParty, AI_getItem } from "APIs/partyOrder";

/** Keeps the open party in the store up to date for the dashboard poll and the header icon. */
export default function useOpenParty() {
  const getParty = useInstance(AI_getItem);

  useEffect(() => {
    AI_getItem.call();
  }, []);

  // Show a party started or closed by an admin without a page reload.
  // The /party screen loads its own data, and a refresh there would close its form.
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && window.location.pathname !== "/party") {
        AI_getItem.refetchAction();
      }
    };
    const timer = setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  // A new party needs a fresh "what did I choose".
  const openPartyId = getParty?.data?.data?.[0]?.party_id;
  useEffect(() => {
    if (openPartyId) AI_findParty.call();
  }, [openPartyId]);
}
