"use client";

import { useUIStore } from "@/stores/ui-store";

import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, type StatusType } from "@/components/ui/status-badge";
import { Textarea } from "@/components/ui/textarea";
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
  TablePanel,
  TablePagination,
  TableToolbar,
  TableToolbarEnd,
} from "@/components/ui/table-shell";

/*
 * Contract gallery for the Enterprise Premium system. Every value on this page
 * comes from a token, so the page is the regression test: if a swatch or a
 * control looks wrong here, it is wrong on all 100+ screens too.
 *
 * Dark mode: use the theme switch in the header. Nothing here is theme-aware
 * by hand — that is the point.
 */

const SURFACES: Array<{ name: string; token: string; note: string }> = [
  { name: "background", token: "--color-bg-layout", note: "页面画布" },
  { name: "surface", token: "--color-bg-container", note: "卡片" },
  { name: "surface-secondary", token: "--color-bg-sunken", note: "次级容器" },
  { name: "surface-tertiary", token: "--color-bg-tertiary", note: "输入井" },
  { name: "surface-hover", token: "--color-bg-hover", note: "Hover" },
];

const TEXT_TOKENS: Array<{ name: string; token: string }> = [
  { name: "foreground", token: "--color-text" },
  { name: "foreground-secondary", token: "--color-text-secondary" },
  { name: "foreground-tertiary", token: "--color-text-tertiary" },
];

/**
 * Each tone carries three tokens, because that is how components use it: a 10%
 * tint behind text of the same hue, plus one solid dot for the legend. Large
 * solid fills would contradict §2.4 of the spec.
 */
const STATUS: Array<{
  tone: StatusType;
  label: string;
  solid: string;
  soft: string;
  text: string;
}> = [
  {
    tone: "success",
    label: "已完成",
    solid: "--color-success",
    soft: "--color-success-soft",
    text: "--color-success-text",
  },
  {
    tone: "warning",
    label: "待审核",
    solid: "--color-warning",
    soft: "--color-warning-soft",
    text: "--color-warning-text",
  },
  {
    tone: "danger",
    label: "异常",
    solid: "--color-error",
    soft: "--color-error-soft",
    text: "--color-error-text",
  },
  {
    tone: "info",
    label: "处理中",
    solid: "--color-info",
    soft: "--color-info-soft",
    text: "--color-info-text",
  },
  {
    // 中性态没有"soft"色相,用凹陷表面 + 次级文字承接。
    tone: "neutral",
    label: "草稿",
    solid: "--color-text-tertiary",
    soft: "--color-bg-sunken",
    text: "--color-text-secondary",
  },
];

const TYPE_SCALE: Array<{ name: string; cls: string; size: string }> = [
  { name: "display", cls: "text-3xl font-semibold tracking-[-0.02em]", size: "30 / 600" },
  { name: "heading-1", cls: "text-2xl font-semibold tracking-[-0.02em]", size: "24 / 600" },
  { name: "heading-2", cls: "text-xl font-semibold tracking-[-0.01em]", size: "20 / 600" },
  { name: "heading-3", cls: "text-base font-semibold tracking-[-0.01em]", size: "16 / 600" },
  { name: "body", cls: "text-sm", size: "14 / 400" },
  { name: "body-medium", cls: "text-sm font-medium", size: "14 / 500" },
  { name: "label", cls: "text-sm font-medium", size: "13 / 500" },
  { name: "caption", cls: "text-xs", size: "12 / 400" },
  { name: "micro", cls: "text-xs", size: "11 / 400" },
];

const ROWS = [
  { no: "PO-2026-0041", supplier: "华东精密制造", qty: 128, amount: 84_600, status: "pending" as StatusType, label: "待审核", at: "2026-12-01 09:24" },
  { no: "PO-2026-0042", supplier: "南方包材集团", qty: 640, amount: 12_480, status: "info" as StatusType, label: "处理中", at: "2026-12-02 11:02" },
  { no: "PO-2026-0043", supplier: "北方电子元件", qty: 96, amount: 231_900, status: "success" as StatusType, label: "已完成", at: "2026-12-03 16:47" },
  { no: "PO-2026-0044", supplier: "西部物流服务", qty: 12, amount: 8_200, status: "danger" as StatusType, label: "异常", at: "2026-12-04 08:15" },
];

const currency = (value: number) => `¥${value.toLocaleString("zh-CN")}`;

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold tracking-[-0.01em] text-foreground">
          {title}
        </h2>
        {note && (
          <p className="text-muted-foreground text-xs">{note}</p>
        )}
      </div>
      {children}
    </section>
  );
}

const DENSITIES = [
  { value: "default", label: "标准" },
  { value: "compact", label: "紧凑" },
  { value: "loose", label: "宽松" },
] as const;

export default function DesignSystemPage() {
  const { density, setDensity } = useUIStore();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="设计系统 v1.0.0"
        title="企业级组件契约"
        description="令牌、字体、控件与表格的唯一对照页。切换右上角主题开关检查深色。"
        actions={
          // 密度开关:ui-store 里的 density 落到 <html data-density>,表格度量随之
          // 换一套令牌。这里给它一个入口,否则那个状态没有任何地方能改。
          <div className="flex items-center gap-0.5 rounded-sm border border-[var(--color-border)] bg-card p-0.5">
            {DENSITIES.map((d) => (
              <button
                key={d.value}
                type="button"
                aria-pressed={density === d.value}
                onClick={() => setDensity(d.value)}
                className={
                  density === d.value
                    ? "rounded-xs bg-[var(--color-primary-bg)] px-2.5 py-1 text-xs font-medium text-[var(--color-primary-text)]"
                    : "rounded-xs px-2.5 py-1 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]"
                }
              >
                {d.label}
              </button>
            ))}
          </div>
        }
      />

      <Section title="表面阶梯" note="只有容器是纯白，画布、侧边栏和页头共用一层浅灰。">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {SURFACES.map((s) => (
            <div
              key={s.token}
              className="overflow-hidden rounded-lg border border-[var(--color-border)]"
            >
              <div
                className="h-14 border-b border-[var(--color-border)]"
                style={{ background: `var(${s.token})` }}
              />
              <div className="bg-card px-3 py-2">
                <p className="text-xs font-medium text-foreground">{s.name}</p>
                <p className="text-muted-foreground font-mono text-xs">
                  {s.token}
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">{s.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="品牌与状态" note="info 是蓝色，不与品牌靛紫混用。">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              tone: "primary" as const,
              solid: "--color-primary",
              soft: "--color-primary-soft",
              text: "--color-primary-text",
            },
            ...STATUS,
          ].map((s) => (
            <div
              key={s.tone}
              className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-card"
            >
              <div
                className="flex h-14 items-center gap-2 px-3 text-sm font-medium"
                style={{ background: `var(${s.soft})`, color: `var(${s.text})` }}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: `var(${s.solid})` }}
                />
                {s.tone}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-[var(--color-border)] px-3 py-2">
                {"label" in s ? (
                  <StatusBadge status={s.tone} label={s.label} />
                ) : (
                  <span className="text-xs font-medium">主色</span>
                )}
                <span className="text-muted-foreground font-mono text-xs">
                  {s.soft.replace("--color-", "")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="字体阶梯" note="正文 14px；数字一律 tabular-nums。">
        <div className="divide-y divide-[var(--color-border)] overflow-hidden rounded-lg border border-[var(--color-border)] bg-card">
          {TYPE_SCALE.map((t) => (
            <div
              key={t.name}
              className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5"
            >
              <span className={t.cls}>供应链管理平台 SCM Platform 1,284</span>
              <span className="text-muted-foreground font-mono text-xs">
                {t.name} · {t.size}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="按钮" note="一个页面只有一个主 CTA；图标按钮必须有 aria-label。">
        <div className="space-y-3 rounded-lg border border-[var(--color-border)] bg-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button>新建订单</Button>
            <Button variant="secondary">次级操作</Button>
            <Button variant="outline">导出</Button>
            <Button variant="ghost">取消</Button>
            <Button variant="destructive">作废</Button>
            <Button variant="link">查看规则</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="xs">xs 28</Button>
            <Button size="sm">sm 32</Button>
            <Button>md 36</Button>
            <Button size="lg">lg 40</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button disabled>禁用</Button>
            <Button variant="outline" disabled>
              禁用
            </Button>
            <Button variant="ghost" disabled>
              禁用
            </Button>
          </div>
        </div>
      </Section>

      <Section title="状态徽章" note="颜色不单独表达状态，标签文字始终在场。">
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-border)] bg-card p-4">
          {STATUS.map((s) => (
            <StatusBadge key={s.tone} status={s.tone} label={s.label} />
          ))}
        </div>
      </Section>

      <Section title="表单控件" note="高度 36、圆角 6；错误必须带文字说明。">
        <div className="grid gap-4 rounded-lg border border-[var(--color-border)] bg-card p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ds-name">供应商名称</Label>
            <Input id="ds-name" placeholder="请输入供应商名称" />
            <p className="text-muted-foreground text-xs">
              必填，最多 60 个字符。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ds-err">采购单号</Label>
            <Input id="ds-err" defaultValue="PO-2026-00" aria-invalid />
            <p className="text-xs text-[var(--color-error)]">
              单号长度不足，需 10 位以上。
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ds-disabled">结算方式</Label>
            <Input id="ds-disabled" defaultValue="月结 30 天" disabled />
          </div>
          <div className="space-y-1.5">
            <Label>仓库</Label>
            <Select>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="选择仓库" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sh">上海中心仓</SelectItem>
                <SelectItem value="gz">广州分仓</SelectItem>
                <SelectItem value="cd">成都分仓</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="ds-note">备注</Label>
            <Textarea id="ds-note" placeholder="给供应商的补充说明" />
          </div>
        </div>
      </Section>

      <Section title="卡片" note="实色背景 + 1px 边框，不给普通卡片加阴影或悬浮动效。">
        <div className="grid gap-3 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>本月采购金额</CardTitle>
              <CardDescription>较上月下降 4.2%</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-[-0.02em] tabular-nums">
                ¥1,284,600
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>待审批采购单</CardTitle>
              <CardDescription>超过 24 小时未处理会触发提醒</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-[-0.02em] tabular-nums">
                18
              </p>
            </CardContent>
          </Card>
        </div>
      </Section>

      <Section
        title="数据表格"
        note="表头 40、行 44、单元格 12；紧凑档 36/36。用侧边栏的密度设置切换。"
      >
        <TablePanel>
          <TableToolbar>
            <Input placeholder="搜索采购单号" className="h-8 w-56 text-sm" />
            <TableToolbarEnd>
              <span className="text-muted-foreground text-xs">
                共 {ROWS.length} 张采购单
              </span>
            </TableToolbarEnd>
          </TableToolbar>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-[200px]">采购单</TableHead>
                <TableHead>供应商</TableHead>
                <TableHead numeric>数量</TableHead>
                <TableHead numeric>金额</TableHead>
                <TableHead className="text-center">状态</TableHead>
                <TableHead>创建时间</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ROWS.map((r) => (
                <TableRow key={r.no}>
                  <TableCell>
                    <span className="font-mono text-xs font-semibold">
                      {r.no}
                    </span>
                  </TableCell>
                  <TableCell>{r.supplier}</TableCell>
                  <TableCell numeric>{r.qty.toLocaleString("zh-CN")}</TableCell>
                  <TableCell numeric className="font-semibold">
                    {currency(r.amount)}
                  </TableCell>
                  <TableCell className="text-center">
                    <StatusBadge status={r.status} label={r.label} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{r.at}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePagination
            page={1}
            pageSize={20}
            total={ROWS.length}
            pageCount={1}
            onPageChange={() => {}}
          />
        </TablePanel>
      </Section>

      <Section title="空态与加载" note="空态给方向，加载用骨架而不是转圈。">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="overflow-hidden rounded-lg border border-[var(--color-border)] bg-card">
            <TableEmpty>还没有采购单。新建一张采购单开始跟踪交付。</TableEmpty>
          </div>
          <div className="rounded-lg border border-[var(--color-border)] bg-card p-4">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-4/5" />
          </div>
        </div>
      </Section>
    </div>
  );
}
