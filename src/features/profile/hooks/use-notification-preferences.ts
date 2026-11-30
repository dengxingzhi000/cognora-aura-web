"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { message } from "antd";

import { QUERY_KEYS } from "@/constants/query-keys";
import { toApiError } from "@/lib/api/envelope";
import { notificationApiService } from "@/lib/api/services/notification";
import type { NotificationPreferenceDTO } from "@/lib/api/contracts/notification";

export function useNotificationPreferences(userId?: string) {
  return useQuery({
    queryKey: QUERY_KEYS.NOTIFICATION.PREFERENCES(userId ?? ""),
    queryFn: () => notificationApiService.preferences.listByUser(userId as string),
    enabled: Boolean(userId),
  });
}

export interface SavePreferenceInput {
  userId: string;
  notificationType: string;
  channel: string;
  enabled: boolean;
  /** `null` clears the quiet-hours window; omit to keep an existing one. */
  quietHoursStart?: string | null;
  quietHoursEnd?: string | null;
  /** The persisted row, when the preference already exists. */
  existing?: NotificationPreferenceDTO;
}

/**
 * The backend upserts on (user, type, channel), so the first toggle and every
 * quiet-hours edit share this one mutation. Quiet hours are always sent as a
 * pair: `null` on both fields clears them.
 */
export function useSaveNotificationPreference() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      notificationType,
      channel,
      enabled,
      quietHoursStart,
      quietHoursEnd,
      existing,
    }: SavePreferenceInput) => {
      const payload: NotificationPreferenceDTO = {
        ...existing,
        userId,
        notificationType,
        channel,
        enabled,
        quietHoursStart: quietHoursStart ?? null,
        quietHoursEnd: quietHoursEnd ?? null,
      };
      if (existing?.id) {
        return notificationApiService.preferences.update(payload);
      }
      return notificationApiService.preferences.create(payload);
    },
    onSuccess: (_, variables) => {
      message.success("通知偏好已保存");
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATION.PREFERENCES(variables.userId),
      });
    },
    onError: (error) => message.error(toApiError(error).message),
  });
}

/** Deleting the row restores the documented default for that cell. */
export function useResetNotificationPreference() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id }: { id: string; userId: string }) =>
      notificationApiService.preferences.remove(id),
    onSuccess: (_, variables) => {
      message.success("已恢复默认设置");
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.NOTIFICATION.PREFERENCES(variables.userId),
      });
    },
    onError: (error) => message.error(toApiError(error).message),
  });
}