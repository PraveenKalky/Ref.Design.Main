# Install Clothesline Gallery for React

Keep this extracted asset folder intact so relative runtime, media, and dependency paths continue to resolve.
The surrounding Example website HTML, CSS and JavaScript are not included.

Read `README.md` and `CUSTOMIZATION.md` for the asset's supported options, required host markup or content props, sizing, fallbacks, and lifecycle.

## Your images

Downloads include no images from the storefront preview, whether defaults, uploads or library choices. Essential model and support resources remain included.

Every image slot has its own placeholder file in `images/`, labelled with the slot's name and recommended size. A customized download contains `clothesline-gallery.options.js` beside `delivery-manifest.json`, and `YOUR-SETTINGS.md`. Import the options file's default export as the runtime or adapter options: it points each slot at its placeholder, so the item works as installed.

Replace an image in either of two ways:

- Save your image over the slot's placeholder file, keeping its file name and format.
- Or change the slot's path in `clothesline-gallery.options.js` to your own image.

An image path is one of:

- a project path that starts with `./`, `../` or `/`, kept as written. `/images/hero.jpg` is served from your site's public folder; `./` and `../` resolve against the page that shows the item;
- an `http:` or `https:` URL without a user name or password;
- a JPEG, PNG or WebP data URL of at most 2,000,000 characters.

Paths and URLs are limited to 2,048 characters and cannot contain spaces (write `%20`), `<`, `>`, `\` or control characters. Protocol-relative (`//`) and other kinds of URL are refused: the slot then shows its built-in placeholder and the browser console shows a warning.

Images on another domain work without CORS headers.

For slots with an alt-text setting, describe the new image there, in `saved.values` of the options file.

| Slot | Placeholder file | Recommended size | Image key | Alt-text key | From another domain |
| --- | --- | --- | --- | --- | --- |
| Print 1 | `images/print-1.jpg` | 1024 × 1536 px (2:3) | `imageUrls.0` | `imageAlt.0` | Works |
| Print 2 | `images/print-2.jpg` | 1024 × 1536 px (2:3) | `imageUrls.1` | `imageAlt.1` | Works |
| Print 3 | `images/print-3.jpg` | 1024 × 1536 px (2:3) | `imageUrls.2` | `imageAlt.2` | Works |
| Print 4 | `images/print-4.jpg` | 1024 × 1536 px (2:3) | `imageUrls.3` | `imageAlt.3` | Works |
| Print 5 | `images/print-5.jpg` | 1024 × 1536 px (2:3) | `imageUrls.4` | `imageAlt.4` | Works |
| Print 6 | `images/print-6.jpg` | 1024 × 1536 px (2:3) | `imageUrls.5` | `imageAlt.5` | Works |
| Print 7 | `images/print-7.jpg` | 1024 × 1536 px (2:3) | `imageUrls.6` | `imageAlt.6` | Works |

Without the options file, the configuration defaults show the generic placeholders `demo/media/lowband-dialside-dj.jpg`, `demo/media/lowband-night-selector.jpg`, `demo/media/lowband-pink-shallows.jpg`, `demo/media/lowband-storm-tower.jpg`, `demo/media/lowband-tidal-coupe.jpg`, `demo/media/lowband-vacancy-hour.jpg`, `demo/media/lowband-wake-channel.jpg`. See `src/configuration.js` and `CUSTOMIZATION.md` for the image fields.

## React setup

The consuming application must already provide the host dependencies `react` and `react-dom`; they are not included here.
Import `src/styles.css` once from the application's root entry and import the lifecycle adapter from `adapters/react/ClotheslineGallery.js`:

```jsx
import { ClotheslineGallery } from "./adapters/react/ClotheslineGallery.js";
import options from "./clothesline-gallery.options.js";
import "./src/styles.css";

export function Example() { return <ClotheslineGallery options={options} />; }
```

Pass a new immutable `options` object when values change. React owns mount and teardown through this adapter.

## Package boundary

Read `WEBSITE-USE.md` for permission to use, modify and reuse this item and its bundled media in personal, commercial and client websites.
Bundled third-party software remains under its own license; retain the applicable notices and license files. See `THIRD_PARTY_NOTICES.md`. Declared local runtime dependencies and media remain in their original relative paths.

