# Slack Share Extension - User Installation Guide

This guide will help you install the Slack Share extension on your browser.

---

## Supported Browsers

- ✅ Google Chrome
- ✅ Vivaldi
- ✅ Microsoft Edge
- ✅ Brave
- ✅ Any Chromium-based browser

---

## Installation Steps

### Step 1: Get the Extension Files

Download and unzip the extension files to a folder on your computer.

> 💡 **Tip:** Choose a permanent location (e.g., `Documents/slack-share-extension`). Don't delete this folder after installation - the browser needs it to run the extension.

---

### Step 2: Install in Your Browser

#### Google Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `extension` folder you downloaded
5. The Slack Share icon should appear in your toolbar

#### Vivaldi

1. Open Vivaldi and go to `vivaldi://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `extension` folder you downloaded
5. The Slack Share icon should appear in your toolbar

#### Microsoft Edge

1. Open Edge and go to `edge://extensions/`
2. Enable **Developer mode** (toggle in the left sidebar)
3. Click **Load unpacked**
4. Select the `extension` folder you downloaded
5. The Slack Share icon should appear in your toolbar

#### Brave

1. Open Brave and go to `brave://extensions/`
2. Enable **Developer mode** (toggle in the top-right corner)
3. Click **Load unpacked**
4. Select the `extension` folder you downloaded
5. The Slack Share icon should appear in your toolbar

---

### Step 3: Pin the Extension (Recommended)

To keep the extension icon visible in your toolbar:

1. Click the **puzzle piece icon** (Extensions) in your toolbar
2. Find **Slack Share**
3. Click the **pin icon** 📌 next to it

---

### Step 4: Configure the Extension

1. Click the **Slack Share icon** in your toolbar
2. You'll see "Setup Required" - click **Open Settings**
3. The Worker URL is pre-configured. Enter the **API Key** provided by your admin.
4. Click **Test Connection** to verify it works
5. The default channel is set to **#net-pr-alert** (you can change it if needed)
6. (Optional) Enable/disable the right-click context menu
7. (Optional) Choose your preferred theme (Light/Dark)

---

## How to Use

### Option 1: Click the Icon (Recommended)

1. Go to any webpage you want to share
2. Click the **Slack Share icon** in your toolbar
3. Choose a channel (or use the default)
4. Add an optional note
5. Click **Share**

### Option 2: Keyboard Shortcut

Press **Ctrl+Shift+S** (Windows/Linux) or **Cmd+Shift+S** (Mac) to instantly share to your default channel.

> 💡 **To change the shortcut:** Go to `chrome://extensions/shortcuts`

### Option 3: Right-Click Menu

1. Right-click anywhere on a page
2. Click **Share to Slack**
3. The page is instantly shared to your default channel

---

## Settings

Access settings anytime:
- Click the extension icon → Click the ⚙️ gear icon
- Or right-click the extension icon → **Options**

### Available Settings

| Setting | Description |
|---------|-------------|
| **Worker URL** | The server URL (provided by your admin) |
| **API Key** | Your team's API key (provided by your admin) |
| **Default Channel** | Pre-selected channel when sharing |
| **Context Menu** | Enable/disable right-click "Share to Slack" |
| **Theme** | Switch between Light and Dark mode |

---

## Troubleshooting

### "Setup Required" keeps appearing
Make sure you've entered both the Worker URL and API Key in Settings.

### "Connection failed"
- Check that the Worker URL is correct (no typos)
- Check that the API Key is correct (case-sensitive)
- Contact your admin if the problem persists

### Screenshot is blank or missing
Some pages block screenshots for security reasons:
- Browser settings pages (`chrome://...`)
- Some banking/secure websites
- PDF viewers

Try sharing a regular webpage instead.

### "Failed to load channels"
The Slack bot might not have access to the channels. Contact your admin.

### Extension disappeared from toolbar
1. Go to `chrome://extensions/`
2. Make sure the extension is enabled
3. Click the puzzle piece icon and pin it again

### Need to update the extension
1. Download the new version
2. Unzip to the same folder (replace files)
3. Go to `chrome://extensions/`
4. Click the **refresh icon** ↻ on the Slack Share card

---

## Need Help?

Contact your team admin or IT support if you have issues with:
- Worker URL or API Key
- Channel access
- Permissions

---

*Slack Share Extension - [GitHub](https://github.com/your-org/slack-share-extension)*
