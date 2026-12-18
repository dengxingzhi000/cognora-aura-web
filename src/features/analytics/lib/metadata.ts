import type {
  DatasetFieldInput,
  DatasetInput,
  DimensionInput,
  FieldType,
  MetricInput,
} from "../types";

export function requiresMetric(fieldType?: FieldType | string): boolean {
  return fieldType === "METRIC";
}

export function resolveErrorMessage(error: unknown, fallback: string): string {
  const data = (
    error as { response?: { data?: { message?: string } } } | undefined
  )?.response?.data;
  return data?.message || fallback;
}

export function requiresDimension(fieldType?: FieldType | string): boolean {
  return fieldType === "DIMENSION";
}

export function buildDatasetInput(input: DatasetInput): DatasetInput {
  return {
    ...input,
    datasetCode: input.datasetCode.trim(),
    datasetName: input.datasetName.trim(),
    description: trimOrUndefined(input.description),
    sourceTable: trimOrUndefined(input.sourceTable),
    sourceConfig: trimOrUndefined(input.sourceConfig),
    status: input.status ?? 1,
    enabled: input.enabled ?? true,
    remark: trimOrUndefined(input.remark),
  };
}

export function buildMetricInput(input: MetricInput): MetricInput {
  return {
    ...input,
    metricCode: input.metricCode.trim(),
    metricName: input.metricName.trim(),
    description: trimOrUndefined(input.description),
    aggFunc: trimOrUndefined(input.aggFunc),
    expr: trimOrUndefined(input.expr),
    unit: trimOrUndefined(input.unit),
    format: trimOrUndefined(input.format),
    visible: input.visible ?? true,
    status: input.status ?? 1,
    sortOrder: input.sortOrder ?? 0,
    remark: trimOrUndefined(input.remark),
  };
}

export function buildDimensionInput(input: DimensionInput): DimensionInput {
  return {
    ...input,
    dimCode: input.dimCode.trim(),
    dimName: input.dimName.trim(),
    description: trimOrUndefined(input.description),
    parentDimId: trimOrUndefined(input.parentDimId),
    hierarchyLevel: input.hierarchyLevel ?? 1,
    isRequired: input.isRequired ?? false,
    dictCode: trimOrUndefined(input.dictCode),
    status: input.status ?? 1,
    remark: trimOrUndefined(input.remark),
  };
}

/**
 * 字段只能持有与自身类型匹配的元数据引用；切换类型时清掉另一侧的 ID，
 * 避免后端把上一个类型的引用继续挂着。
 */
export function buildFieldInput(
  input: DatasetFieldInput,
  datasetId: string,
): DatasetFieldInput {
  return {
    ...input,
    datasetId,
    fieldCode: input.fieldCode.trim(),
    fieldName: input.fieldName.trim(),
    description: trimOrUndefined(input.description),
    metricId: requiresMetric(input.fieldType)
      ? trimOrUndefined(input.metricId)
      : undefined,
    dimensionId: requiresDimension(input.fieldType)
      ? trimOrUndefined(input.dimensionId)
      : undefined,
    expr: trimOrUndefined(input.expr),
    isPartitionKey: input.isPartitionKey ?? false,
    isHidden: input.isHidden ?? false,
    isRequired: input.isRequired ?? false,
    sortOrder: input.sortOrder ?? 0,
    defaultValue: trimOrUndefined(input.defaultValue),
    status: input.status ?? 1,
    remark: trimOrUndefined(input.remark),
  };
}

function trimOrUndefined(value?: string | null): string | undefined {
  const text = (value ?? "").trim();
  return text.length > 0 ? text : undefined;
}
