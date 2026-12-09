import Link from "next/link";
import { arusaActionStyles } from "@/shared/ui/arusa-action-styles";

type BrandStoryDialogProps = { title: string; description: string };
const BrandStoryDialog = ({ title }: BrandStoryDialogProps) => (
  <Link href="/about" aria-label={`Read about ${title}`} className={arusaActionStyles("outline")}>Read about us</Link>
);

export { BrandStoryDialog };
