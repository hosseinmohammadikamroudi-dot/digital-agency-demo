import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  AdminUserUpdateInput,
  ArticleCreateInput,
  ArticleUpdateInput,
  PlanCreateInput,
  PlanUpdateInput,
  QuestionCreateInput,
  QuestionUpdateInput,
  RoleCreateInput,
  RoleUpdateInput,
  ServiceCreateInput,
  ServicePricingUpdateInput,
  ServiceUpdateInput,
} from '@agency/shared'
import { useAuth } from '../auth/useAuth'
import { adminApi, type AdminUsersParams } from '../lib/api/endpoints'
import { catalogQueryKey } from './useCatalog'

export const adminKeys = {
  catalog: ['admin', 'catalog'] as const,
  articles: ['admin', 'articles'] as const,
  roles: ['admin', 'roles'] as const,
  users: (params: AdminUsersParams) => ['admin', 'users', params] as const,
  usersAll: ['admin', 'users'] as const,
  articlesPublic: ['articles'] as const,
}

function useInvalidateCatalog() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.catalog })
    void queryClient.invalidateQueries({ queryKey: catalogQueryKey })
  }
}

export function useAdminCatalog() {
  return useQuery({
    queryKey: adminKeys.catalog,
    queryFn: () => adminApi.catalog(),
  })
}

export function useCreateService() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (input: ServiceCreateInput) => adminApi.createService(input),
    onSuccess: invalidate,
  })
}

export function useUpdateService() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ServiceUpdateInput }) => adminApi.updateService(id, input),
    onSuccess: invalidate,
  })
}

export function useDeleteService() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteService(id),
    onSuccess: invalidate,
  })
}

export function useUpdateServicePricing() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ServicePricingUpdateInput }) =>
      adminApi.updateServicePricing(id, input),
    onSuccess: invalidate,
  })
}

export function useCreatePlan() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (input: PlanCreateInput) => adminApi.createPlan(input),
    onSuccess: invalidate,
  })
}

export function useUpdatePlan() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ slug, input }: { slug: string; input: PlanUpdateInput }) => adminApi.updatePlan(slug, input),
    onSuccess: invalidate,
  })
}

export function useDeletePlan() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (slug: string) => adminApi.deletePlan(slug),
    onSuccess: invalidate,
  })
}

export function useCreateQuestion() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (input: QuestionCreateInput) => adminApi.createQuestion(input),
    onSuccess: invalidate,
  })
}

export function useUpdateQuestion() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: QuestionUpdateInput }) => adminApi.updateQuestion(id, input),
    onSuccess: invalidate,
  })
}

export function useDeleteQuestion() {
  const invalidate = useInvalidateCatalog()
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteQuestion(id),
    onSuccess: invalidate,
  })
}

export function useAdminArticles() {
  return useQuery({
    queryKey: adminKeys.articles,
    queryFn: async () => (await adminApi.articles()).items,
  })
}

export function useCreateArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: ArticleCreateInput) => adminApi.createArticle(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.articles })
      void queryClient.invalidateQueries({ queryKey: adminKeys.articlesPublic })
    },
  })
}

export function useUpdateArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ArticleUpdateInput }) => adminApi.updateArticle(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.articles })
      void queryClient.invalidateQueries({ queryKey: adminKeys.articlesPublic })
    },
  })
}

export function useDeleteArticle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteArticle(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.articles })
      void queryClient.invalidateQueries({ queryKey: adminKeys.articlesPublic })
    },
  })
}

export function useAdminRoles() {
  return useQuery({
    queryKey: adminKeys.roles,
    queryFn: async () => (await adminApi.roles()).items,
  })
}

function useInvalidateRoles() {
  const queryClient = useQueryClient()
  const { refreshUser } = useAuth()
  return () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.roles })
    void queryClient.invalidateQueries({ queryKey: adminKeys.usersAll })
    void refreshUser()
  }
}

export function useCreateRole() {
  const invalidate = useInvalidateRoles()
  return useMutation({
    mutationFn: (input: RoleCreateInput) => adminApi.createRole(input),
    onSuccess: invalidate,
  })
}

export function useUpdateRole() {
  const invalidate = useInvalidateRoles()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RoleUpdateInput }) => adminApi.updateRole(id, input),
    onSuccess: invalidate,
  })
}

export function useDeleteRole() {
  const invalidate = useInvalidateRoles()
  return useMutation({
    mutationFn: (id: string) => adminApi.deleteRole(id),
    onSuccess: invalidate,
  })
}

export function useAdminUsers(params: AdminUsersParams) {
  return useQuery({
    queryKey: adminKeys.users(params),
    queryFn: () => adminApi.users(params),
    placeholderData: (previous) => previous,
  })
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AdminUserUpdateInput }) => adminApi.updateUser(id, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.usersAll })
      void queryClient.invalidateQueries({ queryKey: adminKeys.roles })
    },
  })
}
