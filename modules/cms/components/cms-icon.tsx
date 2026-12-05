const paths: Record<string, string> = {
  overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  home: "m3 10 9-7 9 7 M5 9v12h14V9 M9 21v-8h6v8",
  products: "m3 7 9-4 9 4-9 4z M3 7v10l9 4 9-4V7 M12 11v10",
  stories: "M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5",
  lookbooks: "M3 5h7l2 2 2-2h7v15h-7l-2 2-2-2H3z M12 7v15",
  media: "M3 3h18v18H3z m0 14 6-6 5 5 3-3 4 4 M16 7h.01",
  site: "M12 3v18 M3 7h18 M3 17h18 M8 3h8v18H8z",
  publish: "M12 16V3 m-5 5 5-5 5 5 M4 14v7h16v-7",
};
const CmsIcon = ({ name, className = "size-5" }: { name: string; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}><path d={paths[name] ?? paths.overview} /></svg>
);
export { CmsIcon };
