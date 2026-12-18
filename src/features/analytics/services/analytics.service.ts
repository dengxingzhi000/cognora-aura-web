import apiClient from '@/lib/api/client'
import type {
  DatasetDefinition,
  DatasetFieldDefinition,
  DatasetFieldInput,
  DatasetInput,
  DatasetQueryRequest,
  DatasetQueryResult,
  DimensionDefinition,
  DimensionInput,
  MetricDefinition,
  MetricInput,
  PageData,
} from '../types'

interface ApiEnvelope<T> {
  code: number
  message: string
  data: T
  timestamp: number
}

export interface AnalyticsListParams {
  page?: number
  size?: number
  keyword?: string
}

const ANALYTICS_BASE = '/scm-analytics/api/v1/analytics'

const get = <T>(url: string, params?: Record<string, unknown>) =>
  apiClient.get(url, { params }) as unknown as Promise<ApiEnvelope<T>>

const post = <T>(url: string, body: unknown) =>
  apiClient.post(url, body) as unknown as Promise<ApiEnvelope<T>>

const put = <T>(url: string, body: unknown) =>
  apiClient.put(url, body) as unknown as Promise<ApiEnvelope<T>>

const del = (url: string) =>
  apiClient.delete(url) as unknown as Promise<ApiEnvelope<void>>

const toListParams = (params?: AnalyticsListParams) => ({
  page: params?.page ?? 1,
  size: params?.size ?? 20,
  keyword: params?.keyword || undefined,
})

export const analyticsService = {
  listDatasets: async (params?: AnalyticsListParams) => {
    const response = await get<PageData<DatasetDefinition>>(
      `${ANALYTICS_BASE}/datasets`,
      toListParams({ size: 100, ...params }),
    )
    return response.data
  },

  createDataset: async (data: DatasetInput) => {
    const response = await post<DatasetDefinition>(`${ANALYTICS_BASE}/datasets`, data)
    return response.data
  },

  updateDataset: async (id: string, data: DatasetInput) => {
    const response = await put<DatasetDefinition>(`${ANALYTICS_BASE}/datasets/${id}`, data)
    return response.data
  },

  deleteDataset: async (id: string) => {
    await del(`${ANALYTICS_BASE}/datasets/${id}`)
  },

  listFields: async (datasetId: string) => {
    const response = await get<DatasetFieldDefinition[]>(
      `${ANALYTICS_BASE}/datasets/${datasetId}/fields`,
    )
    return response.data
  },

  createField: async (datasetId: string, data: DatasetFieldInput) => {
    const response = await post<DatasetFieldDefinition>(
      `${ANALYTICS_BASE}/datasets/${datasetId}/fields`,
      data,
    )
    return response.data
  },

  updateField: async (datasetId: string, id: string, data: DatasetFieldInput) => {
    const response = await put<DatasetFieldDefinition>(
      `${ANALYTICS_BASE}/datasets/${datasetId}/fields/${id}`,
      data,
    )
    return response.data
  },

  deleteField: async (datasetId: string, id: string) => {
    await del(`${ANALYTICS_BASE}/datasets/${datasetId}/fields/${id}`)
  },

  listMetrics: async (params?: AnalyticsListParams) => {
    const response = await get<PageData<MetricDefinition>>(
      `${ANALYTICS_BASE}/metrics`,
      toListParams(params),
    )
    return response.data
  },

  createMetric: async (data: MetricInput) => {
    const response = await post<MetricDefinition>(`${ANALYTICS_BASE}/metrics`, data)
    return response.data
  },

  updateMetric: async (id: string, data: MetricInput) => {
    const response = await put<MetricDefinition>(`${ANALYTICS_BASE}/metrics/${id}`, data)
    return response.data
  },

  deleteMetric: async (id: string) => {
    await del(`${ANALYTICS_BASE}/metrics/${id}`)
  },

  listDimensions: async (params?: AnalyticsListParams) => {
    const response = await get<PageData<DimensionDefinition>>(
      `${ANALYTICS_BASE}/dimensions`,
      toListParams(params),
    )
    return response.data
  },

  createDimension: async (data: DimensionInput) => {
    const response = await post<DimensionDefinition>(
      `${ANALYTICS_BASE}/dimensions`,
      data,
    )
    return response.data
  },

  updateDimension: async (id: string, data: DimensionInput) => {
    const response = await put<DimensionDefinition>(
      `${ANALYTICS_BASE}/dimensions/${id}`,
      data,
    )
    return response.data
  },

  deleteDimension: async (id: string) => {
    await del(`${ANALYTICS_BASE}/dimensions/${id}`)
  },

  query: async (request: DatasetQueryRequest) => {
    const response = await post<DatasetQueryResult>(`${ANALYTICS_BASE}/query`, request)
    return response.data
  },
}
