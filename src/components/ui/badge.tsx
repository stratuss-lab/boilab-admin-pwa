import * as React from 'react';
import { cn } from '@/lib/utils';

export function Badge({
  className,
  active,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { active?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        active
          ? 'bg-green-100 text-green-800'
          : 'bg-neutral-100 text-neutral-600',
        className,
      )}
      {...props}
    />
  );
}
