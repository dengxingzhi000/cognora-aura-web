"use client";

import { EmptyState } from "@/components/ui/empty-state";
import { TableLoading } from "@/components/ui/table-shell";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";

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
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/lib/toast";
import client from "@/lib/api/client";

interface User {
  id: string;
  username: string;
  email: string;
  phone: string;
  department: string;
  status: number;
  roles: string[];
  createdAt: string;
}

export default function UserListPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [searchDraft, setSearchDraft] = useState("");
  const [searchText, setSearchText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await client.get("/users", { params: { search: searchText } });
      setUsers(response.data.data.records || []);
    } catch (error) {
      console.error("Failed to load users:", error);
      toast.error("用户列表加载失败");
    } finally {
      setLoading(false);
    }
  }, [searchText]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleDelete = async (id: string) => {
    try {
      await client.delete("/users/" + id);
      toast.success("删除成功");
      void loadUsers();
    } catch (error) {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "删除失败";
      toast.error(message);
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSearchText(searchDraft.trim());
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder="搜索用户"
            className="h-9 w-80"
          />
          <Button type="submit" variant="outline" aria-label="搜索">
            <Search />
          </Button>
        </form>
        <Button onClick={() => router.push("/users/add")}>
          <Plus />
          新增用户
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>用户名</TableHead>
              <TableHead>邮箱</TableHead>
              <TableHead>部门</TableHead>
              <TableHead className="text-center">状态</TableHead>
              <TableHead>角色</TableHead>
              <TableHead>创建时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="p-0">
                  <TableLoading className="p-0" rows={4} />
                </TableCell>
              </TableRow>
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="p-0">
                  <EmptyState title="暂无用户" description="创建账号并分配部门与角色后，用户会出现在这里。" />
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.username}</TableCell>
                  <TableCell className="text-muted-foreground">{user.email || "-"}</TableCell>
                  <TableCell>{user.department || "-"}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={user.status === 1 ? "success" : "destructive"}>
                      {user.status === 1 ? "启用" : "禁用"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-1">
                      {(user.roles ?? []).map((role) => (
                        <Badge key={role} variant="info">
                          {role}
                        </Badge>
                      ))}
                      {(user.roles ?? []).length === 0 && "-"}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.createdAt}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="编辑用户"
                        onClick={() => router.push("/users/edit/" + user.id)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="删除用户"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(user)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除此用户？</AlertDialogTitle>
            <AlertDialogDescription>
              将删除「{deleteTarget?.username}」，此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-[var(--color-error-hover)] text-white"
              onClick={() => deleteTarget && handleDelete(deleteTarget.id)}
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
