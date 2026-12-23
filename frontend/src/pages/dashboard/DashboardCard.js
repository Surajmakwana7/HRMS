import PropTypes from "prop-types";
import { Skeleton } from "@mui/material";

/** One number from the backend; the whole tile opens the related page or list. */
const DashboardCard = ({ title, total, icon, hint, tone = "", loading = false }) =>
  loading ? (
    <Skeleton variant="rounded" height={136} />
  ) : (
    <button
      type="button"
      className={`group m-0 flex h-full min-h-[136px] w-full cursor-pointer items-start justify-between gap-3 card-brand ${tone} p-6 text-left font-[inherit] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link`}
    >
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-2 block text-[42px] font-bold leading-[44px]">{total ?? 0}</span>
        <span className="mt-2 block text-sm font-medium underline-offset-4 group-hover:underline">{hint} <span aria-hidden="true">→</span></span>
      </span>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl tile-icon text-2xl [&_svg]:h-6 [&_svg]:w-6 [&_svg]:fill-current">
        {icon}
      </span>
    </button>
  );

DashboardCard.propTypes = {
  title: PropTypes.string,
  total: PropTypes.number,
  icon: PropTypes.node,
  hint: PropTypes.string,
  /** A `card-*` colour class from index.css; brand colour when left out. */
  tone: PropTypes.string,
  loading: PropTypes.bool,
};

export default DashboardCard;
