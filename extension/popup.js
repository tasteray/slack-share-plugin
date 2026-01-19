/**
 * Slack Share Extension - Popup Script
 */

// DOM Elements
const elements = {
  app: document.getElementById('app'),
  loadingState: document.getElementById('loadingState'),
  setupState: document.getElementById('setupState'),
  mainContent: document.getElementById('mainContent'),
  sendingState: document.getElementById('sendingState'),
  successState: document.getElementById('successState'),
  errorState: document.getElementById('errorState'),
  
  themeToggle: document.getElementById('themeToggle'),
  openOptionsBtn: document.getElementById('openOptionsBtn'),
  
  pageTitle: document.getElementById('pageTitle'),
  pageUrl: document.getElementById('pageUrl'),
  screenshotPreview: document.getElementById('screenshotPreview'),
  screenshotLoading: document.getElementById('screenshotLoading'),
  channelSelect: document.getElementById('channelSelect'),
  noteInput: document.getElementById('noteInput'),
  
  cancelBtn: document.getElementById('cancelBtn'),
  shareBtn: document.getElementById('shareBtn'),
  closeBtn: document.getElementById('closeBtn'),
  retryBtn: document.getElementById('retryBtn'),
  
  successMessage: document.getElementById('successMessage'),
  errorMessage: document.getElementById('errorMessage'),
};

// State
let state = {
  settings: null,
  channels: [],
  tabInfo: null,
  screenshot: null,
};

// Default settings - Tasteray internal configuration
const DEFAULT_SETTINGS = {
  workerUrl: 'https://slack-share-proxy.tasteray.workers.dev',
  apiKey: '',
  defaultChannel: 'net-pr-alert',
  defaultChannelId: '',
  enableContextMenu: true,
  theme: 'light',
};

/**
 * Initialize the popup
 */
async function init() {
  // Load theme immediately
  const { theme } = await chrome.storage.sync.get({ theme: 'light' });
  setTheme(theme);
  
  // Setup event listeners
  setupEventListeners();
  
  // Load settings
  state.settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  
  // Check if setup is required
  if (!state.settings.workerUrl || !state.settings.apiKey) {
    showState('setup');
    return;
  }
  
  // Load data in parallel
  try {
    await Promise.all([
      loadTabInfo(),
      loadChannels(),
      captureScreenshot(),
    ]);
    
    showState('main');
  } catch (error) {
    console.error('Initialization error:', error);
    showError(error.message);
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  elements.themeToggle.addEventListener('click', toggleTheme);
  elements.openOptionsBtn.addEventListener('click', openOptions);
  elements.cancelBtn.addEventListener('click', closePopup);
  elements.shareBtn.addEventListener('click', handleShare);
  elements.closeBtn.addEventListener('click', closePopup);
  elements.retryBtn.addEventListener('click', () => init());
}

/**
 * Show a specific state
 */
function showState(stateName) {
  const states = ['loading', 'setup', 'main', 'sending', 'success', 'error'];
  states.forEach(s => {
    const el = document.getElementById(`${s}State`) || 
               (s === 'main' ? elements.mainContent : null);
    if (el) {
      el.classList.toggle('hidden', s !== stateName);
    }
  });
}

/**
 * Load current tab information
 */
async function loadTabInfo() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'getTabInfo' }, (response) => {
      if (response?.success) {
        state.tabInfo = {
          url: response.url,
          title: response.title,
        };
        elements.pageTitle.textContent = response.title || 'Untitled';
        elements.pageUrl.textContent = response.url;
        resolve();
      } else {
        reject(new Error(response?.error || 'Could not get tab info'));
      }
    });
  });
}

/**
 * Load channels from Slack via worker
 */
async function loadChannels() {
  try {
    const response = await fetch(`${state.settings.workerUrl}/channels`, {
      headers: {
        'X-API-Key': state.settings.apiKey,
      },
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to load channels');
    }
    
    state.channels = data.channels;
    
    // Populate channel select
    elements.channelSelect.innerHTML = '';
    
    data.channels.forEach(channel => {
      const option = document.createElement('option');
      option.value = channel.id;
      option.textContent = `${channel.is_private ? '🔒 ' : '#'}${channel.name}`;
      elements.channelSelect.appendChild(option);
    });
    
    // Select default channel
    const defaultChannel = data.channels.find(
      ch => ch.name === state.settings.defaultChannel || 
            ch.name === data.defaultChannel ||
            ch.id === state.settings.defaultChannelId
    );
    
    if (defaultChannel) {
      elements.channelSelect.value = defaultChannel.id;
    }
    
  } catch (error) {
    console.error('Failed to load channels:', error);
    elements.channelSelect.innerHTML = '<option value="">Failed to load channels</option>';
    throw error;
  }
}

/**
 * Capture screenshot of current tab
 */
async function captureScreenshot() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'captureScreenshot' }, (response) => {
      if (response?.success) {
        state.screenshot = response.screenshot;
        elements.screenshotPreview.src = response.screenshot;
        elements.screenshotLoading.classList.add('hidden');
        resolve();
      } else {
        reject(new Error(response?.error || 'Could not capture screenshot'));
      }
    });
  });
}

/**
 * Handle share button click
 */
async function handleShare() {
  const channelId = elements.channelSelect.value;
  const note = elements.noteInput.value.trim();
  
  if (!channelId) {
    showError('Please select a channel');
    return;
  }
  
  if (!state.screenshot) {
    showError('Screenshot not available');
    return;
  }
  
  showState('sending');
  
  try {
    const selectedChannel = state.channels.find(ch => ch.id === channelId);
    
    const response = await fetch(`${state.settings.workerUrl}/share`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': state.settings.apiKey,
      },
      body: JSON.stringify({
        url: state.tabInfo.url,
        title: state.tabInfo.title,
        note: note,
        channelId: channelId,
        screenshot: state.screenshot,
        timestamp: new Date().toLocaleString(),
      }),
    });
    
    const result = await response.json();
    
    if (result.success) {
      elements.successMessage.textContent = `Shared to #${selectedChannel?.name || 'channel'}`;
      showState('success');
      
      // Save the selected channel as new default
      await chrome.storage.sync.set({
        defaultChannel: selectedChannel?.name || '',
        defaultChannelId: channelId,
      });
    } else {
      throw new Error(result.error || 'Failed to share');
    }
    
  } catch (error) {
    console.error('Share error:', error);
    showError(error.message);
  }
}

/**
 * Show error state
 */
function showError(message) {
  elements.errorMessage.textContent = message;
  showState('error');
}

/**
 * Toggle theme
 */
async function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = currentTheme === 'light' ? 'dark' : 'light';
  setTheme(newTheme);
  await chrome.storage.sync.set({ theme: newTheme });
}

/**
 * Set theme
 */
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

/**
 * Open options page
 */
function openOptions() {
  chrome.runtime.openOptionsPage();
  window.close();
}

/**
 * Close popup
 */
function closePopup() {
  window.close();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
