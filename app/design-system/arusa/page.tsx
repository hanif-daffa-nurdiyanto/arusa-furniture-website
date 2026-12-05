import type { Metadata } from "next";
import { ArusaFoundations } from "@/modules/arusa-design-system";

const metadata: Metadata = {
  title: "Arusa | Design System",
  description: "Arusa color, typography, spacing and button foundations.",
};

const ArusaDesignSystemPage = () => <ArusaFoundations />;

export { metadata };
export default ArusaDesignSystemPage;
