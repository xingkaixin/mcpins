export type BookmarkTransport = 'sse' | 'streamable-http' | 'stdio';

export interface Bookmark {
  id: string;
  name: string;
  transport: BookmarkTransport;
  url?: string;
  command?: string;
  args?: string;
  headerName?: string;
  headerValue?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookmarkExportFile {
  version: 1;
  exportedAt: string;
  bookmarks: Bookmark[];
}

export interface ImportResult {
  importedCount: number;
  skippedCount: number;
  bookmarks: Bookmark[];
}

export interface BookmarkDraft {
  name: string;
  transport: BookmarkTransport;
  url: string;
  command: string;
  args: string;
  headerName: string;
  headerValue: string;
}

export const STORAGE_KEY = 'mcp_inspector_bookmarks';

export const TRANSPORT_OPTIONS: Array<{
  label: string;
  value: BookmarkTransport;
}> = [
  { label: 'SSE', value: 'sse' },
  { label: 'Streamable HTTP', value: 'streamable-http' },
  { label: 'stdio', value: 'stdio' }
];
