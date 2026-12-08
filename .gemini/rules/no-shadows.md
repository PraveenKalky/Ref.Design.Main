# Global Design Rule: Zero Drop Shadows (Strict)

**DO NOT add drop shadows, box shadows, or equivalent elevation effects to any buttons, circular buttons, cards, containers, modals, dropdowns, tooltips, popovers, navigation bars, or other UI elements unless explicitly instructed by the user.**

## Mandatory Rules Across Ref.Design:
1. **Zero Drop Shadows**: Never add `box-shadow`, `text-shadow`, `filter: drop-shadow()`, Tailwind shadow utilities (`shadow-sm`, `shadow-md`, `shadow-lg`, etc.), or equivalent CSS shadow effects to any UI element.
2. **All States Included**: Zero shadows across default, `:hover`, `:active`, `:focus`, `:focus-visible`, and selected states.
3. **Do NOT Replace with Borders/Outlines**: Strictly do not replace removed shadows with borders, outlines, or strokes (conforming to the No Outlines/Borders rule).
4. **No Artificial Visual Effects**: Do not add extra glows, gradients, or replacement visual effects. Rely strictly on existing background fills, subtle surface contrast, spacing, typography, and visual hierarchy.
5. **Preserve Dimensions & Squircles**: Preserve all existing colors, dimensions, spacing, animations, and Figma-style smooth corners (`corner-shape: squircle; -webkit-corner-shape: squircle;`).
6. **Media Preservation**: Do not remove shadows that are part of uploaded image/video media pixels (or the 9999px crop mask overlay in the thumbnail cropper).
7. **Both Themes**: Ensure completely flat, shadow-free presentation across both light (`:root`) and dark (`[data-theme="dark"]`) modes.
8. **Permanent Application**: Apply this as a permanent global design rule for all future UI implementations, components, modals, and fixes across Ref.Design.
