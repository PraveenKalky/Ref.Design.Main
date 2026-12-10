// Customized Clothesline Gallery. Use with package 0.1.0-prototype.1.
import { configurationContract as contract } from "./src/configuration.js";

// Image slots. Preview images are not included: each slot shows its own
// placeholder from ./images/ until you replace it. Save your image over the
// placeholder, keeping its file name and format, or change the path below to
// your own image: a project path such as "/images/hero.jpg" served from your
// site's public folder, or an http(s) URL. INSTALL.md lists the accepted values.
// For slots with an alt-text setting, describe the image there in saved.values.
const images = {
  // Print 1: 1024 × 1536 px (2:3). Alt text: imageAlt.0
  "imageUrls.0": new URL("./images/print-1.jpg", import.meta.url).href,
  // Print 2: 1024 × 1536 px (2:3). Alt text: imageAlt.1
  "imageUrls.1": new URL("./images/print-2.jpg", import.meta.url).href,
  // Print 3: 1024 × 1536 px (2:3). Alt text: imageAlt.2
  "imageUrls.2": new URL("./images/print-3.jpg", import.meta.url).href,
  // Print 4: 1024 × 1536 px (2:3). Alt text: imageAlt.3
  "imageUrls.3": new URL("./images/print-4.jpg", import.meta.url).href,
  // Print 5: 1024 × 1536 px (2:3). Alt text: imageAlt.4
  "imageUrls.4": new URL("./images/print-5.jpg", import.meta.url).href,
  // Print 6: 1024 × 1536 px (2:3). Alt text: imageAlt.5
  "imageUrls.5": new URL("./images/print-6.jpg", import.meta.url).href,
  // Print 7: 1024 × 1536 px (2:3). Alt text: imageAlt.6
  "imageUrls.6": new URL("./images/print-7.jpg", import.meta.url).href,
};

const saved = {
  "mediaProvenance": [],
  "assetId": "clothesline-gallery",
  "assetVersion": "0.1.0-prototype.1",
  "configurationSchemaVersion": 1,
  "values": {
    "wheel": true,
    "keyboard": true,
    "mouseDrag": true,
    "imageCount": 7,
    "printWidth": 192,
    "printHeight": 244,
    "cornerRadius": 0,
    "spacing": 92,
    "lineSag": 148,
    "swing": 21,
    "settleTime": 1.7,
    "lineColor": "#a88863",
    "mediaIds": [
      "lowband-dialside-dj",
      "lowband-wake-channel",
      "lowband-vacancy-hour",
      "lowband-storm-tower",
      "lowband-pink-shallows",
      "lowband-night-selector",
      "lowband-tidal-coupe"
    ],
    "imageUrls": [
      "",
      "",
      "",
      "",
      "",
      "",
      ""
    ],
    "imageAlt": [
      "Print 1",
      "Print 2",
      "Print 3",
      "Print 4",
      "Print 5",
      "Print 6",
      "Print 7"
    ],
    "focalX": [
      50,
      50,
      50,
      50,
      50,
      50,
      50
    ],
    "focalY": [
      50,
      50,
      50,
      50,
      50,
      50,
      50
    ],
    "ariaLabel": "Hanging print gallery"
  }
};
if (saved.assetId !== contract.templateId || saved.configurationSchemaVersion !== contract.schemaVersion) throw new Error("Settings do not match this asset configuration contract.");
const values = contract.normalize(saved.values);
if (JSON.stringify(values) !== JSON.stringify(saved.values)) throw new Error("Settings are invalid for this package. Export them again.");
for (const [key, path] of Object.entries(images)) {
  const parts = key.split(".");
  parts.slice(0, -1).reduce((owner, part) => owner[part], values)[parts.at(-1)] = path;
}
const configured = contract.normalize(values);
// A path this package does not accept leaves the slot on its built-in placeholder.
if (typeof document !== "undefined") for (const key of Object.keys(images)) {
  if (!key.split(".").reduce((value, part) => value?.[part], configured)) console.warn(`${key}: this image path is not supported, so the slot shows its built-in placeholder. Use a path such as "/images/hero.jpg" or an http(s) URL.`);
}
export default contract.toRuntimeOptions(configured);
