'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { message } from 'antd'
import { userService } from '../services/user.service'
import type {
  BatchUserMode,
  BatchUserResult,
  LoginHistoryQuery,
  PageParams,
  UserImportSummary,
  UserSession,
} from '../types'

export function useUserList(params?: PageParams) {
  return useQuery({ queryKey: ['users', 'list', params], queryFn: () => userService.list(params) })
}
export function useUserDetail(id: string) {
  return useQuery({
    queryKey: ['users', 'detail', id],
    queryFn: () => userService.getById(id),
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  })
}
export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (data: Parameters<typeof userService.create>[0]) => userService.create(data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); message.success('创建成功') } })
}
export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, data }: { id: string; data: Parameters<typeof userService.update>[1] }) => userService.update(id, data), onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); message.success('更新成功') } })
}
export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: string) => userService.delete(id), onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); message.success('删除成功') } })
}
export function useResetUserPassword() {
  return useMutation({ mutationFn: (id: string) => userService.resetPassword(id), onSuccess: () => { message.success('密码已重置') } })
}
export function useLockUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, lock, reason, durationMinutes }: {
      id: string
      lock: boolean
      reason?: string
      durationMinutes?: number
    }) => userService.lock(id, lock, { reason, durationMinutes }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); message.success('状态已更新') },
  })
}
export function useDisableUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => userService.disable(id, reason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); message.success('账号已禁用') },
  })
}
export function useGrantUserRoles() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: ({ id, roleIds }: { id: string; roleIds: string[] }) => userService.grantRoles(id, roleIds), onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); message.success('角色已更新') } })
}
export function useForceLogoutUser() {
  return useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => userService.forceLogout(id, reason), onSuccess: () => { message.success('用户已强制下线') } })
}
export function useUserStatistics(id: string | null) {
  return useQuery({ queryKey: ['users', 'statistics', id], queryFn: () => userService.statistics(id as string), enabled: !!id })
}

export function useBatchUserOperation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      mode: BatchUserMode
      ids: string[]
      options: { deptId?: string; roleIds?: string[]; reason?: string }
    }): Promise<BatchUserResult> => userService.batch(input.mode, input),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['users'] })
      message.success(`已处理 ${result.succeeded} 个用户`)
    },
  })
}

export function useDownloadImportTemplate() {
  return useMutation({ mutationFn: () => userService.importTemplate() })
}

export function useImportUsers() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { file: File; dryRun: boolean }): Promise<UserImportSummary> =>
      userService.importUsers(input),
    onSuccess: (result) => {
      if (!result.failed) message.success(`已导入 ${result.created} 个用户`)
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

export function useExportUsers() {
  return useMutation({
    mutationFn: (input: { params?: PageParams; includeSensitive: boolean }): Promise<Blob> =>
      userService.exportUsers(input),
  })
}

export function useUserLoginHistory(id: string, query: LoginHistoryQuery, enabled: boolean) {
  return useQuery({
    queryKey: ['users', 'login-history', id, query],
    queryFn: () => userService.loginHistory(id, query),
    enabled: enabled && !!id,
  })
}

export function useUserSessions(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ['users', 'sessions', id],
    queryFn: () => userService.sessions(id),
    enabled: enabled && !!id,
  })
}

export function useRevokeUserSession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { id: string; sessionId: string; reason?: string }) =>
      userService.revokeSession(input.id, input.sessionId, input.reason),
    onSuccess: () => {
      message.success('会话已下线')
      qc.invalidateQueries({ queryKey: ['users', 'sessions'] })
    },
  })
}
