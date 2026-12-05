import { ArusaEmphasis } from "@/shared/ui";
const ContentHeading = ({ parts }: { parts: Array<{ text: string; italic: boolean }> }) => (
  <>{parts.map((part, index) => part.italic ? <ArusaEmphasis key={index}>{part.text}</ArusaEmphasis> : <span key={index}>{part.text}</span>)}</>
);
export { ContentHeading };
