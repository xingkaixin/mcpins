import type { Bookmark, BookmarkExportFile, ImportResult } from './types';

function isBookmark(value: unknown): value is Bookmark {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const bookmark = value as Record<string, unknown>;

  return (
    typeof bookmark.id === 'string' &&
    typeof bookmark.name === 'string' &&
    (bookmark.transport === 'sse' ||
      bookmark.transport === 'streamable-http' ||
      bookmark.transport === 'stdio') &&
    typeof bookmark.createdAt === 'string' &&
    typeof bookmark.updatedAt === 'string'
  );
}

function downloadTextFile(filename: string, text: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function exportBookmarks(bookmarks: Bookmark[]) {
  const payload: BookmarkExportFile = {
    version: 1,
    exportedAt: new Date().toISOString(),
    bookmarks
  };

  const date = new Date().toISOString().slice(0, 10);
  downloadTextFile(
    `mcp-bookmarks-${date}.json`,
    JSON.stringify(payload, null, 2)
  );
}

export async function parseImportFile(file: File): Promise<BookmarkExportFile> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Record<string, unknown>;

  if (parsed.version !== 1 || !Array.isArray(parsed.bookmarks) || !parsed.bookmarks.every(isBookmark)) {
    throw new Error('Invalid file format.');
  }

  return {
    version: 1,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    bookmarks: parsed.bookmarks
  };
}

export function mergeImportedBookmarks(existing: Bookmark[], incoming: Bookmark[]): ImportResult {
  const existingIds = new Set(existing.map((bookmark) => bookmark.id));
  const deduped = incoming.filter((bookmark) => !existingIds.has(bookmark.id));

  return {
    importedCount: deduped.length,
    skippedCount: incoming.length - deduped.length,
    bookmarks: [...deduped, ...existing]
  };
}

export function buildStdioCommand(bookmark: Bookmark): string {
  const command = bookmark.command?.trim() ?? '';
  const args = bookmark.args?.trim();
  return ['npx @modelcontextprotocol/inspector', command, args].filter(Boolean).join(' ');
}
