"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import { Combobox } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/lib/toast";
import {
  BarChart3,
  ChartColumn,
  ChartNoAxesCombined,
  Download,
  LineChart,
  Link2,
  Play,
  Radar,
  RefreshCw,
  RotateCcw,
  ScatterChart,
  Table2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";
import { useAnalyticsQuery, useDatasetFields, useDatasets } from "../hooks";
import {
  buildTimeRangeFilter,
  detectTimeField,
  parseAnalyticsQuery,
  resolveTimeRangeSelection,
  sanitizeFilters,
  serializeAnalyticsQuery,
  validateFilters,
  validateOrderBy,
  TIME_RANGE_LABELS,
  TIME_RANGE_PRESETS,
  type AnalyticsQueryState,
  type TimeRangeSelection,
} from "../lib/query-state";
import type {
  DatasetQueryFilter,
  DatasetQueryOrderBy,
} from "../types";
import AnalyticsChart, { type AnalyticsChartType } from "./analytics-chart";
import AnalyticsResultTable, { downloadCsv, toCsv } from "./analytics-result-table";
import AnalyticsSummary from "./analytics-summary";
import QueryFilterBuilder from "./query-filter-builder";
import QueryOrderBy from "./query-order-by";

function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: Array<{
    value: T;
    label: string;
    icon?: ComponentType<{ className?: string }>;
    disabled?: boolean;
    title?: string;
  }>;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "border-[var(--color-border-secondary)] bg-[var(--color-brand-blue-light)] inline-flex items-center gap-0.5 rounded-lg border p-0.5",
        className,
      )}
    >
      {options.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={value === item.value}
            disabled={item.disabled}
            title={item.title}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors",
              value === item.value
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
              item.disabled && "cursor-not-allowed opacity-40",
            )}
          >
            {Icon && <Icon className="size-3.5" />}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="text-muted-foreground mb-1.5 text-xs font-medium tracking-[0.12em] uppercase">
        {label}
      </div>
      {children}
    </div>
  );
}

export default function AnalyticsWorkbench() {
  const searchParams = useSearchParams();
  // 分享链接在首屏一次性恢复；后续 URL 变化不再反向覆盖用户正在编辑的条件。
  const [initialQuery] = useState(() =>
    parseAnalyticsQuery(searchParams.toString()),
  );

  const datasetsQuery = useDatasets();
  const [datasetCode, setDatasetCode] = useState<string | undefined>(
    () => initialQuery?.datasetCode,
  );
  const [dimensions, setDimensions] = useState<string[]>(
    () => initialQuery?.dimensions ?? [],
  );
  const [metrics, setMetrics] = useState<string[]>(
    () => initialQuery?.metrics ?? [],
  );
  const [hasExplicitSelection, setHasExplicitSelection] = useState(() =>
    Boolean(
      initialQuery &&
        (initialQuery.dimensions.length > 0 || initialQuery.metrics.length > 0),
    ),
  );
  const [filters, setFilters] = useState<DatasetQueryFilter[]>(
    () => initialQuery?.filters ?? [],
  );
  const [orderBy, setOrderBy] = useState<DatasetQueryOrderBy[]>(
    () => initialQuery?.orderBy ?? [],
  );
  const [limit, setLimit] = useState(() => initialQuery?.limit ?? 1000);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [chartType, setChartType] = useState<AnalyticsChartType>("bar");
  const queryMutation = useAnalyticsQuery();

  const datasets = useMemo(
    () => datasetsQuery.data?.records ?? [],
    [datasetsQuery.data],
  );
  const activeDatasetCode = datasetCode ?? datasets[0]?.datasetCode;
  const selectedDataset = useMemo(
    () =>
      datasets.find((dataset) => dataset.datasetCode === activeDatasetCode),
    [datasets, activeDatasetCode],
  );
  const fieldsQuery = useDatasetFields(selectedDataset?.id);
  const fields = useMemo(() => fieldsQuery.data ?? [], [fieldsQuery.data]);

  const dimensionOptions = useMemo(
    () =>
      fields
        .filter((field) => !field.isHidden && field.fieldType !== "METRIC")
        .map((field) => ({
          label: `${field.fieldName} (${field.fieldCode})`,
          value: field.fieldCode,
        })),
    [fields],
  );
  const metricOptions = useMemo(
    () =>
      fields
        .filter((field) => !field.isHidden && field.fieldType === "METRIC")
        .map((field) => ({
          label: `${field.fieldName} (${field.fieldCode})`,
          value: field.fieldCode,
        })),
    [fields],
  );
  const labels = useMemo(
    () =>
      Object.fromEntries(
        fields.map((field) => [field.fieldCode, field.fieldName]),
      ),
    [fields],
  );

  const effectiveDimensions = useMemo(
    () =>
      hasExplicitSelection
        ? dimensions
        : dimensionOptions[0]
          ? [dimensionOptions[0].value]
          : [],
    [hasExplicitSelection, dimensions, dimensionOptions],
  );
  const effectiveMetrics = useMemo(
    () =>
      hasExplicitSelection
        ? metrics
        : metricOptions[0]
          ? [metricOptions[0].value]
          : [],
    [hasExplicitSelection, metrics, metricOptions],
  );

  const filterFields = useMemo(
    () =>
      fields.filter(
        (field) => !field.isHidden && field.fieldType !== "METRIC",
      ),
    [fields],
  );
  const timeField = useMemo(() => detectTimeField(fields), [fields]);
  const timeRange = useMemo(
    () => resolveTimeRangeSelection(filters, timeField),
    [filters, timeField],
  );
  const orderFields = useMemo(() => {
    const byCode = new Map(fields.map((field) => [field.fieldCode, field]));
    return [...effectiveDimensions, ...effectiveMetrics].map((code) => ({
      code,
      label: byCode.get(code)?.fieldName ?? code,
    }));
  }, [effectiveDimensions, effectiveMetrics, fields]);

  // 查询条件同步到地址栏，复制链接即可还原同一份视图。
  useEffect(() => {
    if (!selectedDataset) return;
    const state: AnalyticsQueryState = {
      datasetCode: selectedDataset.datasetCode,
      dimensions: effectiveDimensions,
      metrics: effectiveMetrics,
      filters,
      orderBy,
      limit,
    };
    const query = serializeAnalyticsQuery(state);
    window.history.replaceState(
      null,
      "",
      query ? `${window.location.pathname}?${query}` : window.location.pathname,
    );
  }, [
    selectedDataset,
    effectiveDimensions,
    effectiveMetrics,
    filters,
    orderBy,
    limit,
  ]);

  const resolvedChartType: AnalyticsChartType =
    (chartType === "radar" && effectiveMetrics.length < 3) ||
    (chartType === "scatter" && effectiveMetrics.length < 2)
      ? "bar"
      : chartType;

  const handleDatasetChange = (code: string) => {
    setDatasetCode(code);
    setHasExplicitSelection(false);
    setDimensions([]);
    setMetrics([]);
    setFilters([]);
    setOrderBy([]);
    queryMutation.reset();
  };

  const handleDimensionsChange = (values: string[]) => {
    // Keep the auto-selected metrics when the user first touches the
    // dimension picker, otherwise `hasExplicitSelection` would drop them.
    if (!hasExplicitSelection) {
      setMetrics(effectiveMetrics);
    }
    setHasExplicitSelection(true);
    setDimensions(values);
    setOrderBy((current) =>
      current.filter((order) =>
        [...values, ...effectiveMetrics].includes(order.field),
      ),
    );
  };

  const handleMetricsChange = (values: string[]) => {
    // Mirror of `handleDimensionsChange`: preserve the default dimension.
    if (!hasExplicitSelection) {
      setDimensions(effectiveDimensions);
    }
    setHasExplicitSelection(true);
    setMetrics(values);
    setOrderBy((current) =>
      current.filter((order) =>
        [...effectiveDimensions, ...values].includes(order.field),
      ),
    );
  };

  const applyTimeRange = (selection: TimeRangeSelection) => {
    if (!timeField || selection === "CUSTOM") return;
    setFilters((current) => {
      const rest = current.filter(
        (filter) => filter.field !== timeField.fieldCode,
      );
      return selection === "ALL"
        ? rest
        : [...rest, buildTimeRangeFilter(timeField, selection)];
    });
  };

  const resetConditions = () => {
    setFilters([]);
    setOrderBy([]);
  };

  const runQuery = () => {
    if (!selectedDataset) {
      toast.warning("请先选择数据集");
      return;
    }
    if (effectiveDimensions.length === 0 && effectiveMetrics.length === 0) {
      toast.warning("至少选择一个维度或指标");
      return;
    }
    const filterError = validateFilters(filters, filterFields);
    if (filterError) {
      toast.warning(filterError);
      return;
    }
    const orderError = validateOrderBy(orderBy, [
      ...effectiveDimensions,
      ...effectiveMetrics,
    ]);
    if (orderError) {
      toast.warning(orderError);
      return;
    }
    queryMutation.mutate({
      datasetCode: selectedDataset.datasetCode,
      dimensions: effectiveDimensions,
      metrics: effectiveMetrics,
      filters: sanitizeFilters(filters),
      orderBy,
      limit,
    });
  };

  const refreshMetadata = () => {
    datasetsQuery.refetch();
    fieldsQuery.refetch();
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("查询链接已复制");
    } catch {
      toast.error("复制失败，请手动复制地址栏链接");
    }
  };

  const error = datasetsQuery.error ?? fieldsQuery.error ?? queryMutation.error;
  const result = queryMutation.data;

  const exportCsv = () => {
    if (!result || result.rows.length === 0) return;
    downloadCsv(
      `${result.datasetCode}-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(result, labels),
    );
  };

  const dimensionText = effectiveDimensions.length
    ? effectiveDimensions.map((code) => labels[code] ?? code).join("、")
    : "全部维度";
  const metricText = effectiveMetrics.length
    ? effectiveMetrics.map((code) => labels[code] ?? code).join("、")
    : "全部指标";

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="数据洞察"
        title="数据分析"
        description="探索数据集、维度与指标，生成可分享的分析视图"
      />

      <Card>
        <CardHeader className="pb-0">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>查询设置</CardTitle>
              <CardDescription>
                选择数据集、维度与指标，运行即席查询
              </CardDescription>
            </div>
            <Badge variant="secondary">{datasets.length} 个数据集</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-12">
            <Field label="数据集" className="xl:col-span-3">
              <Combobox
                options={datasets.map((dataset) => ({
                  value: dataset.datasetCode,
                  label: dataset.datasetName + " (" + dataset.datasetCode + ")",
                  disabled: !dataset.enabled,
                }))}
                value={activeDatasetCode}
                onValueChange={handleDatasetChange}
                placeholder={datasetsQuery.isLoading ? "加载中…" : "选择数据集"}
                searchPlaceholder="搜索数据集"
              />
            </Field>
            <Field label="维度" className="xl:col-span-3">
              <MultiSelect
                placeholder={fieldsQuery.isLoading ? "加载中…" : "选择维度"}
                value={effectiveDimensions}
                onValueChange={handleDimensionsChange}
                options={dimensionOptions}
              />
            </Field>
            <Field label="指标" className="xl:col-span-3">
              <MultiSelect
                placeholder={fieldsQuery.isLoading ? "加载中…" : "选择指标"}
                value={effectiveMetrics}
                onValueChange={handleMetricsChange}
                options={metricOptions}
              />
            </Field>
            <Field label="行数上限" className="xl:col-span-1">
              <Input
                type="number"
                min={1}
                max={10000}
                step={100}
                value={limit}
                onChange={(event) => {
                  const parsed = Number(event.target.value);
                  setLimit(Number.isFinite(parsed) ? parsed : 0);
                }}
                aria-label="行数上限"
              />
            </Field>
            <div className="flex flex-wrap items-end gap-2 xl:col-span-2">
              <Button
                size="sm"
                disabled={queryMutation.isPending}
                onClick={runQuery}
              >
                <Play />
                运行查询
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                aria-label="复制查询链接"
                title="复制查询链接"
                onClick={copyLink}
              >
                <Link2 />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                aria-label="重置筛选与排序"
                title="重置筛选与排序"
                onClick={resetConditions}
              >
                <RotateCcw />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                aria-label="刷新元数据"
                title="刷新元数据"
                onClick={refreshMetadata}
              >
                <RefreshCw />
              </Button>
            </div>
          </div>

          <div className="border-[var(--color-border-secondary)] mt-4 border-t pt-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium">筛选条件</span>
                <Badge variant="secondary">{filters.length}</Badge>
              </div>
              {timeField && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground text-xs">
                    时间范围（{timeField.fieldName}）
                  </span>
                  <Select
                    value={timeRange}
                    onValueChange={(value) =>
                      applyTimeRange(value as TimeRangeSelection)
                    }
                  >
                    <SelectTrigger className="h-8 w-[120px] text-xs" aria-label="时间范围">
                      <SelectValue placeholder="时间范围" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">{TIME_RANGE_LABELS.ALL}</SelectItem>
                      {TIME_RANGE_PRESETS.map((preset) => (
                        <SelectItem key={preset} value={preset}>
                          {TIME_RANGE_LABELS[preset]}
                        </SelectItem>
                      ))}
                      <SelectItem value="CUSTOM" disabled>
                        {TIME_RANGE_LABELS.CUSTOM}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <QueryFilterBuilder
              fields={filterFields}
              value={filters}
              onChange={setFilters}
              disabled={!selectedDataset || queryMutation.isPending}
            />
          </div>

          <div className="border-[var(--color-border-secondary)] mt-4 border-t pt-3">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-xs font-medium">排序</span>
              <Badge variant="secondary">{orderBy.length}</Badge>
            </div>
            <QueryOrderBy
              fields={orderFields}
              value={orderBy}
              onChange={setOrderBy}
              disabled={!selectedDataset || queryMutation.isPending}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border-[var(--color-error)]/25 bg-[var(--color-error-soft)] text-[var(--color-error-text)] mt-3 rounded-lg border px-3 py-2 text-xs"
            >
              查询失败：{error.message}
            </div>
          )}
        </CardContent>
      </Card>

      {result ? (
        <>
          <AnalyticsSummary
            result={result}
            metrics={effectiveMetrics}
            labels={labels}
          />

          <Card className="gap-0 overflow-hidden py-0">
            <div className="border-[var(--color-border-secondary)] flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    aria-hidden
                    className="bg-primary size-2.5 rounded-[3px]"
                  />
                  <h3 className="text-sm font-semibold">分析结果</h3>
                  <Badge variant="secondary">{result.rowCount} 行</Badge>
                  <Badge variant="outline">{result.elapsedMs} ms</Badge>
                  {filters.length > 0 && (
                    <Badge variant="outline">{filters.length} 个筛选</Badge>
                  )}
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  按 {dimensionText} 分组 · 指标 {metricText} · 数据集{" "}
                  {result.datasetCode}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Segmented
                  value={view}
                  onChange={setView}
                  options={[
                    { value: "chart", label: "图表", icon: ChartColumn },
                    { value: "table", label: "表格", icon: Table2 },
                  ]}
                />
                {view === "chart" && (
                  <Segmented
                    value={resolvedChartType}
                    onChange={setChartType}
                    options={[
                      {
                        value: "bar",
                        label: "柱状",
                        icon: BarChart3,
                      },
                      {
                        value: "line",
                        label: "折线",
                        icon: LineChart,
                      },
                      {
                        value: "radar",
                        label: "雷达",
                        icon: Radar,
                        disabled: effectiveMetrics.length < 3,
                        title: "雷达图至少需要 3 个指标",
                      },
                      {
                        value: "scatter",
                        label: "散点",
                        icon: ScatterChart,
                        disabled: effectiveMetrics.length < 2,
                        title: "散点图至少需要 2 个指标",
                      },
                    ]}
                  />
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={result.rows.length === 0}
                  onClick={exportCsv}
                >
                  <Download />
                  导出 CSV
                </Button>
              </div>
            </div>

            {view === "chart" ? (
              <div className="p-4">
                <AnalyticsChart
                  result={result}
                  dimensions={effectiveDimensions}
                  metrics={effectiveMetrics}
                  labels={labels}
                  type={resolvedChartType}
                  loading={queryMutation.isPending}
                />
              </div>
            ) : (
              <AnalyticsResultTable
                key={`${result.datasetCode}-${result.rowCount}-${result.elapsedMs}`}
                result={result}
                labels={labels}
                loading={queryMutation.isPending}
              />
            )}
          </Card>
        </>
      ) : (
        <Card className="py-16">
          <div className="text-muted-foreground flex flex-col items-center gap-2 text-center">
            <div className="bg-[var(--color-brand-blue-light)] flex size-12 items-center justify-center rounded-lg">
              <ChartNoAxesCombined className="size-5" />
            </div>
            <p className="text-foreground text-sm font-medium">
              选择数据集与字段后运行查询
            </p>
            <p className="text-xs">图表或表格会显示在这里</p>
          </div>
        </Card>
      )}
    </div>
  );
}
