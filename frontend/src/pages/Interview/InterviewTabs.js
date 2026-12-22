import Loadable from "components/Loadable";
import React from "react";
import CommonTab from "components/common-component/Tab";

const Interview = Loadable(
  React.lazy(() => import("./Interview"))
);

// component array for tab component
const page = [
  <Interview  tab="interview"/>,
  <Interview  tab="past"/>,
  // <PastInterview tab="past"/>,
];

export default function AssetTabs() {
  // header array for tab component
const header = [
  "Interviews",
  "Past Interviews"
];
  return <CommonTab header={header} page={page} id="Interviews" />;
}
