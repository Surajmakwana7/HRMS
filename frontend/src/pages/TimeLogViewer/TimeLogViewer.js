import Loadable from "components/Loadable";
import React from "react";
import CommonTab from "components/common-component/Tab";

const EmployeeWiseLogs = Loadable(
  React.lazy(() => import("pages/TimeLogViewer/EmployeeWiseLogs"))
);
const GeneralLogs = Loadable(
  React.lazy(() => import("pages/TimeLogViewer/GeneralLogs"))
);
const ProjectWiseLogs = Loadable(
  React.lazy(() => import("pages/TimeLogViewer/ProjectWiseLogs"))
);

const page = [
  <GeneralLogs />,
  <EmployeeWiseLogs />,
  <ProjectWiseLogs />
];

export default function EmployeeDetailsTab() {

const header = [
  "General",
  "Employees",
  "Projects",
];
  return <CommonTab header={header} page={page} id="employee-time-log-view" />;
}
