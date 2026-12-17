import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * The data panel: one bordered surface holding the filter toolbar, the table
 * and a compact footer, matching Vercel's deployment list panel.
 */
function TablePanel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="table-panel"
      className={cn(
        "overflow-hidden rounded-lg border border-[var(--color-border)] bg-card",
        className,
      )}
      {...props}
    />
  );
}

function TableToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="table-toolbar"
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-[var(--color-border)] px-4 py-2.5",
        className,
      )}
      {...props}
    />
  );
}

function TableToolbarEnd({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="table-toolbar-end"
      className={cn("ml-auto flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  );
}

interface TableEmptyProps extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

function TableEmpty({
  className,
  title,
  description,
  action,
  icon,
  children,
  ...props
}: TableEmptyProps) {
  return (
    <div data-slot="table-empty" className={className} {...props}>
      <EmptyState
        icon={icon}
        title={typeof title === "string" ? title : typeof children === "string" ? children : "暂无数据"}
        description={description}
        action={action}
      />
    </div>
  );
}

function TableLoading({ className, rows = 6 }: { className?: string; rows?: number }) {
  return (
    <div className={cn("p-4", className)} aria-busy="true" aria-label="表格加载中">
      <Skeleton className="h-8 w-full" />
      <div className="mt-3 space-y-2.5">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="hidden h-4 w-20 sm:block" />
            <Skeleton className="hidden h-4 w-16 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface TablePaginationProps {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function TablePagination({
  page,
  pageSize,
  total,
  pageCount,
  onPageChange,
  className,
}: TablePaginationProps) {
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const disabledPrev = page <= 1;
  const disabledNext = page >= pageCount;

  return (
    <div
      data-slot="table-pagination"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] px-4 py-2 text-xs text-[var(--color-text-secondary)]",
        className,
      )}
    >
      <span className="tabular-nums">
        显示 {start}–{end} 条，共 {total} 条
      </span>
      <div className="flex items-center gap-0.5">
        <span className="mr-2 tabular-nums">
          第 {page} / {pageCount} 页
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="第一页"
          disabled={disabledPrev}
          onClick={() => onPageChange(1)}
        >
          <ChevronsLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="上一页"
          disabled={disabledPrev}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="下一页"
          disabled={disabledNext}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7"
          aria-label="最后一页"
          disabled={disabledNext}
          onClick={() => onPageChange(pageCount)}
        >
          <ChevronsRight />
        </Button>
      </div>
    </div>
  );
}

export {
  TablePanel,
  TableToolbar,
  TableToolbarEnd,
  TableEmpty,
  TableLoading,
  TablePagination,
};
