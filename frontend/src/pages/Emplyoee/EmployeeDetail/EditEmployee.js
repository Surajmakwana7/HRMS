import { AI_getUserData } from "APIs/user";
import * as React from "react";
import { useInstance } from "easy-redux-http-call";
import AddEmplyoee from "pages/Emplyoee/AddEmplyoee";
// for edit employee details

export default function EditEmployee() {
  // user data from api
  const getUserData = useInstance(AI_getUserData);
  const type = getUserData?.data?.user?.is_access_to_employee;
  return (
    <div>
      <AddEmplyoee
        actionType="edit"
        userDetails={getUserData?.data?.user}
        type={type}
      />
    </div>
  );
}
