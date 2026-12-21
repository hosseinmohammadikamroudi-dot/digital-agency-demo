import { useQuery } from '@tanstack/react-query'
import { articlesApi } from '../lib/api/endpoints'

export const articleKeys = {
  all: ['articles'] as const,
  list: (category?: string) => ['articles', 'list', category ?? ''] as const,
  detail: (slug: string) => ['articles', 'detail', slug] as const,
}

export function usePublishedArticles(category?: string) {
  return useQuery({
    queryKey: articleKeys.list(category),
    queryFn: async () => (await articlesApi.list({ category })).items,
  })
}

export function usePublishedArticle(slug: string) {
  return useQuery({
    queryKey: articleKeys.detail(slug),
    queryFn: async () => (await articlesApi.get(slug)).article,
    retry: false,
  })
}
