import { CartPage } from "@/modules/marketplace";
import { localizedPageMetadata } from "@/modules/settings/server/page-metadata";
const generateMetadata = localizedPageMetadata("Keranjang", "Cart");
const Page = () => <CartPage />;
export { generateMetadata, Page as default };
