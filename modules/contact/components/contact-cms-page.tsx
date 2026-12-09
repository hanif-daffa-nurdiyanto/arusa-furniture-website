import { requireCmsSession } from "@/modules/auth";
import { getContactSettings } from "../server/contact-service";
import { ContactCmsEditor } from "./contact-cms-editor";

const ContactCmsPage = async () => {
  await requireCmsSession();
  return <ContactCmsEditor initialSettings={await getContactSettings()} />;
};

export { ContactCmsPage };
