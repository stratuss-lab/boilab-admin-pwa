'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { client, unwrap } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type Language = components['schemas']['LanguageItemDto'];
export type LanguageList = components['schemas']['LanguageListResponseDto'];
export type CreateLanguageInput = components['schemas']['CreateLanguageDto'];
export type UpdateLanguageInput = components['schemas']['UpdateLanguageDto'];

const KEY = ['admin', 'languages'] as const;

export function useLanguages(filters: { q?: string }) {
  return useQuery({
    queryKey: [...KEY, filters],
    queryFn: async (): Promise<LanguageList> => {
      const res = await client.GET('/api/v1/admin/languages', {
        params: {
          query: { limit: 200, q: filters.q || undefined } as never,
        },
      });
      return unwrap<LanguageList>(res);
    },
  });
}

export function useCreateLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateLanguageInput): Promise<Language> => {
      const res = await client.POST('/api/v1/admin/languages', { body });
      return unwrap<Language>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: string;
      revision: number;
      body: UpdateLanguageInput;
    }): Promise<Language> => {
      const res = await client.PATCH('/api/v1/admin/languages/{id}', {
        params: { path: { id: vars.id } },
        body: vars.body,
        headers: { 'If-Match': `"${vars.revision}"` },
      });
      return unwrap<Language>(res);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
