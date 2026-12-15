"use client";

import { useState } from "react";
import {
  BarChart3,
  Download,
  Eye,
  History,
  KeyRound,
  Lock,
  LogOut,
  Monitor,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlock,
  Upload,
  UserCog,
  UserX,
  Users,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TableEmpty,
  TableLoading,
  TablePanel,
  TablePagination,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePermission } from "@/hooks/use-permission";
import {
  useDeleteUser,
  useLockUser,
  useResetUserPassword,
  useUserList,
} from "../../hooks";
import type { BatchUserMode, ResetPasswordResult, User } from "../../types";
import UserForm from "./user-form";
import {
  UserDisableDialog,
  UserForceLogoutDialog,
  UserLockDialog,
  UserResetResultDialog,
  UserRolesDialog,
  UserStatsDialog,
} from "./user-action-dialogs";
import { UserLoginHistoryDialog } from "./user-login-history-dialog";
import { UserSessionsDialog } from "./user-sessions-dialog";
import { UserBatchDialog } from "./user-batch-dialog";
import { UserDetailDialog } from "./user-detail-dialog";
import { UserExportDialog, UserImportDialog } from "./user-import-export-dialog";

const PAGE_SIZE = 20;

const statusConfig: Record<
  User["status"],
  {
    label: string;
    variant: "success" | "warning" | "destructive";
    accent: string;
  }
> = {
  active: {
    label: "启用",
    variant: "success",
    accent: "var(--color-success)",
  },
  disabled: {
    label: "禁用",
    variant: "destructive",
    accent: "var(--color-error)",
  },
  locked: {
    label: "锁定",
    variant: "warning",
    accent: "var(--color-warning)",
  },
};

export default function UserList() {
  const { hasPermission } = usePermission();
  const [current, setCurrent] = useState(1);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [detailUser, setDetailUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [rolesUser, setRolesUser] = useState<User | null>(null);
  const [lockTarget, setLockTarget] = useState<User | null>(null);
  const [disableTarget, setDisableTarget] = useState<User | null>(null);
  const [logoutUser, setLogoutUser] = useState<User | null>(null);
  const [historyUser, setHistoryUser] = useState<User | null>(null);
  const [sessionsUser, setSessionsUser] = useState<User | null>(null);
  const [statsUser, setStatsUser] = useState<User | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchMode, setBatchMode] = useState<BatchUserMode | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [passwordResult, setPasswordResult] = useState<{
    username: string;
    result: ResetPasswordResult;
  } | null>(null);

  const canDetail = hasPermission("system:user:detail");
  const canAdd = hasPermission("system:user:add");
  const canEdit = canDetail && hasPermission("system:user:edit");
  const canDelete = hasPermission("system:user:delete");
  const canStats = hasPermission("system:user:statistics");
  const canGrant = canDetail && (hasPermission("system:user:grant") || hasPermission("system:user:batch:grant"));
  const canLock = hasPermission("system:user:lock");
  const canUnlock = hasPermission("system:user:unlock");
  const canDisable = hasPermission("system:user:disable") || hasPermission("system:user:batch:disable");
  const canReset = hasPermission("system:user:reset");
  const canLogout = hasPermission("system:user:force-logout");
  const canHistory = hasPermission("system:user:login-history");
  const canSessions = hasPermission("system:user:session:list");
  const canImport = hasPermission("system:user:import");
  const canExport = hasPermission("system:user:export") || canDetail;
  const canBatchEnable = hasPermission("system:user:batch:enable") || hasPermission("system:user:enable");
  const canBatchDisable = hasPermission("system:user:batch:disable") || canDisable;
  const canBatchDelete = hasPermission("system:user:batch:delete");
  const canBatchTransfer = hasPermission("system:user:batch:transfer");
  const canBatchGrant = hasPermission("system:user:batch:grant") || canGrant;
  const canSelect = canBatchEnable || canBatchDisable || canBatchDelete || canBatchTransfer || canBatchGrant;

  const { data, isLoading } = useUserList({ current, keyword, status });
  const deleteUser = useDeleteUser();
  const resetPassword = useResetUserPassword();
  const lockUser = useLockUser();

  const rows = data?.records ?? [];
  const total = data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const allSelected = rows.length > 0 && rows.every((user) => selectedIds.includes(user.id));

  const toggleSelected = (userId: string, checked: boolean) => {
    setSelectedIds((currentIds) =>
      checked ? [...new Set([...currentIds, userId])] : currentIds.filter((id) => id !== userId),
    );
  };

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? rows.map((user) => user.id) : []);
  };

  const handleResetPassword = (user: User) => {
    resetPassword
      .mutateAsync(user.id)
      .then((result) =>
        setPasswordResult({ username: user.username, result }),
      )
      .catch(() => undefined);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="系统管理"
        title="用户管理"
        description="维护账号、部门归属、角色与登录状态"
        actions={
          <div className="flex flex-wrap gap-2">
            {canImport ? (
              <Button variant="outline" onClick={() => setImportOpen(true)}>
                <Upload />导入用户
              </Button>
            ) : null}
            {canExport ? (
              <Button variant="outline" onClick={() => setExportOpen(true)}>
                <Download />导出用户
              </Button>
            ) : null}
            {canAdd ? (
              <Button
                onClick={() => {
                  setEditingUser(null);
                  setFormOpen(true);
                }}
              >
                <Plus />
                新建用户
              </Button>
            ) : null}
          </div>
        }
      />

      <TablePanel>
        <TableToolbar>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setKeyword(keywordDraft.trim());
              setCurrent(1);
              setSelectedIds([]);
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={keywordDraft}
              onChange={(event) => setKeywordDraft(event.target.value)}
              placeholder="搜索用户名 / 姓名"
              className="h-8 w-56 text-xs"
            />
            <Button
              type="submit"
              variant="outline"
              size="icon"
              className="size-8"
              aria-label="搜索"
            >
              <Search />
            </Button>
          </form>
          <Select
            value={status ?? "all"}
            onValueChange={(value) => {
              setStatus(value === "all" ? undefined : value);
              setCurrent(1);
              setSelectedIds([]);
            }}
          >
            <SelectTrigger className="h-8 w-[120px] text-xs" aria-label="按状态筛选">
              <SelectValue placeholder="全部状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部状态</SelectItem>
              <SelectItem value="active">启用</SelectItem>
              <SelectItem value="disabled">禁用</SelectItem>
              <SelectItem value="locked">锁定</SelectItem>
            </SelectContent>
          </Select>
          <TableToolbarEnd>
            {canSelect ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" disabled={selectedIds.length === 0}>
                    <Users />
                    批量操作{selectedIds.length ? `（${selectedIds.length}）` : ""}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {canBatchEnable ? <DropdownMenuItem onSelect={() => setBatchMode("enable")}>批量启用</DropdownMenuItem> : null}
                  {canBatchDisable ? <DropdownMenuItem onSelect={() => setBatchMode("disable")}>批量禁用</DropdownMenuItem> : null}
                  {canBatchTransfer ? <DropdownMenuItem onSelect={() => setBatchMode("transfer-dept")}>批量调整部门</DropdownMenuItem> : null}
                  {canBatchGrant ? <DropdownMenuItem onSelect={() => setBatchMode("grant-roles")}>批量设置角色</DropdownMenuItem> : null}
                  {canBatchDelete ? <DropdownMenuItem className="text-destructive" onSelect={() => setBatchMode("delete")}>批量删除</DropdownMenuItem> : null}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            <span className="text-muted-foreground text-xs">
              共 {total} 个用户
            </span>
          </TableToolbarEnd>
        </TableToolbar>

        {isLoading ? (
          <TableLoading />
        ) : rows.length === 0 ? (
          <TableEmpty>暂无用户</TableEmpty>
        ) : (
          <Table containerClassName="max-h-[calc(100vh-320px)] overflow-y-auto">
            <TableHeader>
              <TableRow>
                {canSelect ? (
                  <TableHead className="w-10">
                    <Checkbox checked={allSelected} onCheckedChange={(checked) => toggleAll(checked === true)} aria-label="选择当前页全部用户" />
                  </TableHead>
                ) : null}
                <TableHead className="min-w-[220px]">用户</TableHead>
                <TableHead>部门</TableHead>
                <TableHead>邮箱</TableHead>
                <TableHead>角色</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead>创建时间</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((user) => {
                const config = statusConfig[user.status];
                return (
                  <TableRow key={user.id}>
                    {canSelect ? (
                      <TableCell>
                        <Checkbox checked={selectedIds.includes(user.id)} onCheckedChange={(checked) => toggleSelected(user.id, checked === true)} aria-label={`选择用户 ${user.username}`} />
                      </TableCell>
                    ) : null}
                    <TableCell>
                      <div
                        className="border-l-4 pl-2"
                        style={{ borderLeftColor: config.accent }}
                      >
                        <div className="font-semibold">
                          {user.displayName || user.username}
                        </div>
                        <div className="text-muted-foreground mt-0.5 font-mono text-xs">
                          {user.username}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{user.deptName || "-"}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.email || "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1">
                        {(user.roles ?? []).slice(0, 2).map((role) => (
                          <Badge key={role} variant="secondary">
                            {role}
                          </Badge>
                        ))}
                        {(user.roles?.length ?? 0) > 2 && (
                          <Badge variant="outline">
                            +{(user.roles?.length ?? 0) - 2}
                          </Badge>
                        )}
                        {(user.roles?.length ?? 0) === 0 && "-"}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={config.variant}>{config.label}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {user.createdAt}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canEdit ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label="编辑用户"
                                onClick={() => {
                                  setEditingUser(user);
                                  setFormOpen(true);
                                }}
                              >
                                <Pencil />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>编辑</TooltipContent>
                          </Tooltip>
                        ) : null}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="更多操作"
                            >
                              <MoreHorizontal />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {canDetail ? <DropdownMenuItem onSelect={() => setDetailUser(user)}><Eye />查看详情</DropdownMenuItem> : null}
                            {canGrant ? <DropdownMenuItem onSelect={() => setRolesUser(user)}><UserCog />分配角色</DropdownMenuItem> : null}
                            {canLock && user.status !== "locked" ? <DropdownMenuItem onSelect={() => setLockTarget(user)}><Lock />锁定账号</DropdownMenuItem> : null}
                            {canUnlock && user.status === "locked" ? <DropdownMenuItem onSelect={() => lockUser.mutate({ id: user.id, lock: false })}><Unlock />解锁账号</DropdownMenuItem> : null}
                            {canDisable ? <DropdownMenuItem onSelect={() => setDisableTarget(user)}><UserX />禁用账号</DropdownMenuItem> : null}
                            {canReset ? <DropdownMenuItem onSelect={() => handleResetPassword(user)}><KeyRound />重置密码</DropdownMenuItem> : null}
                            {canHistory ? <DropdownMenuItem onSelect={() => setHistoryUser(user)}><History />登录历史</DropdownMenuItem> : null}
                            {canSessions ? <DropdownMenuItem onSelect={() => setSessionsUser(user)}><Monitor />登录会话</DropdownMenuItem> : null}
                            {canLogout ? <DropdownMenuItem onSelect={() => setLogoutUser(user)}><LogOut />强制下线</DropdownMenuItem> : null}
                            {canStats ? <DropdownMenuItem onSelect={() => setStatsUser(user)}><BarChart3 />查看统计</DropdownMenuItem> : null}
                          </DropdownMenuContent>
                        </DropdownMenu>
                        {canDelete ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="删除用户"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(user)}
                          >
                            <Trash2 />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        <TablePagination
          page={current}
          pageSize={PAGE_SIZE}
          total={total}
          pageCount={pageCount}
          onPageChange={(page) => {
            setCurrent(page);
            setSelectedIds([]);
          }}
        />
      </TablePanel>

      <UserForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        user={editingUser}
      />

      <UserDetailDialog open={Boolean(detailUser)} user={detailUser} onClose={() => setDetailUser(null)} />
      <UserRolesDialog open={Boolean(rolesUser)} user={rolesUser} onClose={() => setRolesUser(null)} />
      <UserLockDialog open={Boolean(lockTarget)} user={lockTarget} onClose={() => setLockTarget(null)} />
      <UserDisableDialog open={Boolean(disableTarget)} user={disableTarget} onClose={() => setDisableTarget(null)} />
      <UserForceLogoutDialog open={Boolean(logoutUser)} user={logoutUser} onClose={() => setLogoutUser(null)} />
      <UserLoginHistoryDialog open={Boolean(historyUser)} user={historyUser} onClose={() => setHistoryUser(null)} />
      <UserSessionsDialog open={Boolean(sessionsUser)} user={sessionsUser} onClose={() => setSessionsUser(null)} />
      <UserStatsDialog open={Boolean(statsUser)} user={statsUser} onClose={() => setStatsUser(null)} />
      <UserBatchDialog
        open={Boolean(batchMode)}
        mode={batchMode}
        ids={selectedIds}
        onClose={() => setBatchMode(null)}
        onCompleted={() => {
          setBatchMode(null);
          setSelectedIds([]);
        }}
      />
      <UserImportDialog open={importOpen} onClose={() => setImportOpen(false)} />
      <UserExportDialog
        open={exportOpen}
        params={{ current, pageSize: PAGE_SIZE, keyword, status }}
        onClose={() => setExportOpen(false)}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除此用户？</AlertDialogTitle>
            <AlertDialogDescription>
              将删除「{deleteTarget?.displayName || deleteTarget?.username}」及其角色关联，
              此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-[var(--color-error-hover)] text-white"
              onClick={() => {
                if (deleteTarget) deleteUser.mutate(deleteTarget.id);
                setDeleteTarget(null);
              }}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <UserResetResultDialog
        open={Boolean(passwordResult)}
        username={passwordResult?.username}
        result={passwordResult?.result ?? null}
        onClose={() => setPasswordResult(null)}
      />
    </div>
  );
}
