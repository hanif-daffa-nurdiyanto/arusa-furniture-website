import type { Metadata } from "next";
import { ArusaFoundations } from "@/modules/arusa-design-system";

const metadata: Metadata = {
  title: "Arusa | Design System",
  description: "Arusa typography, colors and reusable interface components.",
};

const DesignSystemPage = () => <ArusaFoundations />;

export { metadata };
export default DesignSystemPage;
