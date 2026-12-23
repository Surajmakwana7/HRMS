import React from "react";
import LockedPage from "components/common-component/LockedPage";

// Shown while the module is locked. To unlock: point the "interview" route in
// MainRoutes back to InterviewTabs, drop `locked` from the two menu items, and
// restore the is_access_to_interview check in utils/CustomHook.js.
export default function InterviewComingSoon() {
  return (
    <LockedPage
      pageName="Interviews"
      title="Interviews are coming soon"
      text="We're building a better way to schedule and track interviews. This page will unlock when it's ready."
    />
  );
}
