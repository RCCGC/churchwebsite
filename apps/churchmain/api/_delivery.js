import { createDelivery } from "@churchwebsite/forms";

export const deliverSubmission = createDelivery({
  sender: "churchmain-forms",
  siteLabel: "Church website",
  defaultFromEmail: "RCCG Cornerstone Assembly <alerts@rccgcornerstonesk.ca>",
  fromEmailVar: "CHURCH_MAIN_FROM_EMAIL",
  toEmailVar: "CHURCH_MAIN_TO_EMAIL",
});
