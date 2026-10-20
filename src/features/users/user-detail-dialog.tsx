'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ApiError } from '@/lib/api/client';
import {
  useUserDetail,
  useSuspendUser,
  useUnsuspendUser,
  type UserDetail,
} from './use-users';
import { UserStatusBadge } from './user-status-badge';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-neutral-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-neutral-800">{value || '—'}</dd>
    </div>
  );
}

export function UserDetailDialog({
  userId,
  onClose,
}: {
  userId: string;
  onClose: () => void;
}) {
  const { data, isLoading, isError } = useUserDetail(userId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>User</DialogTitle>
          <DialogDescription>Account details and moderation.</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className="text-sm text-neutral-500">Loading…</p>
        ) : isError || !data ? (
          <p className="text-sm text-red-600">Failed to load user.</p>
        ) : (
          <Body data={data} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({ data, onDone }: { data: UserDetail; onDone: () => void }) {
  const suspend = useSuspendUser();
  const unsuspend = useUnsuspendUser();
  const [suspending, setSuspending] = useState(false);
  const [reason, setReason] = useState('');
  const [until, setUntil] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isSuspended = data.status === 'SUSPENDED';
  const canAct = data.status === 'ACTIVE' || isSuspended;

  const doSuspend = async () => {
    setError(null);
    try {
      await suspend.mutateAsync({
        id: data.id,
        reason: reason.trim() || undefined,
        suspendedUntil: until || undefined,
      });
      onDone();
    } catch (e) {
      setError((e as ApiError).message ?? 'Suspend failed.');
    }
  };

  const doUnsuspend = async () => {
    setError(null);
    try {
      await unsuspend.mutateAsync(data.id);
      onDone();
    } catch (e) {
      setError((e as ApiError).message ?? 'Unsuspend failed.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <UserStatusBadge status={data.status} />
        {data.isStaff && (
          <span className="text-xs font-medium text-neutral-500">Staff</span>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-4">
        <Field label="Email" value={data.email} />
        <Field label="Display name" value={data.displayName} />
        <Field
          label="Email verified"
          value={data.emailVerified ? 'Yes' : 'No'}
        />
        <Field
          label="Last seen"
          value={
            data.lastSeenAt
              ? new Date(data.lastSeenAt).toLocaleString()
              : 'Never'
          }
        />
        {data.statusReason && (
          <Field label="Status reason" value={data.statusReason} />
        )}
        {data.suspendedUntil && (
          <Field
            label="Suspended until"
            value={new Date(data.suspendedUntil).toLocaleDateString()}
          />
        )}
      </dl>

      {canAct && (
        <div className="space-y-3 border-t border-neutral-200 pt-4">
          {isSuspended ? (
            <>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <Button
                size="sm"
                onClick={doUnsuspend}
                disabled={unsuspend.isPending}
              >
                {unsuspend.isPending ? 'Working…' : 'Unsuspend'}
              </Button>
            </>
          ) : !suspending ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSuspending(true)}
            >
              Suspend
            </Button>
          ) : (
            <div className="space-y-2">
              <div className="space-y-1.5">
                <Label htmlFor="reason">Reason</Label>
                <Input
                  id="reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="until">Suspended until (optional)</Label>
                <Input
                  id="until"
                  type="date"
                  value={until}
                  onChange={(e) => setUntil(e.target.value)}
                />
              </div>
              {error && <p className="text-xs text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSuspending(false)}
                  disabled={suspend.isPending}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={doSuspend}
                  disabled={suspend.isPending}
                >
                  {suspend.isPending ? 'Working…' : 'Confirm suspend'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
