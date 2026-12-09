type PaginationItem = number | "start-gap" | "end-gap";

const paginationItems = (page: number, totalPages: number): PaginationItem[] => {
  const total = Math.max(1, Math.floor(totalPages));
  const current = Math.max(1, Math.min(page, total));
  const range = (start: number, length: number) => Array.from({ length }, (_, index) => start + index);
  if (total <= 7) return range(1, total);
  if (current <= 4) return [...range(1, 5), "end-gap", total];
  if (current >= total - 3) return [1, "start-gap", ...range(total - 4, 5)];
  return [1, "start-gap", current - 1, current, current + 1, "end-gap", total];
};

export { paginationItems };
