import React from 'react';
import './Changelog.css';

const changelogData = [
  {
    version: '1.20.0',
    date: 'Friday, January 1, 2027',
    description: 'Redesigned UI/UX Tastes category filter pills with colorful duotone icons, localized icon glow, two-finger horizontal trackpad scrolling, and an AgentUX platform tab.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added 36 UI/UX Tastes category/tag pills with custom 14x14 duotone SVG icons and localized icon glow.',
          'Added an AgentUX platform tab next to Web in UITasteFilterBar and imported AgentUX prototypes, links, and references.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Updated UI/UX Tastes tag pills to 32px capsule geometry (border-radius: 9999px) with light/dark theme states and mouse-wheel + two-finger horizontal scrolling.'
        ]
      }
    ]
  },
  {
    version: '1.19.0',
    date: 'Wednesday, December 16, 2026',
    description: 'Redesigned the UI/UX Tastes Share modal with GSAP Morphing Pill & Staggered Icon Cascade animations, SVG stroke-draw copy feedback, built-in Edit Inspiration modal, and curated Instagram collection imports.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added a borderless Share modal in UITasteDetailModal with original social icons (X, LinkedIn, Telegram, WhatsApp, Pinterest), GSAP Morphing Pill Expand + Staggered Icon Cascade open/close animations, and Green Check + SVG Draw + Sonar Pulse Ring copy feedback.',
          'Added a built-in Edit Inspiration modal in UITasteDetailModal to update category and description directly in Supabase.',
          'Curated and imported 72 UI/UX, design, GitHub, 3D, Three.js, coding, and animation posts from Instagram Saved collections into UI/UX Tastes.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Fixed Delete confirmation modal and Saved/Copy Link toast notifications being occluded behind UITasteDetailModal by portaling them above the modal backdrop (z-index: 999999).',
          'Fixed Edit button in UITasteDetailModal closing the modal without opening an editor when onEdit was not provided.'
        ]
      }
    ]
  },
  {
    version: '1.18.0',
    date: 'Tuesday, December 15, 2026',
    description: 'Polished the UI/UX Tastes filter bar with custom platform icons, GSAP Elastic Liquid Pill tabs, typewriter search & comment inputs, and a threaded comment system in the post preview.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added a borderless squircle Add comment thread card in UITasteDetailModal with gradient avatars, vertical thread connectors, timestamps, per-comment delete, and localStorage persistence.',
          'Added Copy Link and Share circular icon buttons to the post preview header and relocated the platform badge into the tag row above the title.',
          'Added a Typewriter Cycling Placeholder with a blinking cursor indicator to both the UI/UX Tastes search bar and the comment input.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Updated UI/UX Tastes platform tabs with custom brand icons (All, Instagram, Dribbble, LinkedIn, X, Behance, Pinterest, Web), uniform 3px track spacing, and the combined Elastic Liquid Pill + Silk Inertia Glide GSAP animation.',
          'Added a subtle periodic GSAP wiggle animation to the search icon alongside the typewriter placeholder and increased vertical spacing between filter rows to 20px.',
          'Converted the post preview bottom action bar into a single-row split layout with Open Original Post on the left and circular icon-only Save, Edit, and Delete buttons on the right.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Fixed dark-theme hover text color on UI/UX Tastes platform tabs so labels stay white instead of turning black.',
          'Fixed comment box flex-shrink clipping on posts with long descriptions so the comment card and input remain consistent across all posts.'
        ]
      }
    ]
  },
  {
    version: '1.17.0',
    date: 'Monday, December 14, 2026',
    description: 'Expanded the UI/UX Tastes library with 17 curated design, motion, and AI tool inspirations, and finalized reusable HeroCarousel integration support.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Imported 17 curated UI/UX, motion design, 3D craft, and AI workflow inspirations into UI/UX Tastes across Landing Pages, Components, SaaS, Cards, and Mobile App categories.',
          'Resolved and categorized unlabelled Instagram video and reel entries with full creator attribution and archived media assets via the telegram-bot Edge Function.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Finalized the reusable HeroCarousel shadcn/TypeScript template (src/components/ui/hero-carousel.tsx & src/components/ui/demo.tsx) with proportional ResizeObserver sizing, offscreen canvas luminance contrast, and GPU-composited cursor parallax.'
        ]
      }
    ]
  },
  {
    version: '1.16.0',
    date: 'Thursday, December 10, 2026',
    description: 'Redesigned the Home Hero with an interactive Clothesline Gallery, launched the Apps showcase with a custom WebGL hero, and rebuilt the 404 page in 3D.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Redesigned the Home Hero with an interactive GSAP-powered Clothesline Gallery that dynamically pulls section previews from the library with breeze sway and hover tilt.',
          'Launched a dedicated Apps page (/apps) featuring a custom Three.js WebGL shader hero, grid/strip toggle, palette themes, and optional sound effects.',
          'Rebuilt the 404 Not Found page with an interactive 3D Three.js bridge scene supporting Parallax, Elevated, Close-up, and Orbit camera modes.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Updated the top Navigation Bar to route the Apps tab directly to the new /apps experience.',
          'Upgraded the Websites Hero v2 StackPile, CircularToken, and TextPill components for smoother visual layering and responsiveness.'
        ]
      }
    ]
  },
  {
    version: '1.15.0',
    date: 'Wednesday, December 9, 2026',
    description: 'Added duotone category icons, upgraded the UI/UX Tastes Hero carousel, rebuilt the global Footer, and applied flat UI polish across the app.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added custom duotone category icons to the expanded Home and Sections category filter bar.',
          'Upgraded the UI/UX Tastes Hero with an interactive 3D perspective carousel.',
          'Rebuilt the global Footer with structured Explore, Categories, and Resources columns plus an interactive pixel canvas effect.',
          'Added Tailwind CSS and TypeScript configuration to support modern UI component development.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Applied a clean flat-design pass across modals, cards, filters, search overlays, and detail pages by removing unnecessary drop shadows and borders.',
          'Refined the Section Detail Page, Section Preview Modal, and Section Upload Drawer spacing and styling.',
          'Polished the UI/UX Tastes Detail Modal and card hover interactions.'
        ]
      }
    ]
  },
  {
    version: '1.14.0',
    date: 'Thursday, October 29, 2026',
    description: 'Overhauled the Section Detail view with responsive preview tools, introduced the Section Preview Modal, redesigned UI Tastes details, and added custom PolySans preloader typography.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Overhauled the Section Detail Page with full interactive preview tools, device switcher (Desktop, Tablet, Mobile), canvas annotations with pins, zoom controls, and a comments sidebar.',
          'Built the Section Preview Modal component for instantaneous, keyboard-navigable section previews directly from the card grid.',
          'Integrated a global Error Boundary across primary application routes to gracefully handle runtime errors without interrupting navigation.',
          'Added PolySans typography and smooth counter animation to the opening site preloader with full light and dark mode adaptation.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Redesigned the UI/UX Tastes Detail Modal into an immersive fullscreen experience featuring author avatars, handles, engagement stats (likes & comments), and official platform badges.',
          'Added a smart, auto-flipping tag picker in the Section Upload Drawer that automatically repositions upwards when close to the bottom viewport edge.',
          'Added an automated import verification step into the build pipeline to catch missing module references prior to deployment.',
          'Updated project design rules to strictly enforce stroke-free, borderless container styling across all modern component interfaces.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Fixed Preloader unmount timing issues by stabilizing completion callbacks across re-renders.',
          'Resolved Section Detail layout overflow and responsive scaling across mobile and desktop viewports.'
        ]
      }
    ]
  },
  {
    version: '1.13.0',
    date: 'Thursday, October 15, 2026',
    description: 'Standardized global modal dialogs across all features, introduced multi-select bulk operations for UI/UX Tastes, and integrated official social platform icons.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added Multi-Select Mode and a floating bottom action dock to UI/UX Tastes for batch selection and bulk deletion with preview thumbnails.',
          'Built a standardized global Modal architecture featuring fluid animations, accessible focus trapping, and body scroll lock.',
          'Introduced dedicated database migrations adding creator avatars and secure update/delete permissions for UI/UX Tastes.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Standardized confirmation dialogs across all card grids, upload drawers, and detail pages to use the new unified modal component.',
          'Centralized social platform detection and integrated official brand icons for Dribbble, LinkedIn, Instagram, X, Behance, and Pinterest.',
          'Enhanced the Telegram Bot scraper to automatically capture creator avatars and high-resolution profile details.',
          'Updated project agent rules with strict UI preservation protocols governing modal components and design consistency.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Resolved platform filter mismatches by normalizing domain detection directly from source URLs.',
          'Fixed storage cleanup during bulk deletions to ensure unreferenced media is cleanly removed while shared files remain protected.'
        ]
      }
    ]
  },
  {
    version: '1.12.0',
    date: 'Wednesday, October 14, 2026',
    description: 'Introduced the UI/UX Tastes Detail Modal, direct clipboard image pasting, viewport-optimized video playback, and Telegram bot scraping upgrades.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Built the UI/UX Tastes Detail Modal featuring full-resolution previews, platform links, engagement stats, and tag management.',
          'Added direct clipboard pasting (Cmd+V / Ctrl+V and button) to the Section Upload Drawer to instantly upload screenshots without saving to disk.',
          'Added in-place Edit, Rename, and Delete actions with confirmation modals for UI/UX Tastes cards.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Upgraded video cards with viewport-aware autoplay using IntersectionObserver to pause off-screen media and save bandwidth.',
          'Overhauled UI/UX Tastes card metadata with clean single-line titles, platform badges, creator avatars, and relative save dates.',
          'Implemented server-side pagination with in-memory caching on the Sections page for instant zero-latency back navigation.',
          'Memoized Sections Hero carousel cards to prevent unnecessary re-renders during the 60 FPS animation loop.',
          'Upgraded the Telegram Bot scraper with residential proxy fallbacks and multi-format media uploads for Instagram, X, and Dribbble.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Resolved ephemeral CDN link expirations by automatically saving social media images to permanent Supabase storage.',
          'Fixed external image loading failures by adding an automated CORS-safe proxy fallback in media utilities.'
        ]
      }
    ]
  },
  {
    version: '1.11.0',
    date: 'Tuesday, October 13, 2026',
    description: 'Introduced multi-screen section collections, persistent upload drafts, interactive filmstrip previews, universal video support, and card grid refinements.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added Multi-Screen Section Collections to group multiple screens into a single collection card with cover screen selection and reordering.',
          'Built an interactive filmstrip preview bar on the Section Detail page with thumbnail navigation and keyboard arrow shortcuts.',
          'Added client-side draft auto-save via IndexedDB to preserve uploaded media, form fields, and collections across drawer closes and page refreshes.',
          'Added universal video support with automatic inline looping across all card grids, UI/UX Tastes, and the Website Preview Panel.',
          'Added searchable category and tag dropdowns with real-time filtering and custom tag creation in the Section Upload Drawer.',
          'Integrated an Edit action directly into the Section Card options menu to update section details in place.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Added a screen count badge to Section cards to easily identify multi-screen collections at a glance.',
          'Redesigned Section Card headers with single-line titles and automatic source website/brand attribution.',
          'Upgraded Section Card hover actions into an interconnected quick-action bar with Save, Copy, Download, and Open links.',
          'Built lightweight, centered micro-dialogs for renaming and deleting sections with Esc and Enter keyboard shortcuts.',
          'Refined Sections Hero carousel momentum physics for smoother scroll acceleration and natural deceleration.',
          'Optimized upload compression to preserve animations and full frame rates for animated GIFs, AVIFs, and video recordings.',
          'Enabled lazy loading across all card grids for faster page rendering.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Added a discard draft confirmation modal to prevent accidental loss of unfinished uploads when closing the drawer.',
          'Fixed carousel scrolling glitch when scrolling at the very top of the page.',
          'Fixed background hover interference and scrolling issues by portaling modal dialogs directly to the document body.',
          'Resolved video preview audio edge cases by strictly enforcing inline muted playback.'
        ]
      }
    ]
  },
  {
    version: '1.10.0',
    date: 'Saturday, October 10, 2026',
    description: 'Introduced the Section Upload Drawer with video support, full editing workflows, and advanced Category Filters.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Built the Section Upload Drawer UI for adding screenshots and videos (MP4, WEBM) directly from the Sections Page.',
          'Extended the Section Upload Drawer to support full editing capabilities for existing sections, including metadata and category updates.',
          'Added AI-powered category classification and Save Draft / Publish workflows to the new Upload Drawer.',
          'Implemented an expanded Category Filter component for precise content discovery across UI Tastes and Sections.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Streamlined the section update workflow by merging upload and edit UI paths directly into the Section Grid.',
          'Added success toaster notifications for successful section edits and draft saves.',
          'Updated Agent Rules and documentation to strictly guide AI-assisted coding behavior and UI integrity.',
          'Refined Sections Grid layout and styling to fully accommodate standalone sections.',
          'Added new visual assets for the Sections Hero background.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Fixed drawer close behavior and removed disruptive discard prompts when closing without changes.',
          'Fixed minor layout and spacing issues in the UI Tastes Filter Bar.'
        ]
      }
    ]
  },
  {
    version: '1.9.0',
    date: 'Friday, October 9, 2026',
    description: 'Introduced Standalone UI Sections, Dual-Media uploads, and AI auto-renaming.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added a new taxonomy algorithm to automatically classify section categories (Hero, Footer, Navigation, etc.) directly from uploaded filenames.',
          'Implemented a Standalone UI Sections directory and routing, separating them from full website pages.',
          'Added dual-media support (Mobile + Desktop URLs) for responsive layout previews via new database migrations.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Refined the Admin media uploader with an explicit toggle for Gemini AI auto-renaming of screenshots.',
          'Updated the global Navigation Tabs and Mega Menu to incorporate the new Sections architecture.',
          'Made further UI/UX enhancements to the UI Tastes Filter Bar and Hero layout.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Cleaned up lingering CSS specificity issues in the Admin Page Builder and media uploader components.'
        ]
      }
    ]
  },
  {
    version: '1.8.0',
    date: 'Thursday, October 8, 2026',
    description: 'Finalized Website Directory, UI Tastes, and Admin Enhancements with powerful new filtering and feedback tools.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Built a comprehensive Discovery Filter Bar for UI/UX Tastes with multi-tier client-side filtering (platform, category, media type, tags, and search).',
          'Introduced a Global Toaster Notification container to the Sections Grid for immediate user feedback.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Refined UI/UX Tastes Hero layout and Upload Modal styling.',
          'Extracted section action utilities into a dedicated helper module for better state management.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Fixed page media upload edge cases and layout spacing in the Website Details page.',
          'Resolved grid item hover states and CSS specificity issues across the card grid.'
        ]
      }
    ]
  },
  {
    version: '1.7.0',
    date: 'Tuesday, October 6, 2026',
    description: 'Major UI/UX improvements to the Admin upload flow, Website Details, and UI Tastes submission pipelines.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added a Thumbnail Crop Modal for precise image cropping and alignment during upload.',
          'Introduced a Company Combobox for smarter website/company grouping and selection.',
          'Built new Hero and Upload Modal components to streamline the UI/UX Tastes submission flow.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Overhauled the Website Details layout with improved preview panels and sidebar/drawer navigation.',
          'Refined the Admin Create New Website Submission process with enhanced file upload flows.',
          'Enhanced logo and company asset handling with a new automated asset pipeline utility.',
          'Upgraded the Capture Extension Helper and toaster notifications for a smoother feedback loop.',
          'Polished full landing-page screenshots and primary thumbnail preview functionality.'
        ]
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Resolved layout glitches in the upload preview item and detail panel components.',
          'Fixed file upload issues to ensure more reliable preview generation.'
        ]
      }
    ]
  },
  {
    version: '1.6.0',
    date: 'Tuesday, September 29, 2026',
    description: 'Consolidated major feature branches and significantly improved the Admin upload workflow and Website Details view.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Deployed duplicate file detection in Admin media uploaders using SHA-256 hashing to prevent duplicate uploads to Supabase.',
          'Implemented the advanced WebsitePreviewPanel component for the Website Details page.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Consolidated and merged multiple feature branches including the Skills System, Website Submissions Admin, and Websites Directory Hero.',
          'Improved layout styles, missing preloader animations, and safe Supabase client initialization.'
        ]
      }
    ]
  },
  {
    version: '1.5.2',
    date: 'Saturday, September 12, 2026',
    description: 'Updated project rules and added new preview assets.',
    groups: [
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Updated project RULES.md to introduce strict UI preservation protocols to prevent accidental feature regressions.',
          'Added dummy preview image assets for mock data rendering.'
        ]
      }
    ]
  },
  {
    version: '1.5.1',
    date: 'Thursday, September 10, 2026',
    description: 'Refactored the Skills section into a modular, feature-based architecture.',
    groups: [
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Refactored the new Skills feature into a highly scalable, modular directory structure (src/skills).',
          'Separated components, hooks, styles, and utilities for better maintainability and code organization.'
        ]
      }
    ]
  },
  {
    version: '1.5.0',
    date: 'Wednesday, September 9, 2026',
    description: 'Launched a dedicated Skills page to track and showcase technical capabilities.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added a comprehensive new Skills page to display technical expertise and capabilities.',
          'Implemented the underlying data structure and bespoke styling for the new Skills section.'
        ]
      }
    ]
  },
  {
    version: '1.4.1',
    date: 'Tuesday, September 8, 2026',
    description: 'Polished Search Overlay interactions and UI animations.',
    groups: [
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Added an interactive staggered letter hover animation to the Search Overlay grid items.'
        ]
      }
    ]
  },
  {
    version: '1.4.0',
    date: 'Monday, September 7, 2026',
    description: 'Introduced Admin dashboard, advanced authentication, and an animated Mega Menu navigation.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Integrated an Admin dashboard for platform management.',
          'Added robust Authentication components and linked them to the Supabase backend.',
          'Implemented comprehensive database schema migrations for website sections and pages.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Redesigned the Navbar to feature a highly interactive animated Mega Menu with shuffle animations.',
          'Added a flexible Sections Grid component to dynamically display content categories.'
        ]
      }
    ]
  },
  {
    version: '1.3.0',
    date: 'Saturday, August 15, 2026',
    description: 'Massive backend integration, new Websites submission pipeline, and global UI enhancements.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Built Supabase backend integration featuring a Telegram bot, browser capture extension, and SQL seeding migrations.',
          'Added dedicated Website Detail page and a robust Submissions Grid component.',
          'Introduced a global System Banner component for site-wide announcements.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Enhanced UI/UX Tastes page layout and expanded hero section configurations with new assets.',
          'Upgraded Search Overlay and Results page with refined mock data and layout adjustments.',
          'Updated Category Filters and Filter Bar logic to support dynamic categories.'
        ]
      }
    ]
  },
  {
    version: '1.2.0',
    date: 'Thursday, August 6, 2026',
    description: 'Transitioned to robust client-side routing and introduced new submission page features.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: ['Added new features for the Websites submission page.']
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Transitioned from BrowserRouter to HashRouter for improved routing stability on static Vercel hosts.',
          'Configured comprehensive vercel.json rewrite rules to ensure seamless SPA navigation and asset delivery.'
        ]
      }
    ]
  },
  {
    version: '1.1.2',
    date: 'Thursday, July 30, 2026',
    description: 'Removed sandbox environments and prepared for production release.',
    groups: [
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: [
          'Removed all prototype, sandbox, and demo files to prepare for production.',
          'Restored the missing History icon in the Navbar.'
        ]
      }
    ]
  },
  {
    version: '1.1.1',
    date: 'Wednesday, July 29, 2026',
    description: 'Polished Changelog typography and layout spacing.',
    groups: [
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Polished Changelog typography with normalized letter spacing.',
          'Reduced vertical header spacing for better viewport balance.'
        ]
      }
    ]
  },
  {
    version: '1.1.0',
    date: 'Tuesday, July 28, 2026',
    description: 'Introduced the official Change-Log to track project history and refined the layout.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: ['Added the official Change-Log page to track project history.']
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: [
          'Refined typography using PolySans across the Change-Log.',
          'Adjusted vertical spacing and layout constraints for better readability.'
        ]
      }
    ]
  },
  {
    version: '1.0.0',
    date: 'Monday, July 27, 2026',
    description: 'Integrated the Websites gallery and implemented automated scraping for UI/UX Tastes.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Integrated Websites Hero Section.',
          'Implemented real thumbnail scraping and automated migration for UI/UX Tastes.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: ['Refined font details layout and spacing.']
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: ['Fixed Tailwind dark mode variants in Websites hero wrapper.']
      }
    ]
  },
  {
    version: '0.9.0',
    date: 'Friday, July 24, 2026',
    description: 'Launched dedicated Font Details pages with interactive showcases and glyph previews.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Added dedicated Font Details page with premium hero section and routing.',
          'Integrated Specimen and Showcase sections with interactive hover-reveal sliders.',
          'Added dynamic specifications section and interactive font styles preview with hover states.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: ['Redesigned Glyphs UI layout, adding dynamic sizing and dotted guides.']
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: ['Resolved font card preview overflow and alignment issues.']
      }
    ]
  },
  {
    version: '0.8.0',
    date: 'Wednesday, July 22, 2026',
    description: 'Major search engine enhancements and full-screen result overlays.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Built dedicated Search Results page with filter tabs and semantic search.',
          'Added live suggestion dropdown with font/flow/ui matches and keyboard navigation.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: ['Transitioned search overlay to full-screen flat results for better visibility.']
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: ['Resolved search layout flickering and implemented smooth open/close animations.']
      }
    ]
  },
  {
    version: '0.7.0',
    date: 'Monday, July 20, 2026',
    description: 'Introduced the Font Gallery and pagination systems.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Implemented Font gallery with 64 font cards and global preview bar.',
          'Added pagination to Home and Fonts pages with smart dots logic.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: ['Redesigned Fonts page layout to use list-style preview and sidebar filters.']
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: ['Refined grid view card layout, alignment, and hover button proportions.']
      }
    ]
  },
  {
    version: '0.6.0',
    date: 'Thursday, July 16, 2026',
    description: 'Initial platform foundation and core UI component implementation.',
    groups: [
      {
        type: 'New',
        title: 'Features',
        badgeClass: 'new',
        items: [
          'Implemented full landing page foundation with Hero, Navbar, Filter Bar, and Card Grid.',
          'Added Login and Register modals with toast notifications and View Transitions animations.'
        ]
      },
      {
        type: 'Improvement',
        title: 'Enhancements',
        badgeClass: 'improvement',
        items: ['Redesigned navbar tabs to pill shape and added premium hover badges.']
      },
      {
        type: 'Fix',
        title: 'Bug Fixes',
        badgeClass: 'fix',
        items: ['Addressed dark mode active text colors and navigation pill backgrounds.']
      }
    ]
  }
];

const Changelog = () => {
  return (
    <div className="changelog-page">
      <div className="changelog-container">
        <div className="changelog-header">
          <h1>Release Notes</h1>
          <p className="changelog-subtitle">Detailed history of updates, improvements, and new features added to the design system over time.</p>
        </div>

        <div className="changelog-list">
          {changelogData.map((entry, index) => (
            <div className="changelog-entry" key={index}>
              <div className="entry-left">
                <div className="version-title">{entry.version}</div>
                <div className="date">{entry.date}</div>
              </div>
              
              <div className="entry-right">
                <div className="entry-description">{entry.description}</div>
                
                {entry.groups.map((group, gIndex) => (
                  <div className="change-group" key={gIndex}>
                    <div className="group-title">
                      {group.title}
                      <span className={`badge ${group.badgeClass}`}>{group.type}</span> 
                    </div>
                    <ul className="change-list">
                      {group.items.map((item, iIndex) => (
                        <li key={iIndex}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Changelog;
