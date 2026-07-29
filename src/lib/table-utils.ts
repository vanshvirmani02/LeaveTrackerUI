export const DEFAULT_PAGE_SIZE = 10;

export type SortDirection = "asc" | "desc";

export function sortItems<T>(
  items: T[],
  getValue: (item: T) => string | number,
  direction: SortDirection
): T[] {
  const sorted = [...items].sort((a, b) => {
    const aVal = getValue(a);
    const bVal = getValue(b);

    if (typeof aVal === "number" && typeof bVal === "number") {
      return aVal - bVal;
    }

    return String(aVal).localeCompare(String(bVal), undefined, {
      sensitivity: "base",
      numeric: true,
    });
  });

  return direction === "desc" ? sorted.reverse() : sorted;
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): {
  items: T[];
  totalPages: number;
  totalItems: number;
  page: number;
  pageSize: number;
  startIndex: number;
  endIndex: number;
} {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  return {
    items: items.slice(startIndex, endIndex),
    totalPages,
    totalItems,
    page: safePage,
    pageSize,
    startIndex,
    endIndex,
  };
}
