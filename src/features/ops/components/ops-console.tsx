"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Play,
  RefreshCw,
  RotateCw,
  Server,
  Square,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PageHeader } from "@/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  TableEmpty,
  TableLoading,
  TablePanel,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";
import {
  useOpsAction,
  useOpsStatus,
} from "@/features/platform-agent/hooks/use-platform-agent";
import { usePermission } from "@/hooks/use-permission";
import { PLATFORM_AGENT_PERMISSIONS } from "@/lib/api/contracts/platform-agent";
import type { OpsProfile } from "@/lib/api/contracts/platform-agent";

const SERVICE_LABELS: Record<string, string> = {
  postgres: "数据库",
  redis: "缓存服务",
  nacos: "服务注册中心",
  rabbitmq: "消息队列",
  kafka: "事件流平台",
  "xxljob-mysql": "任务调度数据库",
  "xxl-job": "任务调度中心",
  elasticsearch: "搜索服务",
  gateway: "API 网关",
  auth: "认证服务",
  system: "系统服务",
  product: "商品服务",
  notify: "通知服务",
  "enterprise-agent": "企业 Agent",
  "platform-agent": "Agent 网关",
  web: "前端应用",
};

const ACTION_LABELS: Record<"START" | "STOP" | "RESTART", string> = {
  START: "启动",
  STOP: "停止",
  RESTART: "重启",
};

type PendingAction = {
  action: "START" | "STOP" | "RESTART";
  services: string[];
};

function stateLabel(state: string) {
  if (state === "running") return "运行中";
  if (state === "missing") return "未部署";
  if (state === "exited" || state === "stopped") return "已停止";
  return "待检查";
}

export function OpsConsole() {
  const { hasPermission } = usePermission();
  const canView = hasPermission(PLATFORM_AGENT_PERMISSIONS.opsView);
  const canDeploy = hasPermission(PLATFORM_AGENT_PERMISSIONS.opsDeploy);
  const [profile, setProfile] = useState<OpsProfile>("agent");
  const status = useOpsStatus(profile);
  const action = useOpsAction();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const services = useMemo(() => status.data?.services ?? [], [status.data]);
  const summary = useMemo(() => {
    const up = services.filter((service) => service.health === "UP").length;
    return { total: services.length, up, down: services.length - up };
  }, [services]);

  const prepare = async (next: PendingAction) => {
    setPending(next);
    setError(null);
    setNotice(null);
    setPreviewing(true);
    try {
      await action.mutateAsync({ ...next, apply: false });
    } catch {
      setError("操作预演失败，请稍后重试");
      setPending(null);
    } finally {
      setPreviewing(false);
    }
  };

  const confirm = async () => {
    if (!pending) return;
    setSubmitting(true);
    setError(null);
    try {
      await action.mutateAsync({ ...pending, apply: true });
      setNotice(`${ACTION_LABELS[pending.action]}操作已完成，服务健康检查通过。`);
      setPending(null);
      await status.refetch();
    } catch {
      setError("操作未完成，请检查服务状态后重试");
    } finally {
      setSubmitting(false);
    }
  };

  if (!canView) {
    return (
      <div className="space-y-4">
        <PageHeader title="运维控制台" description="查看服务状态并执行受控的启停与重启操作。" />
        <div role="alert" className="text-destructive rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm">
          当前账号无法访问运维控制台，请联系管理员开通权限。
        </div>
      </div>
    );
  }

  const pendingLabel = pending ? ACTION_LABELS[pending.action] : "";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="OPERATIONS"
        title="运维控制台"
        description="查看服务状态、预览操作计划，并在人工确认后执行启停与重启。"
        actions={
          <>
            <Select value={profile} onValueChange={(value) => setProfile(value as OpsProfile)}>
              <SelectTrigger className="w-36" aria-label="环境">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="agent">Agent 环境</SelectItem>
                <SelectItem value="minimal">基础应用</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => void status.refetch()}>
              <RefreshCw className="size-4" />
              刷新状态
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <Server className="text-muted-foreground size-5" />
            <div><p className="text-muted-foreground text-xs">服务总数</p><p className="text-xl font-semibold">{summary.total}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <CheckCircle2 className="size-5 text-emerald-600" />
            <div><p className="text-muted-foreground text-xs">运行正常</p><p className="text-xl font-semibold">{summary.up}</p></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <XCircle className="size-5 text-destructive" />
            <div><p className="text-muted-foreground text-xs">需要关注</p><p className="text-xl font-semibold">{summary.down}</p></div>
          </CardContent>
        </Card>
      </div>

      {error && <div role="alert" className="text-destructive rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm">{error}</div>}
      {status.error && <div role="alert" className="text-destructive rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm">服务状态加载失败，请稍后重试。</div>}
      {notice && <div role="status" className="rounded-md border border-emerald-600/30 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}

      <TablePanel>
        <TableToolbar>
          <div className="flex items-center gap-2">
            <Activity className="text-muted-foreground size-4" />
            <h2 className="text-[13px] font-semibold">服务状态</h2>
          </div>
          <TableToolbarEnd>
            <Button
              size="sm"
              variant="outline"
              disabled={!canDeploy || !services.length || submitting}
              onClick={() => void prepare({ action: "START", services: services.map((service) => service.name) })}
            >
              <Play className="size-3.5" />
              启动全部
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!canDeploy || !services.length || submitting}
              onClick={() => void prepare({ action: "STOP", services: services.map((service) => service.name) })}
            >
              <Square className="size-3.5" />
              停止全部
            </Button>
          </TableToolbarEnd>
        </TableToolbar>

        {status.isLoading ? <TableLoading /> : null}
        {!status.isLoading && status.error ? <TableEmpty>服务状态加载失败，请稍后重试。</TableEmpty> : null}
        {!status.isLoading && !status.error && services.length === 0 ? <TableEmpty>暂无服务状态数据。</TableEmpty> : null}
        {!status.isLoading && !status.error && services.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>服务</TableHead>
                <TableHead>状态</TableHead>
                <TableHead>健康检查</TableHead>
                <TableHead className="text-right">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {services.map((service) => (
                <TableRow key={service.name}>
                  <TableCell className="font-medium">{SERVICE_LABELS[service.name] ?? service.name}</TableCell>
                  <TableCell>{stateLabel(service.state)}</TableCell>
                  <TableCell>
                    <Badge variant={service.health === "UP" ? "success" : "destructive"}>
                      {service.health === "UP" ? "正常" : "异常"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!canDeploy || submitting}
                        onClick={() => void prepare({ action: "START", services: [service.name] })}
                      >
                        启动
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!canDeploy || submitting}
                        onClick={() => void prepare({ action: "STOP", services: [service.name] })}
                      >
                        停止
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!canDeploy || submitting}
                        onClick={() => void prepare({ action: "RESTART", services: [service.name] })}
                      >
                        <RotateCw className="size-3.5" />
                        重启
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </TablePanel>

      <ConfirmDialog
        open={pending !== null}
        title={`确认${pendingLabel || "操作"}`}
        description={
          previewing
            ? "正在生成操作计划…"
            : `将按依赖顺序${pendingLabel || "操作"} ${pending?.services.length ?? 0} 个服务，并在每个服务健康检查通过后继续。`
        }
        confirmText={`确认${pendingLabel || "操作"}`}
        destructive={pending?.action === "STOP"}
        pending={previewing || submitting}
        onConfirm={() => void confirm()}
        onOpenChange={(open) => { if (!open && !submitting) setPending(null); }}
      />
    </div>
  );
}
