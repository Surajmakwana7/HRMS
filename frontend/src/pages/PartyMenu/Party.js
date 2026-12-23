import { useEffect, useState } from "react";
import CelebrationIcon from "@mui/icons-material/Celebration";
import { useAIEventHandler, useInstance } from "easy-redux-http-call";
import { AI_addPartyOrder, AI_closeResponce, AI_getItem, AI_showEmployee } from "APIs/partyOrder";
import { AI_getUserData } from "APIs/user";
import CommonButton from "components/common-component/Button";
import ConfirmLayout, { ConfirmIcon } from "components/common-component/ConfirmLayout";
import PartyPoll from "pages/dashboard/PartyPoll";
import { useStorePageName } from "utils/CustomHook";
import PartyMenu from "./PartyMenu";
import PartyOrderAddAndUpdate from "./PartyOrderAddAndUpdate";

/** For everyone but admins: vote, start a poll when none is open, and close your own. */
const EmployeeParty = () => {
  useStorePageName({ data: "Party" });
  const party = useInstance(AI_getItem);
  const closing = useInstance(AI_closeResponce);
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // "No open party" arrives as an error with no data, and every refresh clears it for a moment.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (party?.event === "success" || party?.event === "error") setLoaded(true);
  }, [party?.event]);

  useEffect(() => {
    AI_showEmployee.call();
  }, []);

  useAIEventHandler(AI_addPartyOrder, {
    onSuccess: () => {
      setCreating(false);
      AI_getItem.call();
    },
  });
  useAIEventHandler(AI_closeResponce, {
    onSuccess: () => {
      setConfirming(false);
      AI_getItem.call();
    },
  });

  if (party?.data?.status === true) {
    return (
      <>
        <PartyPoll />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <CommonButton disabled>Create party poll</CommonButton>
          {party.data.can_close && (
            <CommonButton variant="outlined" onClick={() => setConfirming(true)}>Close poll</CommonButton>
          )}
        </div>
        <p className="m-0 mt-2 text-sm text-muted">
          {party.data.can_close
            ? "Only one poll can be open. Close this one to start another."
            : "Only one poll can be open. You can start another when this one is closed by an admin or the person who started it."}
        </p>
        <ConfirmLayout
          open={confirming}
          onCancel={() => setConfirming(false)}
          onConfirm={() => AI_closeResponce.call({ params: { id: party.data.data[0].party_id } })}
          icon={<ConfirmIcon icon={CelebrationIcon} />}
          title="Close this poll?"
          text="Nobody can vote after you close it."
          confirmLabel="Close poll"
          loading={closing?.loading}
        />
      </>
    );
  }
  if (!loaded) return null;
  return (
    <section className="flex flex-col items-center card-soft px-6 py-20 text-center text-text">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-primary-soft text-link">
        <CelebrationIcon fontSize="large" />
      </span>
      <h1 className="m-0 mt-5 text-2xl font-bold">No party right now</h1>
      <p className="m-0 mb-6 mt-2 max-w-md text-muted">Start a poll and everyone can vote on it.</p>
      <CommonButton onClick={() => setCreating(true)}>Create party poll</CommonButton>
      <PartyOrderAddAndUpdate openStatus={creating} handleCloseAction={() => setCreating(false)} />
    </section>
  );
};

export default function Party() {
  const user = useInstance(AI_getUserData)?.data?.user;
  if (!user) return null;
  return user.is_admin_role ? <PartyMenu /> : <EmployeeParty />;
}
