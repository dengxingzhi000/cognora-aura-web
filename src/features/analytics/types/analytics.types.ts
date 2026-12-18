export type FieldType = 'METRIC' | 'DIMENSION' | 'CALCULATED'

export interface DatasetDefinition {
  id: string
  datasetCode: string
  datasetName: string
  description?: string
  datasetType: string
  sourceType: string
  sourceTable: string
  sourceConfig?: string
  enabled: boolean
  status: number
  remark?: string
}

export interface DatasetFieldDefinition {
  id: string
  datasetId: string
  fieldCode: string
  fieldName: string
  description?: string
  fieldType: FieldType
  dataType: string
  metricId?: string
  dimensionId?: string
  expr?: string
  isPartitionKey?: boolean
  isHidden?: boolean
  isRequired?: boolean
  sortOrder?: number
  defaultValue?: string
  status?: number
  remark?: string
}

export interface DatasetInput {
  datasetCode: string
  datasetName: string
  description?: string
  datasetType: string
  sourceType: string
  sourceTable?: string
  sourceConfig?: string
  status?: number
  enabled?: boolean
  remark?: string
}

export interface MetricDefinition {
  id: string
  metricCode: string
  metricName: string
  description?: string
  metricType: string
  dataType: string
  aggFunc?: string
  expr?: string
  unit?: string
  format?: string
  visible?: boolean
  status?: number
  sortOrder?: number
  remark?: string
}

export interface MetricInput {
  metricCode: string
  metricName: string
  description?: string
  metricType: string
  dataType: string
  aggFunc?: string
  expr?: string
  unit?: string
  format?: string
  visible?: boolean
  status?: number
  sortOrder?: number
  remark?: string
}

export interface DimensionDefinition {
  id: string
  dimCode: string
  dimName: string
  description?: string
  dimType: string
  dataType: string
  parentDimId?: string
  hierarchyLevel?: number
  isRequired?: boolean
  dictCode?: string
  status?: number
  remark?: string
}

export interface DimensionInput {
  dimCode: string
  dimName: string
  description?: string
  dimType: string
  dataType: string
  parentDimId?: string
  hierarchyLevel?: number
  isRequired?: boolean
  dictCode?: string
  status?: number
  remark?: string
}

export interface DatasetFieldInput {
  datasetId: string
  fieldCode: string
  fieldName: string
  description?: string
  fieldType: FieldType
  dataType: string
  metricId?: string
  dimensionId?: string
  expr?: string
  isPartitionKey?: boolean
  isHidden?: boolean
  isRequired?: boolean
  sortOrder?: number
  defaultValue?: string
  status?: number
  remark?: string
}

export interface DatasetQueryFilter {
  field: string
  operator:
    | 'EQ'
    | 'NE'
    | 'GT'
    | 'GTE'
    | 'LT'
    | 'LTE'
    | 'IN'
    | 'NOT_IN'
    | 'BETWEEN'
    | 'LIKE'
    | 'NOT_LIKE'
    | 'IS_NULL'
    | 'IS_NOT_NULL'
  values: string[]
}

export interface DatasetQueryOrderBy {
  field: string
  direction: 'ASC' | 'DESC'
}

export interface DatasetQueryRequest {
  datasetCode: string
  dimensions: string[]
  metrics: string[]
  filters: DatasetQueryFilter[]
  orderBy: DatasetQueryOrderBy[]
  limit?: number
}

export interface DatasetQueryColumn {
  code: string
  dataType: string
}

export interface DatasetQueryResult {
  datasetCode: string
  columns: DatasetQueryColumn[]
  rows: Array<Record<string, unknown>>
  rowCount: number
  limit: number
  elapsedMs: number
}

export interface PageData<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages: number
}
