import Loadable from "components/Loadable";
import React from "react";
import CommonTab from "components/common-component/Tab";
const EmployeeDetails = Loadable(
  React.lazy(() => import("pages/Emplyoee/EmplyoeeDetails"))
);
// header array for tab component
const header = ["Active", "Archived"];

// component array for tab component
const page = [
  <EmployeeDetails tab="current" />,
  <EmployeeDetails tab="delete" />,
];

export default function EmployeeListTab() {
  return <CommonTab header={header} page={page} id="employee" />;
}
