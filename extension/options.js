/**
 * Slack Share Extension - Options Page Script
 */

// DOM Elements
const elements = {
  themeToggle: document.getElementById('themeToggle'),
  workerUrl: document.getElementById('workerUrl'),
  apiKey: document.getElementById('apiKey'),
  toggleApiKey: document.getElementById('toggleApiKey'),
  testConnection: document.getElementById('testConnection'),
  connectionStatus: document.getElementById('connectionStatus'),
  defaultChannel: document.getElementById('defaultChannel'),
  refreshChannels: document.getElementById('refreshChannels'),
  enableContextMenu: document.getElementById('enableContextMenu'),
  openShortcuts: document.getElementById('openShortcuts'),
  themeLightBtn: document.getElementById('themeLightBtn'),
  themeDarkBtn: document.getElementById('themeDarkBtn'),
  toast: document.getElementById('toast'),
  toastIcon: document.getElementById('toastIcon'),
  toastMessage: document.getElementById('toastMessage'),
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

// State
let state = {
  settings: { ...DEFAULT_SETTINGS },
  channels: [],
  saveTimeout: null,
};

/**
 * Initialize the options page
 */
async function init() {
  // Load saved settings
  state.settings = await chrome.storage.sync.get(DEFAULT_SETTINGS);
  
  // Apply theme
  setTheme(state.settings.theme);
  
  // Populate form
  populateForm();
  
  // Setup event listeners
  setupEventListeners();
  
  // Load channels if connection is configured
  if (state.settings.workerUrl && state.settings.apiKey) {
    loadChannels();
  }
}

/**
 * Populate form with saved settings
 */
function populateForm() {
  elements.workerUrl.value = state.settings.workerUrl;
  elements.apiKey.value = state.settings.apiKey;
  elements.enableContextMenu.checked = state.settings.enableContextMenu;
  updateThemeButtons(state.settings.theme);
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Theme toggle in header
  elements.themeToggle.addEventListener('click', () => {
    const newTheme = state.settings.theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    saveSettings({ theme: newTheme });
    updateThemeButtons(newTheme);
  });
  
  // Theme buttons
  elements.themeLightBtn.addEventListener('click', () => {
    setTheme('light');
    saveSettings({ theme: 'light' });
    updateThemeButtons('light');
  });
  
  elements.themeDarkBtn.addEventListener('click', () => {
    setTheme('dark');
    saveSettings({ theme: 'dark' });
    updateThemeButtons('dark');
  });
  
  // API Key visibility toggle
  elements.toggleApiKey.addEventListener('click', () => {
    const input = elements.apiKey;
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    elements.toggleApiKey.classList.toggle('active', isPassword);
  });
  
  // Connection settings
  elements.workerUrl.addEventListener('input', debounce(() => {
    saveSettings({ workerUrl: elements.workerUrl.value.trim() });
  }, 500));
  
  elements.apiKey.addEventListener('input', debounce(() => {
    saveSettings({ apiKey: elements.apiKey.value.trim() });
  }, 500));
  
  // Test connection
  elements.testConnection.addEventListener('click', testConnection);
  
  // Channel settings
  elements.defaultChannel.addEventListener('change', () => {
    const select = elements.defaultChannel;
    const selectedOption = select.options[select.selectedIndex];
    saveSettings({
      defaultChannelId: select.value,
      defaultChannel: selectedOption?.textContent?.replace(/^[🔒#]\s*/, '') || '',
    });
  });
  
  elements.refreshChannels.addEventListener('click', loadChannels);
  
  // Behavior settings
  elements.enableContextMenu.addEventListener('change', () => {
    saveSettings({ enableContextMenu: elements.enableContextMenu.checked });
    // Notify background script to update context menu
    chrome.runtime.sendMessage({ action: 'updateContextMenu' });
  });
  
  // Shortcuts link
  elements.openShortcuts.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });
}

/**
 * Set theme
 */
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  state.settings.theme = theme;
}

/**
 * Update theme buttons
 */
function updateThemeButtons(theme) {
  elements.themeLightBtn.classList.toggle('active', theme === 'light');
  elements.themeDarkBtn.classList.toggle('active', theme === 'dark');
}

/**
 * Save settings to storage
 */
async function saveSettings(updates) {
  state.settings = { ...state.settings, ...updates };
  await chrome.storage.sync.set(updates);
  showToast('Settings saved');
}

/**
 * Test connection to worker
 */
async function testConnection() {
  const workerUrl = elements.workerUrl.value.trim();
  const apiKey = elements.apiKey.value.trim();
  
  if (!workerUrl) {
    showConnectionStatus('error', 'Please enter a Worker URL');
    return;
  }
  
  if (!apiKey) {
    showConnectionStatus('error', 'Please enter an API Key');
    return;
  }
  
  elements.testConnection.disabled = true;
  elements.testConnection.innerHTML = `
    <svg class="spinner" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="60" stroke-dashoffset="20"/>
    </svg>
    Testing...
  `;
  
  try {
    const response = await fetch(`${workerUrl}/health`, {
      headers: {
        'X-API-Key': apiKey,
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (data.status === 'ok') {
      showConnectionStatus('success', '✓ Connection successful!');
      // Automatically load channels on success
      await loadChannels();
    } else {
      throw new Error('Unexpected response from worker');
    }
  } catch (error) {
    console.error('Connection test failed:', error);
    let message = 'Connection failed: ';
    if (error.message.includes('401')) {
      message += 'Invalid API key';
    } else if (error.message.includes('Failed to fetch')) {
      message += 'Could not reach worker URL';
    } else {
      message += error.message;
    }
    showConnectionStatus('error', message);
  } finally {
    elements.testConnection.disabled = false;
    elements.testConnection.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
        <polyline points="22 4 12 14.01 9 11.01"></polyline>
      </svg>
      Test Connection
    `;
  }
}

/**
 * Show connection status
 */
function showConnectionStatus(type, message) {
  elements.connectionStatus.className = `connection-status ${type}`;
  elements.connectionStatus.textContent = message;
  elements.connectionStatus.classList.remove('hidden');
  
  // Hide after 5 seconds for success
  if (type === 'success') {
    setTimeout(() => {
      elements.connectionStatus.classList.add('hidden');
    }, 5000);
  }
}

/**
 * Load channels from Slack
 */
async function loadChannels() {
  const workerUrl = state.settings.workerUrl || elements.workerUrl.value.trim();
  const apiKey = state.settings.apiKey || elements.apiKey.value.trim();
  
  if (!workerUrl || !apiKey) {
    elements.defaultChannel.innerHTML = '<option value="">Configure connection first...</option>';
    return;
  }
  
  elements.defaultChannel.innerHTML = '<option value="">Loading channels...</option>';
  elements.refreshChannels.disabled = true;
  
  try {
    const response = await fetch(`${workerUrl}/channels`, {
      headers: {
        'X-API-Key': apiKey,
      },
    });
    
    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'Failed to load channels');
    }
    
    state.channels = data.channels;
    
    // Populate dropdown
    elements.defaultChannel.innerHTML = '<option value="">Select a channel...</option>';
    
    data.channels.forEach(channel => {
      const option = document.createElement('option');
      option.value = channel.id;
      option.textContent = `${channel.is_private ? '🔒 ' : '#'}${channel.name}`;
      elements.defaultChannel.appendChild(option);
    });
    
    // Select saved default channel
    if (state.settings.defaultChannelId) {
      elements.defaultChannel.value = state.settings.defaultChannelId;
    } else {
      // Try to find by name
      const defaultCh = data.channels.find(
        ch => ch.name === state.settings.defaultChannel || ch.name === data.defaultChannel
      );
      if (defaultCh) {
        elements.defaultChannel.value = defaultCh.id;
        saveSettings({
          defaultChannelId: defaultCh.id,
          defaultChannel: defaultCh.name,
        });
      }
    }
    
    showToast(`Loaded ${data.channels.length} channels`);
    
  } catch (error) {
    console.error('Failed to load channels:', error);
    elements.defaultChannel.innerHTML = '<option value="">Failed to load channels</option>';
    showToast('Failed to load channels', 'error');
  } finally {
    elements.refreshChannels.disabled = false;
  }
}

/**
 * Show toast notification
 */
function showToast(message, type = 'success') {
  elements.toastMessage.textContent = message;
  elements.toastIcon.textContent = type === 'success' ? '✓' : '✕';
  elements.toast.className = `toast ${type}`;
  
  // Trigger reflow
  void elements.toast.offsetWidth;
  
  elements.toast.classList.add('show');
  
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 3000);
}

/**
 * Debounce helper
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', init);
