import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ChevronDown, CheckSquare, SlidersHorizontal } from 'lucide-react';
import { 
  CaretDown, 
  MagnifyingGlass, 
  X as XPhosphor,
  PlayCircle,
  Image as ImageIcon,
  Check,
  Globe,
  LinkedinLogo
} from '@phosphor-icons/react';
import './UITasteFilterBar.css';
import { uiSounds } from '@/lib/sounds/ui';
import iconAllPng from '../../assets/platform-icons/all.png';
import iconInstagramPng from '../../assets/platform-icons/instagram.png';
import iconDribbblePng from '../../assets/platform-icons/dribbble.png';
import iconLinkedinPng from '../../assets/platform-icons/linkedin.png';
import iconXPng from '../../assets/platform-icons/x.png';
import iconBehancePng from '../../assets/platform-icons/behance.png';
import iconPinterestPng from '../../assets/platform-icons/pinterest.png';
import iconWebPng from '../../assets/platform-icons/web.png';

// Platform icons
const IconAll = () => (
  <img src={iconAllPng} alt="" width={14} height={14} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconInstagram = () => (
  <img src={iconInstagramPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconX = () => (
  <img src={iconXPng} alt="" width={14} height={14} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconDribbble = () => (
  <img src={iconDribbblePng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconBehance = () => (
  <img src={iconBehancePng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconPinterest = () => (
  <img src={iconPinterestPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconLinkedIn = () => (
  <img src={iconLinkedinPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconWeb = () => (
  <img src={iconWebPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconAgentUX = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 17l10 5 10-5" />
    <path d="M2 12l10 5 10-5" />
  </svg>
);

export const PLATFORM_TABS = [
  { id: 'all', label: 'All', icon: IconAll },
  { id: 'Instagram', label: 'Instagram', icon: IconInstagram },
  { id: 'Dribbble', label: 'Dribbble', icon: IconDribbble },
  { id: 'LinkedIn', label: 'LinkedIn', icon: IconLinkedIn },
  { id: 'X', label: 'X (Twitter)', icon: IconX },
  { id: 'Behance', label: 'Behance', icon: IconBehance },
  { id: 'Pinterest', label: 'Pinterest', icon: IconPinterest },
  { id: 'Web', label: 'Web', icon: IconWeb },
  { id: 'AgentUX', label: 'AgentUX', icon: IconAgentUX },
];

export const UI_TASTES_CATEGORIES = [
  'Landing Pages',
  'Dashboard',
  'Mobile App',
  'Forms',
  'SaaS',
  'Fintech',
  'E-commerce',
  'Components',
  'Pricing',
  'Testimonials',
  'Navigation',
  'Cards',
  'CTA'
];

export const TYPE_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'video', label: 'Videos & Reels', icon: PlayCircle },
  { id: 'image', label: 'Static Screenshots', icon: ImageIcon }
];

export const SORT_OPTIONS = [
  { id: 'newest', label: 'Latest' },
  { id: 'popular', label: 'Most Popular' },
  { id: 'oldest', label: 'Oldest' }
];

export default function UITasteFilterBar({
  activePlatform,
  setActivePlatform,
  selectedCategory,
  setSelectedCategory,
  selectedCategories = [],
  setSelectedCategories = () => {},
  selectedType,
  setSelectedType,
  selectedTag,
  setSelectedTag,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  filteredCount,
  categoryCounts = {},
  savedCount = 0,
  onResetFilters,
  isSelectMode = false,
  onToggleSelectMode,
  selectedCount = 0
}) {
  // Expand state for full-width categories tray
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(false);
  // Manage which dropdown on the right is open ('type' | 'sort' | null)
  const [openDropdown, setOpenDropdown] = useState(null);
  const rightControlsRef = useRef(null);
  const tabsTrackRef = useRef(null);
  const tabRefs = useRef({});
  const activePillRef = useRef(null);

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [typedPlaceholder, setTypedPlaceholder] = useState('Search inspirations, creators, or tags...');
  const searchIconRef = useRef(null);

  // Typewriter cycling placeholder when search input is idle
  useEffect(() => {
    if (isSearchFocused || searchQuery) return;
    const phrases = [
      'Search inspirations, creators, or tags...',
      'Try "minimalist fintech dashboard"...',
      'Search Dribbble shots or Reels...',
      'Find "3D hero", "GSAP", "typography"...',
    ];
    let pIdx = 0;
    let cIdx = 0;
    let deleting = false;
    let timerId;

    const tick = () => {
      const word = phrases[pIdx];
      if (!deleting) {
        cIdx += 1;
        setTypedPlaceholder(word.slice(0, cIdx));
        if (cIdx === word.length) {
          deleting = true;
          timerId = setTimeout(tick, 1800);
          return;
        }
        timerId = setTimeout(tick, 42);
      } else {
        cIdx -= 1;
        setTypedPlaceholder(word.slice(0, cIdx));
        if (cIdx === 0) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          timerId = setTimeout(tick, 350);
          return;
        }
        timerId = setTimeout(tick, 22);
      }
    };

    timerId = setTimeout(tick, 400);
    return () => clearTimeout(timerId);
  }, [isSearchFocused, searchQuery]);

  // Subtle periodic wiggle/shake on the search icon alongside the typewriter
  useEffect(() => {
    if (isSearchFocused || searchQuery) return;
    const triggerWiggle = () => {
      if (!searchIconRef.current) return;
      gsap.timeline({ overwrite: 'auto' })
        .to(searchIconRef.current, { rotate: -12, scale: 1.1, duration: 0.12, ease: 'power2.out' })
        .to(searchIconRef.current, { rotate: 10, scale: 1.1, duration: 0.14, ease: 'power2.inOut' })
        .to(searchIconRef.current, { rotate: -6, scale: 1.04, duration: 0.12, ease: 'power2.inOut' })
        .to(searchIconRef.current, { rotate: 0, scale: 1, duration: 0.2, ease: 'power2.out' });
    };
    const initial = setTimeout(triggerWiggle, 600);
    const interval = setInterval(triggerWiggle, 3400);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [isSearchFocused, searchQuery]);

  // Smooth GSAP sliding pill animation across platform tabs
  useLayoutEffect(() => {
    const track = tabsTrackRef.current;
    const pill = activePillRef.current;
    const activeEl = tabRefs.current[activePlatform];
    if (!track || !pill || !activeEl) return;

    const x = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    gsap.to(pill, {
      x,
      width,
      duration: 0.62,
      ease: 'elastic.out(1, 0.58)',
      overwrite: 'auto',
    });
  }, [activePlatform]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (rightControlsRef.current && !rightControlsRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

  // Close dropdown on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [openDropdown]);

  // Category multi-select toggle
  const toggleCategory = (cat) => {
    setSelectedCategories(prev => {
      const exists = prev.includes(cat);
      const next = exists ? prev.filter(c => c !== cat) : [...prev, cat];
      if (setSelectedCategory) {
        setSelectedCategory(next.length === 1 ? next[0] : (next.length === 0 ? 'All' : next[0]));
      }
      return next;
    });
  };

  const removeCategory = (cat) => {
    setSelectedCategories(prev => {
      const next = prev.filter(c => c !== cat);
      if (setSelectedCategory) {
        setSelectedCategory(next.length === 1 ? next[0] : (next.length === 0 ? 'All' : next[0]));
      }
      return next;
    });
  };

  const isTypeActive = selectedType && selectedType !== 'all';
  const isSortActive = sortBy && sortBy !== 'newest';
  const hasActiveCategories = selectedCategories.length > 0 || (selectedCategory && selectedCategory !== 'All');

  const hasAnyActiveFilter = 
    activePlatform !== 'all' || 
    hasActiveCategories || 
    isTypeActive || 
    selectedTag !== null ||
    searchQuery.trim().length > 0 ||
    isSortActive;

  const currentTypeOption = TYPE_OPTIONS.find(t => t.id === selectedType) || TYPE_OPTIONS[0];
  const currentSortOption = SORT_OPTIONS.find(s => s.id === sortBy) || (sortBy === 'latest' ? SORT_OPTIONS[0] : null) || SORT_OPTIONS[0];

  return (
    <div className="ui-taste-filter-bar ui-taste-filter-bar--editorial">
      {/* ── ROW 1: GSAP Animated Pill Tabs on Left · Wide Search Pill on Right ── */}
      <div className="ui-taste-top-row">
        <div className="ui-taste-tabs-track ui-taste-tabs-track--gsap" ref={tabsTrackRef} role="tablist" aria-label="Filter by platform">
          <span className="ui-taste-active-pill" ref={activePillRef} aria-hidden="true" />
          {PLATFORM_TABS.map((tab) => {
            const isActive = activePlatform === tab.id;
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                ref={(el) => { tabRefs.current[tab.id] = el; }}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`ui-taste-tab-btn ${isActive ? 'is-active' : ''}`}
                onClick={(e) => {
                  uiSounds.select();
                  const btn = e.currentTarget;
                  const iconEl = btn.querySelector('.ui-taste-tab-icon');
                  const textEl = btn.querySelector('.ui-taste-tab-label');
                  gsap.fromTo(
                    btn,
                    { scale: 0.94 },
                    { scale: 1, duration: 0.36, ease: 'back.out(2)', overwrite: 'auto', clearProps: 'transform' }
                  );
                  if (iconEl) {
                    gsap.fromTo(
                      iconEl,
                      { scale: 0.72, rotate: -10 },
                      { scale: 1, rotate: 0, duration: 0.42, ease: 'back.out(2.2)', overwrite: 'auto', clearProps: 'transform' }
                    );
                  }
                  if (textEl) {
                    gsap.fromTo(
                      textEl,
                      { y: 2, opacity: 0.7 },
                      { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
                    );
                  }
                  setActivePlatform(tab.id);
                }}
              >
                {IconComponent && (
                  <span className="ui-taste-tab-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <IconComponent size={14} weight="bold" />
                  </span>
                )}
                <span className="ui-taste-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ui-taste-top-right">
          <div className="ui-taste-search-pill ui-taste-search-pill--wide" style={{ position: 'relative' }}>
            <span ref={searchIconRef} style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
              <MagnifyingGlass size={15} weight="bold" className="ui-taste-search-icon" />
            </span>
            <input
              type="text"
              placeholder={isSearchFocused ? 'Search inspirations, creators, or tags...' : ''}
              value={searchQuery}
              onFocus={() => {
                setIsSearchFocused(true);
                if (searchIconRef.current) {
                  gsap.fromTo(
                    searchIconRef.current,
                    { scale: 0.82, rotate: -16 },
                    { scale: 1.14, rotate: 0, duration: 0.42, ease: 'back.out(2.2)', overwrite: 'auto' }
                  );
                }
              }}
              onBlur={() => {
                setIsSearchFocused(false);
                if (searchIconRef.current) {
                  gsap.to(searchIconRef.current, { scale: 1, rotate: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
                }
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (searchIconRef.current) {
                  gsap.fromTo(
                    searchIconRef.current,
                    { scale: 1.2 },
                    { scale: 1.05, duration: 0.24, ease: 'power2.out', overwrite: 'auto' }
                  );
                }
              }}
              className="ui-taste-search-input"
            />
            {!isSearchFocused && !searchQuery && (
              <span className="ui-taste-custom-placeholder" aria-hidden="true">
                {typedPlaceholder}
                <span className="ui-taste-typewriter-cursor" />
              </span>
            )}
            {searchQuery && (
              <button
                type="button"
                className="ui-taste-search-clear"
                onClick={() => {
                  uiSounds.pop();
                  setSearchQuery('');
                }}
                aria-label="Clear search"
              >
                <XPhosphor size={12} weight="bold" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── ROW 2: TAGS Strip (Horizontal Scrollable Borderless Category Pills) ── */}
      <div className="ui-taste-tags-row">
        <span className="ui-taste-tags-label">TAGS</span>
        <div className="ui-taste-tags-strip" role="group" aria-label="Category tags">
          {UI_TASTES_CATEGORIES.map((cat) => {
            const isSelected = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                className={`ui-taste-tag-chip ${isSelected ? "is-selected" : ""}`}
                onClick={() => {
                  uiSounds.select();
                  toggleCategory(cat);
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── ROW 3: Editorial Count + Reset (Left) · Type + Sort + Select (Right) ── */}
      <div className="ui-taste-bottom-row">
        <div className="ui-taste-bottom-left">
          <span className="ui-taste-count-label">
            {filteredCount} {filteredCount === 1 ? "INSPIRATION" : "INSPIRATIONS"}
          </span>
          {hasAnyActiveFilter && (
            <button
              type="button"
              className="ui-taste-reset-link"
              onClick={() => {
                uiSounds.pop();
                setSelectedCategories([]);
                onResetFilters();
              }}
            >
              Reset
            </button>
          )}
        </div>

        <div className="ui-taste-bottom-right" ref={rightControlsRef}>
          {/* Type Dropdown */}
          <div className="ui-taste-dropdown-wrapper">
            <button
              type="button"
              className={`ui-taste-dropdown-btn ${openDropdown === "type" ? "is-open" : ""} ${isTypeActive ? "is-active" : ""}`}
              onClick={() => {
                uiSounds.tap();
                setOpenDropdown(openDropdown === "type" ? null : "type");
              }}
              aria-haspopup="listbox"
              aria-expanded={openDropdown === "type"}
            >
              <span>Type: <strong>{currentTypeOption.label}</strong></span>
              <CaretDown
                size={12}
                weight="bold"
                className={`ui-taste-caret ${openDropdown === "type" ? "is-open" : ""}`}
              />
            </button>

            {openDropdown === "type" && (
              <div className="ui-taste-dropdown-menu" role="listbox">
                {TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = selectedType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ui-taste-dropdown-item ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        uiSounds.select();
                        setSelectedType(opt.id);
                        setOpenDropdown(null);
                      }}
                    >
                      <span className="ui-taste-item-label">
                        {Icon && <Icon size={14} weight="bold" />}
                        <span>{opt.label}</span>
                        <span className="cfe-tag-count ui-taste-dropdown-count">{filteredCount}</span>
                      </span>
                      {isSelected && <Check size={13} weight="bold" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="ui-taste-dropdown-wrapper">
            <button
              type="button"
              className={`ui-taste-dropdown-btn ${openDropdown === "sort" ? "is-open" : ""} ${isSortActive ? "is-active" : ""}`}
              onClick={() => {
                uiSounds.tap();
                setOpenDropdown(openDropdown === "sort" ? null : "sort");
              }}
              aria-haspopup="listbox"
              aria-expanded={openDropdown === "sort"}
            >
              <span>Sort: <strong>{currentSortOption.label}</strong></span>
              <CaretDown
                size={12}
                weight="bold"
                className={`ui-taste-caret ${openDropdown === "sort" ? "is-open" : ""}`}
              />
            </button>

            {openDropdown === "sort" && (
              <div className="ui-taste-dropdown-menu align-right" role="listbox">
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = (!sortBy && opt.id === "newest") || sortBy === opt.id || (sortBy === "latest" && opt.id === "newest");
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ui-taste-dropdown-item ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        uiSounds.select();
                        setSortBy(opt.id);
                        setOpenDropdown(null);
                      }}
                    >
                      <span className="ui-taste-item-label">
                        <span>{opt.label}</span>
                        <span className="cfe-tag-count ui-taste-dropdown-count">{filteredCount}</span>
                      </span>
                      {isSelected && <Check size={13} weight="bold" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Multi-Select Toggle Button */}
          {onToggleSelectMode && (
            <button
              type="button"
              className={`ui-taste-select-toggle-btn ${isSelectMode ? "is-active" : ""}`}
              onClick={() => {
                isSelectMode ? uiSounds.toggleOff() : uiSounds.toggleOn();
                onToggleSelectMode();
              }}
              title={isSelectMode ? "Exit Selection Mode" : "Select items to delete or organize"}
              aria-pressed={isSelectMode}
            >
              {isSelectMode ? (
                <>
                  <Check size={14} weight="bold" />
                  <span>Done</span>
                  {selectedCount > 0 && (
                    <span className="ui-taste-select-badge">{selectedCount}</span>
                  )}
                </>
              ) : (
                <>
                  <CheckSquare size={14} strokeWidth={2.2} />
                  <span>Select</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}