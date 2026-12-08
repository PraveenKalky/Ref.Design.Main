# Permanent Rules

## Rule 1 — Colors
Only use colors from the existing `skills.md` / style guide file already in the project. Do not introduce any new colors, do not hardcode random hex values. If unsure, check the style guide first.

## Rule 2 — GitHub
Do NOT push anything to GitHub without explicit permission from the user. Not a single commit, not a single push. Always wait for the instruction "push to GitHub" or "push it."

## Rule 3 — No unauthorized changes
Do NOT touch, modify, or refactor any section, component, or file that is not directly related to the current task. If something is unclear or seems like it might affect other parts of the project, STOP and ask before proceeding.

## Rule 4 — Ask when unsure
If any instruction is unclear or ambiguous, ask immediately before writing any code. Do not guess and do not assume.

## Rule 5 — These rules are permanent
Read this file at the start of every task. These rules override any other default behavior. Never repeat the mistakes listed above.

## Rule 6 — DO NOT REMOVE EXISTING UI WITHOUT APPROVAL

Never remove, delete, hide, replace, simplify, or disable any existing:
- section
- component
- control
- interaction
- animation
- functionality
- data
- route

unless I explicitly ask for that removal.

When implementing a new request, modify only the exact area requested.

If a requested change appears to conflict with an existing component or requires removing something, STOP and ask for approval first.

Existing working UI must be preserved by default.

Never assume that replacing or restructuring a nearby area gives permission to remove existing content.

Before completing any change, compare the page before vs after and verify that unrelated UI/functionality is still present.

## Rule 7 — Git Branch Workflow & No Direct Push to Main
- **Never push directly to `main`**: All work must be conducted on dedicated feature or fix branches (`feature/*` or `fix/*`).
- **Local Verification First**: Run and verify all changes on local development (`npm run dev` / `npm run build`) before pushing.
- **Pull Requests**: Changes must be pushed on their respective feature branch and merged via Pull Request into `main`.
- **Preserve Work**: Stashes and backups must be checked before creating new branches to avoid losing uncommitted progress.

## Rule 8 — Modal Dialogs & Action Button Design Standards
For all modals and confirmation dialogs across Ref.Design:
1. **Backdrop & Opacity**: Reuse the standard backdrop with **75% opacity** (`background: rgba(0, 0, 0, 0.75)`).
2. **Zero Backdrop Blur**: **NEVER add background blur (`backdrop-filter: blur(...)`)** to modal overlays unless explicitly requested by the user.
3. **Action Button Alignment & Spacing**:
   - Action buttons with icons must use `display: inline-flex`, `align-items: center`, `justify-content: center`, and a **consistent 12px gap** between icon and text.
   - Text and icons must remain horizontally centered without stacking, wrapping, or collision.
4. **Figma-Style Smooth Corners**: Preserve Figma-style smooth corners (`corner-shape: squircle; -webkit-corner-shape: squircle; border-radius: 9999px;` on pills / `20px` on cards).
5. **Shared Component Tokens**: Always reuse shared design tokens and modal classes (`.section-modal-overlay`, `.section-modal-card`, `.section-modal-btn`) rather than introducing inconsistent isolated styles.

## Rule 9 — Strict Import & Component Verification
- **Zero Missing Imports**: Never use a JSX tag, icon, or component without explicitly importing or declaring it in that file.
- **Mandatory Pre-Flight Check**: Always run `npm run check` or `npm run build` before completing any change.
- **Automated Validation**: The build pipeline automatically runs `node scripts/verify-imports.cjs` across all JSX files to guarantee zero runtime `ReferenceError` crashes.

## Rule 10 — Zero Drop Shadows (Strict)
- **Zero Shadows Globally**: Remove and never reintroduce `box-shadow`, `text-shadow`, `filter: drop-shadow()`, Tailwind shadow utilities (`shadow-*`), or equivalent shadow effects across buttons, circular buttons, cards, modals, dropdowns, menus, tooltips, popovers, tabs, navigation, or hover/focus states.
- **Do NOT Replace with Borders/Outlines**: Strictly do not replace removed shadows with borders, outlines, or strokes (conforming to the No Outlines/Borders rule).
- **Preserve Fills, Spacing & Squircles**: Rely on existing background fills, subtle surface contrast, typography, and Figma-style smooth corners (`corner-shape: squircle`). Preserve all functionality, animations, dimensions, and image/media pixels.



