"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";

import { TableHead } from "@/components/ui/table";
import type { SortDirection } from "@/lib/table-utils";
import { cn } from "@/lib/utils";

interface SortableTableHeadProps {
  label: string;
  active: boolean;
  direction: SortDirection;
  onSort: () => void;
  className?: string;
  testId?: string;
}

export function SortableTableHead({
  label,
  active,
  direction,
  onSort,
  className,
  testId,
}: SortableTableHeadProps) {
  const SortIcon = active
    ? direction === "asc"
      ? ArrowUp
      : ArrowDown
    : ArrowUpDown;

  return (
    <TableHead className={className}>
      <button
        type="button"
        className={cn(
          "inline-flex items-center gap-1 font-medium transition-colors hover:text-foreground",
          active && "text-foreground"
        )}
        onClick={onSort}
        data-testid={testId}
        aria-sort={
          active ? (direction === "asc" ? "ascending" : "descending") : "none"
        }
      >
        {label}
        <SortIcon className="size-3.5 text-muted-foreground" />
      </button>
    </TableHead>
  );
}
