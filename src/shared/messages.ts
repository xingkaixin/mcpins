import type { Bookmark } from './types';

export const LOAD_BOOKMARK_MESSAGE = 'LOAD_BOOKMARK';

export interface LoadBookmarkMessage {
  type: typeof LOAD_BOOKMARK_MESSAGE;
  bookmark: Bookmark;
}

export interface LoadBookmarkResponse {
  ok: boolean;
  warning?: string;
  fallbackLines?: string[];
}
