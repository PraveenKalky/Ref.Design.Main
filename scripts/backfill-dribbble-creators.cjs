const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const envFile = fs.readFileSync('.env.local', 'utf8');
const supabaseUrl = envFile.match(/VITE_SUPABASE_URL=(.*)/)[1].trim();
const supabaseKey = envFile.match(/VITE_SUPABASE_ANON_KEY=(.*)/)[1].trim();
const supabase = createClient(supabaseUrl, supabaseKey);

function decodeHTMLEntities(str) {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(dec));
}

async function uploadAvatarToStorage(avatarSrcUrl, handle, postId) {
  try {
    const res = await fetch(avatarSrcUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) {
      console.warn(`  Failed to fetch avatar image: HTTP ${res.status}`);
      return null;
    }

    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const ext = contentType.includes('png') ? 'png' : 'jpg';
    const storagePath = `avatars/dribbble_${handle || postId.substring(0, 8)}.${ext}`;

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength < 100) return null;

    const { data, error } = await supabase.storage.from('submissions').upload(storagePath, buffer, {
      contentType,
      upsert: true
    });

    if (error) {
      console.warn(`  Storage upload error for ${storagePath}:`, error.message);
      return null;
    }

    const { data: publicUrlData } = supabase.storage.from('submissions').getPublicUrl(storagePath);
    return publicUrlData.publicUrl;
  } catch (err) {
    console.warn(`  Upload avatar error:`, err.message);
    return null;
  }
}

async function fetchDribbbleMeta(shotUrl) {
  try {
    const cleanShotUrl = shotUrl.split('?')[0];
    const res = await fetch(`https://r.jina.ai/${cleanShotUrl}`, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RefDesign/1.0'
      },
      signal: AbortSignal.timeout(15000)
    });

    if (!res.ok) return null;

    const json = await res.json();
    const data = json.data || {};
    const content = data.content || '';
    const desc = data.description || '';

    // 1. Creator from description: "designed by (.*?). Connect with them on Dribbble"
    const descByMatch = desc.match(/designed by\s+([^.]+?)\.\s+Connect with them/i);
    let creatorName = descByMatch ? descByMatch[1].trim() : null;

    // 2. Avatar and Profile Link
    const avatarLinkMatch = content.match(/\[!\[(?:Image \d+:\s*)?([^\]]*)\]\((https:\/\/cdn\.dribbble\.com\/users\/[^\)]*avatars[^\)]*)\)\]\((https:\/\/dribbble\.com\/[^\)]+)\)/i);
    const simpleAvatarMatch = content.match(/!\[(?:Image \d+:\s*)?([^\]]*)\]\((https:\/\/cdn\.dribbble\.com\/users\/[^\)]*avatars[^\)]*)\)/i);

    let avatarUrl = avatarLinkMatch ? avatarLinkMatch[2] : (simpleAvatarMatch ? simpleAvatarMatch[2] : null);
    let profileUrl = avatarLinkMatch ? avatarLinkMatch[3] : null;
    let handle = profileUrl ? profileUrl.split('/').pop().split('?')[0] : null;

    if (!creatorName && avatarLinkMatch && avatarLinkMatch[1]) {
      creatorName = avatarLinkMatch[1].trim();
    }

    // Shot Title
    const title = data.title ? decodeHTMLEntities(data.title.trim()) : null;

    return {
      title,
      description: desc ? decodeHTMLEntities(desc.trim()) : null,
      creatorName,
      handle,
      profileUrl,
      avatarUrl
    };
  } catch (err) {
    console.warn(`  Fetch error for ${shotUrl}:`, err.message);
    return null;
  }
}

async function backfillAll() {
  console.log('=== Starting Dribbble Creator Profile Backfill ===\n');

  const { data: posts, error } = await supabase
    .from('ui_tastes')
    .select('*')
    .eq('platform', 'Dribbble')
    .order('created_at', { ascending: false });

  if (error || !posts) {
    console.error('Error querying Dribbble posts:', error);
    return;
  }

  console.log(`Found ${posts.length} Dribbble posts to process.\n`);

  let successCount = 0;
  let failCount = 0;

  for (let i = 0; i < posts.length; i++) {
    const post = posts[i];
    console.log(`[${i + 1}/${posts.length}] Processing Post ${post.id.substring(0, 8)}...`);
    console.log(`  Current username: "${post.username}"`);
    console.log(`  URL: ${post.url}`);

    const meta = await fetchDribbbleMeta(post.url);

    if (meta && meta.creatorName) {
      console.log(`  -> Found Creator: "${meta.creatorName}" (@${meta.handle})`);
      console.log(`  -> Avatar URL: ${meta.avatarUrl ? meta.avatarUrl.substring(0, 60) + '...' : 'NONE'}`);

      let storageAvatarUrl = post.avatar_url;
      if (meta.avatarUrl) {
        const uploaded = await uploadAvatarToStorage(meta.avatarUrl, meta.handle, post.id);
        if (uploaded) {
          storageAvatarUrl = uploaded;
          console.log(`  -> Cached avatar in Supabase Storage: ${storageAvatarUrl}`);
        }
      }

      // Update database record: clean username to actual creator name
      const updates = {
        username: meta.creatorName,
        avatar_url: storageAvatarUrl
      };

      const { error: updateErr } = await supabase
        .from('ui_tastes')
        .update(updates)
        .eq('id', post.id);

      if (updateErr) {
        console.error(`  -> DB update failed:`, updateErr.message);
        failCount++;
      } else {
        console.log(`  -> SUCCESS: Updated post in database!`);
        successCount++;
      }
    } else {
      console.warn(`  -> Could not extract creator for ${post.url}`);
      // Fallback: If username contains "by Creator on Dribbble", clean it
      if (post.username && post.username.includes(' by ')) {
        const parts = post.username.split(/\s+by\s+/i);
        if (parts[1]) {
          const cleanName = parts[1].replace(/\s+on\s+Dribbble.*/i, '').trim();
          console.log(`  -> Fallback cleanup of username to "${cleanName}"`);
          await supabase.from('ui_tastes').update({ username: cleanName }).eq('id', post.id);
          successCount++;
        } else {
          failCount++;
        }
      } else {
        failCount++;
      }
    }

    console.log('----------------------------------------------------');
    // Polite delay between requests
    await new Promise(r => setTimeout(r, 600));
  }

  console.log(`\n=== Backfill Finished ===`);
  console.log(`Successfully updated: ${successCount}/${posts.length}`);
  console.log(`Failed: ${failCount}/${posts.length}`);
}

backfillAll();
