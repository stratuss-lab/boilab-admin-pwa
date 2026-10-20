'use client';

import Link from 'next/link';
import { useAuth } from 'react-oidc-context';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { groupsFromUser, hasMinimumRole } from '@/lib/auth/rbac';
import { useLanguages } from '@/features/languages/use-languages';
import { useBook, type BookDetail } from './use-books';
import { BookStatusBadge } from './book-status-badge';
import { VersionsSection } from './versions-section';
import { WorkflowActions } from './workflow-actions';
import { CoverSection } from './cover-section';
import { PreviewSection } from './preview-section';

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

function Chips({ items }: { items?: { id: string; name: string }[] }) {
  if (!items || items.length === 0)
    return <span className="text-neutral-400">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <span
          key={i.id}
          className="inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700"
        >
          {i.name}
        </span>
      ))}
    </div>
  );
}

function fmtDate(value: string | null | undefined) {
  return value ? new Date(value).toLocaleDateString() : '';
}

function Content({ book }: { book: BookDetail }) {
  const auth = useAuth();
  const canEdit = hasMinimumRole(groupsFromUser(auth.user), 'EDITOR');
  const { data: languages } = useLanguages({});
  const languageName = (id: string) => {
    const lang = (languages?.data ?? []).find((l) => l.id === id);
    return lang ? `${lang.name} (${lang.code})` : id;
  };
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/books"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to books
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">{book.title}</h1>
          {book.subtitle && (
            <p className="text-sm text-neutral-500">{book.subtitle}</p>
          )}
          {book.originalTitle && (
            <p className="mt-1 text-xs text-neutral-400">
              Original: {book.originalTitle}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <BookStatusBadge status={book.status} />
          {canEdit && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/books/${book.id}/edit`}>Edit</Link>
            </Button>
          )}
          <WorkflowActions book={book} />
        </div>
      </div>

      <Card className="p-6">
        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
          <Field
            label="Slug"
            value={<span className="font-mono">{book.slug}</span>}
          />
          <Field
            label="Reading language"
            value={languageName(book.readingLanguageId)}
          />
          <Field
            label="Source language"
            value={languageName(book.sourceLanguageId)}
          />
          <Field label="Revision" value={book.revision} />
          <Field label="Published" value={fmtDate(book.publishedAt)} />
          <Field
            label="Original publication"
            value={fmtDate(book.originalPublicationDate)}
          />
          <Field label="Created" value={fmtDate(book.createdAt)} />
          <Field label="Updated" value={fmtDate(book.updatedAt)} />
        </dl>
      </Card>

      <Card className="space-y-4 p-6">
        <div>
          <h2 className="text-sm font-medium text-neutral-700">Description</h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-neutral-600">
            {book.description || '—'}
          </p>
        </div>
      </Card>

      <Card className="p-6">
        <dl className="grid grid-cols-1 gap-y-4 sm:grid-cols-2">
          <Field label="Authors" value={<Chips items={book.authors} />} />
          <Field
            label="Translators"
            value={<Chips items={book.translators} />}
          />
          <Field label="Genres" value={<Chips items={book.genres} />} />
          <Field label="Themes" value={<Chips items={book.themes} />} />
          <Field label="Moods" value={<Chips items={book.moods} />} />
        </dl>
      </Card>

      <CoverSection bookId={book.id} />

      <VersionsSection bookId={book.id} />

      <PreviewSection bookId={book.id} />
    </div>
  );
}

export function BookDetailView({ bookId }: { bookId: string }) {
  const { data, isLoading, isError, error } = useBook(bookId);

  if (isLoading) return <p className="text-sm text-neutral-500">Loading…</p>;
  if (isError || !data)
    return (
      <div className="space-y-4">
        <Link
          href="/books"
          className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to books
        </Link>
        <p className="text-sm text-red-600">
          Failed to load book
          {(error as { status?: number })?.status
            ? ` (${(error as { status?: number }).status})`
            : ''}
          : {(error as { message?: string })?.message ?? 'Not found'}
        </p>
      </div>
    );

  return <Content book={data} />;
}
