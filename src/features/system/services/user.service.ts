import { systemService } from "@/lib/api/services/system";
import type {
  BatchOperationResult,
  BatchUserRequest,
  LoginHistoryDTO,
  LoginHistoryQuery,
  ResetPasswordResponse,
  UserImportResult,
  UserQuery,
  UserSessionDTO,
} from "@/lib/api/contracts/system";
import {
  toPageResult,
  toUser,
  toUserPayload,
  type UserFormInput,
} from "../lib/mappers";
import type {
  BatchUserMode,
  BatchUserResult,
  LoginHistoryEntry,
  LoginHistoryQuery as UiLoginHistoryQuery,
  PageParams,
  PageResult,
  ResetPasswordResult,
  User,
  UserImportSummary,
  UserSession,
} from "../types";

const toUserStatus = (status?: string): number | undefined => {
  if (status === "active") return 1;
  if (status === "disabled") return 0;
  if (status === "locked") return 2;
  return undefined;
};

const toUserQuery = (params?: PageParams): UserQuery | undefined => {
  if (!params) return undefined
  return {
    page: params.current ?? 1,
    size: params.pageSize ?? 20,
    username: params.keyword,
    status: toUserStatus(params.status),
  }
}

export const userService = {
  list: async (params?: PageParams): Promise<PageResult<User>> => {
    const page = await systemService.users.list(toUserQuery(params));
    return toPageResult(page, toUser);
  },

  getById: async (id: string): Promise<User> =>
    toUser(await systemService.users.getById(id)),

  create: async (data: UserFormInput): Promise<void> => {
    const payload = toUserPayload(data);
    Reflect.deleteProperty(payload, "id");
    delete payload.status;
    await systemService.users.create(payload);
  },

  update: async (id: string, data: UserFormInput): Promise<void> => {
    const payload = toUserPayload(data);
    Reflect.deleteProperty(payload, "id");
    delete payload.status;
    delete payload.roleIds;
    delete payload.password;
    Reflect.deleteProperty(payload, "username");
    delete payload.deptName;
    await systemService.users.update(id, payload);
  },

  delete: async (id: string): Promise<void> => {
    await systemService.users.delete(id);
  },

  resetPassword: async (id: string): Promise<ResetPasswordResult> => {
    const result: ResetPasswordResponse = await systemService.users.resetPassword(id);
    return result;
  },

  grantRoles: (id: string, roleIds: string[]): Promise<void> =>
    systemService.users.grantRoles(id, roleIds),

  lock: (id: string, lock: boolean, options?: { reason?: string; durationMinutes?: number }): Promise<void> =>
    lock
      ? systemService.users.lock(id, {
          reason: options?.reason,
          durationMinutes: options?.durationMinutes ?? 60,
        })
      : systemService.users.unlock(id),

  disable: (id: string, reason: string): Promise<void> =>
    systemService.users.disable(id, reason),

  forceLogout: (id: string, reason: string): Promise<void> =>
    systemService.users.forceLogout(id, reason),

  temporaryRoles: (id: string): Promise<Array<Record<string, unknown>>> =>
    systemService.users.temporaryRoles(id),

  batch: async (
    mode: BatchUserMode,
    input: { ids: string[]; options: { deptId?: string; roleIds?: string[]; reason?: string } },
  ): Promise<BatchUserResult> => {
    const request: BatchUserRequest = {
      ids: input.ids,
      deptId: input.options.deptId,
      roleIds: input.options.roleIds,
      reason: input.options.reason,
    };
    const result: BatchOperationResult = await systemService.users.batch(mode, request);
    return result;
  },

  importTemplate: (): Promise<Blob> =>
    systemService.users.importTemplate().then((response) => response as unknown as Blob),

  importUsers: async (input: { file: File; dryRun: boolean }): Promise<UserImportSummary> => {
    const result: UserImportResult = await systemService.users.importUsers(input.file, input.dryRun);
    return result;
  },

  exportUsers: (input: { params?: PageParams; includeSensitive: boolean }): Promise<Blob> =>
    systemService.users.exportUsers(toUserQuery(input.params), input.includeSensitive)
      .then((response) => response as unknown as Blob),

  loginHistory: async (
    id: string,
    query: UiLoginHistoryQuery,
  ): Promise<PageResult<LoginHistoryEntry>> => {
    const apiQuery: LoginHistoryQuery = {
      page: query.page,
      size: query.size,
      operationType: query.operationType,
      startTime: query.startTime,
      endTime: query.endTime,
    };
    const page = await systemService.users.loginHistory(id, apiQuery);
    const records: LoginHistoryEntry[] = page.records.map((entry: LoginHistoryDTO) => ({
      ...entry,
      createdAt: entry.createTime,
    }));
    return {
      records,
      total: page.total,
      current: page.pageNum,
      pageSize: page.pageSize,
      pages: page.pages,
    };
  },

  sessions: async (id: string): Promise<UserSession[]> => {
    const sessions: UserSessionDTO[] = await systemService.users.sessions(id);
    return sessions;
  },

  revokeSession: (id: string, sessionId: string, reason?: string): Promise<number> =>
    systemService.users.revokeSession(id, sessionId, reason),

  statistics: (id: string): Promise<Record<string, unknown>> =>
    systemService.users.statistics(id),
};
