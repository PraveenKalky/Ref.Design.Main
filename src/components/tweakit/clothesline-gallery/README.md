# Clothesline Gallery

Scroll to pull a row of prints along a sagging cord. Each print hangs from its top edge and swings through its resting angle as the line slows. Reverse the scroll to pull the prints the other way.

Load the stylesheet, give the host a height, and mount the gallery on it.

```html
<link rel="stylesheet" href="./src/styles.css">
<div id="prints" style="height: min(70vh, 640px)"></div>
<script type="module">
  import { mountClotheslineGallery } from "./src/clothesline-gallery.js";
  const gallery = mountClotheslineGallery(document.querySelector("#prints"));
  await gallery.ready;
</script>
```

Replace the supplied image placeholders and set their descriptions. Drag any print left or right with a mouse, pen or finger to pull the line. Vertical scrolling and horizontal trackpad input also browse the prints. Focus the gallery to step with the arrow keys or jump with Home and End. Reduced motion lets you browse with the prints steady.

Call `next()` or `previous()` to step programmatically. Pass partial settings to `await gallery.update(options)`. A failed replacement rejects the update and keeps the last usable images. `getState()` reports the active print, fractional position and swing angles. `destroy()` removes listeners and restores the host contents.

For React or Next.js, import the client component from `adapters/react/ClotheslineGallery.js`, load the same stylesheet and pass settings via `options`. The component accepts `style`, `onReady`, `onError` and a ref exposing the navigation methods.
