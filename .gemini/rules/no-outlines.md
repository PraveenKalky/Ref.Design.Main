# Global Design Rule: No Outlines or Borders (Strict)

**DO NOT add outlines, borders, or strokes to any buttons, circular buttons, boxes, cards, containers, modals, or other UI elements unless the user explicitly instructs you to.**

## Mandatory Rules Across Ref.Design:
1. **No default outlines or borders**: Never add `border`, `outline`, or `box-shadow` border simulations to UI elements.
2. **No unnecessary strokes on states**: Do not add outlines or borders on `:hover`, `:focus`, `:focus-visible`, `:active`, or selected/active states unless explicitly requested.
3. **No outlined components**: Do not introduce outlined buttons or containers when creating new components or editing existing ones.
4. **Fills & Hierarchy over strokes**: Rely on existing background fills, subtle surface contrast, spacing, typography, and visual hierarchy.
5. **Preserve Figma-style smooth corners**: Keep Figma-style squircle corners (`corner-shape: squircle; -webkit-corner-shape: squircle;`) intact without adding border boundaries.
6. **Preserve existing styling**: Do not modify existing styling unless specifically requested.
7. **Strict application**: Apply this rule to all future UI implementations, redesigns, bug fixes, and component creation across Ref.Design.
