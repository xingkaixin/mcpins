import { useEffect, useState, type FormEvent } from 'react';
import type { Bookmark, BookmarkDraft } from '../shared/types';
import { TRANSPORT_OPTIONS } from '../shared/types';

const EMPTY_DRAFT: BookmarkDraft = {
  name: '',
  transport: 'sse',
  url: '',
  command: '',
  args: '',
  headerName: '',
  headerValue: ''
};

function draftFromBookmark(bookmark?: Bookmark | null): BookmarkDraft {
  if (!bookmark) {
    return EMPTY_DRAFT;
  }

  return {
    name: bookmark.name,
    transport: bookmark.transport,
    url: bookmark.url ?? '',
    command: bookmark.command ?? '',
    args: bookmark.args ?? '',
    headerName: bookmark.headerName ?? '',
    headerValue: bookmark.headerValue ?? ''
  };
}

export interface BookmarkFormProps {
  bookmark?: Bookmark | null;
  onCancel: () => void;
  onSubmit: (draft: BookmarkDraft, existingId?: string) => Promise<void>;
}

export function BookmarkForm({ bookmark, onCancel, onSubmit }: BookmarkFormProps) {
  const [draft, setDraft] = useState<BookmarkDraft>(draftFromBookmark(bookmark));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(draftFromBookmark(bookmark));
    setError('');
  }, [bookmark]);

  const isStdio = draft.transport === 'stdio';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!draft.name.trim()) {
      setError('Name is required.');
      return;
    }

    if (isStdio && !draft.command.trim()) {
      setError('Command is required for stdio.');
      return;
    }

    if (!isStdio && !draft.url.trim()) {
      setError('URL is required for SSE and Streamable HTTP.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await onSubmit(draft, bookmark?.id);
      setDraft(EMPTY_DRAFT);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Failed to save bookmark.');
    } finally {
      setSaving(false);
    }
  }

  function updateDraft<K extends keyof BookmarkDraft>(key: K, value: BookmarkDraft[K]) {
    setDraft((current) => ({
      ...current,
      [key]: value
    }));
  }

  return (
    <form
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      onSubmit={handleSubmit}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">
          {bookmark ? 'Edit bookmark' : 'New bookmark'}
        </h2>
        <button
          type="button"
          className="text-xs font-medium text-slate-500 hover:text-slate-700"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Name</span>
        <input
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={draft.name}
          onChange={(event) => updateDraft('name', event.target.value)}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-xs font-medium text-slate-700">Transport</span>
        <select
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
          value={draft.transport}
          onChange={(event) => updateDraft('transport', event.target.value as BookmarkDraft['transport'])}
        >
          {TRANSPORT_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </label>

      {!isStdio ? (
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">URL</span>
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={draft.url}
            onChange={(event) => updateDraft('url', event.target.value)}
            placeholder="http://localhost:3000/sse"
          />
        </label>
      ) : (
        <>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Command</span>
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
              value={draft.command}
              onChange={(event) => updateDraft('command', event.target.value)}
              placeholder="node dist/index.js"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-700">Args</span>
            <input
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
              value={draft.args}
              onChange={(event) => updateDraft('args', event.target.value)}
              placeholder="--port 3000"
            />
          </label>
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Header name</span>
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={draft.headerName}
            onChange={(event) => updateDraft('headerName', event.target.value)}
            placeholder="X-API-Key"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-700">Header value</span>
          <input
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-slate-400"
            value={draft.headerValue}
            onChange={(event) => updateDraft('headerValue', event.target.value)}
            placeholder="sk-xxx"
          />
        </label>
      </div>

      {error ? (
        <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        disabled={saving}
      >
        {saving ? 'Saving...' : bookmark ? 'Save changes' : 'Save bookmark'}
      </button>
    </form>
  );
}
