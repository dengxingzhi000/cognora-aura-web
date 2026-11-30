"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableEmpty, TablePagination } from "@/components/ui/table-shell";
import { useUserLoginHistory } from "../../hooks";
import type { LoginHistoryEntry, User } from "../../types";
import { DateTimeInput } from "./date-time-input";

const PAGE_SIZE = 20;

const OPERATION_LABELS: Record<LoginHistoryEntry["operationType"], string> = {
  LOGIN: "登录成功",
  LOGIN_FAILURE: "登录失败",
  LOGOUT: "退出登录",
};

interface UserLoginHistoryDialogProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
}

export function UserLoginHistoryDialog({
  open,
  user,
  onClose,
}: UserLoginHistoryDialogProps) {
  const [page, setPage] = useState(1);
  const [operationType, setOperationType] = useState<
    LoginHistoryEntry["operationType"] | "ALL"
  >("ALL");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const { data, isLoading, isFetching, refetch } = useUserLoginHistory(
    user?.id ?? "",
    {
      page,
      size: PAGE_SIZE,
      operationType: operationType === "ALL" ? undefined : operationType,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
    },
    open
  );

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>登录历史</DialogTitle>
          <DialogDescription>
            {user?.displayName || user?.username} · 默认最近 30 天，最多查询 180 天。
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={operationType}
            onValueChange={(value) => {
              setOperationType(value as LoginHistoryEntry["operationType"] | "ALL");
              setPage(1);
            }}
          >
            <SelectTrigger size="sm" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">全部类型</SelectItem>
              <SelectItem value="LOGIN">登录成功</SelectItem>
              <SelectItem value="LOGIN_FAILURE">登录失败</SelectItem>
              <SelectItem value="LOGOUT">退出登录</SelectItem>
            </SelectContent>
          </Select>
          <DateTimeInput
            value={startTime}
            onChange={(event) => {
              setStartTime(event.target.value);
              setPage(1);
            }}
            className="h-8 w-48 text-xs"
            aria-label="开始时间"
            title="开始时间"
          />
          <span className="text-muted-foreground text-xs">至</span>
          <DateTimeInput
            value={endTime}
            onChange={(event) => {
              setEndTime(event.target.value);
              setPage(1);
            }}
            className="h-8 w-48 text-xs"
            aria-label="结束时间"
            title="结束时间"
          />
          <Button
            size="sm"
            variant="ghost"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RefreshCw className={isFetching ? "animate-spin" : undefined} />
            刷新
          </Button>
        </div>

        {isLoading ? (
          <Skeleton className="h-52 w-full rounded-lg" />
        ) : rows.length === 0 ? (
          <div className="space-y-2 py-10 text-center">
            <TableEmpty className="py-0">没有符合条件的登录记录</TableEmpty>
            <p className="text-muted-foreground text-xs">
              登录历史来自审计库；若审计上报失败，记录可能暂时缺失。
            </p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>时间</TableHead>
                  <TableHead>类型</TableHead>
                  <TableHead className="text-center">结果</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>失败原因</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap">{entry.createdAt}</TableCell>
                    <TableCell>{OPERATION_LABELS[entry.operationType] ?? entry.operationType}</TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={
                          entry.operationType === "LOGIN_FAILURE"
                            ? "destructive"
                            : "secondary"
                        }
                      >
                        {entry.operationType === "LOGIN_FAILURE" ? "失败" : "成功"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.ipAddress || "-"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {entry.errorMsg || "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              pageCount={pageCount}
              onPageChange={setPage}
            />
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
