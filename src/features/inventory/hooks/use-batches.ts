'use client'

import { useQuery } from '@tanstack/react-query'

import { inventoryApiService } from '@/lib/api/services/inventory'
import type { InvBatchQueryRequest } from '@/lib/api/contracts/inventory'
import { toBatchPage, toBatchStats } from '../lib/mappers'
import type { BatchQueryParams } from '../types'

const toRequest = (params: BatchQueryParams): InvBatchQueryRequest => ({
  page: params.current,
  size: params.pageSize,
  warehouseId: params.warehouseId,
  batchCode: params.batchCode,
  withinDays: params.withinDays,
  hasAvailable: params.hasAvailable,
})

export function useBatches(params: BatchQueryParams) {
  return useQuery({
    queryKey: ['inventory', 'batches', params],
    queryFn: async () =>
      toBatchPage(await inventoryApiService.queryBatches(toRequest(params))),
  })
}

export function useBatchStats(params: BatchQueryParams) {
  return useQuery({
    queryKey: ['inventory', 'batches', 'stats', params],
    queryFn: async () =>
      toBatchStats(await inventoryApiService.batchStats(toRequest(params))),
  })
}