const colors = [
  { name: "Stormy", hex: "#323334", className: "bg-arusa-stormy" },
  { name: "Oyster", hex: "#DFDEDB", className: "bg-arusa-oyster" },
  { name: "Linen", hex: "#F8F4E7", className: "bg-arusa-linen" },
  { name: "White", hex: "#FCFDFD", className: "bg-arusa-white" },
] as const;

const typography = [
  { name: "H1", detail: "96px / 90% / −5%", className: "font-arusa-display text-arusa-h1", sample: "Seamless" },
  { name: "H2", detail: "72px / 100% / −5%", className: "font-arusa-display text-arusa-h2", sample: "Creating perfect" },
  { name: "H4 / mobile heading", detail: "36px / 42px / −2%", className: "font-arusa-display text-arusa-h4", sample: "Enjoy our feature products" },
  { name: "Paragraph", detail: "15px / 19px / 400", className: "font-arusa-body text-arusa-body", sample: "Timeless furniture, with natural fabrics and curved lines." },
  { name: "Small / button", detail: "12px / 14px / +10%", className: "font-arusa-body text-arusa-label", sample: "READ ABOUT US" },
] as const;

// Observed layout values, not an assertion of a complete Figma spacing scale.
const spacing = [8, 24, 36, 48] as const;

export { colors, typography, spacing };
