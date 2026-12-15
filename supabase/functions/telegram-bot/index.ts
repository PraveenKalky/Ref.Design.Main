import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
// Get from: https://dribbble.com/account/applications → register app → copy Access Token
const DRIBBBLE_ACCESS_TOKEN = Deno.env.get('DRIBBBLE_ACCESS_TOKEN')

const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!)

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// ─── Strategy 0: Scraper WAF Bypass (Option A) ──────────────────────────────
async function tryScrapingService(url: string): Promise<string | null> {
  const apiKey = Deno.env.get('SCRAPING_API_KEY');
  if (!apiKey) {
    console.warn('[scraping-service] SCRAPING_API_KEY environment variable is not set.');
    return null;
  }

  const provider = Deno.env.get('SCRAPING_PROVIDER') || 'scrapingbee';
  let scrapeUrl = '';

  if (provider === 'zenrows' || apiKey.startsWith('zr_') || apiKey.length === 40) {
    scrapeUrl = `https://api.zenrows.com/v1/?apikey=${apiKey}&url=${encodeURIComponent(url)}`;
  } else if (provider === 'scraperapi' || apiKey.length === 32) {
    scrapeUrl = `http://api.scraperapi.com?api_key=${apiKey}&url=${encodeURIComponent(url)}`;
  } else {
    scrapeUrl = `https://app.scrapingbee.com/api/v1/?api_key=${apiKey}&url=${encodeURIComponent(url)}&render_js=false&stealth_proxy=true`;
  }

  try {
    console.log(`[scraping-service] Fetching Dribbble via ${provider}...`);
    const res = await fetch(scrapeUrl, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) {
      console.error(`[scraping-service] HTTP error ${res.status}`);
      return null;
    }
    return await res.text();
  } catch (e) {
    console.error('[scraping-service] Error:', e.message);
    return null;
  }
}

function extractDribbbleImage(html: string): string | null {
  // Check og:image or twitter:image tags for exact shot image
  const ogMatch = html.match(/<meta[^>]+property="og:image"[^>]+content="([^">]+)"/i) ||
                  html.match(/<meta[^>]+content="([^">]+)"[^>]+property="og:image"/i) ||
                  html.match(/<meta[^>]+name="twitter:image"[^>]+content="([^">]+)"/i) ||
                  html.match(/<meta[^>]+content="([^">]+)"[^>]+name="twitter:image"/i);
                  
  if (ogMatch && ogMatch[1]) {
    const cleanUrl = decodeHTMLEntities(ogMatch[1].trim());
    if (!cleanUrl.includes('logo') && !cleanUrl.includes('avatar') && !cleanUrl.includes('assets/')) {
      return cleanUrl;
    }
  }

  return null;
}

// ─── Strategy 0.1: Dribbble Official API ───────────────────────────────────────
// Dribbble blocks ALL scrapers (Cloudflare WAF on datacenter IPs).
// The only way to get real thumbnails is their official API v2.
// Token setup: https://dribbble.com/account/applications → register → copy "Access Token"
async function tryDribbbleAPI(url: string): Promise<string | null> {
  if (!DRIBBBLE_ACCESS_TOKEN) return null;

  // Extract shot ID from URL patterns:
  // https://dribbble.com/shots/12345678
  // https://dribbble.com/shots/12345678-shot-title
  const match = url.match(/dribbble\.com\/shots\/(\d+)/);
  if (!match) return null;

  const shotId = match[1];
  try {
    const res = await fetch(`https://api.dribbble.com/v2/shots/${shotId}`, {
      headers: {
        'Authorization': `Bearer ${DRIBBBLE_ACCESS_TOKEN}`,
        'User-Agent': 'RefDesign/1.0',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error(`[dribbble-api] HTTP ${res.status} for shot ${shotId}`);
      return null;
    }
    const json = await res.json();
    // Prefer hi-dpi → normal → teaser
    return json.images?.hidpi || json.images?.normal || json.images?.teaser || null;
  } catch (e) {
    console.error('[dribbble-api] Error:', e);
    return null;
  }
}

// ─── Strategy 0.2: Dedicated Dribbble Headless Reader ─────────────────────────
// Dribbble blocks direct datacenter fetch() with AWS WAF HTTP 202.
// This function queries the headless rendering proxy to extract the shot image,
// creator name, Dribbble handle, avatar URL, and description.
async function tryDribbbleHeadless(url: string): Promise<{
  mediaUrl: string | null;
  description: string | null;
  title: string | null;
  creatorName: string | null;
  avatarUrl: string | null;
}> {
  try {
    const cleanUrl = url.split('?')[0];
    const res = await fetch(`https://r.jina.ai/${cleanUrl}`, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'RefDesign/1.0',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return { mediaUrl: null, description: null, title: null, creatorName: null, avatarUrl: null };

    const json = await res.json();
    const data = json.data || {};
    const content = data.content || '';
    const desc = data.description || '';

    const descByMatch = desc.match(/designed by\s+([^.]+?)\.\s+Connect with them/i);
    let creatorName = descByMatch ? descByMatch[1].trim() : null;

    const avatarLinkMatch = content.match(/\[!\[(?:Image \d+:\s*)?([^\]]*)\]\((https:\/\/cdn\.dribbble\.com\/users\/[^\)]*avatars[^\)]*)\)\]\((https:\/\/dribbble\.com\/[^\)]+)\)/i);
    const simpleAvatarMatch = content.match(/!\[(?:Image \d+:\s*)?([^\]]*)\]\((https:\/\/cdn\.dribbble\.com\/users\/[^\)]*avatars[^\)]*)\)/i);

    let avatarUrl = avatarLinkMatch ? avatarLinkMatch[2] : (simpleAvatarMatch ? simpleAvatarMatch[2] : null);
    if (!creatorName && avatarLinkMatch && avatarLinkMatch[1]) {
      creatorName = avatarLinkMatch[1].trim();
    }

    const title = data.title ? decodeHTMLEntities(data.title.trim()) : null;
    const shotImgMatch = content.match(/!\[[^\]]*\]\((https:\/\/cdn\.dribbble\.com\/userupload\/[^\)]+)\)/i);
    const mediaUrl = shotImgMatch ? shotImgMatch[1] : null;

    return {
      mediaUrl,
      description: desc ? decodeHTMLEntities(desc.trim()) : null,
      title,
      creatorName,
      avatarUrl
    };
  } catch (e) {
    console.warn('[dribbble-headless] Error:', e);
    return { mediaUrl: null, description: null, title: null, creatorName: null, avatarUrl: null };
  }
}

// ─── Strategy 1: noembed (oEmbed aggregator) ─────────────────────────────────
// Works for: YouTube, Vimeo, Twitter/X (sometimes), Instagram (sometimes)
// Does NOT work for: Dribbble, Behance, LinkedIn
async function tryNoembed(url: string): Promise<string | null> {
  try {
    const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RefDesign/1.0)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json.error) return null; // "no matching providers found"
    if (json.thumbnail_url) return json.thumbnail_url;
    if (json.html) {
      const m = json.html.match(/src="([^"]+\.(jpg|jpeg|png|webp|gif)[^"]*)"/i);
      if (m) return m[1];
    }
    return null;
  } catch {
    return null;
  }
}

// ─── Strategy 2: Microlink API ───────────────────────────────────────────────
// Works for most public pages. Skip base64 blobs (returned for Behance).
// NOTE: Dribbble returns HTTP 400 from Microlink — it is explicitly blocklisted.
async function tryMicrolink(url: string): Promise<{ mediaUrl: string | null; description: string | null; title: string | null; isVideo: boolean }> {
  // Don't even try Dribbble — Microlink returns 400 for it
  if (url.includes('dribbble.com')) {
    return { mediaUrl: null, description: null, title: null, isVideo: false };
  }

  try {
    const res = await fetch(`https://api.microlink.io?url=${encodeURIComponent(url)}&meta=true`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RefDesign/1.0)' },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return { mediaUrl: null, description: null, title: null, isVideo: false };
    const json = await res.json();
    if (json.status !== 'success' || !json.data) {
      return { mediaUrl: null, description: null, title: null, isVideo: false };
    }
    const d = json.data;
    // Skip base64 blobs entirely — they can't be used as <img src>
    let mediaUrl: string | null = null;
    if (d.image?.url && !d.image.url.startsWith('data:')) mediaUrl = d.image.url;

    return {
      mediaUrl,
      description: d.description || null,
      title: d.title ? d.title.substring(0, 80) : null,
      isVideo: !!d.video,
    };
  } catch {
    return { mediaUrl: null, description: null, title: null, isVideo: false };
  }
}

// ─── Strategy 3: Direct HTML OGP fetch ───────────────────────────────────────
// Works for: Behance, many public pages
// Fails for: Dribbble (Cloudflare WAF blocks datacenter IPs), X, Instagram
async function tryDirectFetch(url: string): Promise<{ mediaUrl: string | null; description: string | null; title: string | null }> {
  // Dribbble WAF blocks all datacenter/cloud IPs — skip to avoid wasting timeout
  if (url.includes('dribbble.com')) {
    return { mediaUrl: null, description: null, title: null };
  }

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { mediaUrl: null, description: null, title: null };
    const html = await res.text();

    const ogImgMatch =
      html.match(/<meta[^>]+property="og:image"[^>]+content="([^">]+)"/i) ||
      html.match(/<meta[^>]+content="([^">]+)"[^>]+property="og:image"/i) ||
      html.match(/<meta[^>]+name="twitter:image"[^>]+content="([^">]+)"/i) ||
      html.match(/<meta[^>]+name="twitter:image:src"[^>]+content="([^">]+)"/i);

    const ogDescMatch =
      html.match(/<meta[^>]+property="og:description"[^>]+content="([^">]+)"/i) ||
      html.match(/<meta[^>]+name="description"[^>]+content="([^">]+)"/i);

    const titleMatch =
      html.match(/<meta[^>]+property="og:title"[^>]+content="([^">]+)"/i) ||
      html.match(/<title>([^<]+)<\/title>/i);

    const mediaUrl = ogImgMatch?.[1] ? decodeHTMLEntities(ogImgMatch[1]) : null;
    const description = ogDescMatch?.[1] ? decodeHTMLEntities(ogDescMatch[1]) : null;
    const title = titleMatch?.[1] ? titleMatch[1].trim().substring(0, 80) : null;

    return { mediaUrl, description, title };
  } catch {
    return { mediaUrl: null, description: null, title: null };
  }
}

// ─── Strategy 4: thum.io screenshot (last resort, free, no auth) ─────────────
// thum.io takes a real browser screenshot of any URL and returns a JPEG.
// Free tier: up to 100 screenshots/month. Works even when pages block scrapers
// because it runs a real headless browser, not a datacenter HTTP request.
// URL format: https://image.thum.io/get/width/800/{url}
function getThumioUrl(url: string): string {
  const cleanUrl = url.split('?')[0];
  return `https://image.thum.io/get/delay/7/width/800/crop/600/${cleanUrl}`;
}

function decodeHTMLEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function detectPlatform(url: string): string {
  const u = (url || '').toLowerCase();
  if (u.includes('instagram.com')) return 'Instagram';
  if (u.includes('dribbble.com')) return 'Dribbble';
  if (u.includes('linkedin.com') || u.includes('lnkd.in')) return 'LinkedIn';
  if (u.includes('twitter.com') || u.includes('x.com')) return 'X';
  if (u.includes('behance.net')) return 'Behance';
  if (u.includes('pinterest.com') || u.includes('pin.it')) return 'Pinterest';
  return 'Web';
}


// ─── Strategy 0.2: Dedicated Instagram Uncropped Scraper ──────────────────────
// Instagram serves cropped square thumbnails (stp=c...) in og:image/twitter:image.
// This function fetches the uncropped original high-res image (4:5 portrait, 9:16 reel, 1:1, landscape)
// from the raw candidates JSON embedded in the post HTML.
async function tryInstagramFetch(url: string): Promise<{
  mediaUrl: string | null;
  description: string | null;
  title: string | null;
  isVideo: boolean;
  avatarUrl: string | null;
}> {
  try {
    console.log(`[instagram-fetch] Fetching uncropped Instagram post: ${url}`);
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cache-Control': 'no-cache',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      console.warn(`[instagram-fetch] HTTP ${res.status} fetching Instagram post`);
      return { mediaUrl: null, description: null, title: null, isVideo: false };
    }

    const html = await res.text();

    // 1. Extract uncropped media URL from JSON candidate arrays
    let uncroppedUrl: string | null = null;
    const candidateArrayMatches = [...html.matchAll(/"candidates"\s*:\s*(\[\s*\{[\s\S]*?\}\s*\])/g)];

    for (const m of candidateArrayMatches) {
      try {
        const raw = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
        const candidates = JSON.parse(raw);
        if (Array.isArray(candidates) && candidates.length > 0) {
          // Filter out profile pics and cropped square thumbnails (stp=c...)
          const validCandidates = candidates.filter((c: any) => 
            c.url && 
            !c.url.includes('profile_pic') && 
            !c.url.includes('stp=c') &&
            !c.url.includes('s150x150')
          );

          if (validCandidates.length > 0) {
            // Sort by width * height descending or pick first
            validCandidates.sort((a: any, b: any) => {
              const areaA = (a.width || 0) * (a.height || 0);
              const areaB = (b.width || 0) * (b.height || 0);
              return areaB - areaA;
            });
            uncroppedUrl = validCandidates[0].url;
            break;
          }
        }
      } catch {
        // Continue searching
      }
    }

    // Fallback: If no candidate array matched without stp=c, check preload image link
    if (!uncroppedUrl) {
      const preloadMatch = html.match(/<link[^>]+(?:as="image"[^>]+href="([^">]+)"|href="([^">]+)"[^>]+as="image")/i);
      if (preloadMatch && !preloadMatch[1].includes('profile_pic')) {
        uncroppedUrl = decodeHTMLEntities(preloadMatch[1]);
      }
    }

    // Strategy 0.2b: Instagram Embed fallback if direct HTML returned no media (login wall)
    if (!uncroppedUrl) {
      const shortcodeMatch = url.match(/(?:p|reel|reels)\/([A-Za-z0-9_-]+)/);
      if (shortcodeMatch) {
        const shortcode = shortcodeMatch[1];
        try {
          console.log(`[instagram-fetch] Trying embed fallback for shortcode: ${shortcode}`);
          const embedRes = await fetch(`https://www.instagram.com/p/${shortcode}/embed/captioned/`, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            signal: AbortSignal.timeout(10000)
          });
          if (embedRes.ok) {
            const embedHtml = await embedRes.text();
            if (!embedHtml.includes('The link to this photo or video may be broken')) {
              const imgs = [...embedHtml.matchAll(/<img[^>]+src="([^">]+)"/g)].map(m => m[1].replace(/&amp;/g, '&'));
              if (imgs.length >= 2) {
                if (!avatarUrl) avatarUrl = imgs[0];
                uncroppedUrl = imgs[1]; // Cover frame
              } else if (imgs.length === 1) {
                uncroppedUrl = imgs[0];
              }

              const authorMatch = embedHtml.match(/stories\/([^\/"?]+)/);
              if (authorMatch && (!title || title === 'Instagram' || title === 'imported_post')) {
                title = `${authorMatch[1]} on Instagram`;
              }
            }
          }
        } catch (e) {
          console.warn(`[instagram-fetch] Embed fallback error:`, e);
        }
      }
    }

    // 2. Extract description and title
    const ogDescMatch =
      html.match(/<meta[^>]+property="og:description"[^>]+content="([^">]+)"/i) ||
      html.match(/<meta[^>]+name="description"[^>]+content="([^">]+)"/i);

    const titleMatch =
      html.match(/<meta[^>]+property="og:title"[^>]+content="([^">]+)"/i) ||
      html.match(/<meta[^>]+name="twitter:title"[^>]+content="([^">]+)"/i) ||
      html.match(/<title>([^<]+)<\/title>/i);

    const description = ogDescMatch?.[1] ? decodeHTMLEntities(ogDescMatch[1]) : null;
    let title = titleMatch?.[1] ? decodeHTMLEntities(titleMatch[1].trim()) : null;
    if (title && title.length > 100) {
      title = title.substring(0, 100);
    }

    // 3. Determine if video / reel
    const isReel = url.includes('/reel/') || url.includes('/reels/');
    const hasVideo = html.includes('"video_versions"') || html.includes('video_duration');
    const isVideo = isReel || hasVideo;

    // 4. Extract creator profile image URI
    const avatarMatch =
      html.match(/"profile_image_uri"\s*:\s*"([^"]+)"/i) ||
      html.match(/"profile_pic_url"\s*:\s*"([^"]+)"/i) ||
      html.match(/"profile_pic_url_hd"\s*:\s*"([^"]+)"/i);
    let avatarUrl: string | null = null;
    if (avatarMatch && avatarMatch[1]) {
      avatarUrl = avatarMatch[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
    }

    return {
      mediaUrl: uncroppedUrl,
      description,
      title,
      isVideo,
      avatarUrl
    };
  } catch (err) {
    console.error(`[instagram-fetch] Error fetching uncropped Instagram:`, err);
    return { mediaUrl: null, description: null, title: null, isVideo: false, avatarUrl: null };
  }
}

async function uploadToStorage(mediaUrl: string, platformHint: string = 'instagram'): Promise<string | null> {
  try {
    const res = await fetch(mediaUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      }
    });
    if (!res.ok) {
      console.error(`[storage] Fetch mediaUrl failed: HTTP ${res.status}`);
      return null;
    }
    const contentType = res.headers.get('content-type') || 'image/jpeg';
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength === 0) {
      console.error('[storage] Buffer byteLength is 0');
      return null;
    }

    const ext = contentType.includes('png') ? 'png'
      : contentType.includes('webp') ? 'webp'
      : contentType.includes('gif') ? 'gif'
      : contentType.includes('avif') ? 'avif'
      : contentType.includes('mp4') ? 'mp4'
      : contentType.includes('webm') ? 'webm'
      : contentType.includes('quicktime') ? 'mov'
      : 'jpg';

    const safeFolder = platformHint.toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'general';
    const fileName = `${safeFolder}/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

    // Upload to verified public 'submissions' bucket
    let { data, error } = await supabase.storage.from('submissions').upload(fileName, buffer, {
      contentType,
      upsert: true
    });

    if (error) {
      console.error('[storage] Upload error on submissions bucket:', error.message);
      // Fallback to post-media bucket if configured
      const fb = await supabase.storage.from('post-media').upload(fileName, buffer, {
        contentType,
        upsert: true
      });
      if (fb.error) {
        console.error('[storage] Upload error on post-media bucket:', fb.error.message);
        return null;
      }
      return supabase.storage.from('post-media').getPublicUrl(fileName).data.publicUrl;
    }

    const { data: publicData } = supabase.storage.from('submissions').getPublicUrl(fileName);
    return publicData.publicUrl;
  } catch (e) {
    console.error('[storage] Fetch/Upload exception:', e);
    return null;
  }
}

function extractVideoFromHtml(html: string): string | null {
  if (!html) return null;

  const vvMatches = [...html.matchAll(/"video_versions"\s*:\s*(\[\s*\{[\s\S]*?\}\s*\])/g)];
  for (const m of vvMatches) {
    try {
      const raw = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
      const versions = JSON.parse(raw);
      if (Array.isArray(versions) && versions.length > 0) {
        const valid = versions.filter((v: any) => v.url && typeof v.url === 'string');
        if (valid.length > 0) {
          valid.sort((a: any, b: any) => ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0)));
          return valid[0].url;
        }
      }
    } catch {
      // Continue scanning other video_versions blocks
    }
  }

  const videoUrlMatch = html.match(/"video_url"\s*:\s*"([^"]+)"/i);
  if (videoUrlMatch && videoUrlMatch[1]) {
    return videoUrlMatch[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
  }

  const ogVideoMatch =
    html.match(/<meta[^>]+property=["']og:video:secure_url["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+property=["']og:video["'][^>]+content=["']([^"']+)["']/i);
  if (ogVideoMatch && ogVideoMatch[1]) {
    return decodeHTMLEntities(ogVideoMatch[1]);
  }

  return null;
}

async function resolvePlayableVideoUrl(url: string): Promise<string | null> {
  const cleanInstagramUrl = url.includes('instagram.com') ? url.split('?')[0] : url;
  const attempts = [
    {
      target: cleanInstagramUrl,
      ua: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    },
    {
      target: url,
      ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  ];

  for (const attempt of attempts) {
    try {
      const res = await fetch(attempt.target, {
        headers: {
          'User-Agent': attempt.ua,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
        },
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const found = extractVideoFromHtml(html);
      if (found) return found;
    } catch {
      // Try next strategy
    }
  }

  const scraperHtml = await tryScrapingService(cleanInstagramUrl);
  if (scraperHtml) {
    const found = extractVideoFromHtml(scraperHtml);
    if (found) return found;
  }

  return null;
}

async function fetchMetadata(url: string): Promise<{
  mediaUrl: string | null;
  description: string;
  title: string;
  isVideo: boolean;
  avatarUrl: string | null;
  fetchMethod: string;
  error: string | null;
}> {
  let description = 'Auto-saved via Telegram.';
  let title = 'imported_post';
  let isVideo = false;
  let mediaUrl: string | null = null;
  let avatarUrl: string | null = null;
  let fetchMethod = 'none';
  const errors: string[] = [];

  const isDribbble = url.includes('dribbble.com');
  const isInstagram = url.includes('instagram.com');

  // ── Strategy -1: Instagram Dedicated Uncropped Scraper ──
  if (isInstagram) {
    const insta = await tryInstagramFetch(url);
    if (insta.mediaUrl) {
      mediaUrl = insta.mediaUrl;
      fetchMethod = 'instagram-uncropped';
      if (insta.description) description = insta.description;
      if (insta.title && insta.title.trim().toLowerCase() !== 'instagram') title = insta.title;
      isVideo = insta.isVideo;
      if (insta.avatarUrl) avatarUrl = insta.avatarUrl;
      console.log(`[instagram-uncropped] Extracted uncropped original media: ${mediaUrl.substring(0, 80)}`);
    } else {
      errors.push('instagram-uncropped: could not extract uncropped candidate from direct fetch');
      // Fallback to residential scraping proxy for Instagram
      const scraperHtml = await tryScrapingService(url);
      if (scraperHtml) {
        const candidateMatches = [...scraperHtml.matchAll(/"candidates"\s*:\s*(\[\s*\{[\s\S]*?\}\s*\])/g)];
        for (const m of candidateMatches) {
          try {
            const raw = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
            const candidates = JSON.parse(raw);
            if (Array.isArray(candidates) && candidates.length > 0) {
              const validCandidates = candidates.filter((c: any) => 
                c.url && !c.url.includes('profile_pic') && !c.url.includes('stp=c') && !c.url.includes('s150x150')
              );
              if (validCandidates.length > 0) {
                validCandidates.sort((a: any, b: any) => ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0)));
                mediaUrl = validCandidates[0].url;
                fetchMethod = 'instagram-scraper-uncropped';
                break;
              }
            }
          } catch (e) {}
        }
        if (!mediaUrl) {
          const ogImg = scraperHtml.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
          if (ogImg && ogImg[1] && !ogImg[1].includes('profile_pic')) {
            mediaUrl = decodeHTMLEntities(ogImg[1]);
            fetchMethod = 'instagram-scraper-og';
          }
        }
        if (!avatarUrl) {
          const avatarMatch = scraperHtml.match(/"profile_image_uri"\s*:\s*"([^"]+)"/i) ||
                              scraperHtml.match(/"profile_pic_url"\s*:\s*"([^"]+)"/i);
          if (avatarMatch && avatarMatch[1]) {
            avatarUrl = decodeHTMLEntities(avatarMatch[1]);
          }
        }
      }
    }
  }

  // ── Strategy 0: Dribbble Headless / Scraper / API ──
  if (isDribbble) {
    const headless = await tryDribbbleHeadless(url);
    if (headless && (headless.mediaUrl || headless.avatarUrl)) {
      if (headless.mediaUrl) mediaUrl = headless.mediaUrl;
      if (headless.description) description = headless.description;
      if (headless.creatorName) title = headless.creatorName;
      else if (headless.title) title = headless.title;
      if (headless.avatarUrl) avatarUrl = headless.avatarUrl;
      fetchMethod = 'dribbble-headless';
      console.log(`[dribbble-headless] Got Dribbble creator: ${title}, avatar: ${avatarUrl ? avatarUrl.substring(0, 50) : 'none'}`);
    }

    if (!mediaUrl) {
      const scraperHtml = await tryScrapingService(url);
      if (scraperHtml) {
        const extractedImg = extractDribbbleImage(scraperHtml);
        if (extractedImg) {
          mediaUrl = extractedImg;
          fetchMethod = 'dribbble-scraper';
          console.log(`[dribbble-scraper] Got thumbnail: ${mediaUrl}`);
          
          // Try extracting metadata (title and description)
          const titleMatch = scraperHtml.match(/<title>([^<]+)<\/title>/i);
          if (titleMatch) {
            title = titleMatch[1].trim().replace(/\s*\|\s*Dribbble.*/i, '');
          }
          const descMatch = scraperHtml.match(/<meta[^>]+name="description"[^>]+content="([^">]+)"/i) ||
                            scraperHtml.match(/<meta[^>]+property="og:description"[^>]+content="([^">]+)"/i);
          if (descMatch) {
            description = decodeHTMLEntities(descMatch[1].trim());
          }
        } else {
          errors.push('dribbble-scraper: No shot image found in returned HTML');
        }
      } else {
        errors.push('dribbble-scraper: Scraper API call returned empty or failed');
      }
    }

    if (!mediaUrl) {
      const dribbbleUrl = await tryDribbbleAPI(url);
      if (dribbbleUrl) {
        mediaUrl = dribbbleUrl;
        fetchMethod = 'dribbble-api';
        console.log(`[dribbble-api] Got thumbnail: ${mediaUrl}`);
      } else {
        errors.push(
          DRIBBBLE_ACCESS_TOKEN
            ? 'dribbble-api: API call failed (invalid token or shot not found)'
            : 'dribbble-api: DRIBBBLE_ACCESS_TOKEN not set in Supabase secrets'
        );
      }
    }
  }

  // ── Strategy 1: noembed (skip Dribbble & Instagram) ──
  if (!mediaUrl && !isDribbble && !isInstagram) {
    const noembedUrl = await tryNoembed(url);
    if (noembedUrl) {
      mediaUrl = noembedUrl;
      fetchMethod = 'noembed';
      console.log(`[noembed] Got thumbnail: ${mediaUrl}`);
    } else {
      errors.push('noembed: no matching provider or no thumbnail_url');
    }
  }

  // ── Strategy 2: Microlink (skip Dribbble & Instagram) ──
  if (!mediaUrl && !isDribbble && !isInstagram) {
    const ml = await tryMicrolink(url);
    if (ml.mediaUrl) {
      mediaUrl = ml.mediaUrl;
      fetchMethod = 'microlink';
      console.log(`[microlink] Got thumbnail: ${mediaUrl}`);
    } else {
      errors.push('microlink: image null or base64 blob');
    }
    if (ml.description) description = ml.description;
    if (ml.title) title = ml.title;
    isVideo = ml.isVideo;
  }

  // ── Strategy 3: Direct OGP (skip Dribbble & Instagram) ──
  if (!mediaUrl && !isDribbble && !isInstagram) {
    const direct = await tryDirectFetch(url);
    if (direct.mediaUrl) {
      mediaUrl = direct.mediaUrl;
      fetchMethod = 'direct-ogp';
      console.log(`[direct-ogp] Got thumbnail: ${mediaUrl}`);
    } else {
      errors.push('direct-ogp: no og:image found or page blocked scraping');
    }
    if (!description && direct.description) description = direct.description;
    if (title === 'imported_post' && direct.title && direct.title.trim().toLowerCase() !== 'instagram') title = direct.title;
  }

  // ── Strategy 4: thum.io screenshot (skip Dribbble & Instagram) ──
  if (!mediaUrl && !isDribbble && !isInstagram) {
    mediaUrl = getThumioUrl(url);
    fetchMethod = 'screenshot-thumio';
    console.log(`[thum.io] Using screenshot fallback: ${mediaUrl}`);
    errors.push('screenshot-thumio: using page screenshot since direct thumbnail unavailable');
  }

  const errorSummary = !mediaUrl
    ? `Could not fetch real thumbnail: ${errors.join(' | ')}`
    : null;

  if (errorSummary) {
    console.warn(`[fetchMetadata] Error for ${url}: ${errorSummary}`);
  }

  // ── NEW: Resolve ephemeral Instagram CDN URLs to permanent storage ──
  // NEVER upload a thum.io or login screenshot to permanent storage
  if (mediaUrl && !mediaUrl.includes('thum.io') && (mediaUrl.includes('cdninstagram.com') || (url.includes('instagram.com') && !mediaUrl.includes('thum.io')))) {
    console.log(`[fetchMetadata] Uploading ephemeral Instagram URL to Storage: ${mediaUrl}`);
    const permanentUrl = await uploadToStorage(mediaUrl, 'instagram');
    if (permanentUrl) {
      mediaUrl = permanentUrl;
      console.log(`[fetchMetadata] Successfully resolved permanent URL: ${mediaUrl}`);
    } else {
      console.warn(`[fetchMetadata] Failed to upload Instagram media to storage, falling back to ephemeral URL.`);
    }
  }

  if (title === 'Instagram' || title === 'imported_post') {
    title = isInstagram ? 'Instagram Post' : 'Design Inspiration';
  }

  // ── X / Twitter creator avatar fallback ──
  if (!avatarUrl && (url.includes('twitter.com') || url.includes('x.com'))) {
    const handleMatch = url.match(/(?:x|twitter)\.com\/([^\/\?]+)/i);
    if (handleMatch && !['status', 'home', 'explore', 'i'].includes(handleMatch[1])) {
      avatarUrl = `https://unavatar.io/x/${handleMatch[1]}?fallback=false`;
    }
  }

  // ── Dribbble creator avatar fallback ──
  if (!avatarUrl && isDribbble) {
    const utmMatch = url.match(/utm_campaign=([^&]+)/i);
    let handle = utmMatch ? utmMatch[1] : null;
    if (!handle && title && title.includes(' by ')) {
      const byParts = title.split(' by ');
      if (byParts[1]) handle = byParts[1].trim().replace(/\s+/g, '').replace(/[^a-zA-Z0-9_-]/g, '');
    }
    if (handle) {
      avatarUrl = `https://unavatar.io/dribbble/${handle}?fallback=false`;
    }
  }

  // ── Resolve and store creator avatar to permanent Supabase Storage ──
  if (avatarUrl && !avatarUrl.includes('/submissions/avatars/')) {
    console.log(`[fetchMetadata] Uploading avatar to permanent storage: ${avatarUrl.substring(0, 80)}`);
    const permAvatar = await uploadToStorage(avatarUrl, 'avatars');
    if (permAvatar) {
      avatarUrl = permAvatar;
      console.log(`[fetchMetadata] Successfully resolved permanent avatar URL: ${avatarUrl}`);
    } else {
      console.warn(`[fetchMetadata] Failed to cache avatar to storage; continuing with fallback.`);
      avatarUrl = null;
    }
  }

  return { mediaUrl, description, title, isVideo, avatarUrl, fetchMethod, error: errorSummary };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  // Handle image proxy requests
  const urlObj = new URL(req.url);
  let proxyUrl = urlObj.searchParams.get('proxy');
  if (proxyUrl) {
    try {
      // Decode encoded slashes in thum.io URLs to avoid Tomcat 400 Bad Request
      if (proxyUrl.includes('thum.io') && (proxyUrl.includes('%3A') || proxyUrl.includes('%2F'))) {
        proxyUrl = decodeURIComponent(proxyUrl);
      }
      console.log(`[proxy] Fetching image from: ${proxyUrl}`);
      const imageRes = await fetch(proxyUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        }
      });
      if (!imageRes.ok) {
        throw new Error(`Failed to fetch image: ${imageRes.status}`);
      }
      const blob = await imageRes.blob();
      const contentType = imageRes.headers.get('content-type') || 'image/jpeg';
      return new Response(blob, {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=86400',
        }
      });
    } catch (e) {
      console.error('[proxy] Error proxying image:', e.message);
      return new Response('Failed to proxy image', { status: 500, headers: corsHeaders });
    }
  }


  try {
    const body = await req.json();

    // ── Scenario 0: Resolve live playable video stream (.mp4) on demand ──
    if (body.action === 'resolve-video' && body.url) {
      console.log(`[resolve-video] Resolving stream for: ${body.url}`);
      const videoUrl = await resolvePlayableVideoUrl(body.url);
      if (videoUrl) {
        return new Response(
          JSON.stringify({ status: 'success', data: { videoUrl } }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({ status: 'unavailable', message: 'Direct video stream not available for this post.' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── Scenario 1: React frontend direct metadata request ──
    if (body.url && !body.message) {
      console.log(`[frontend] Request for: ${body.url}`);
      
      let meta;
      if (body.metadata) {
        console.log(`[frontend] Using client-provided metadata:`, body.metadata);
        meta = {
          mediaUrl: body.metadata.mediaUrl,
          title: body.metadata.title,
          description: body.metadata.description,
          isVideo: !!body.metadata.isVideo,
          fetchMethod: 'extension-helper',
          error: null
        };
      } else {
        console.log(`[frontend] Scraping server-side for: ${body.url}`);
        meta = await fetchMetadata(body.url);
      }

      if (body.id) {
        console.log(`[frontend] Updating post ${body.id} in DB...`);
        const updatePayload: Record<string, any> = {
          media_url: meta.mediaUrl,
          username: meta.title,
          description: meta.description,
          is_video: meta.isVideo
        };
        if (meta.avatarUrl) {
          updatePayload.avatar_url = meta.avatarUrl;
        }
        const { error } = await supabase
          .from('ui_tastes')
          .update(updatePayload)
          .eq('id', body.id);
        if (error) {
          console.error(`[frontend] DB update failed for ${body.id}:`, error.message);
        } else {
          console.log(`[frontend] DB update succeeded for ${body.id}`);
        }
      }

      if (body.insert) {
        console.log(`[frontend] Inserting new post into DB for URL: ${body.url}`);
        
        const platform = detectPlatform(body.url);
        const category = body.category || 'Landing Pages';
        
        const { error } = await supabase
          .from('ui_tastes')
          .insert([{
            url: body.url,
            platform,
            username: meta.title || 'manual_upload',
            description: meta.description || `Manually added ${category} inspiration.`,
            media_url: meta.mediaUrl,
            is_video: meta.isVideo,
            category,
            avatar_url: meta.avatarUrl || null
          }]);
          
        if (error) {
          console.error(`[frontend] DB insert failed:`, error.message);
          return new Response(
            JSON.stringify({ status: 'error', message: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        } else {
          console.log(`[frontend] DB insert succeeded`);
        }
      }

      return new Response(
        JSON.stringify({
          status: 'success',
          data: {
            mediaUrl: meta.mediaUrl,
            description: meta.description,
            title: meta.title,
            isVideo: meta.isVideo,
            fetchMethod: meta.fetchMethod,
            avatarUrl: meta.avatarUrl,
          },
          warning: meta.error || undefined,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ── Scenario 3: Reprocess existing post (Backfill) ──
    if (body.action === 'reprocess' && body.id && body.url) {
      console.log(`[backend] Reprocessing post ${body.id} URL: ${body.url}`);
      const meta = await fetchMetadata(body.url);
      
      const updatePayload: Record<string, any> = {
        media_url: meta.mediaUrl,
        username: meta.title,
        description: meta.description,
        is_video: meta.isVideo
      };
      if (meta.avatarUrl) {
        updatePayload.avatar_url = meta.avatarUrl;
      }
      const { error } = await supabase
        .from('ui_tastes')
        .update(updatePayload)
        .eq('id', body.id);

      if (error) {
        console.error(`[backend] Reprocess update failed:`, error.message);
        return new Response(JSON.stringify({ status: 'error', message: error.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      return new Response(JSON.stringify({ status: 'success', data: meta }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // ── Scenario 2: Telegram webhook message ──
    const message = body.message;
    if (message && message.text) {
      const chatId = message.chat.id;
      const text = message.text;

      const urlRegex = /(https?:\/\/[^\s]+)/g;
      const urls = text.match(urlRegex);

      if (urls && urls.length > 0) {
        const postUrl = urls[0];

        const platform = detectPlatform(postUrl);

        const meta = await fetchMetadata(postUrl);

        const { error } = await supabase.from('ui_tastes').insert([{
          url: postUrl,
          platform,
          username: meta.title,
          description: meta.description,
          media_url: meta.mediaUrl,
          is_video: meta.isVideo,
          category: 'Uncategorized',
          avatar_url: meta.avatarUrl || null
        }]);

        if (error) throw error;

        const methodLabel: Record<string, string> = {
          'instagram-uncropped': '📸 Uncropped Instagram',
          'dribbble-api': '🎨 Dribbble API',
          'dribbble-scraper': '🎨 Dribbble Scraper',
          'noembed': '🔗 oEmbed',
          'microlink': '🔍 Microlink',
          'direct-ogp': '📄 OGP tags',
          'screenshot-thumio': '📸 Page screenshot',
        };
        const replyText = `✅ Saved to UI/UX Tastes.\nPlatform: ${platform}\nThumbnail: ${methodLabel[meta.fetchMethod] || meta.fetchMethod}`;

        if (TELEGRAM_BOT_TOKEN) {
          await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: replyText }),
          });
        }
      }
    }

    return new Response(
      JSON.stringify({ ok: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Function crashed:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
})
