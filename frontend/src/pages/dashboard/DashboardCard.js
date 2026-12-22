import PropTypes from "prop-types";
import { Skeleton } from "@mui/material";

/** One number from the backend; the whole tile opens the related page or list. */
const DashboardCard = ({ title, total, icon, hint, loading = false }) =>
  loading ? (
    <Skeleton variant="rounded" height={136} />
  ) : (
    <button
      type="button"
      className="m-0 flex h-full min-h-[136px] w-full cursor-pointer items-start justify-between gap-3 rounded-xl border border-solid border-border/60 bg-surface p-5 text-left font-[inherit] text-text transition-colors hover:border-link focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
    >
      <span>
        <span className="block text-sm">{title}</span>
        <span className="mt-2 block text-3xl font-bold leading-9">{total ?? 0}</span>
        <span className="mt-3 block text-sm font-semibold text-link">{hint}</span>
      </span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-2xl text-link [&_svg]:h-6 [&_svg]:w-6 [&_svg]:fill-current">
        {icon}
      </span>
    </button>
  );

DashboardCard.propTypes = {
  title: PropTypes.string,
  total: PropTypes.number,
  icon: PropTypes.node,
  hint: PropTypes.string,
  loading: PropTypes.bool,
};

export default DashboardCard;
