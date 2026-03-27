import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { buildStdioCommand, exportBookmarks, mergeImportedBookmarks, parseImportFile } from '../shared/importExport';
import { listBookmarks, removeBookmark, saveBookmarks, upsertBookmark } from '../shared/storage';
import type { Bookmark, BookmarkDraft } from '../shared/types';
import {
  LOAD_BOOKMARK_MESSAGE,
  type LoadBookmarkResponse
} from '../shared/messages';
import { BookmarkForm } from './BookmarkForm';

interface BookmarkManagerProps {
  className?: string;
}

function transportBadgeClass(transport: Bookmark['transport']) {
  switch (transport) {
    case 'stdio':
      return 'bg-amber-100 text-amber-800';
    case 'streamable-http':
      return 'bg-sky-100 text-sky-800';
    default:
      return 'bg-emerald-100 text-emerald-800';
  }
}

function summarizeBookmark(bookmark: Bookmark) {
  return bookmark.transport === 'stdio' ? bookmark.command ?? '' : bookmark.url ?? '';
}

interface ActiveTabState {
  tabId: number | null;
  canLoad: boolean;
}

const INSPECTOR_ORIGIN = 'http://localhost:6274/';

export function BookmarkManager({ className }: BookmarkManagerProps) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [message, setMessage] = useState('');
  const [warning, setWarning] = useState('');
  const [stdioCommand, setStdioCommand] = useState('');
  const [activeTab, setActiveTab] = useState<ActiveTabState>({
    tabId: null,
    canLoad: false
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void loadBookmarks();
  }, []);

  useEffect(() => {
    void refreshActiveTab();

    const handleActivated = () => {
      void refreshActiveTab();
    };
    const handleUpdated = (_tabId: number, changeInfo: chrome.tabs.OnUpdatedInfo, tab: chrome.tabs.Tab) => {
      if (tab.active && (changeInfo.status || changeInfo.url || tab.url)) {
        void refreshActiveTab();
      }
    };
    const handleFocusChanged = () => {
      void refreshActiveTab();
    };

    chrome.tabs.onActivated.addListener(handleActivated);
    chrome.tabs.onUpdated.addListener(handleUpdated);
    chrome.windows.onFocusChanged.addListener(handleFocusChanged);

    return () => {
      chrome.tabs.onActivated.removeListener(handleActivated);
      chrome.tabs.onUpdated.removeListener(handleUpdated);
      chrome.windows.onFocusChanged.removeListener(handleFocusChanged);
    };
  }, []);

  async function refreshActiveTab() {
    const [tab] = await chrome.tabs.query({
      active: true,
      lastFocusedWindow: true
    });

    setActiveTab({
      tabId: tab?.id ?? null,
      canLoad: Boolean(tab?.id && tab.url?.startsWith(INSPECTOR_ORIGIN))
    });
  }

  async function loadBookmarks() {
    const next = await listBookmarks();
    setBookmarks(next);
  }

  async function handleSubmit(draft: BookmarkDraft, existingId?: string) {
    const next = await upsertBookmark(draft, existingId);
    setBookmarks(next);
    setEditingBookmark(null);
    setIsCreating(false);
    setMessage(existingId ? 'Bookmark updated.' : 'Bookmark saved.');
    setWarning('');
  }

  async function handleDelete(bookmarkId: string) {
    const confirmed = window.confirm('Delete this bookmark?');
    if (!confirmed) {
      return;
    }

    const next = await removeBookmark(bookmarkId);
    setBookmarks(next);
    setEditingBookmark((current) => (current?.id === bookmarkId ? null : current));
    setMessage('Bookmark deleted.');
  }

  async function handleLoad(bookmark: Bookmark) {
    setMessage('');
    setWarning('');

    if (bookmark.transport === 'stdio') {
      setStdioCommand(buildStdioCommand(bookmark));
      setMessage('stdio command generated.');
      return;
    }

    if (!activeTab.canLoad || !activeTab.tabId) {
      setWarning('当前页面不是 MCP Inspector，无法 Load。');
      setStdioCommand('');
      return;
    }

    let result: LoadBookmarkResponse;

    try {
      result = await chrome.tabs.sendMessage(activeTab.tabId, {
        type: LOAD_BOOKMARK_MESSAGE,
        bookmark
      });
    } catch {
      setWarning('当前页面不是 MCP Inspector，无法 Load。');
      setStdioCommand('');
      return;
    }

    setStdioCommand('');

    if (result.ok) {
      setMessage('Inspector form filled. Click Connect when ready.');
      return;
    }

    setWarning(result.warning ?? 'Could not fill form.');
    setMessage(result.fallbackLines?.join('\n') ?? '');
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const parsed = await parseImportFile(file);
      const merged = mergeImportedBookmarks(bookmarks, parsed.bookmarks);
      await saveBookmarks(merged.bookmarks);
      setBookmarks(merged.bookmarks);
      setMessage(`Imported ${merged.importedCount} bookmarks, skipped ${merged.skippedCount} duplicates.`);
      setWarning('');
    } catch {
      setWarning('Invalid file format.');
    } finally {
      event.target.value = '';
    }
  }

  async function handleCopyStdio() {
    if (!stdioCommand) {
      return;
    }

    await navigator.clipboard.writeText(stdioCommand);
    setMessage('Command copied.');
  }

  function openCreateForm() {
    setEditingBookmark(null);
    setIsCreating(true);
    setWarning('');
  }

  function closeForm() {
    setEditingBookmark(null);
    setIsCreating(false);
  }

  return (
    <div className={className}>
      <div className="flex h-full min-h-0 flex-col bg-slate-50 p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
              mcpins
            </p>
            <h1 className="text-lg font-semibold text-slate-900">Bookmarks</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
              onClick={() => fileInputRef.current?.click()}
            >
              Import
            </button>
            <button
              type="button"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
              onClick={() => exportBookmarks(bookmarks)}
            >
              Export
            </button>
            <button
              type="button"
              className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
              onClick={openCreateForm}
            >
              New bookmark
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImport}
        />

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
          {!activeTab.canLoad ? (
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
              当前页面不是 MCP Inspector，仍可管理书签，但不能 Load。
            </div>
          ) : null}

          <div className="min-h-0 flex-1 overflow-auto">
            <div className="space-y-2 pr-1">
              {bookmarks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-sm text-slate-500">
                  没有
                </div>
              ) : (
                bookmarks.map((bookmark) => (
                  <div
                    key={bookmark.id}
                    className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {bookmark.name}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${transportBadgeClass(bookmark.transport)}`}>
                            {bookmark.transport}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {summarizeBookmark(bookmark) || 'No URL / command'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 self-center">
                        <button
                          type="button"
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:border-slate-100 disabled:text-slate-300"
                          disabled={!activeTab.canLoad && bookmark.transport !== 'stdio'}
                          onClick={() => void handleLoad(bookmark)}
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          className="text-xs font-medium text-slate-500 hover:text-slate-800"
                          onClick={() => {
                            setEditingBookmark(bookmark);
                            setIsCreating(false);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="text-xs font-medium text-rose-500 hover:text-rose-700"
                          onClick={() => void handleDelete(bookmark.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {warning ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 whitespace-pre-line">
              {warning}
            </div>
          ) : null}

          {message ? (
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 whitespace-pre-line">
              {message}
            </div>
          ) : null}

          {stdioCommand ? (
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900">stdio command</h2>
                <button
                  type="button"
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                  onClick={() => void handleCopyStdio()}
                >
                  Copy
                </button>
              </div>
              <pre className="overflow-auto rounded-lg bg-slate-950 p-3 text-xs leading-5 text-slate-100">
                {stdioCommand}
              </pre>
            </div>
          ) : null}

          {(isCreating || editingBookmark) ? (
            <BookmarkForm
              bookmark={editingBookmark}
              onCancel={closeForm}
              onSubmit={handleSubmit}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
