'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { languageFormSchema, type LanguageFormValues } from './language-schema';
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
  useCreateLanguage,
  useUpdateLanguage,
  type Language,
  type UpdateLanguageInput,
} from './use-languages';

type FormValues = LanguageFormValues;

/** The generated SDK types nullable strings as `string | {}`; narrow safely. */
function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function LanguageFormDialog({
  editing,
  onClose,
}: {
  editing: Language | 'new';
  onClose: () => void;
}) {
  const isNew = editing === 'new';
  const create = useCreateLanguage();
  const update = useUpdateLanguage();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(languageFormSchema),
    defaultValues: isNew
      ? { code: '', name: '', nativeName: '', displayOrder: 0, isActive: true }
      : {
          code: editing.code,
          name: editing.name,
          nativeName: asText(editing.nativeName),
          displayOrder: editing.displayOrder,
          isActive: editing.isActive,
        },
  });

  const pending = create.isPending || update.isPending;
  const apiError = (create.error ?? update.error) as ApiError | null;

  const onSubmit = handleSubmit((values) => {
    const nativeName = values.nativeName?.trim() || null;
    const run = isNew
      ? create.mutateAsync({
          code: values.code.trim(),
          name: values.name.trim(),
          nativeName: nativeName ?? undefined,
          displayOrder: values.displayOrder,
        })
      : update.mutateAsync({
          id: editing.id,
          revision: editing.revision,
          // The generated SDK types nullable strings loosely (backend Swagger
          // annotation quirk); the runtime contract accepts string | null.
          body: {
            name: values.name.trim(),
            nativeName,
            displayOrder: values.displayOrder,
            isActive: values.isActive,
          } as unknown as UpdateLanguageInput,
        });
    void run.then(onClose).catch(() => undefined);
  });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'New language' : 'Edit language'}</DialogTitle>
          <DialogDescription>
            {isNew
              ? 'Add a language readers and books can use.'
              : `Editing ${editing.name}`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="code">Code</Label>
            <Input
              id="code"
              placeholder="bn"
              disabled={!isNew}
              {...register('code')}
            />
            {errors.code && (
              <p className="text-xs text-red-600">{errors.code.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" placeholder="Bengali" {...register('name')} />
            {errors.name && (
              <p className="text-xs text-red-600">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nativeName">Native name</Label>
            <Input
              id="nativeName"
              placeholder="বাংলা"
              {...register('nativeName')}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="displayOrder">Display order</Label>
            <Input
              id="displayOrder"
              type="number"
              min={0}
              {...register('displayOrder', { valueAsNumber: true })}
            />
          </div>

          {!isNew && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('isActive')} />
              Active
            </label>
          )}

          {apiError && (
            <p className="text-xs text-red-600">
              {apiError.code === 'CONFLICT'
                ? 'A language with this code already exists.'
                : apiError.message}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving…' : isNew ? 'Create' : 'Save'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
