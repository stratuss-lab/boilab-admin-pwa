'use client';

import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { groupsFromUser, hasMinimumRole } from '@/lib/auth/rbac';
import type { ApiError } from '@/lib/api/client';
import {
  usePreviewSettings,
  useUpdatePreviewSettings,
  useFetchPreviewLink,
  type PreviewMode,
  type PreviewSettings,
  type UpdatePreviewSettingsInput,
} from './use-preview';

const MODES: PreviewMode[] = ['PERCENTAGE', 'RANGE', 'SAMPLE_FILE'];
const selectClass =
  'h-9 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400';
const textareaClass =
  'flex w-full rounded-md border border-neutral-300 bg-white px-3 py-2 font-mono text-xs shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400';

export function PreviewSection({ bookId }: { bookId: string }) {
  const auth = useAuth();
  const canEdit = hasMinimumRole(groupsFromUser(auth.user), 'EDITOR');
  const { data, isLoading, isError } = usePreviewSettings(bookId);
  const previewLink = useFetchPreviewLink(bookId);
  const [linkError, setLinkError] = useState<string | null>(null);

  const openPreview = async () => {
    setLinkError(null);
    try {
      const res = await previewLink.mutateAsync();
      window.open(res.url, '_blank', 'noopener');
    } catch (e) {
      setLinkError((e as ApiError).message ?? 'No preview available.');
    }
  };

  return (
    <Card className="space-y-4 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-neutral-700">
          Preview settings
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={openPreview}
          disabled={previewLink.isPending}
        >
          {previewLink.isPending ? 'Opening…' : 'Open preview'}
        </Button>
      </div>

      {linkError && <p className="text-xs text-red-600">{linkError}</p>}

      {isLoading ? (
        <p className="text-sm text-neutral-500">Loading…</p>
      ) : isError || !data ? (
        <p className="text-sm text-red-600">Failed to load preview settings.</p>
      ) : !canEdit ? (
        <dl className="grid grid-cols-2 gap-y-2 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs uppercase text-neutral-400">Enabled</dt>
            <dd>{data.enabled ? 'Yes' : 'No'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-neutral-400">Mode</dt>
            <dd>{data.mode}</dd>
          </div>
        </dl>
      ) : (
        <PreviewForm bookId={bookId} settings={data} />
      )}
    </Card>
  );
}

function PreviewForm({
  bookId,
  settings,
}: {
  bookId: string;
  settings: PreviewSettings;
}) {
  const update = useUpdatePreviewSettings(bookId);

  const [enabled, setEnabled] = useState(settings.enabled);
  const [mode, setMode] = useState<PreviewMode>(
    (settings.mode as PreviewMode) ?? 'PERCENTAGE',
  );
  const [percentage, setPercentage] = useState(settings.percentage ?? 10);
  const [sampleFileId, setSampleFileId] = useState(settings.sampleFileId ?? '');
  const [rangeStart, setRangeStart] = useState(
    JSON.stringify(settings.rangeStartLocator ?? {}),
  );
  const [rangeEnd, setRangeEnd] = useState(
    JSON.stringify(settings.rangeEndLocator ?? {}),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const save = async () => {
    setError(null);
    setSaved(false);
    const body: UpdatePreviewSettingsInput = { enabled, mode };
    try {
      if (mode === 'PERCENTAGE') {
        body.percentage = percentage;
      } else if (mode === 'SAMPLE_FILE') {
        if (!sampleFileId.trim()) {
          setError('A sample file id is required.');
          return;
        }
        body.sampleFileId = sampleFileId.trim();
      } else {
        body.rangeStartLocator = JSON.parse(rangeStart || '{}');
        body.rangeEndLocator = JSON.parse(rangeEnd || '{}');
      }
    } catch {
      setError('Range locators must be valid JSON.');
      return;
    }
    try {
      await update.mutateAsync(body);
      setSaved(true);
    } catch (e) {
      setError((e as ApiError).message ?? 'Save failed.');
    }
  };

  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
        />
        Preview enabled
      </label>

      <div className="space-y-1.5">
        <Label htmlFor="previewMode">Mode</Label>
        <select
          id="previewMode"
          className={selectClass}
          value={mode}
          onChange={(e) => setMode(e.target.value as PreviewMode)}
        >
          {MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {mode === 'PERCENTAGE' && (
        <div className="space-y-1.5">
          <Label htmlFor="percentage">Percentage</Label>
          <Input
            id="percentage"
            type="number"
            min={1}
            max={100}
            value={percentage}
            onChange={(e) => setPercentage(Number(e.target.value))}
            className="max-w-32"
          />
        </div>
      )}

      {mode === 'SAMPLE_FILE' && (
        <div className="space-y-1.5">
          <Label htmlFor="sampleFileId">Sample file id</Label>
          <Input
            id="sampleFileId"
            value={sampleFileId}
            onChange={(e) => setSampleFileId(e.target.value)}
          />
        </div>
      )}

      {mode === 'RANGE' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="rangeStart">Start locator (JSON)</Label>
            <textarea
              id="rangeStart"
              rows={3}
              className={textareaClass}
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rangeEnd">End locator (JSON)</Label>
            <textarea
              id="rangeEnd"
              rows={3}
              className={textareaClass}
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
            />
          </div>
        </div>
      )}

      {settings.needsRevalidation && (
        <p className="text-xs text-amber-700">
          Preview needs revalidation after the last change.
        </p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}

      <div className="flex items-center gap-3">
        <Button size="sm" onClick={save} disabled={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save preview settings'}
        </Button>
        {saved && <span className="text-sm text-green-700">Saved.</span>}
      </div>
    </div>
  );
}
