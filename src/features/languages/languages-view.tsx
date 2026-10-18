'use client';

import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TD, TH, THead, TR } from '@/components/ui/table';
import { groupsFromUser, hasMinimumRole } from '@/lib/auth/rbac';
import { LanguageFormDialog } from './language-form-dialog';
import {
  useLanguages,
  useUpdateLanguage,
  type Language,
} from './use-languages';

export function LanguagesView() {
  const auth = useAuth();
  const canEdit = hasMinimumRole(groupsFromUser(auth.user), 'EDITOR');

  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Language | 'new' | null>(null);
  const { data, isLoading, isError, error } = useLanguages({ q });
  const update = useUpdateLanguage();
  const rows = data?.data ?? [];

  const toggleActive = (lang: Language) =>
    update.mutate({
      id: lang.id,
      revision: lang.revision,
      body: { isActive: !lang.isActive },
    });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Languages</h1>
          <p className="text-sm text-neutral-500">
            Reading and source languages for the catalog.
          </p>
        </div>
        {canEdit && (
          <Button onClick={() => setEditing('new')}>New language</Button>
        )}
      </div>

      <Input
        placeholder="Search code or name…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="max-w-xs"
      />

      {isLoading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : isError ? (
        <p className="text-sm text-red-600">
          Failed to load languages
          {(error as { status?: number }).status
            ? ` (${(error as { status?: number }).status})`
            : ''}
          : {(error as { message?: string }).message ?? 'Unknown error'}
        </p>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Code</TH>
              <TH>Name</TH>
              <TH>Native</TH>
              <TH>Order</TH>
              <TH>Status</TH>
              {canEdit && <TH className="text-right">Actions</TH>}
            </TR>
          </THead>
          <tbody>
            {rows.map((lang) => (
              <TR key={lang.id}>
                <TD className="font-mono">{lang.code}</TD>
                <TD>{lang.name}</TD>
                <TD className="text-neutral-500">{lang.nativeName ?? '—'}</TD>
                <TD>{lang.displayOrder}</TD>
                <TD>
                  <Badge active={lang.isActive}>
                    {lang.isActive ? 'Active' : 'Archived'}
                  </Badge>
                </TD>
                {canEdit && (
                  <TD className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing(lang)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={update.isPending}
                        onClick={() => toggleActive(lang)}
                      >
                        {lang.isActive ? 'Archive' : 'Restore'}
                      </Button>
                    </div>
                  </TD>
                )}
              </TR>
            ))}
            {rows.length === 0 && (
              <TR>
                <TD
                  className="py-8 text-center text-neutral-500"
                  colSpan={canEdit ? 6 : 5}
                >
                  No languages yet.
                </TD>
              </TR>
            )}
          </tbody>
        </Table>
      )}

      {editing !== null && (
        <LanguageFormDialog
          editing={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
