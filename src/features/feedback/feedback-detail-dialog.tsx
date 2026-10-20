'use client';

import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { groupsFromUser, hasMinimumRole } from '@/lib/auth/rbac';
import type { ApiError } from '@/lib/api/client';
import {
  useFeedbackDetail,
  useModerateFeedback,
  type FeedbackDetail,
  type ModerationAction,
} from './use-feedback';
import { FeedbackStatusBadge } from './feedback-status-badge';

const textareaClass =
  'flex w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-neutral-400">
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-sm text-neutral-800">
        {value || '—'}
      </dd>
    </div>
  );
}

export function FeedbackDetailDialog({
  feedbackId,
  categoryLabel,
  onClose,
}: {
  feedbackId: string;
  categoryLabel: (categoryId: string) => string;
  onClose: () => void;
}) {
  const { data, isLoading, isError } = useFeedbackDetail(feedbackId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Feedback</DialogTitle>
          <DialogDescription>
            Review the reported issue and moderate it.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className="text-sm text-neutral-500">Loading…</p>
        ) : isError || !data ? (
          <p className="text-sm text-red-600">Failed to load feedback.</p>
        ) : (
          <Body data={data} categoryLabel={categoryLabel} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

const TERMINAL = ['REJECTED', 'RESOLVED', 'FIXED', 'WITHDRAWN'];

function Body({
  data,
  categoryLabel,
  onDone,
}: {
  data: FeedbackDetail;
  categoryLabel: (categoryId: string) => string;
  onDone: () => void;
}) {
  const auth = useAuth();
  const canModerate = hasMinimumRole(groupsFromUser(auth.user), 'EDITOR');
  const [action, setAction] = useState<ModerationAction | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const moderate = useModerateFeedback(action ?? 'accept');

  const isOpen = !TERMINAL.includes(data.status);

  const confirm = async () => {
    if (!action) return;
    setError(null);
    const body: Record<string, unknown> = {};
    if (action === 'accept' && note.trim()) body.note = note.trim();
    if (action === 'reject') body.reason = note.trim();
    if (action === 'resolve' && note.trim()) body.resolutionNote = note.trim();
    try {
      await moderate.mutateAsync({ id: data.id, body });
      onDone();
    } catch (e) {
      setError((e as ApiError).message ?? 'Action failed.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <FeedbackStatusBadge status={data.status} />
        <span className="text-xs text-neutral-400">
          {new Date(data.submittedAt).toLocaleString()}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-4">
        <Field label="Category" value={categoryLabel(data.categoryId)} />
        <Field label="Book" value={data.bookId} />
        <Field label="Selected text" value={data.selectedText} />
        <Field label="Comment" value={data.comment} />
        <Field label="Suggested correction" value={data.suggestedCorrection} />
        {data.resolutionNote && (
          <Field label="Resolution note" value={data.resolutionNote} />
        )}
      </dl>

      {canModerate && isOpen && (
        <div className="space-y-3 border-t border-neutral-200 pt-4">
          {!action ? (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setAction('accept')}>
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAction('reject')}
              >
                Reject
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAction('resolve')}
              >
                Resolve
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium capitalize text-neutral-700">
                {action}
                {action === 'reject' ? ' — reason' : ' — note (optional)'}
              </label>
              <textarea
                rows={2}
                className={textareaClass}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              {error && <p className="text-xs text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setAction(null);
                    setNote('');
                    setError(null);
                  }}
                  disabled={moderate.isPending}
                >
                  Back
                </Button>
                <Button
                  size="sm"
                  onClick={confirm}
                  disabled={moderate.isPending}
                >
                  {moderate.isPending ? 'Working…' : `Confirm ${action}`}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
