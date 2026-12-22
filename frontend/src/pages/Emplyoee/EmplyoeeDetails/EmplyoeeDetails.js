import Loadable from "components/Loadable";
import React, { useEffect } from "react";
import CommonTab from "components/common-component/Tab";
import BalanceLeave from "pages/Settings/LeaveBalance/Balance/BalanceLeave";
import { AI_getUserData } from "APIs/user";
import { useInstance } from "easy-redux-http-call";

const BankDetails = Loadable(
  React.lazy(() => import("pages/Emplyoee/Bankdetails/Bankdetails"))
);
const Leave = Loadable(React.lazy(() => import("pages/Emplyoee/Leave/Leave")));
const Address = Loadable(
  React.lazy(() => import("pages/Emplyoee/Address/Address"))
);
const Nominee = Loadable(
  React.lazy(() => import("pages/Emplyoee/Nominee/Nominee"))
);
const Document = Loadable(
  React.lazy(() => import("pages/Emplyoee/Document/Document"))
);
const Work = Loadable(React.lazy(() => import("pages/Emplyoee/Work/Work")));
const Technology = Loadable(React.lazy(() => import("pages/Emplyoee/Technology/Technology")));
const Education = Loadable(
  React.lazy(() => import("pages/Emplyoee/Education/Education"))
);
const EditEmployee = Loadable(
  React.lazy(() => import("pages/Emplyoee/EmployeeDetail/EditEmployee"))
);
const Attendance = Loadable(
  React.lazy(() => import("pages/Emplyoee/Attendance/Attendance"))
);
const ShowProjectEmployee = Loadable(
  React.lazy(() => import("pages/Project/ShowProjectEmployee"))
);
const Incident = Loadable(React.lazy(() => import("pages/Emplyoee/Incident/Incident")));

// component array for tab component
const basePage = [
  <EditEmployee />,
  <ShowProjectEmployee />,
  <Document />,
  <Work />,
  <Education />,
  <BankDetails />,
  <Address />,
  <Nominee />,
  <Technology />,
  <Leave />,
  <Attendance />,
  <BalanceLeave admin={true}/>,
  // <Incident/>
];

export default function EmployeeDetailsTab() {
  // header array for tab component
const getUserData = useInstance(AI_getUserData);

const baseHeader = [
  "Employee Details",
  "Projects",
  "Documents",
  "Work",
  "Education",
  "Bank-details",
  "Address",
  "Nominee",
  "Technology",
  "Leave / Extra-day",
  "Attendance",
  "Leave Balance",
  // "Incident"
];
  const canAccessIncident = getUserData?.data?.user?.is_access_to_incident === true || getUserData?.data?.user?.is_admin === true ;

  const header = canAccessIncident ? [...baseHeader, "Incident"] : baseHeader;
  const page = canAccessIncident ? [...basePage, <Incident />] : basePage;

  return <CommonTab header={header} page={page} id="employee-view" />;
}
