import { defineBackground } from 'wxt/utils/define-background';

export default defineBackground(() => {
  chrome.action.onClicked.addListener((tab) => {
    if (!tab.windowId) {
      return;
    }

    void chrome.sidePanel.open({
      windowId: tab.windowId
    });
  });
});
