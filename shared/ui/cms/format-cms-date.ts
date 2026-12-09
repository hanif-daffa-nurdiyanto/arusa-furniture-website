const formatCmsDate = (value: string, language: "id" | "en" = "id") => new Intl.DateTimeFormat(language === "en" ? "en-GB" : "id-ID", {
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
}).format(new Date(value));

export { formatCmsDate };
