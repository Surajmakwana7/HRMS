/** Product name and login copy. */
export const BRAND = {
  name: "SURHRMS",
  headline: "Your people, projects and leave in one place.",
  tagline: "The HR portal for your whole team.",
  features: [
    { title: "Leave & attendance", text: "Apply for leave, approve it and check balances." },
    { title: "Projects & time logs", text: "Plan work on boards and log the hours spent." },
    { title: "Employee records", text: "Keep profiles, documents and assets together." },
    { title: "Handover", text: "Pass work on cleanly when someone leaves." },
  ],
};

/**
 * Sample logins from the seed_demo command. They are compiled in only when
 * REACT_APP_DEMO_LOGIN=true, so never set that for a real deployment.
 */
export const DEMO_ACCOUNTS =
  process.env.REACT_APP_DEMO_LOGIN === "true"
    ? [
        { label: "HR Admin", username: "admin", password: "admin12345" },
        { label: "Manager", username: "priya", password: "demo12345" },
        { label: "Employee", username: "kavya", password: "demo12345" },
      ]
    : [];
