export interface User {
  id: string
  username: string
  displayName: string
  email: string
  phone?: string
  idCard?: string
  avatar?: string
  timezone?: string
  userLevel?: number
  accountType?: number
  loginAttempts?: number
  lockedUntil?: string
  lockReason?: string
  passwordExpireTime?: string
  forceChangePassword?: boolean
  twoFactorEnabled?: boolean
  lastLoginTime?: string
  lastLoginIp?: string
  version?: number
  permissions?: string[]
  remark?: string
  status: 'active' | 'disabled' | 'locked'
  roles: string[]
  roleIds?: string[]
  deptId?: string
  deptName?: string
  createdAt: string
  updatedAt: string
}

export interface Role {
  id: string
  name: string
  code: string
  description?: string
  status: 'active' | 'disabled'
  permissionIds: string[]
  roleLevel: number
  dataScope: number
  roleType?: string
  roleCategory?: string
  sortOrder?: number
  userCount: number
  createdAt: string
}

export interface Permission {
  id: string
  name: string
  code: string
  type: 'directory' | 'menu' | 'button' | 'data'
  parentId: string | null
  icon?: string
  path?: string
  apiPath?: string
  httpMethod?: string
  sort: number
  status: 'active' | 'disabled'
  visible?: boolean
  children?: Permission[]
}

export interface Department {
  id: string
  name: string
  code: string
  parentId: string | null
  sort: number
  status: 'active' | 'disabled'
  leaderId?: string
  leaderName?: string
  phone?: string
  email?: string
  userCount?: number
  children?: Department[]
}

export interface DictType {
  id: string
  name: string
  code: string
  description?: string
  status: 'active' | 'disabled'
  itemCount: number
  sortOrder?: number
  isSystem?: boolean
}

export interface DictItem {
  id: string
  dictTypeId: string
  dictCode?: string
  label: string
  value: string
  sort: number
  status: 'active' | 'disabled'
  isDefault?: boolean
  remark?: string
}

export interface PageParams {
  current?: number
  pageSize?: number
  keyword?: string
  status?: string
}

export interface PageResult<T> {
  records: T[]
  total: number
  current: number
  pageSize: number
  pages: number
}

export interface ResetPasswordResult {
  temporaryPassword?: string | null
  mustChangePassword: boolean
  expiresAt?: string | null
}

export type BatchUserMode = 'enable' | 'disable' | 'delete' | 'transfer-dept' | 'grant-roles'

export interface BatchUserRowResult {
  userId: string
  success: boolean
  code?: number | null
  message?: string | null
}

export interface BatchUserResult {
  total: number
  succeeded: number
  failed: number
  results: BatchUserRowResult[]
}

export interface UserImportRowError {
  rowNumber: number
  username?: string | null
  code?: number | null
  message?: string | null
}

export interface UserImportSummary {
  total: number
  created: number
  failed: number
  errors: UserImportRowError[]
}

export interface LoginHistoryEntry {
  id: string
  userId: string
  username?: string
  operationType: 'LOGIN' | 'LOGIN_FAILURE' | 'LOGOUT'
  status?: number
  ipAddress?: string
  errorMsg?: string
  createdAt: string
}

export interface LoginHistoryQuery {
  page: number
  size: number
  operationType?: LoginHistoryEntry['operationType']
  startTime?: string
  endTime?: string
}

export interface UserSession {
  sessionId: string
  deviceName?: string
  deviceType?: 'web' | 'mobile' | 'desktop'
  ip?: string
  location?: string
  userAgent?: string
  lastActiveAt?: string
  current: boolean
}
