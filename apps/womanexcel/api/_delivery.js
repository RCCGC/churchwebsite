import { createDelivery } from "@churchwebsite/forms";

export const deliverSubmission = createDelivery({
  sender: "womanexcel-forms",
  siteLabel: "Woman Excel",
  defaultFromEmail: "Cornerstone Excellent Women <alerts@rccgcornerstonesk.ca>",
  fromEmailVar: "WOMAN_EXCEL_FROM_EMAIL",
  toEmailVar: "WOMAN_EXCEL_TO_EMAIL",
});
