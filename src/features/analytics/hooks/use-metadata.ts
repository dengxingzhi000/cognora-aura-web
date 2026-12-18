'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  analyticsService,
  type AnalyticsListParams,
} from '../services/analytics.service'
import type {
  DatasetFieldInput,
  DatasetInput,
  DimensionInput,
  MetricInput,
} from '../types'

export function useDatasetList(params: AnalyticsListParams) {
  return useQuery({
    queryKey: ['analytics', 'datasets', 'list', params],
    queryFn: () => analyticsService.listDatasets(params),
    staleTime: 60 * 1000,
  })
}

export function useCreateDataset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: DatasetInput) => analyticsService.createDataset(data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'datasets'] }),
  })
}

export function useUpdateDataset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: DatasetInput }) =>
      analyticsService.updateDataset(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'datasets'] }),
  })
}

export function useDeleteDataset() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => analyticsService.deleteDataset(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'datasets'] }),
  })
}

export function useCreateDatasetField(datasetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: DatasetFieldInput) =>
      analyticsService.createField(datasetId, data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['analytics', 'fields', datasetId],
      }),
  })
}

export function useUpdateDatasetField(datasetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: DatasetFieldInput }) =>
      analyticsService.updateField(datasetId, id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['analytics', 'fields', datasetId],
      }),
  })
}

export function useDeleteDatasetField(datasetId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => analyticsService.deleteField(datasetId, id),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['analytics', 'fields', datasetId],
      }),
  })
}

export function useMetricList(params: AnalyticsListParams) {
  return useQuery({
    queryKey: ['analytics', 'metrics', 'list', params],
    queryFn: () => analyticsService.listMetrics(params),
    staleTime: 60 * 1000,
  })
}

export function useCreateMetric() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: MetricInput) => analyticsService.createMetric(data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'metrics'] }),
  })
}

export function useUpdateMetric() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: MetricInput }) =>
      analyticsService.updateMetric(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'metrics'] }),
  })
}

export function useDeleteMetric() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => analyticsService.deleteMetric(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'metrics'] }),
  })
}

export function useDimensionList(params: AnalyticsListParams) {
  return useQuery({
    queryKey: ['analytics', 'dimensions', 'list', params],
    queryFn: () => analyticsService.listDimensions(params),
    staleTime: 60 * 1000,
  })
}

export function useCreateDimension() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: DimensionInput) => analyticsService.createDimension(data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'dimensions'] }),
  })
}

export function useUpdateDimension() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: DimensionInput }) =>
      analyticsService.updateDimension(id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'dimensions'] }),
  })
}

export function useDeleteDimension() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => analyticsService.deleteDimension(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics', 'dimensions'] }),
  })
}
