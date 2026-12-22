import React from "react";
import Loadable from "components/Loadable";
import CommonTab from "components/common-component/Tab";
import { useStorePageName } from "utils/CustomHook";

const PersonalCredential = Loadable(
  React.lazy(() => import("pages/Credential/PersonalCredential"))
);
const SharedCredential = Loadable(
  React.lazy(() => import("pages/Credential/SharedCredential"))
);
const PinnedCredential = Loadable(
  React.lazy(() => import("pages/Credential/PinnedCredential"))
);

function Credential(props) {
  const header = ["Pinned credentials", "Your credentials","Shared credentials"];
  const page = [<PinnedCredential />, <PersonalCredential />,<SharedCredential />];
  useStorePageName({ data: "Credentials" });
  return (
    <>
      <CommonTab header={header} page={page} id="credential" />
    </>
  );
  // return <PersonalCredential />;
}

export default Credential;
