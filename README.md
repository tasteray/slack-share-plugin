# Slack Share Extension

A Chrome/Chromium extension that lets you share URLs and screenshots to Slack with one click.

![Extension Preview](docs/preview.png)

## Features

- 📸 **One-click sharing** - Share the current page URL with a screenshot to Slack
- 📢 **Dynamic channels** - Fetches available channels from your Slack workspace
- 💬 **Optional notes** - Add a personal note to your shares
- 🌙 **Dark mode** - Light and dark themes with your brand colors
- ⌨️ **Keyboard shortcut** - Quick share with `Ctrl+Shift+S` (configurable)
- 🖱️ **Context menu** - Right-click to share (optional)
- 🔒 **Secure** - Bot token stored server-side in Cloudflare Worker

## Architecture

```
┌──────────────────┐      ┌─────────────────────┐      ┌─────────────┐
│  Browser         │      │  Cloudflare Worker  │      │  Slack API  │
│  Extension       │ ───► │  (proxy)            │ ───► │             │
│                  │      │                     │      │             │
│ • Captures URL   │      │ • Holds Bot Token   │      │ • Receives  │
│ • Takes screenshot│      │ • Validates request │      │   message   │
│ • Sends to worker│      │ • Uploads to Slack  │      │ • Stores    │
└──────────────────┘      └─────────────────────┘      │   file      │
                                                       └─────────────┘
```

## Setup Instructions

### Prerequisites

1. **Slack App** with a Bot Token (`xoxb-...`) and these scopes:
   - `chat:write` - Post messages
   - `files:write` - Upload screenshots
   - `channels:read` - List public channels
   - `groups:read` - List private channels (optional)

2. **Cloudflare Account** (free tier works)

3. **Node.js** (v18+) installed

### Step 1: Deploy the Cloudflare Worker

1. Navigate to the worker directory:
   ```bash
   cd worker
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Login to Cloudflare (if not already):
   ```bash
   npx wrangler login
   ```

4. Set your secrets:
   ```bash
   # Your Slack Bot Token (starts with xoxb-)
   npx wrangler secret put SLACK_BOT_TOKEN
   
   # Generate a random API key for the extension
   # You can use: openssl rand -hex 32
   npx wrangler secret put API_KEY
   ```

5. Deploy the worker:
   ```bash
   npm run deploy
   ```

6. Note the worker URL (e.g., `https://slack-share-proxy.your-subdomain.workers.dev`)

### Step 2: Generate Extension Icons

1. Open `extension/icons/generate-icons.html` in a browser
2. Click "Download All Icons"
3. Move the downloaded PNG files to `extension/icons/`

### Step 3: Install the Extension

#### For Chrome:
1. Open `chrome://extensions/`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `extension` folder

#### For Vivaldi:
1. Open `vivaldi://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `extension` folder

#### For Edge:
1. Open `edge://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `extension` folder

### Step 4: Configure the Extension

1. Click the extension icon in the toolbar
2. If it shows "Setup Required", click "Open Settings"
3. Enter:
   - **Worker URL**: Your Cloudflare Worker URL
   - **API Key**: The API key you set in step 1.4
4. Click "Test Connection" to verify
5. Select your default channel
6. Configure optional settings (context menu, theme)

## Usage

### Method 1: Popup (Recommended)
1. Navigate to any webpage
2. Click the Slack Share icon in the toolbar
3. Select a channel (or use default)
4. Add an optional note
5. Click "Share"

### Method 2: Keyboard Shortcut
1. Press `Ctrl+Shift+S` (or `Cmd+Shift+S` on Mac)
2. Instantly shares to your default channel

### Method 3: Context Menu
1. Right-click anywhere on a page
2. Click "Share to Slack"
3. Instantly shares to your default channel

## Customization

### Changing the Keyboard Shortcut
1. Go to `chrome://extensions/shortcuts`
2. Find "Slack Share"
3. Click the pencil icon next to "Share current page to Slack"
4. Press your desired shortcut

### Changing Default Channel
1. Click extension icon → Options (gear icon)
2. Or right-click extension icon → "Options"
3. Select new default channel from dropdown

## Troubleshooting

### "Failed to capture screenshot"
- Some pages (like `chrome://` pages) don't allow screenshots
- Try on a regular webpage

### "Failed to load channels"
- Ensure your Slack bot is invited to the channels you want to see
- Check that the bot has `channels:read` scope
- For private channels, ensure bot has `groups:read` and is a member

### "Invalid API key"
- Double-check the API key in extension settings matches what you set in the worker
- API keys are case-sensitive

### "Connection failed: Could not reach worker URL"
- Verify the Worker URL is correct
- Ensure the worker is deployed (`npm run deploy` in worker folder)

## Development

### Local Worker Development
```bash
cd worker
npm run dev
```
This starts a local worker at `http://localhost:8787`

### Reloading the Extension
After making changes to extension files:
1. Go to `chrome://extensions/`
2. Click the refresh icon on the Slack Share extension

## Security Notes

- The Slack Bot Token is stored securely in Cloudflare Worker secrets
- The extension only stores the Worker URL and API key
- API key provides basic protection against unauthorized use
- For additional security, consider adding IP allowlisting to your worker

## File Structure

```
slack-share-plugin/
├── extension/
│   ├── manifest.json      # Extension configuration
│   ├── background.js      # Service worker
│   ├── popup.html/js/css  # Share popup UI
│   ├── options.html/js/css # Settings page
│   └── icons/             # Extension icons
│
├── worker/
│   ├── wrangler.toml      # Cloudflare config
│   ├── package.json       # Dependencies
│   └── src/
│       └── index.js       # Worker code
│
└── README.md              # This file
```

## License

Internal use only - Tasteray
