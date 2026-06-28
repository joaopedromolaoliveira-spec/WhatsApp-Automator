import { useQuery, useMutation } from "@tanstack/react-query";
import {
  getMe,
  getGetMeQueryKey,
  getGetMeQueryOptions,
  getWhatsappStatus,
  getGetWhatsappStatusQueryKey,
  getWhatsappQr,
  getGetWhatsappQrQueryKey,
  listConversations,
  getListConversationsQueryKey,
  getConversation,
  getGetConversationQueryKey,
  getDashboardStats,
  getGetDashboardStatsQueryKey,
  getRecentConversations,
  getGetRecentConversationsQueryKey,
  getAiConfig,
  getGetAiConfigQueryKey,
  listKnowledgeItems,
  getListKnowledgeItemsQueryKey,
  listPlans,
  getListPlansQueryKey,
  getSubscription,
  getGetSubscriptionQueryKey,
  adminListUsers,
  getAdminListUsersQueryKey,
} from "@workspace/api-client-react";
import type {
  UseQueryOptions,
  QueryKey,
} from "@tanstack/react-query";
import type { ListConversationsParams, AdminListUsersParams } from "@workspace/api-client-react";

// Re-export query key helpers for invalidation
export {
  getGetMeQueryKey,
  getGetWhatsappStatusQueryKey,
  getGetWhatsappQrQueryKey,
  getListConversationsQueryKey,
  getGetConversationQueryKey,
  getGetDashboardStatsQueryKey,
  getGetRecentConversationsQueryKey,
  getGetAiConfigQueryKey,
  getListKnowledgeItemsQueryKey,
  getListPlansQueryKey,
  getGetSubscriptionQueryKey,
  getAdminListUsersQueryKey,
};

type QueryOpts<TData> = Omit<UseQueryOptions<TData, unknown, TData, QueryKey>, "queryKey" | "queryFn">;

export function useGetMe(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getMe>>> }) {
  return useQuery({
    queryKey: getGetMeQueryKey(),
    queryFn: () => getMe(),
    ...opts?.query,
  });
}

export function useGetWhatsappStatus(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getWhatsappStatus>>> }) {
  return useQuery({
    queryKey: getGetWhatsappStatusQueryKey(),
    queryFn: () => getWhatsappStatus(),
    ...opts?.query,
  });
}

export function useGetWhatsappQr(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getWhatsappQr>>> }) {
  return useQuery({
    queryKey: getGetWhatsappQrQueryKey(),
    queryFn: () => getWhatsappQr(),
    ...opts?.query,
  });
}

export function useListConversations(params?: ListConversationsParams, opts?: { query?: QueryOpts<Awaited<ReturnType<typeof listConversations>>> }) {
  return useQuery({
    queryKey: getListConversationsQueryKey(params),
    queryFn: () => listConversations(params),
    ...opts?.query,
  });
}

export function useGetConversation(id: number, opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getConversation>>> }) {
  return useQuery({
    queryKey: getGetConversationQueryKey(id),
    queryFn: () => getConversation(id),
    ...opts?.query,
  });
}

export function useGetDashboardStats(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getDashboardStats>>> }) {
  return useQuery({
    queryKey: getGetDashboardStatsQueryKey(),
    queryFn: () => getDashboardStats(),
    ...opts?.query,
  });
}

export function useGetRecentConversations(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getRecentConversations>>> }) {
  return useQuery({
    queryKey: getGetRecentConversationsQueryKey(),
    queryFn: () => getRecentConversations(),
    ...opts?.query,
  });
}

export function useGetAiConfig(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getAiConfig>>> }) {
  return useQuery({
    queryKey: getGetAiConfigQueryKey(),
    queryFn: () => getAiConfig(),
    ...opts?.query,
  });
}

export function useListKnowledgeItems(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof listKnowledgeItems>>> }) {
  return useQuery({
    queryKey: getListKnowledgeItemsQueryKey(),
    queryFn: () => listKnowledgeItems(),
    ...opts?.query,
  });
}

export function useListPlans(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof listPlans>>> }) {
  return useQuery({
    queryKey: getListPlansQueryKey(),
    queryFn: () => listPlans(),
    ...opts?.query,
  });
}

export function useGetSubscription(opts?: { query?: QueryOpts<Awaited<ReturnType<typeof getSubscription>>> }) {
  return useQuery({
    queryKey: getGetSubscriptionQueryKey(),
    queryFn: () => getSubscription(),
    ...opts?.query,
  });
}

export function useAdminListUsers(params?: AdminListUsersParams, opts?: { query?: QueryOpts<Awaited<ReturnType<typeof adminListUsers>>> }) {
  return useQuery({
    queryKey: getAdminListUsersQueryKey(params),
    queryFn: () => adminListUsers(params),
    ...opts?.query,
  });
}

export function useAdminSetUserPlan() {
  return useMutation({
    mutationFn: ({ userId, planId }: { userId: number; planId: number | null }) =>
      fetch(`/api/admin/users/${userId}/plan`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
        credentials: "include",
      }).then((r) => r.json()),
  });
}
