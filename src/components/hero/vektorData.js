const PNG_BASE =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_';

export const CROSS_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261119_115952_fb332608-6f05-451c-9416-bbba87baffce.mp4';

export function buildImageUrl(id, width = 800) {
  const pngUrl = `${PNG_BASE}${id}.png`;
  return `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(pngUrl)}&w=${width}&q=85`;
}

export const EXPERIMENTS = [
  {
    id: '115951_dfbb63e2-69b4-466d-9ad7-f4f7de9cd24c',
    label: 'GLT PRFL',
    description: 'A portrait torn apart by its own compression artifacts.',
  },
  {
    id: '115952_fa09b8fe-2f53-4d81-9284-5d78071532bd',
    label: 'NBL BLB',
    description: 'A liquid metaball that reshapes itself around a tiny nebula.',
  },
  {
    id: '115951_23ecfa34-c7f3-4075-8dcb-d8e0e502fcba',
    label: 'DTH FRM',
    description: 'Portraits rebuilt from ordered dither blocks.',
  },
  {
    id: '115844_f4f7427a-8b16-4e63-aa5c-b27873498709',
    label: 'PXL GLPH',
    description: 'An 8-bit glyph engine that turns sound into a pixel sigil.',
  },
  {
    id: '115845_9e7421de-5902-47f8-81a3-d02392c56fb0',
    label: 'CHR KNOT',
    description: 'An endless chrome knot, tied and re-tied in real time.',
  },
  {
    id: '115844_481db69e-e141-4bb7-869c-4d56cd1a609a',
    label: 'TYP ARC',
    description: 'Condensed type reprinted through a virtual xerox loop.',
  },
  {
    id: '115845_d2d9b7b9-4f9b-417d-92f4-3cac1fc68881',
    label: 'MSC CUBE',
    description: 'A low-res voxel cube glowing in a field of tiles.',
  },
  {
    id: '115844_68bb6bd9-4c0b-4fa9-b6ae-e521d48fabeb',
    label: 'MLT SPHR',
    description: 'A wireframe planet melting into a neon puddle.',
  },
  {
    id: '115844_e3917370-94ca-4fde-b231-938c6630c739',
    label: 'HLO SILK',
    description: 'Iridescent fabric folding under a wind you steer.',
  },
  {
    id: '115845_bc9dcc9e-09cd-4e45-9072-8d19420c45ac',
    label: 'HEX 7F',
    description: 'Hex numbers cut, glitched and halftoned.',
  },
];

export const PALETTES = [
  { name: 'BLACK', rgb: [0.055, 0.055, 0.065], lightRgb: [0.955, 0.955, 0.968] },
  { name: 'RED', rgb: [0.085, 0.05, 0.06], lightRgb: [0.968, 0.935, 0.942] },
  { name: 'GREEN', rgb: [0.059, 0.055, 0.078], lightRgb: [0.945, 0.958, 0.952] },
  { name: 'YELLOW', rgb: [0.08, 0.075, 0.05], lightRgb: [0.97, 0.962, 0.928] },
  { name: 'BLUE', rgb: [0.05, 0.06, 0.09], lightRgb: [0.938, 0.948, 0.975] },
];

export const DEFAULT_DARK_BASE = [0.059, 0.055, 0.078];
export const DEFAULT_LIGHT_BASE = [0.96, 0.96, 0.975];

// Strip geometry constants (normalized to viewport width W)
export const CARD_W_RATIO = 0.174;
export const GAP_RATIO = 0.0046;
export const PITCH_RATIO = 0.1786;
export const TOTAL_COPIES = 3;
export const TOTAL_CARDS = EXPERIMENTS.length * TOTAL_COPIES;

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function randomScrambleCode() {
  const len1 = 2 + Math.floor(Math.random() * 2); // 2-3 chars
  const len2 = 3 + Math.floor(Math.random() * 2); // 3-4 chars
  let left = '';
  let right = '';
  for (let i = 0; i < len1; i += 1) {
    left += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  }
  for (let i = 0; i < len2; i += 1) {
    right += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  }
  return `${left} ${right}`;
}

export function wrapStripX(val, span) {
  const half = span * 0.5;
  return ((((val + half) % span) + span) % span) - half;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * CPU mirror of the card vertex shader math for label placement & pointer picking.
 * u in [-0.5, 0.5], v in [0, 1] (0 = top edge, 1 = bottom edge).
 */
export function cardPt(uX, u, v, W, H, scale = 1, grid = 0, gridRect = null) {
  const isMobile = W < 760;
  const distMul = isMobile ? 1.6 : 1.0;
  const cardW = CARD_W_RATIO * W * scale;
  const stripX = W * (0.5 + uX) + u * cardW;
  const dxn = (stripX - 0.5 * W) / W;

  const topBase = isMobile ? 0.26 : 0.217;
  const botBase = isMobile ? 0.60 : 0.659;

  const topY = H * (topBase - 0.03 * smoothstep(0.30, 0.45, Math.abs(dxn) * distMul));
  const botY = H * (botBase - 0.135 * smoothstep(0.12, 0.39, Math.abs(uX) * distMul));

  const cy = 0.5 * (topY + botY);
  const fullH = (botY - topY) * scale;
  const stripY = cy + (v - 0.5) * fullH;

  if (grid > 0.0001 && gridRect) {
    const gx = gridRect.x + u * gridRect.w * scale;
    const gy = gridRect.y + (v - 0.5) * gridRect.h * scale;
    return {
      x: stripX + (gx - stripX) * grid,
      y: stripY + (gy - stripY) * grid,
    };
  }

  return { x: stripX, y: stripY };
}

export function getGridRect(index, W, H) {
  const isMobile = W < 760;
  const cols = isMobile ? 2 : 5;
  const rows = isMobile ? 5 : 2;
  const gw = isMobile ? Math.min(W * 0.28, 128) : 0.13 * W;
  const gh = gw / 0.68;
  const gapX = isMobile ? 0.045 * W : 0.022 * W;
  const gapY = isMobile ? 0.024 * H : 0.036 * H;

  const totalW = cols * gw + (cols - 1) * gapX;
  const totalH = rows * gh + (rows - 1) * gapY;
  const startX = 0.5 * (W - totalW) + gw * 0.5;
  const startY = 0.5 * (H - totalH) + gh * 0.5;

  const col = index % cols;
  const row = Math.floor(index / cols);

  return {
    x: startX + col * (gw + gapX),
    y: startY + row * (gh + gapY),
    w: gw,
    h: gh,
  };
}

/**
 * WebAudio square-wave blip generator for SFX mode.
 */
export function playBlip(audioCtxRef, freq, duration = 0.045, gainPeak = 0.035) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // Ignore audio context restrictions
  }
}
