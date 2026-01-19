/**
 * Slack Share Extension - Background Service Worker
 * 
 * Handles:
 * - Context menu creation/management
 * - Keyboard shortcut commands
 * - Screenshot capture
 * - Communication with popup
 */

// Default settings - Tasteray internal configuration
const DEFAULT_SETTINGS = {
  workerUrl: 'https://slack-share-proxy.tasteray.workers.dev',
  apiKey: '', // Must be configured
  defaultChannel: 'net-pr-alert',
  defaultChannelId: '',
  enableContextMenu: true,
  theme: 'light',
};

/**
 * Initialize context menu on install/update
 */
chrome.runtime.onInstalled.addListener(async () => {
  await updateContextMenu();
});

/**
 * Update context menu based on settings
 */
async function updateContextMenu() {
  // Remove existing menu items
  await chrome.contextMenus.removeAll();
  
  // Get settings
  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  
  if (settings.enableContextMenu) {
    chrome.contextMenus.create({
      id: 'share-to-slack',
      title: 'Share to Slack',
      contexts: ['page', 'link', 'image'],
    });
  }
}

/**
 * Handle context menu clicks
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'share-to-slack') {
    // Get the URL to share (link URL if clicked on link, otherwise page URL)
    const urlToShare = info.linkUrl || info.pageUrl;
    
    // Store the URL and trigger popup
    await chrome.storage.local.set({ 
      pendingShare: {
        url: urlToShare,
        title: tab.title,
        fromContextMenu: true,
      }
    });
    
    // Open the popup programmatically by focusing the action
    // Note: We can't open popup directly, so we'll capture and show notification
    // For context menu, we'll do a quick share with default channel
    await quickShare(tab, urlToShare);
  }
});

/**
 * Handle keyboard shortcuts
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'share-to-slack') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab) {
      // Store pending share info
      await chrome.storage.local.set({
        pendingShare: {
          url: tab.url,
          title: tab.title,
          fromShortcut: true,
        }
      });
      
      // Quick share with default channel
      await quickShare(tab, tab.url);
    }
  }
});

/**
 * Quick share - used by context menu and keyboard shortcut
 * Shares immediately to default channel without popup
 */
async function quickShare(tab, url) {
  const settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  
  if (!settings.workerUrl || !settings.apiKey) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Slack Share - Setup Required',
      message: 'Please configure the extension in Options first.',
    });
    chrome.runtime.openOptionsPage();
    return;
  }
  
  if (!settings.defaultChannelId) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Slack Share - No Default Channel',
      message: 'Please set a default channel in Options.',
    });
    chrome.runtime.openOptionsPage();
    return;
  }
  
  try {
    // Capture screenshot
    const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: 'png',
      quality: 90,
    });
    
    // Send to worker
    const response = await fetch(`${settings.workerUrl}/share`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': settings.apiKey,
      },
      body: JSON.stringify({
        url: url,
        title: tab.title,
        note: '',
        channelId: settings.defaultChannelId,
        screenshot: screenshot,
        timestamp: new Date().toLocaleString(),
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Shared to Slack!',
        message: `Shared to #${settings.defaultChannel}`,
      });
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error('Quick share error:', error);
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Share Failed',
      message: error.message || 'Could not share to Slack',
    });
  }
}

/**
 * Listen for messages from popup
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'captureScreenshot') {
    chrome.tabs.captureVisibleTab(null, { format: 'png', quality: 90 })
      .then(screenshot => sendResponse({ success: true, screenshot }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }
  
  if (message.action === 'updateContextMenu') {
    updateContextMenu().then(() => sendResponse({ success: true }));
    return true;
  }
  
  if (message.action === 'getTabInfo') {
    chrome.tabs.query({ active: true, currentWindow: true })
      .then(([tab]) => sendResponse({ 
        success: true, 
        url: tab.url, 
        title: tab.title 
      }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

/**
 * Listen for storage changes to update context menu
 */
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync' && changes.enableContextMenu) {
    updateContextMenu();
  }
});
