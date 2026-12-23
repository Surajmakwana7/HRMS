import { useState } from "react";
import PropTypes from "prop-types";
import moment from "moment";
import Confetti from "react-confetti";
import { Button, Dialog, DialogActions, DialogContent } from "@mui/material";
import CakeOutlinedIcon from "@mui/icons-material/CakeOutlined";

const joinNames = (names) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Greets today's birthdays, once a day for each person who signs in. */
export default function BirthdayPopup({ birthdays = [], employeeId }) {
  const seenKey = `birthdaySeen-${employeeId}`;
  const todayKey = moment().format("YYYY-MM-DD");
  const [closed, setClosed] = useState(() => localStorage.getItem(seenKey) === todayKey);

  const people = birthdays.filter(
    (person) => moment(person.date_of_birth).format("MM-DD") === moment().format("MM-DD")
  );
  if (closed || !people.length) return null;

  const mine = people.find((person) => person.id === employeeId);
  const others = joinNames(people.filter((person) => person !== mine).map((person) => person.display_name));
  const close = () => {
    localStorage.setItem(seenKey, todayKey);
    setClosed(true);
  };

  return (
    <Dialog open onClose={close} fullWidth maxWidth="xs" aria-labelledby="birthday-title">
      <Confetti
        width={window.innerWidth}
        height={window.innerHeight}
        recycle={false}
        numberOfPieces={300}
        style={{ position: "fixed", pointerEvents: "none" }}
      />
      <DialogContent sx={{ pt: 4, textAlign: "center" }}>
        <span className="card-brand mx-auto grid h-20 w-20 place-items-center">
          <CakeOutlinedIcon sx={{ fontSize: 40 }} />
        </span>
        <h2 id="birthday-title" className="m-0 mt-5 text-2xl font-bold">
          Happy birthday, {mine ? mine.first_name || mine.display_name : others}!
        </h2>
        <p className="m-0 mt-2 text-base text-muted">
          {mine
            ? `Have a wonderful day, from everyone at work.${others ? ` You share it with ${others}.` : ""}`
            : "Take a moment to wish them today."}
        </p>
      </DialogContent>
      <DialogActions sx={{ justifyContent: "center", pb: 3 }}>
        <Button variant="contained" onClick={close}>
          {mine ? "Thank you" : "Close"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

BirthdayPopup.propTypes = { birthdays: PropTypes.array, employeeId: PropTypes.number };
