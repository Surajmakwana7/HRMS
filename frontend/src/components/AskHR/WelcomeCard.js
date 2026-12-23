// What an empty chat shows: one picture card, then a card per common task.
import React from "react";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import FlightTakeoffOutlinedIcon from "@mui/icons-material/FlightTakeoffOutlined";
import HomeWorkOutlinedIcon from "@mui/icons-material/HomeWorkOutlined";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import eva from "assets/images/eva.webp";

const STARTERS = [
  { text: "What's my leave balance?", Icon: EventAvailableOutlinedIcon },
  { text: "Apply leave for 28–29 Dec", Icon: FlightTakeoffOutlinedIcon },
  { text: "What's the WFH policy?", Icon: HomeWorkOutlinedIcon },
  { text: "Punch me in", Icon: AccessTimeIcon },
];

export default function WelcomeCard({ onAsk }) {
  return (
    <>
      <section className="overflow-hidden card-soft text-text">
        <div className="bg-primary-soft px-6 pt-4">
          <img src={eva} alt="" width="720" height="720" className="mx-auto block h-auto w-56 max-w-full" />
        </div>
        <div className="p-5 text-center">
          <h2 className="m-0 text-xl font-bold leading-7">Hello, I&apos;m EVA</h2>
          <p className="m-0 mt-1.5 text-sm leading-5 text-muted">
            Ask about your leave, attendance or company policy. I can also apply for
            leave or punch you in. Anything personal I&apos;ll pass to a person.
          </p>
        </div>
      </section>
      <div className="grid grid-cols-2 gap-3">
        {STARTERS.map(({ text, Icon }) => (
          <button
            key={text}
            type="button"
            onClick={() => onAsk(text)}
            className="m-0 flex cursor-pointer flex-col items-start gap-3 card-soft p-4 text-left font-[inherit] text-sm font-semibold leading-5 text-text hover:border-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
          >
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary-soft text-link">
              <Icon fontSize="small" />
            </span>
            {text}
          </button>
        ))}
      </div>
    </>
  );
}
