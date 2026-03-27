import { defineContentScript } from 'wxt/utils/define-content-script';
import { fillInspectorForm } from '../src/content/filler';
import {
  LOAD_BOOKMARK_MESSAGE,
  type LoadBookmarkMessage,
  type LoadBookmarkResponse
} from '../src/shared/messages';

export default defineContentScript({
  matches: ['http://localhost:6274/*'],
  runAt: 'document_idle',
  main() {
    chrome.runtime.onMessage.addListener((message: LoadBookmarkMessage, _sender, sendResponse) => {
      if (message.type !== LOAD_BOOKMARK_MESSAGE) {
        return undefined;
      }

      void fillInspectorForm(message.bookmark).then((result: LoadBookmarkResponse) => {
        sendResponse(result);
      });
      return true;
    });
  }
});
