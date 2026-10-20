'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuditLogDetail, type AuditLogDetail } from './use-audit';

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

function Json({ label, value }: { label: string; value: unknown }) {
  if (
    value == null ||
    (typeof value === 'object' && !Object.keys(value).length)
  )
    return null;
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-neutral-400">
        {label}
      </dt>
      <dd className="mt-1">
        <pre className="max-h-48 overflow-auto rounded-md bg-neutral-50 p-3 font-mono text-xs text-neutral-700">
          {JSON.stringify(value, null, 2)}
        </pre>
      </dd>
    </div>
  );
}

export function AuditDetailDialog({
  auditId,
  onClose,
}: {
  auditId: string;
  onClose: () => void;
}) {
  const { data, isLoading, isError } = useAuditLogDetail(auditId);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Audit entry</DialogTitle>
          <DialogDescription>
            What changed, who did it, and the outcome.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className="text-sm text-neutral-500">Loading…</p>
        ) : isError || !data ? (
          <p className="text-sm text-red-600">Failed to load entry.</p>
        ) : (
          <Body data={data} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Body({ data }: { data: AuditLogDetail }) {
  return (
    <dl className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Action" value={data.action} />
        <Field label="Outcome" value={data.outcome} />
        <Field label="Actor" value={data.actorType} />
        <Field
          label="Resource"
          value={`${data.resourceType}${data.resourceId ? ` · ${data.resourceId}` : ''}`}
        />
        <Field label="When" value={new Date(data.createdAt).toLocaleString()} />
        <Field label="Request id" value={data.requestId} />
      </div>
      <Json label="Before" value={data.beforeData} />
      <Json label="After" value={data.afterData} />
      <Json label="Metadata" value={data.metadata} />
    </dl>
  );
}
