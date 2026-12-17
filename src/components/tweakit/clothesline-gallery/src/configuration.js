import { carouselInputDefaults, normalizeCarouselInput, withCarouselInput } from './carousel-input.js';
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

export const media = freeze([
  { id: "lowband-dialside-dj", label: "Sunset DJ", alt: "A radio DJ in amber aviators turns toward the sunset outside her booth.", src: new URL("../demo/media/lowband-dialside-dj.jpg", import.meta.url).href },
  { id: "lowband-wake-channel", label: "Channel wake", alt: "An orange speedboat cuts a white arc through turquoise water.", src: new URL("../demo/media/lowband-wake-channel.jpg", import.meta.url).href },
  { id: "lowband-vacancy-hour", label: "Motel neon", alt: "Pink and mint neon arrows glow under a starburst between dark palms.", src: new URL("../demo/media/lowband-vacancy-hour.jpg", import.meta.url).href },
  { id: "lowband-storm-tower", label: "Storm watch", alt: "A seafoam lifeguard tower stands beneath orange coastal storm clouds.", src: new URL("../demo/media/lowband-storm-tower.jpg", import.meta.url).href },
  { id: "lowband-pink-shallows", label: "Pink shallows", alt: "Two roseate spoonbills wade through a turquoise mangrove lagoon.", src: new URL("../demo/media/lowband-pink-shallows.jpg", import.meta.url).href },
  { id: "lowband-night-selector", label: "Night selector", alt: "Pink light crosses a black vinyl record on a teal turntable.", src: new URL("../demo/media/lowband-night-selector.jpg", import.meta.url).href },
  { id: "lowband-tidal-coupe", label: "Boulevard coupe", alt: "A coral coupe reflects sunset light on a rain-wet palm-lined street.", src: new URL("../demo/media/lowband-tidal-coupe.jpg", import.meta.url).href },
]);
const byId = new Map(media.map(item => [item.id, item]));
const ranges = [
  ["imageCount", "Number of images", 3, media.length, 1, "", media.length],
  ["printWidth", "Print width", 100, 320, 1, "px", 192],
  ["printHeight", "Print height", 120, 380, 1, "px", 244],
  ["cornerRadius", "Corners", 0, 60, 1, "px", 0],
  ["spacing", "Print spacing", 60, 145, 1, "%", 92],
  ["lineSag", "Line sag", 0, 230, 1, "px", 148],
  ["swing", "Swing angle", 0, 34, 1, "°", 21],
  ["settleTime", "Settling time", 0.5, 3, 0.1, "s", 1.7],
];

export const defaults = freeze({
  ...carouselInputDefaults,
  ...Object.fromEntries(ranges.map(([key, , , , , , value]) => [key, value])),
  lineColor: "#a88863",
  mediaIds: media.map(item => item.id),
  imageUrls: media.map(() => ""),
  imageAlt: media.map(item => item.alt),
  focalX: media.map(() => 50),
  focalY: media.map(() => 50),
  ariaLabel: "Hanging print gallery",
});

function number(value, min, max, step, fallback) {
  const parsed = typeof value === "number" || (typeof value === "string" && value.trim()) ? Number(value) : NaN;
  if (!Number.isFinite(parsed)) return fallback;
  return Number((Math.round(Math.max(min, Math.min(max, parsed)) / step) * step).toFixed(2));
}

// The canonical image value, the same in every image contract: a JPEG, PNG or
// WebP data URL, a project path kept as written, or an http(s) URL without
// credentials. Anything else normalizes to '', which shows the slot's default image.
export function safeImage(value) {
  if (typeof value !== 'string' || value.length > 2_000_000) return '';
  if (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return value;
  if (value.length > 2048 || /[\s<>\\\u0000-\u001f\u007f]/.test(value) || value.startsWith('//')) return '';
  if (/^(?:\.\.?\/|\/)/.test(value)) return value;
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && url.href.length <= 2048 ? url.href : '';
  } catch { return ''; }
}

export function normalize(input = {}) {
  const source = input && typeof input === "object" ? input : {};
  const result = { ...normalizeCarouselInput(input) };
  for (const [key, , min, max, step, , fallback] of ranges) {
    result[key] = number(source[key], min, max, step, fallback);
  }
  result.lineColor = typeof source.lineColor === "string" && /^#[0-9a-f]{6}$/i.test(source.lineColor)
    ? source.lineColor.toLowerCase() : defaults.lineColor;
  result.mediaIds = media.map((item, i) => byId.has(source.mediaIds?.[i]) ? source.mediaIds[i] : item.id);
  result.imageUrls = media.map((_, i) => safeImage(source.imageUrls?.[i]));
  result.imageAlt = result.mediaIds.map((id, i) => typeof source.imageAlt?.[i] === "string" ? source.imageAlt[i].slice(0, 300) : byId.get(id).alt);
  result.focalX = media.map((_, i) => number(source.focalX?.[i], 0, 100, 1, 50));
  result.focalY = media.map((_, i) => number(source.focalY?.[i], 0, 100, 1, 50));
  result.ariaLabel = typeof source.ariaLabel === "string" && source.ariaLabel.trim()
    ? source.ariaLabel.trim().slice(0, 240) : defaults.ariaLabel;
  return result;
}

export function selectedMedia(options) {
  return options.mediaIds.slice(0, options.imageCount).map((id, i) => ({
    src: options.imageUrls[i] || byId.get(id).src,
    alt: options.imageAlt[i],
    position: `${options.focalX[i]}% ${options.focalY[i]}%`,
  }));
}

const fields = Object.fromEntries(ranges.map(([key, label, min, max, step, unit]) => [
  key, { key, label, type: "range", min, max, step, unit, numberInput: true },
]));
const choices = media.map(({ id, label, alt, src }) => ({ value: id, label, alt, src }));
const slots = media.flatMap((_, i) => {
  const label = `Print ${i + 1}`;
  const visibleWhen = { key: "imageCount", operator: ">=", value: i + 1 };
  return [
    { key: `mediaIds.${i}`, label, type: "image", imageUrlKey: `imageUrls.${i}`, altKey: `imageAlt.${i}`,
      focalXKey: `focalX.${i}`, focalYKey: `focalY.${i}`, options: choices, visibleWhen },
    ...["X", "Y"].map(axis => ({ key: `focal${axis}.${i}`, label: `${label} crop ${axis}`, type: "range", min: 0, max: 100, step: 1, unit: "%", visibleWhen })),
  ];
});

export const configurationContract = freeze(withCarouselInput({
  schemaVersion: 1, templateId: "clothesline-gallery", title: "Clothesline Gallery",
  defaults, normalize, toRuntimeOptions: normalize, presets: [], actions: [],
  groups: [
    { id: "images", title: "Images", level: "simple", fields: [{ ...fields.imageCount, editorCategory: "images" }, ...slots] },
    { id: "layout", title: "Prints and line", level: "simple", fields: [fields.printWidth, fields.printHeight,
      fields.cornerRadius, fields.spacing, fields.lineSag, { key: "lineColor", label: "Cord colour", type: "color" }].map(field => field.type === "color" ? field : ({ ...field, editorCategory: "layout" })) },
    { id: "motion", title: "Motion", level: "simple", fields: [fields.swing, fields.settleTime] },
  ],
}));
