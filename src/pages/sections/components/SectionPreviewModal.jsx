import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  CaretLeft, 
  CaretRight, 
  BookmarkSimple, 
  CopySimple, 
  ArrowUpRight, 
  DotsThree, 
  DownloadSimple, 
  ArrowsOut, 
  Globe, 
  TagSimple, 
  SquaresFour, 
  Check 
} from '@phosphor-icons/react';
import { supabase } from '../../../lib/supabase';
import { isVideoMedia } from '../../../utils/mediaUtils';
import { classifySection } from '../../../utils/sectionTaxonomy';
import './section-preview-modal.css';

export default function SectionPreviewModal({
  section: initialSection,
  sectionId,
  isOpen,
  onClose,
  onPrev,
  onNext,
  hasPrev = true,
  hasNext = true,
  onToast,
  onSelectCategory
}) {
  const [sectionData, setSectionData] = useState(initialSection || null);
  const [loading, setLoading] = useState(!initialSection && Boolean(sectionId));
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [naturalDimensions, setNaturalDimensions] = useState({ width: 0, height: 0 });
  const [isSaved, setIsSaved] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const moreMenuRef = useRef(null);

  const addLocalToast = useCallback((message, type = 'success') => {
    if (onToast) {
      onToast(message, type);
      return;
    }
    const toastId = Date.now() + Math.random();
    setToasts(prev => [...prev, { id: toastId, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== toastId));
    }, 3500);
  }, [onToast]);

  // Sync initialSection or fetch fresh full record if needed
  useEffect(() => {
    if (initialSection) {
      setSectionData(initialSection);
      setActiveMediaIndex(0);
      setNaturalDimensions({ width: 0, height: 0 });
    }
  }, [initialSection]);

  const activeId = sectionData?.id || sectionId || initialSection?.id;

  useEffect(() => {
    if (!isOpen || !activeId) return;

    let isMounted = true;
    const fetchFresh = async () => {
      try {
        const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(activeId);
        let foundSection = null;

        if (isUuid) {
          const { data } = await supabase
            .from('website_sections')
            .select(`
              id,
              section_type,
              section_title,
              image_url,
              thumbnail_url,
              page_url,
              website_url,
              is_standalone,
              tags,
              description,
              created_at,
              media,
              submissions:website_id (
                id,
                title,
                normalised_url,
                url,
                logo_url,
                image_url
              )
            `)
            .eq('id', activeId)
            .maybeSingle();

          if (data) {
            foundSection = data;
          }
        }

        // Fallback to website_pages if not found in website_sections
        if (!foundSection) {
          const { data: pageRows } = await supabase
            .from('website_pages')
            .select(`
              id,
              website_id,
              page_title,
              url,
              media,
              created_at,
              submissions:website_id (
                id,
                title,
                normalised_url,
                url,
                logo_url,
                image_url
              )
            `);

          if (pageRows) {
            for (const page of pageRows) {
              if (Array.isArray(page.media)) {
                const foundMedia = page.media.find((m, idx) => 
                  m.url === activeId || 
                  m.thumbnailUrl === activeId ||
                  `${page.id}-${idx}` === activeId || 
                  (m.filename && activeId.includes(m.filename))
                );
                if (foundMedia) {
                  const classification = classifySection(foundMedia.filename || foundMedia.title || '');
                  foundSection = {
                    id: foundMedia.url || activeId,
                    section_title: (foundMedia.title && foundMedia.title !== 'Deposit' && foundMedia.title !== 'Deposite') ? foundMedia.title : classification.title,
                    section_type: foundMedia.category || classification.category,
                    category: foundMedia.category || classification.category,
                    tags: (Array.isArray(foundMedia.tags) && foundMedia.tags.length > 0) ? foundMedia.tags : classification.tags,
                    image_url: foundMedia.url,
                    thumbnail_url: foundMedia.thumbnailUrl || foundMedia.url,
                    page_url: page.url,
                    website_url: page.url,
                    created_at: page.created_at,
                    submissions: page.submissions
                  };
                  break;
                }
              }
            }
          }
        }

        if (foundSection && isMounted) {
          const classification = classifySection(foundSection.section_title || foundSection.section_type || '');
          setSectionData({
            ...foundSection,
            section_title: foundSection.section_title || classification.title,
            section_type: foundSection.section_type || classification.category,
            category: classification.category,
            tags: Array.isArray(foundSection.tags) && foundSection.tags.length > 0 ? foundSection.tags : classification.tags,
            media: Array.isArray(foundSection.media) ? foundSection.media : []
          });
        }
      } catch (err) {
        console.warn('Error refreshing section details:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchFresh();
    return () => { isMounted = false; };
  }, [activeId, isOpen]);

  // Check saved state
  useEffect(() => {
    if (!activeId && !sectionData?.image_url) return;
    try {
      const saved = JSON.parse(localStorage.getItem('saved_sections') || '{}');
      setIsSaved(Boolean(saved[activeId] || saved[sectionData?.image_url]));
    } catch {
      setIsSaved(false);
    }
  }, [activeId, sectionData?.image_url]);

  // Close more menu on click outside
  useEffect(() => {
    if (!showMoreMenu) return;
    const handleOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showMoreMenu]);

  // Body scroll lock & Keyboard Navigation
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose?.();
        }
      } else if (e.key === 'ArrowLeft') {
        // Multi-screen collection internal navigation or prev item
        if (sectionData?.media && sectionData.media.length > 1) {
          setActiveMediaIndex(curr => (curr - 1 + sectionData.media.length) % sectionData.media.length);
        } else if (onPrev) {
          onPrev();
        }
      } else if (e.key === 'ArrowRight') {
        // Multi-screen collection internal navigation or next item
        if (sectionData?.media && sectionData.media.length > 1) {
          setActiveMediaIndex(curr => (curr + 1) % sectionData.media.length);
        } else if (onNext) {
          onNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isFullscreen, sectionData?.media, onPrev, onNext, onClose]);

  if (!isOpen) return null;

  // Resolve media sources
  const strTitle = typeof sectionData?.section_title === 'string' ? sectionData.section_title.trim() : (typeof sectionData?.section_type === 'string' ? sectionData.section_type.trim() : '');
  const cleanTitle = strTitle || 'Section';
  const strType = typeof sectionData?.section_type === 'string' ? sectionData.section_type.trim() : '';
  const displayCategory = strType && strType !== 'Custom' ? strType : 'Section';

  const mediaList = (sectionData?.media && Array.isArray(sectionData.media) && sectionData.media.length > 0)
    ? sectionData.media
    : (sectionData?.image_url ? [{ url: sectionData.image_url, thumbnailUrl: sectionData.thumbnail_url, title: cleanTitle }] : []);

  const currentMedia = mediaList[activeMediaIndex] || mediaList[0] || (sectionData?.image_url ? { url: sectionData.image_url, title: cleanTitle } : null);
  const currentMediaUrl = currentMedia?.url || sectionData?.image_url || '';
  const isVideo = isVideoMedia(currentMediaUrl);

  const parentWebsite = sectionData?.submissions;
  const companyName = parentWebsite?.title || cleanTitle;
  const companyLogo = parentWebsite?.logo_url || null;

  const rawUrl = sectionData?.website_url || sectionData?.page_url || parentWebsite?.url;
  const displayUrl = rawUrl ? rawUrl.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0] : '';
  const fullVisitUrl = rawUrl ? (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`) : null;

  // Actions
  const handleToggleSave = () => {
    const next = !isSaved;
    setIsSaved(next);
    try {
      const saved = JSON.parse(localStorage.getItem('saved_sections') || '{}');
      const key = activeId || currentMediaUrl;
      if (next) {
        saved[key] = true;
        addLocalToast('Saved to collection');
      } else {
        delete saved[key];
        addLocalToast('Removed from saved', 'info');
      }
      localStorage.setItem('saved_sections', JSON.stringify(saved));
    } catch {}
  };

  const handleCopyImage = async () => {
    if (!currentMediaUrl) return;
    try {
      const resp = await fetch(currentMediaUrl, { mode: 'cors' });
      const blob = await resp.blob();
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const objUrl = URL.createObjectURL(blob);
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = objUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 800;
      canvas.height = img.naturalHeight || 600;
      canvas.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(objUrl);

      canvas.toBlob(async (pngBlob) => {
        if (pngBlob && navigator.clipboard && window.ClipboardItem) {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
            addLocalToast('Image copied to clipboard');
          } catch {
            await navigator.clipboard.writeText(currentMediaUrl);
            addLocalToast('Image URL copied');
          }
        } else {
          await navigator.clipboard.writeText(currentMediaUrl);
          addLocalToast('Image URL copied');
        }
      }, 'image/png');
    } catch {
      try {
        await navigator.clipboard.writeText(currentMediaUrl);
        addLocalToast('Image link copied');
      } catch {
        addLocalToast('Failed to copy', 'error');
      }
    }
  };

  const handleDownload = async () => {
    if (!currentMediaUrl) return;
    addLocalToast('Download started');
    try {
      const resp = await fetch(currentMediaUrl);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanName = (currentMedia?.title || cleanTitle)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      a.download = `${cleanName}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      window.open(currentMediaUrl, '_blank');
    }
  };

  // Previous & Next navigation
  const handlePrev = (e) => {
    e?.stopPropagation();
    if (mediaList.length > 1) {
      setActiveMediaIndex(curr => (curr - 1 + mediaList.length) % mediaList.length);
    } else if (onPrev) {
      onPrev();
    }
  };

  const handleNext = (e) => {
    e?.stopPropagation();
    if (mediaList.length > 1) {
      setActiveMediaIndex(curr => (curr + 1) % mediaList.length);
    } else if (onNext) {
      onNext();
    }
  };

  const hasNavigation = mediaList.length > 1 || hasPrev || hasNext;

  return createPortal(
    <div 
      className="spm-backdrop" 
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="spm-modal-container">
        {/* ── Left Panel: Media Preview (Approx 75% width) ── */}
        <section className="spm-left-panel">
          {/* Top Header Row */}
          <header className="spm-left-header">
            <div className="spm-brand-wrap">
              {companyLogo ? (
                <img src={companyLogo} alt={companyName} className="spm-brand-logo" />
              ) : (
                <div className="spm-brand-placeholder">
                  <Globe size={15} weight="bold" />
                </div>
              )}
              <span className="spm-brand-name">{companyName}</span>
            </div>

            <button 
              type="button" 
              className="spm-close-btn"
              onClick={onClose}
              title="Close preview (Esc)"
              aria-label="Close preview"
            >
              <X size={16} weight="bold" />
            </button>
          </header>

          {/* Central Media Stage */}
          <div className="spm-media-stage">
            {/* Left Nav Arrow */}
            {hasNavigation && (
              <button 
                type="button" 
                className="spm-nav-arrow is-left" 
                onClick={handlePrev}
                title="Previous (Left Arrow)"
                aria-label="Previous"
              >
                <CaretLeft size={20} weight="bold" />
              </button>
            )}

            {/* Media Container with Pure Aspect-Ratio Preservation */}
            <div className="spm-media-viewport">
              {loading ? (
                <div className="spm-loading-state">
                  <div className="spm-spinner" />
                </div>
              ) : isVideo ? (
                <video
                  key={currentMediaUrl}
                  src={currentMediaUrl}
                  autoPlay
                  muted
                  loop
                  controls
                  playsInline
                  preload="auto"
                  className="spm-media-element"
                  onLoadedMetadata={(e) => {
                    setNaturalDimensions({
                      width: e.target.videoWidth,
                      height: e.target.videoHeight
                    });
                  }}
                />
              ) : (
                <img
                  key={currentMediaUrl}
                  src={currentMediaUrl}
                  alt={currentMedia?.title || cleanTitle}
                  className="spm-media-element"
                  onClick={() => setIsFullscreen(true)}
                  onLoad={(e) => {
                    setNaturalDimensions({
                      width: e.target.naturalWidth,
                      height: e.target.naturalHeight
                    });
                  }}
                />
              )}
            </div>

            {/* Right Nav Arrow */}
            {hasNavigation && (
              <button 
                type="button" 
                className="spm-nav-arrow is-right" 
                onClick={handleNext}
                title="Next (Right Arrow)"
                aria-label="Next"
              >
                <CaretRight size={20} weight="bold" />
              </button>
            )}
          </div>

          {/* Bottom Action & Metadata Bar */}
          <footer className="spm-left-footer">
            {/* Left: Category Pill Badge */}
            <div className="spm-footer-left">
              <span className="spm-found-in-label">Found in</span>
              <button
                type="button"
                className="spm-found-in-pill"
                onClick={() => {
                  if (onSelectCategory) {
                    onSelectCategory(displayCategory);
                    onClose?.();
                  }
                }}
              >
                {displayCategory}
              </button>
            </div>

            {/* Center: Segmented Action Pill Group */}
            <div className="spm-action-pill-group">
              <button 
                type="button" 
                className={`spm-pill-btn is-save ${isSaved ? 'is-active' : ''}`}
                onClick={handleToggleSave}
              >
                <BookmarkSimple size={15} weight={isSaved ? "fill" : "regular"} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              <button 
                type="button" 
                className="spm-pill-btn"
                onClick={handleCopyImage}
              >
                <CopySimple size={15} />
                <span>Copy</span>
              </button>

              <div className="spm-more-menu-wrap" ref={moreMenuRef}>
                <button 
                  type="button" 
                  className={`spm-pill-btn is-icon ${showMoreMenu ? 'is-active' : ''}`}
                  onClick={() => setShowMoreMenu(v => !v)}
                  title="More actions"
                >
                  <DotsThree size={18} weight="bold" />
                </button>

                {showMoreMenu && (
                  <div className="spm-more-dropdown" role="menu">
                    <button 
                      type="button" 
                      className="spm-dropdown-item"
                      onClick={() => {
                        setShowMoreMenu(false);
                        handleDownload();
                      }}
                    >
                      <DownloadSimple size={15} />
                      <span>Download Image</span>
                    </button>

                    <button 
                      type="button" 
                      className="spm-dropdown-item"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setIsFullscreen(true);
                      }}
                    >
                      <ArrowsOut size={15} />
                      <span>Fullscreen View</span>
                    </button>

                    {fullVisitUrl && (
                      <a 
                        href={fullVisitUrl} 
                        target="_blank" 
                        rel="noreferrer"
                        className="spm-dropdown-item"
                        onClick={() => setShowMoreMenu(false)}
                      >
                        <ArrowUpRight size={15} />
                        <span>Visit Website</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Dimension Spec */}
            <div className="spm-footer-right">
              {naturalDimensions.width > 0 && (
                <span className="spm-dimension-badge">
                  Desktop ({naturalDimensions.width}×{naturalDimensions.height})
                </span>
              )}
            </div>
          </footer>
        </section>

        {/* ── Right Panel: Section Details (Approx 25% width) ── */}
        <aside className="spm-right-panel">
          <h2 className="spm-details-heading">Details</h2>

          {/* Section Name & Description */}
          <div className="spm-details-title-block">
            <h3 className="spm-section-name">{cleanTitle}</h3>
            {sectionData?.description ? (
              <p className="spm-section-desc">{sectionData.description}</p>
            ) : (
              <p className="spm-section-desc muted">
                Extracted from {displayUrl || (parentWebsite?.title ? `${parentWebsite.title.toLowerCase()}.com` : 'web')} pattern.
              </p>
            )}
          </div>

          {/* Structured Metadata Rows */}
          <div className="spm-meta-rows">
            {/* Section Type */}
            <div className="spm-meta-row">
              <div className="spm-meta-icon-box">
                <SquaresFour size={16} weight="bold" />
              </div>
              <div className="spm-meta-content">
                <span className="spm-meta-label">SECTION TYPE</span>
                <button
                  type="button"
                  className="spm-meta-link-btn"
                  onClick={() => {
                    if (onSelectCategory) {
                      onSelectCategory(displayCategory);
                      onClose?.();
                    }
                  }}
                >
                  <span>{displayCategory}</span>
                  <CaretRight size={12} weight="bold" />
                </button>
              </div>
            </div>

            {/* Tags */}
            {Array.isArray(sectionData?.tags) && sectionData.tags.length > 0 && (
              <div className="spm-meta-row">
                <div className="spm-meta-icon-box">
                  <TagSimple size={16} weight="bold" />
                </div>
                <div className="spm-meta-content">
                  <span className="spm-meta-label">TAGS</span>
                  <div className="spm-tags-pill-cloud">
                    {sectionData.tags.map((tag) => (
                      <span key={tag} className="spm-tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Website URL */}
            {fullVisitUrl && (
              <div className="spm-meta-row">
                <div className="spm-meta-icon-box">
                  <Globe size={16} weight="bold" />
                </div>
                <div className="spm-meta-content">
                  <span className="spm-meta-label">WEBSITE URL</span>
                  <a 
                    href={fullVisitUrl} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="spm-website-link"
                  >
                    <span>{displayUrl || 'Visit Website'}</span>
                    <ArrowUpRight size={13} weight="bold" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ── Fullscreen Lightbox Modal ── */}
      {isFullscreen && (
        <div className="spm-fullscreen-lightbox" onClick={() => setIsFullscreen(false)}>
          <button 
            type="button" 
            className="spm-lightbox-close-btn"
            onClick={() => setIsFullscreen(false)}
          >
            <X size={24} weight="bold" />
          </button>
          {isVideo ? (
            <video 
              src={currentMediaUrl} 
              controls
              autoPlay
              loop
              playsInline
              className="spm-lightbox-media" 
              onClick={(e) => e.stopPropagation()} 
            />
          ) : (
            <img 
              src={currentMediaUrl} 
              alt={cleanTitle} 
              className="spm-lightbox-media" 
              onClick={(e) => e.stopPropagation()} 
            />
          )}
        </div>
      )}

      {/* ── Toast Notifications ── */}
      {toasts.length > 0 && (
        <div className="spm-toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className="spm-toast">
              <Check size={14} weight="bold" />
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
