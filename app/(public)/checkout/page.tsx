import { CheckoutPage } from "@/modules/marketplace";
import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
const generateMetadata = localizedPageMetadata("Checkout", "Checkout");
const Page = () => <CheckoutPage />;
export { generateMetadata, Page as default };
