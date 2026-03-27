import type { Bookmark, BookmarkDraft } from './types';
import { STORAGE_KEY } from './types';

interface StorageShape {
  [STORAGE_KEY]?: Bookmark[];
}

function normalizeBookmark(draft: BookmarkDraft, existing?: Bookmark): Bookmark {
  const now = new Date().toISOString();

  return {
    id: existing?.id ?? crypto.randomUUID(),
    name: draft.name.trim(),
    transport: draft.transport,
    url: draft.transport === 'stdio' ? undefined : draft.url.trim(),
    command: draft.transport === 'stdio' ? draft.command.trim() : undefined,
    args: draft.transport === 'stdio' ? draft.args.trim() || undefined : undefined,
    headerName: draft.headerName.trim() || undefined,
    headerValue: draft.headerValue.trim() || undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };
}

export async function listBookmarks(): Promise<Bookmark[]> {
  const result = await chrome.storage.local.get(STORAGE_KEY) as StorageShape;
  return result[STORAGE_KEY] ?? [];
}

export async function saveBookmarks(bookmarks: Bookmark[]): Promise<void> {
  await chrome.storage.local.set({
    [STORAGE_KEY]: bookmarks
  });
}

export async function upsertBookmark(draft: BookmarkDraft, existingId?: string): Promise<Bookmark[]> {
  const bookmarks = await listBookmarks();
  const next = [...bookmarks];
  const index = existingId ? next.findIndex((bookmark) => bookmark.id === existingId) : -1;
  const existing = index >= 0 ? next[index] : undefined;
  const bookmark = normalizeBookmark(draft, existing);

  if (index >= 0) {
    next[index] = bookmark;
  } else {
    next.unshift(bookmark);
  }

  await saveBookmarks(next);
  return next;
}

export async function removeBookmark(bookmarkId: string): Promise<Bookmark[]> {
  const bookmarks = await listBookmarks();
  const next = bookmarks.filter((bookmark) => bookmark.id !== bookmarkId);
  await saveBookmarks(next);
  return next;
}
