import PropTypes from "prop-types";

/** Round badge with the first letters of a name. */
export const Initials = ({ name = "", className = "h-10 w-10 rounded-full text-sm" }) => (
  <span className={`grid shrink-0 place-items-center bg-brand font-bold text-white ${className}`}>
    {name.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join("")}
  </span>
);
Initials.propTypes = { name: PropTypes.string, className: PropTypes.string };
