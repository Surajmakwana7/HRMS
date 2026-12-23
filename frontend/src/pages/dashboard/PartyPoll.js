import LunchDiningIcon from "@mui/icons-material/LunchDining";
import CheckIcon from "@mui/icons-material/Check";
import { useInstance } from "easy-redux-http-call";
import { useAIEventHandler } from "easy-redux-http-call/dist/index";
import { AI_findParty, AI_getItem, AI_partyResponse } from "APIs/partyOrder";
import { AI_getUserData } from "APIs/user";

/** The open party as a poll: tap an option to vote or change the vote. Hidden when no party is open. */
export default function PartyPoll() {
  const party = useInstance(AI_getItem)?.data;
  const mine = useInstance(AI_findParty)?.data?.item_id;
  const vote = useInstance(AI_partyResponse);
  const employeeId = useInstance(AI_getUserData)?.data?.user?.employee?.id;

  useAIEventHandler(AI_partyResponse, {
    onSuccess: () => {
      AI_findParty.call();
      AI_getItem.refetchAction();
    },
  });

  // The last entry has no id; it only lists who has not voted yet.
  const options = (party?.data ?? []).filter((item) => item.id);
  if (party?.status !== true || !options.length) return null;

  const total = options.reduce((sum, item) => sum + item.count, 0);
  const voted = options.some((item) => item.id === mine);

  const choose = (item) => {
    if (item.id === mine || vote?.loading) return;
    AI_partyResponse.call({
      params: { item_id: item.id, user_id: employeeId, party_id: item.party_id },
    });
  };

  return (
    <section className="mt-6 max-w-xl p-5 card-soft text-text" aria-labelledby="party-poll-title">
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-soft text-link">
          <LunchDiningIcon />
        </span>
        <div className="min-w-0">
          <h2 id="party-poll-title" className="m-0 break-words text-lg font-bold leading-6">{party.title || "Party"}</h2>
          <p className="m-0 text-sm text-muted">
            {voted ? "You voted. Tap another option to change it." : "Tap an option to vote."}
          </p>
        </div>
      </header>

      <div role="radiogroup" aria-labelledby="party-poll-title" className="mt-4 space-y-2">
        {options.map((item) => {
          const chosen = item.id === mine;
          const share = total ? Math.round((item.count / total) * 100) : 0;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={chosen}
              disabled={vote?.loading}
              onClick={() => choose(item)}
              className={`m-0 block w-full cursor-pointer rounded-xl border border-solid px-4 py-3 text-left font-[inherit] text-base text-text disabled:cursor-wait ${
                chosen ? "border-link bg-primary-soft" : "border-border bg-transparent hover:border-link"
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-solid ${
                    chosen ? "border-link text-link" : "border-border"
                  }`}
                >
                  {chosen && <CheckIcon sx={{ fontSize: 14 }} />}
                </span>
                <span className="min-w-0 flex-1 break-words font-semibold">{item.item_name}</span>
                <span className="shrink-0 text-sm text-muted">
                  {item.count} {item.count === 1 ? "vote" : "votes"} · {share}%
                </span>
              </span>
              <span className="mt-2 block h-2 overflow-hidden rounded-full bg-track">
                <span className="block h-full rounded-full bg-brand grow-bar transition-all duration-700" style={{ width: `${share}%` }} />
              </span>
            </button>
          );
        })}
      </div>
      <p className="m-0 mt-3 text-sm text-muted">{total} {total === 1 ? "vote" : "votes"} in total</p>
    </section>
  );
}
