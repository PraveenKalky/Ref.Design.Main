const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const supabaseUrl = envFile.match(/VITE_SUPABASE_URL=(.*)/)[1].trim();
const supabaseKey = envFile.match(/VITE_SUPABASE_ANON_KEY=(.*)/)[1].trim();
const supabase = createClient(supabaseUrl, supabaseKey);

// In-memory cache of resolved avatar URLs by platform_handle
const avatarCache = new Map();

async function downloadAndUploadAvatar(avatarSrcUrl, storagePath) {
  try {
    const res = await fetch(avatarSrcUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    if (!contentType.startsWith('image/')) return null;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 100) return null; // Avoid empty / error badges

    const { data, error } = await supabase.storage.from('submissions').upload(storagePath, buffer, {
      contentType,
      upsert: true
    });

    if (error) {
      console.warn(`Storage upload error for ${storagePath}:`, error.message);
      return null;
    }

    const { data: publicUrlData } = supabase.storage.from('submissions').getPublicUrl(storagePath);
    return publicUrlData.publicUrl;
  } catch (err) {
    return null;
  }
}

async function fetchInstagramAvatar(postUrl, handle) {
  try {
    const res = await fetch(postUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const text = await res.text();

    const match = text.match(/"profile_image_uri"\s*:\s*"([^"]+)"/i) ||
                  text.match(/"profile_pic_url"\s*:\s*"([^"]+)"/i) ||
                  text.match(/"profile_pic_url_hd"\s*:\s*"([^"]+)"/i);
    if (match) {
      const clean = match[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
      return clean;
    }
    return null;
  } catch (e) {
    return null;
  }
}

async function fetchXAvatar(handle) {
  // Strategy 1: unavatar.io
  try {
    const unavatarUrl = `https://unavatar.io/x/${handle}?fallback=false`;
    const res = await fetch(unavatarUrl, { method: 'HEAD', signal: AbortSignal.timeout(6000), redirect: 'follow' });
    if (res.ok && res.headers.get('content-type')?.includes('image')) {
      return unavatarUrl;
    }
  } catch (e) {}

  // Strategy 2: microlink
  try {
    const mlUrl = `https://api.microlink.io?url=https://x.com/${handle}`;
    const res = await fetch(mlUrl, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const json = await res.json();
      const img = json?.data?.image?.url || json?.data?.logo?.url;
      if (img && !img.includes('default_profile')) {
        return img;
      }
    }
  } catch (e) {}

  return null;
}

async function fetchDribbbleAvatar(handle, shotUrl) {
  // Strategy 1: unavatar.io with handle
  if (handle && handle.length > 2 && !handle.includes(' ')) {
    try {
      const unavatarUrl = `https://unavatar.io/dribbble/${handle}?fallback=false`;
      const res = await fetch(unavatarUrl, { method: 'HEAD', signal: AbortSignal.timeout(6000), redirect: 'follow' });
      if (res.ok && res.headers.get('content-type')?.includes('image')) {
        return unavatarUrl;
      }
    } catch (e) {}
  }

  // Strategy 2: microlink on creator page
  if (handle && handle.length > 2 && !handle.includes(' ')) {
    try {
      const mlUrl = `https://api.microlink.io?url=https://dribbble.com/${handle}`;
      const res = await fetch(mlUrl, { signal: AbortSignal.timeout(7000) });
      if (res.ok) {
        const json = await res.json();
        const img = json?.data?.image?.url || json?.data?.logo?.url;
        if (img && !img.includes('dribbble-logo')) {
          return img;
        }
      }
    } catch (e) {}
  }

  return null;
}

async function recoverAll() {
  console.log("=== Starting UI/UX Tastes Creator Avatar Recovery ===");
  const { data: posts, error } = await supabase
    .from('ui_tastes')
    .select('id, platform, url, username, description, avatar_url')
    .order('created_at', { ascending: false });

  if (error || !posts) {
    console.error("Failed to fetch posts:", error);
    return;
  }

  console.log(`Found ${posts.length} posts to inspect.`);
  let updatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    if (post.avatar_url && post.avatar_url.includes('/submissions/avatars/')) {
      skippedCount++;
      continue;
    }

    const platform = (post.platform || '').trim();
    let handle = '';
    let avatarSrcUrl = null;

    // 1. Extract handle based on platform
    if (platform === 'Instagram') {
      const match = (post.description || '').match(/([a-zA-Z0-9_.]+)\s+on\s+[A-Za-z]+\s+\d+/i) ||
                    (post.username || '').match(/^([a-zA-Z0-9_.]+)\s+on\s+Instagram/i);
      if (match) handle = match[1].replace(/^@/, '');
      if (!handle) {
        const urlMatch = (post.url || '').match(/instagram\.com\/([^\/\?]+)/i);
        if (urlMatch && !['p', 'reel', 'reels', 'tv'].includes(urlMatch[1])) {
          handle = urlMatch[1];
        }
      }
    } else if (platform === 'X' || platform === 'Twitter') {
      const match = (post.username || '').match(/\((@[a-zA-Z0-9_.]+)\)/) ||
                    (post.url || '').match(/(?:x|twitter)\.com\/([^\/\?]+)/i);
      if (match) handle = match[1].replace(/^@/, '');
    } else if (platform === 'Dribbble') {
      const utmMatch = (post.url || '').match(/utm_campaign=([^&]+)/i);
      if (utmMatch) {
        handle = utmMatch[1];
      } else {
        const byMatch = (post.username || '').match(/\s+by\s+([^on]+)\s+on\s+Dribbble/i);
        if (byMatch) {
          handle = byMatch[1].trim().replace(/\s+/g, '').replace(/[^a-zA-Z0-9_-]/g, '');
        }
      }
    }

    const cacheKey = `${platform.toLowerCase()}_${(handle || post.id).toLowerCase()}`;

    // Check in-memory or already stored
    if (avatarCache.has(cacheKey)) {
      avatarSrcUrl = avatarCache.get(cacheKey);
    } else {
      console.log(`[${i + 1}/${posts.length}] Resolving ${platform} avatar for @${handle || 'unknown'}...`);
      
      if (platform === 'Instagram') {
        const rawInsta = await fetchInstagramAvatar(post.url, handle);
        if (rawInsta) {
          const storagePath = `avatars/instagram_${handle || Date.now()}.jpg`;
          const permUrl = await downloadAndUploadAvatar(rawInsta, storagePath);
          if (permUrl) {
            avatarSrcUrl = permUrl;
            if (handle) avatarCache.set(cacheKey, permUrl);
          }
        }
      } else if (platform === 'X' || platform === 'Twitter') {
        if (handle) {
          const rawX = await fetchXAvatar(handle);
          if (rawX) {
            const storagePath = `avatars/x_${handle}.jpg`;
            const permUrl = await downloadAndUploadAvatar(rawX, storagePath);
            if (permUrl) {
              avatarSrcUrl = permUrl;
              avatarCache.set(cacheKey, permUrl);
            }
          }
        }
      } else if (platform === 'Dribbble') {
        if (handle) {
          const rawDribbble = await fetchDribbbleAvatar(handle, post.url);
          if (rawDribbble) {
            const storagePath = `avatars/dribbble_${handle}.jpg`;
            const permUrl = await downloadAndUploadAvatar(rawDribbble, storagePath);
            if (permUrl) {
              avatarSrcUrl = permUrl;
              avatarCache.set(cacheKey, permUrl);
            }
          }
        }
      }
    }

    if (avatarSrcUrl) {
      const { error: updateErr } = await supabase
        .from('ui_tastes')
        .update({ avatar_url: avatarSrcUrl })
        .eq('id', post.id);

      if (!updateErr) {
        console.log(`  -> SUCCESS: Updated post ${post.id.substring(0, 8)} (${handle || platform}) with ${avatarSrcUrl.substring(0, 75)}...`);
        updatedCount++;
      } else {
        console.error(`  -> DB UPDATE FAILED for ${post.id}:`, updateErr.message);
        failedCount++;
      }
    } else {
      console.log(`  -> No avatar available (fallback to initials).`);
      failedCount++;
    }

    // Small delay to prevent rate limiting
    await new Promise(r => setTimeout(r, 200));
  }

  console.log(`\n=== Recovery Complete ===`);
  console.log(`Updated: ${updatedCount} posts`);
  console.log(`Skipped: ${skippedCount} posts`);
  console.log(`Fallback (initials): ${failedCount} posts`);
}

recoverAll();
