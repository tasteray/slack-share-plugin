/**
 * Slack Share Proxy - Cloudflare Worker
 * 
 * This worker acts as a secure proxy between the browser extension and Slack API.
 * It holds the Slack Bot Token securely and handles:
 * - Uploading screenshots to Slack
 * - Posting messages with URLs
 * - Fetching available channels
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
};

/**
 * Validate the API key from the request
 */
function validateApiKey(request, env) {
  const apiKey = request.headers.get('X-API-Key');
  if (!apiKey || apiKey !== env.API_KEY) {
    return false;
  }
  return true;
}

/**
 * Fetch available Slack channels
 */
async function getChannels(env) {
  const channels = [];
  let cursor = '';
  
  // Fetch public channels
  do {
    const params = new URLSearchParams({
      types: 'public_channel,private_channel',
      exclude_archived: 'true',
      limit: '200',
    });
    if (cursor) params.append('cursor', cursor);
    
    const response = await fetch(`https://slack.com/api/conversations.list?${params}`, {
      headers: {
        'Authorization': `Bearer ${env.SLACK_BOT_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });
    
    const data = await response.json();
    
    if (!data.ok) {
      throw new Error(`Slack API error: ${data.error}`);
    }
    
    // Filter to only channels where the bot is a member
    const memberChannels = data.channels.filter(ch => ch.is_member);
    channels.push(...memberChannels.map(ch => ({
      id: ch.id,
      name: ch.name,
      is_private: ch.is_private,
    })));
    
    cursor = data.response_metadata?.next_cursor || '';
  } while (cursor);
  
  // Sort alphabetically by name
  channels.sort((a, b) => a.name.localeCompare(b.name));
  
  return channels;
}

/**
 * Upload screenshot to Slack and post message
 * Uses the new Slack file upload flow (files.getUploadURLExternal + files.completeUploadExternal)
 */
async function shareToSlack(env, { url, title, note, channelId, screenshot, timestamp }) {
  // Convert base64 screenshot to binary
  const base64Data = screenshot.replace(/^data:image\/\w+;base64,/, '');
  const binaryData = atob(base64Data);
  const bytes = new Uint8Array(binaryData.length);
  for (let i = 0; i < binaryData.length; i++) {
    bytes[i] = binaryData.charCodeAt(i);
  }
  
  // Create filename from URL
  const urlObj = new URL(url);
  const filename = `screenshot-${urlObj.hostname}-${Date.now()}.png`;
  
  // Step 1: Get upload URL from Slack
  const getUrlParams = new URLSearchParams({
    filename: filename,
    length: bytes.length.toString(),
  });
  
  const getUrlResponse = await fetch(`https://slack.com/api/files.getUploadURLExternal?${getUrlParams}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${env.SLACK_BOT_TOKEN}`,
    },
  });
  
  const getUrlData = await getUrlResponse.json();
  
  if (!getUrlData.ok) {
    throw new Error(`Slack getUploadURL error: ${getUrlData.error}`);
  }
  
  const { upload_url, file_id } = getUrlData;
  
  // Step 2: Upload the file to the presigned URL
  const uploadResponse = await fetch(upload_url, {
    method: 'POST',
    body: bytes,
  });
  
  if (!uploadResponse.ok) {
    throw new Error(`File upload failed: ${uploadResponse.statusText}`);
  }
  
  // Step 3: Complete the upload and share to channel
  // Build the message text
  const messageParts = [];
  if (note) {
    messageParts.push(`💬 *Note:* ${note}`);
  }
  messageParts.push(`🔗 *URL:* ${url}`);
  if (title && title !== url) {
    messageParts.push(`📄 *Title:* ${title}`);
  }
  messageParts.push(`🕐 *Shared:* ${timestamp}`);
  
  const messageText = messageParts.join('\n');
  
  const completeResponse = await fetch('https://slack.com/api/files.completeUploadExternal', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.SLACK_BOT_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      files: [
        {
          id: file_id,
          title: title || url,
        },
      ],
      channel_id: channelId,
      initial_comment: messageText,
    }),
  });
  
  const completeData = await completeResponse.json();
  
  if (!completeData.ok) {
    throw new Error(`Slack complete upload error: ${completeData.error}`);
  }
  
  return {
    success: true,
    message: 'Successfully shared to Slack!',
    file: completeData.files?.[0]?.permalink,
  };
}

/**
 * Main request handler
 */
export default {
  async fetch(request, env, ctx) {
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }
    
    // Validate API key for all requests
    if (!validateApiKey(request, env)) {
      return new Response(JSON.stringify({ error: 'Invalid API key' }), {
        status: 401,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
    
    const url = new URL(request.url);
    
    try {
      // GET /channels - Fetch available channels
      if (request.method === 'GET' && url.pathname === '/channels') {
        const channels = await getChannels(env);
        return new Response(JSON.stringify({ 
          success: true, 
          channels,
          defaultChannel: env.DEFAULT_CHANNEL,
        }), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
      
      // POST /share - Share URL and screenshot to Slack
      if (request.method === 'POST' && url.pathname === '/share') {
        const body = await request.json();
        
        // Validate required fields
        if (!body.url || !body.channelId || !body.screenshot) {
          return new Response(JSON.stringify({ 
            error: 'Missing required fields: url, channelId, screenshot' 
          }), {
            status: 400,
            headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
          });
        }
        
        const result = await shareToSlack(env, {
          url: body.url,
          title: body.title || '',
          note: body.note || '',
          channelId: body.channelId,
          screenshot: body.screenshot,
          timestamp: body.timestamp || new Date().toISOString(),
        });
        
        return new Response(JSON.stringify(result), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
      
      // Health check
      if (request.method === 'GET' && url.pathname === '/health') {
        return new Response(JSON.stringify({ status: 'ok' }), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      }
      
      // 404 for unknown routes
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
      
    } catch (error) {
      console.error('Worker error:', error);
      return new Response(JSON.stringify({ 
        error: error.message || 'Internal server error' 
      }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }
  },
};
