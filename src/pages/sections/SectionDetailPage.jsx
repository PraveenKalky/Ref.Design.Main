import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { uiSounds } from '@/lib/sounds/ui';
import { 
  Crop, 
  Bookmark, 
  Share2, 
  Share, 
  MoreHorizontal, 
  MessageSquare, 
  MapPin, 
  Check, 
  X, 
  Send, 
  Monitor, 
  Tablet, 
  Smartphone, 
  ArrowUpRight, 
  ChevronDown, 
  ChevronLeft, 
  ChevronRight,
  Download,
  Maximize2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { SectionCard } from '../../components/card-grid/SectionsGrid';
import { classifySection } from '../../utils/sectionTaxonomy';
import { isVideoMedia } from '../../utils/mediaUtils';
import '../website-detail/WebsiteDetailPage.css';
import '../website-detail/components/WebsiteOverview.css';
import '../website-detail/components/WebsitePreviewPanel.css';
import '../website-detail/components/WebsiteMetadataPanel.css';
import './section-detail.css';

const DEFAULT_STYLES = ['Visible Border', 'Card', 'Light', 'Text Heavy', 'Minimal'];
const DEFAULT_INDUSTRIES = ['Software as a Service', 'Technology'];

export default function SectionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  // Core data states
  const [section, setSection] = useState(null);
  const [siblingIds, setSiblingIds] = useState([]);
  const [relatedSections, setRelatedSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // View & Device modes
  const [viewMode, setViewMode] = useState('preview'); // 'preview' | 'sections'
  const [activeDevice, setActiveDevice] = useState('Desktop'); // 'Desktop' | 'Tablet' | 'Mobile'
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  // Interactive tools states (matching WebsitePreviewPanel)
  const [zoom, setZoom] = useState(1);
  const [cropActive, setCropActive] = useState(false);
  const [activePanel, setActivePanel] = useState(null); // null | 'comments' | 'annotations'
  const [focusedAnnotationId, setFocusedAnnotationId] = useState(null);
  const [isSaved, setIsSaved] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showMoreDropdown, setShowMoreDropdown] = useState(false);
  const [showScreenDropdown, setShowScreenDropdown] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Comments & Annotations state
  const [comments, setComments] = useState([
    { id: 1, text: 'Clean layout hierarchy and typography contrast in this section!', user: 'Designer', time: '2h ago' }
  ]);
  const [newComment, setNewComment] = useState('');

  const [annotations, setAnnotations] = useState([
    { id: 1, x: 45, y: 18, text: 'Section Headline' },
    { id: 2, x: 50, y: 48, text: 'Visual Asset' }
  ]);
  const [draftPin, setDraftPin] = useState(null);
  const [newAnnotationText, setNewAnnotationText] = useState('');

  // Toasts
  const [toasts, setToasts] = useState([]);
  const moreMenuRef = useRef(null);
  const screenPickerRef = useRef(null);
  const imageRef = useRef(null);

  const addToast = useCallback((message, type = 'success') => {
    const toastId = Date.now() + Math.random();
    setToasts(prev => [...prev, { id: toastId, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== toastId));
    }, 3500);
  }, []);

  // Fetch Section Data and Sibling sections for Prev/Next navigation
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setNotFound(false);
    setActiveMediaIndex(0);
    setZoom(1);
    setCropActive(false);
    setActivePanel(null);

    const fetchSectionData = async () => {
      try {
        let resolvedSection = null;
        const cleanId = decodeURIComponent(id || '').trim();

        // 1. Try website_sections table (by UUID or image_url)
        const isUuid = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(cleanId);
        
        let secQuery = supabase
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
              image_url,
              description,
              styles,
              types,
              categories
            )
          `);

        if (isUuid) {
          secQuery = secQuery.eq('id', cleanId);
        } else {
          secQuery = secQuery.or(`image_url.eq.${cleanId},thumbnail_url.eq.${cleanId}`);
        }

        const { data: secData, error: secErr } = await secQuery.maybeSingle();
        if (secData && !secErr) {
          resolvedSection = secData;
        }

        // 2. Fallback to search by title / slug if not found
        if (!resolvedSection && !isUuid) {
          const { data: byTitle } = await supabase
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
                image_url,
                description,
                styles,
                types,
                categories
              )
            `)
            .ilike('section_title', `%${cleanId.replace(/-/g, ' ')}%`)
            .limit(1)
            .maybeSingle();

          if (byTitle) {
            resolvedSection = byTitle;
          }
        }

        // 3. Fallback to website_pages media if not found in website_sections
        if (!resolvedSection) {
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
                image_url,
                description,
                styles,
                types,
                categories
              )
            `);

          if (pageRows) {
            for (const page of pageRows) {
              if (Array.isArray(page.media)) {
                const foundMedia = page.media.find((m, idx) => 
                  m.url === cleanId || 
                  m.thumbnailUrl === cleanId ||
                  `${page.id}-${idx}` === cleanId || 
                  (m.filename && cleanId.includes(m.filename))
                );
                if (foundMedia) {
                  const classification = classifySection(foundMedia.filename || foundMedia.title || '');
                  resolvedSection = {
                    id: foundMedia.url || cleanId,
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

        if (!resolvedSection) {
          if (isMounted) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }

        // Classification fallback
        const classification = classifySection(resolvedSection.section_title || resolvedSection.section_type || '');
        const normalizedSection = {
          ...resolvedSection,
          section_title: resolvedSection.section_title || classification.title,
          section_type: resolvedSection.section_type || classification.category,
          category: classification.category,
          tags: Array.isArray(resolvedSection.tags) && resolvedSection.tags.length > 0 ? resolvedSection.tags : classification.tags,
          media: Array.isArray(resolvedSection.media) ? resolvedSection.media : []
        };

        if (isMounted) {
          setSection(normalizedSection);
          document.title = `${normalizedSection.section_title} · ${normalizedSection.submissions?.title || 'Section'} | Ref.Design`;
        }

        // 3. Fetch sibling sections for Previous / Next arrow navigation
        const { data: siblings } = await supabase
          .from('website_sections')
          .select('id')
          .order('created_at', { ascending: false })
          .limit(80);

        if (siblings && isMounted) {
          setSiblingIds(siblings.map(s => s.id));
        }

        // 4. Fetch related sections in the same category / website
        const { data: related } = await supabase
          .from('website_sections')
          .select(`
            id,
            section_type,
            section_title,
            image_url,
            thumbnail_url,
            tags,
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
          .ilike('section_type', `%${normalizedSection.section_type}%`)
          .neq('id', id)
          .limit(12);

        if (related && isMounted) {
          setRelatedSections(related);
        }

      } catch (err) {
        console.error('Error fetching section details:', err);
        if (isMounted) setNotFound(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchSectionData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => { isMounted = false; };
  }, [id]);

  // Sync saved state from localStorage
  useEffect(() => {
    if (!id && !section?.image_url) return;
    try {
      const saved = JSON.parse(localStorage.getItem('saved_sections') || '{}');
      setIsSaved(Boolean(saved[id] || saved[section?.image_url]));
    } catch {
      setIsSaved(false);
    }
  }, [id, section?.image_url]);

  // Close more menu on click outside
  useEffect(() => {
    if (!showMoreDropdown) return;
    const handleOutside = (e) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target)) {
        setShowMoreDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showMoreDropdown]);

  // Close screen picker dropdown on click outside
  useEffect(() => {
    if (!showScreenDropdown) return;
    const handleOutside = (e) => {
      if (screenPickerRef.current && !screenPickerRef.current.contains(e.target)) {
        setShowScreenDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showScreenDropdown]);

  // Media determination with strict order and collection isolation
  const mediaList = React.useMemo(() => {
    if (section?.media && section.media.length > 0) {
      const items = section.media.filter(m => m && (m.url || typeof m === 'string')).map((m, idx) => {
        if (typeof m === 'string') {
          return {
            id: `media-${section?.id || 'temp'}-${idx}`,
            collection_id: section?.id,
            order: idx,
            url: m,
            thumbnailUrl: m,
            title: `Screen ${idx + 1}`
          };
        }
        return {
          ...m,
          id: m.id || `media-${section?.id || 'temp'}-${idx}`,
          collection_id: m.collection_id || section?.id,
          order: typeof m.order === 'number' ? m.order : idx,
          url: m.url || m.imageUrl,
          thumbnailUrl: m.thumbnailUrl || m.thumbnail_url || m.url || m.imageUrl,
          title: m.title || `Screen ${idx + 1}`
        };
      });
      return items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
    if (section?.image_url) {
      return [{
        id: `media-${section?.id || 'main'}-0`,
        collection_id: section?.id,
        order: 0,
        url: section.image_url,
        thumbnailUrl: section.thumbnail_url || section.image_url,
        title: section?.section_title || 'Screen 1'
      }];
    }
    return [];
  }, [section]);

  const currentMedia = mediaList[activeMediaIndex] || mediaList[0] || (section?.image_url ? { url: section.image_url, title: section?.section_title } : null);
  const currentMediaUrl = currentMedia?.url || section?.image_url || '';
  const isVideo = isVideoMedia(currentMediaUrl);

  // Sync activeDevice when active media or section changes to reflect uploaded device preset
  useEffect(() => {
    const detectedDevice = currentMedia?.device || 
      section?.media?.[activeMediaIndex]?.device || 
      section?.media?.[0]?.device ||
      (Array.isArray(section?.tags) && section.tags.find(t => ['Desktop', 'Tablet', 'Mobile'].includes(t))) || 
      'Desktop';
    if (['Desktop', 'Tablet', 'Mobile'].includes(detectedDevice)) {
      setActiveDevice(detectedDevice);
    }
  }, [currentMedia?.device, activeMediaIndex, section?.id]);

  const parentWebsite = section?.submissions;
  const rawUrl = section?.website_url || section?.page_url || parentWebsite?.url;
  
  let domain = 'website.com';
  if (rawUrl && rawUrl !== '#') {
    try {
      domain = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`).hostname.replace('www.', '');
    } catch {
      domain = rawUrl.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] || 'website.com';
    }
  }

  const domainName = domain ? domain.split('.')[0] : '';
  const capitalizedDomain = domainName ? domainName.charAt(0).toUpperCase() + domainName.slice(1) : 'Website';
  const companyName = parentWebsite?.title || capitalizedDomain;

  const visitUrl = rawUrl ? (rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`) : null;
  const cleanTitle = section?.section_title || 'Section';
  const displayCategory = section?.section_type || section?.category || 'Section';
  const sectionDesc = section?.description || parentWebsite?.description || `${companyName} website section for ${displayCategory.toLowerCase()} patterns.`;
  const companyLogo = parentWebsite?.logo_url || `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

  // Sibling indices for Previous / Next navigation
  const currentSiblingIdx = siblingIds.indexOf(id);
  const hasSiblingPrev = currentSiblingIdx > 0;
  const hasSiblingNext = currentSiblingIdx !== -1 && currentSiblingIdx < siblingIds.length - 1;

  const handlePrev = useCallback(() => {
    if (mediaList.length > 1) {
      setActiveMediaIndex(curr => (curr - 1 + mediaList.length) % mediaList.length);
    } else if (hasSiblingPrev) {
      navigate(`/sections/${siblingIds[currentSiblingIdx - 1]}`);
    } else if (siblingIds.length > 0) {
      navigate(`/sections/${siblingIds[siblingIds.length - 1]}`);
    }
  }, [mediaList.length, hasSiblingPrev, siblingIds, currentSiblingIdx, navigate]);

  const handleNext = useCallback(() => {
    if (mediaList.length > 1) {
      setActiveMediaIndex(curr => (curr + 1) % mediaList.length);
    } else if (hasSiblingNext) {
      navigate(`/sections/${siblingIds[currentSiblingIdx + 1]}`);
    } else if (siblingIds.length > 0) {
      navigate(`/sections/${siblingIds[0]}`);
    }
  }, [mediaList.length, hasSiblingNext, siblingIds, currentSiblingIdx, navigate]);

  // Keyboard Navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else if (activePanel) {
          setActivePanel(null);
        } else {
          navigate('/sections');
        }
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, activePanel, handlePrev, handleNext, navigate]);

  // Action handlers
  const handleToggleSave = () => {
    const next = !isSaved;
    setIsSaved(next);
    try {
      const saved = JSON.parse(localStorage.getItem('saved_sections') || '{}');
      const key = id || currentMediaUrl;
      if (next) {
        saved[key] = true;
        addToast('Saved to your collection');
      } else {
        delete saved[key];
        addToast('Removed from saved', 'info');
      }
      localStorage.setItem('saved_sections', JSON.stringify(saved));
    } catch {}
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    uiSounds.copy();
    setCopiedLink(true);
    addToast('Link copied to clipboard');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownload = async () => {
    if (!currentMediaUrl) return;
    uiSounds.receive();
    addToast('Starting download...');
    try {
      const resp = await fetch(currentMediaUrl);
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanName = `${cleanTitle}-${companyName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      a.download = `${cleanName}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      window.open(currentMediaUrl, '_blank');
    }
  };

  const togglePanel = (panelName) => {
    setActivePanel(prev => prev === panelName ? null : panelName);
  };

  // Annotation drop on image
  const handleImageClick = (e) => {
    if (activePanel !== 'annotations') return;
    if (draftPin) return;

    const rect = imageRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;

    setDraftPin({ x, y });
  };

  const handleAddAnnotation = (e) => {
    e.preventDefault();
    if (newAnnotationText.trim() && draftPin) {
      const newAnn = {
        id: Date.now(),
        x: draftPin.x,
        y: draftPin.y,
        text: newAnnotationText.trim()
      };
      setAnnotations(prev => [...prev, newAnn]);
      setNewAnnotationText('');
      setDraftPin(null);
      setActivePanel('annotations');
      setFocusedAnnotationId(newAnn.id);
      addToast('Annotation added');
    }
  };

  const handleAddCommentSubmit = (e) => {
    e.preventDefault();
    if (newComment.trim()) {
      setComments(prev => [
        { id: Date.now(), text: newComment.trim(), user: 'You', time: 'Just now' },
        ...prev
      ]);
      setNewComment('');
      addToast('Comment posted');
    }
  };

  // Extract Metadata styles & industries
  const styleItems = React.useMemo(() => {
    if (Array.isArray(section?.tags) && section.tags.length > 0) return section.tags;
    if (Array.isArray(parentWebsite?.styles) && parentWebsite.styles.length > 0) return parentWebsite.styles;
    return DEFAULT_STYLES;
  }, [section?.tags, parentWebsite?.styles]);

  const industryItems = React.useMemo(() => {
    if (Array.isArray(parentWebsite?.categories) && parentWebsite.categories.length > 0) return parentWebsite.categories;
    if (Array.isArray(parentWebsite?.types) && parentWebsite.types.length > 0) return parentWebsite.types;
    if (Array.isArray(parentWebsite?.industries) && parentWebsite.industries.length > 0) return parentWebsite.industries;
    return DEFAULT_INDUSTRIES;
  }, [parentWebsite?.categories, parentWebsite?.types, parentWebsite?.industries]);

  if (loading) {
    return (
      <div className="website-detail-page" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-secondary, #666666)', fontSize: '15px' }}>Loading section details...</p>
      </div>
    );
  }

  if (notFound || !section) {
    return (
      <div className="website-detail-page" style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
        <h2 style={{ margin: 0 }}>Section Not Found</h2>
        <p style={{ color: 'var(--text-secondary, #666666)' }}>The section you are looking for does not exist or has been removed.</p>
        <button 
          onClick={() => navigate('/sections')} 
          className="action-btn primary"
        >
          Back to Sections
        </button>
      </div>
    );
  }

  // Device width constraints for the preview canvas
  const deviceWidthStyle = {
    maxWidth: activeDevice === 'Mobile' ? '390px' : activeDevice === 'Tablet' ? '820px' : '100%',
    margin: '0 auto',
    transition: 'max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
  };

  return (
    <div className="website-detail-page section-inside-page">
      <div className="website-detail-content">
        
        {/* ══════════════════════════════════════════════════════════════
            1. Detail Hero Section (Reusing WebsiteOverview Component Structure)
            ══════════════════════════════════════════════════════════════ */}
        <div className="website-overview">
          <div className="detail-hero">
            <img 
              src={companyLogo} 
              alt={`${companyName} logo`} 
              className="detail-hero-logo" 
            />
            
            <div className="detail-hero-content">
              <div className="detail-hero-header">
                <h1 className="detail-hero-title">
                  {cleanTitle} · {companyName}
                </h1>
                
                <div className="detail-hero-actions">
                  {visitUrl && (
                    <a 
                      href={visitUrl} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="action-btn"
                      title="Visit Website"
                      style={{ textDecoration: 'none' }}
                    >
                      <ArrowUpRight size={16} /> 
                      <span>Visit {domain}</span>
                    </a>
                  )}

                  <button 
                    className={`action-btn ${isSaved ? 'primary' : ''}`}
                    onClick={handleToggleSave}
                  >
                    <Bookmark size={16} className={isSaved ? 'save-icon-filled' : ''} />
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>

                  <button 
                    className="action-btn icon-only" 
                    onClick={handleCopyLink}
                    title="Share Section Link"
                  >
                    {copiedLink ? <Check size={16} /> : <Share size={16} />}
                  </button>

                  <div style={{ position: 'relative' }} ref={moreMenuRef}>
                    <button 
                      className="action-btn icon-only"
                      onClick={() => setShowMoreDropdown(v => !v)}
                      title="More Options"
                    >
                      <MoreHorizontal size={16} />
                    </button>

                    {showMoreDropdown && (
                      <div className="section-more-menu-dropdown">
                        <button 
                          className="section-dropdown-item"
                          onClick={() => {
                            setShowMoreDropdown(false);
                            handleDownload();
                          }}
                        >
                          <Download size={14} />
                          <span>Download Image</span>
                        </button>
                        <button 
                          className="section-dropdown-item"
                          onClick={() => {
                            setShowMoreDropdown(false);
                            setIsFullscreen(true);
                          }}
                        >
                          <Maximize2 size={14} />
                          <span>Fullscreen View</span>
                        </button>
                        {visitUrl && (
                          <a 
                            href={visitUrl} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="section-dropdown-item"
                            onClick={() => setShowMoreDropdown(false)}
                          >
                            <ArrowUpRight size={14} />
                            <span>Visit Source Website</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              <p className="detail-hero-description">{sectionDesc}</p>
              
              <div className="detail-hero-meta">
                <div className="detail-hero-categories">
                  <span 
                    className="detail-hero-category clickable-category-pill"
                    onClick={() => navigate(`/sections?category=${encodeURIComponent(displayCategory)}`)}
                  >
                    {displayCategory}
                  </span>
                  {mediaList.length > 1 && (
                    <>
                      <span className="detail-hero-dot">•</span>
                      <span>{activeMediaIndex + 1} of {mediaList.length} screens</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════════
              2. Ref Control Bar (Reusing WebsiteOverview Controls)
              ══════════════════════════════════════════════════════════════ */}
          <div className="ref-control-bar">
            <div className="ref-cb-left">
              {/* Version / Screen Selector Dropdown */}
              <div className="section-version-picker" ref={screenPickerRef}>
                <button 
                  type="button" 
                  className="action-btn section-screen-picker-btn" 
                  onClick={() => setShowScreenDropdown(prev => !prev)}
                  aria-expanded={showScreenDropdown}
                  style={{ borderRadius: '20px' }}
                >
                  <span>{mediaList.length > 1 ? `Screen ${activeMediaIndex + 1} of ${mediaList.length}` : 'Latest'}</span>
                  <ChevronDown size={14} style={{ transform: showScreenDropdown ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                </button>

                {showScreenDropdown && mediaList.length > 1 && (
                  <div className="section-screen-dropdown-menu">
                    {mediaList.map((screenItem, idx) => {
                      const isCurrent = idx === activeMediaIndex;
                      return (
                        <button
                          key={screenItem.id || idx}
                          type="button"
                          className={`section-screen-dropdown-item ${isCurrent ? 'is-active' : ''}`}
                          onClick={() => {
                            setActiveMediaIndex(idx);
                            setViewMode('preview');
                            setShowScreenDropdown(false);
                          }}
                        >
                          <div className="section-screen-dropdown-thumb">
                            {screenItem.isVideo ? (
                              <video src={screenItem.url} className="section-screen-dropdown-thumb-img" />
                            ) : (
                              <img 
                                src={screenItem.thumbnailUrl || screenItem.url} 
                                alt={screenItem.title || `Screen ${idx + 1}`} 
                                className="section-screen-dropdown-thumb-img" 
                              />
                            )}
                          </div>
                          <div className="section-screen-dropdown-meta">
                            <span className="section-screen-dropdown-title">
                              Screen {idx + 1}{screenItem.title && screenItem.title !== `Screen ${idx + 1}` ? `: ${screenItem.title}` : ''}
                            </span>
                            {screenItem.isCover && <span className="section-screen-dropdown-badge">Cover</span>}
                          </div>
                          {isCurrent && <Check size={14} className="section-screen-dropdown-check" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Segmented View Mode Toggle */}
              <div className="segmented-control">
                <button 
                  type="button"
                  className={`segment-btn ${viewMode === 'preview' ? 'active' : ''}`}
                  onClick={() => setViewMode('preview')}
                >
                  Preview
                </button>
                <button 
                  type="button"
                  className={`segment-btn ${viewMode === 'sections' ? 'active' : ''}`}
                  onClick={() => setViewMode('sections')}
                >
                  Sections
                </button>
              </div>
            </div>

            {/* Right: Device Viewport Presets */}
            <div className="ref-cb-right">
              <div className="segmented-control device-segmented-control">
                <button 
                  type="button"
                  className={`segment-btn ${activeDevice === 'Desktop' ? 'active' : ''}`}
                  onClick={() => setActiveDevice('Desktop')}
                  title="Desktop Viewport"
                >
                  <Monitor size={14} style={{ marginRight: 6 }} />
                  <span>Desktop</span>
                </button>
                <button 
                  type="button"
                  className={`segment-btn ${activeDevice === 'Tablet' ? 'active' : ''}`}
                  onClick={() => setActiveDevice('Tablet')}
                  title="Tablet Viewport"
                >
                  <Tablet size={14} style={{ marginRight: 6 }} />
                  <span>Tablet</span>
                </button>
                <button 
                  type="button"
                  className={`segment-btn ${activeDevice === 'Mobile' ? 'active' : ''}`}
                  onClick={() => setActiveDevice('Mobile')}
                  title="Mobile Viewport"
                >
                  <Smartphone size={14} style={{ marginRight: 6 }} />
                  <span>Mobile</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            3. Body Content Area
            ══════════════════════════════════════════════════════════════ */}
        <div className="website-detail-body">
          {viewMode === 'preview' ? (
            <div className="preview-workspace-split">
              
              {/* ──────────────────────────────────────────────────────────
                  LEFT COLUMN: Clean Screenshot/Video Canvas
                  ────────────────────────────────────────────────────────── */}
              <div className="preview-canvas-viewport-left section-preview-canvas">
                <div 
                  className="preview-canvas-wrapper section-canvas-wrapper" 
                  style={{ ...deviceWidthStyle, transform: `scale(${zoom})` }}
                  ref={imageRef}
                  onClick={handleImageClick}
                >
                  {/* Floating Circular Navigation Arrows */}
                  <button 
                    type="button" 
                    className="section-stage-nav-arrow is-left" 
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrev();
                    }}
                    title={mediaList.length > 1 ? `Previous screen (${activeMediaIndex === 0 ? mediaList.length : activeMediaIndex} of ${mediaList.length})` : 'Previous section'}
                    aria-label={mediaList.length > 1 ? 'Previous screen' : 'Previous section'}
                  >
                    <ChevronLeft size={20} />
                  </button>

                  <button 
                    type="button" 
                    className="section-stage-nav-arrow is-right" 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNext();
                    }}
                    title={mediaList.length > 1 ? `Next screen (${activeMediaIndex === mediaList.length - 1 ? 1 : activeMediaIndex + 2} of ${mediaList.length})` : 'Next section'}
                    aria-label={mediaList.length > 1 ? 'Next screen' : 'Next section'}
                  >
                    <ChevronRight size={20} />
                  </button>

                  {/* Media Rendering */}
                  {isVideo ? (
                    <video
                      key={currentMediaUrl}
                      src={currentMediaUrl}
                      autoPlay
                      muted
                      loop
                      controls
                      playsInline
                      className="section-canvas-media"
                    />
                  ) : (
                    <img 
                      key={currentMediaUrl}
                      src={currentMediaUrl} 
                      alt={cleanTitle} 
                      className="section-canvas-media"
                    />
                  )}

                  {/* Crop Handles Overlay if active */}
                  {cropActive && (
                    <div className="crop-overlay-box">
                      <div className="crop-handle handle-tl" />
                      <div className="crop-handle handle-tr" />
                      <div className="crop-handle handle-bl" />
                      <div className="crop-handle handle-br" />
                      <div className="crop-actions">
                        <button className="crop-confirm-btn" onClick={() => setCropActive(false)}>
                          <Check size={14} /> Done Crop
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Saved Annotation Pins */}
                  {(activePanel === 'annotations' || draftPin) && annotations.map((ann, i) => (
                    <div 
                      key={ann.id}
                      className={`annotation-pin-badge ${focusedAnnotationId === ann.id ? 'focused' : ''}`}
                      style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                      title={ann.text}
                      onClick={(e) => {
                        e.stopPropagation();
                        setFocusedAnnotationId(ann.id);
                        setActivePanel('annotations');
                      }}
                    >
                      {i + 1}
                    </div>
                  ))}

                  {/* Draft Pin Form */}
                  {draftPin && (
                    <div 
                      className="annotation-draft-popover"
                      style={{ left: `${draftPin.x}%`, top: `${draftPin.y}%` }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="annotation-pin-badge draft">{annotations.length + 1}</div>
                      <form onSubmit={handleAddAnnotation} className="draft-form">
                        <input 
                          type="text" 
                          placeholder="Type note & hit Enter..." 
                          value={newAnnotationText}
                          onChange={e => setNewAnnotationText(e.target.value)}
                          autoFocus
                        />
                        <button type="button" className="close-draft-btn" onClick={() => setDraftPin(null)}>
                          <X size={12} />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </div>

              {/* ──────────────────────────────────────────────────────────
                  RIGHT SIDEBAR: Compact Toolbar + Drawers + Metadata
                  ────────────────────────────────────────────────────────── */}
              <div className="preview-sidebar-panel-right">
                
                {/* 1. Compact Horizontal Icon Toolbar */}
                <div className="sidebar-action-toolbar compact-single-row">
                  <div className="compact-toolbar-icons">
                    {/* Crop */}
                    <button 
                      className={`toolbar-icon-btn ${cropActive ? 'active' : ''}`}
                      onClick={() => setCropActive(!cropActive)}
                      title="Crop Image"
                    >
                      <Crop size={16} />
                    </button>

                    {/* Bookmark / Save */}
                    <button 
                      className={`toolbar-icon-btn ${isSaved ? 'active primary-filled' : ''}`}
                      onClick={handleToggleSave}
                      title={isSaved ? 'Saved' : 'Save'}
                    >
                      <Bookmark size={16} className={isSaved ? 'save-icon-filled' : ''} />
                    </button>

                    {/* Share Link */}
                    <button 
                      className={`toolbar-icon-btn ${copiedLink ? 'active' : ''}`}
                      onClick={handleCopyLink}
                      title="Share Link"
                    >
                      {copiedLink ? <Check size={16} style={{ color: '#22c55e' }} /> : <Share2 size={16} />}
                    </button>

                    {/* Comments Toggle + Count */}
                    <button 
                      className={`toolbar-icon-btn badge-container ${activePanel === 'comments' ? 'active' : ''}`}
                      onClick={() => togglePanel('comments')}
                      title="Comments"
                    >
                      <MessageSquare size={16} />
                      {comments.length > 0 && (
                        <span className="icon-badge-count">{comments.length}</span>
                      )}
                    </button>

                    {/* Annotations Toggle + Count */}
                    <button 
                      className={`toolbar-icon-btn badge-container ${activePanel === 'annotations' ? 'active' : ''}`}
                      onClick={() => togglePanel('annotations')}
                      title="Annotations"
                    >
                      <MapPin size={16} />
                      {annotations.length > 0 && (
                        <span className="icon-badge-count">{annotations.length}</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* 2. On-Demand Expandable Drawer (Comments / Annotations) */}
                {activePanel && (
                  <div className="sidebar-ondemand-drawer">
                    <div className="drawer-header">
                      <span className="drawer-title">
                        {activePanel === 'comments' ? `Comments (${comments.length})` : `Annotations (${annotations.length})`}
                      </span>
                      <button className="drawer-close-btn" onClick={() => setActivePanel(null)} title="Close Panel">
                        <X size={14} />
                      </button>
                    </div>

                    <div className="drawer-body">
                      {activePanel === 'comments' && (
                        <div className="comments-tab-pane">
                          <form onSubmit={handleAddCommentSubmit} className="add-comment-form">
                            <input 
                              type="text" 
                              placeholder="Write a comment..." 
                              value={newComment}
                              onChange={e => setNewComment(e.target.value)}
                            />
                            <button type="submit" className="send-comment-btn" disabled={!newComment.trim()}>
                              <Send size={14} />
                            </button>
                          </form>

                          <div className="comments-list">
                            {comments.map(c => (
                              <div key={c.id} className="comment-item">
                                <div className="comment-meta">
                                  <span className="comment-user">{c.user}</span>
                                  <span className="comment-time">{c.time}</span>
                                </div>
                                <p className="comment-text">{c.text}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {activePanel === 'annotations' && (
                        <div className="annotations-tab-pane">
                          <p className="annotation-instruction">Click anywhere on screenshot to drop a pin note.</p>
                          {annotations.length === 0 ? (
                            <p className="empty-tab-text">No annotations yet.</p>
                          ) : (
                            <div className="annotations-list-grid">
                              {annotations.map((ann, i) => (
                                <div 
                                  key={ann.id} 
                                  className={`annotation-row-card ${focusedAnnotationId === ann.id ? 'active' : ''}`}
                                  onClick={() => setFocusedAnnotationId(ann.id)}
                                >
                                  <span className="ann-num">{i + 1}</span>
                                  <span className="ann-text">{ann.text}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 3. Section-Specific Metadata Panel (Reusing WebsiteMetadataPanel Component Classes) */}
                <aside className="preview-metadata-panel" aria-label="Section Metadata">
                  
                  {/* Style Pills */}
                  <div className="metadata-group">
                    <h3 className="metadata-group-title">Style</h3>
                    <ul className="metadata-list">
                      {styleItems.map((item, idx) => (
                        <li key={idx}>
                          <button 
                            type="button"
                            className="metadata-item-btn"
                            onClick={() => navigate(`/sections?q=${encodeURIComponent(item)}`)}
                          >
                            {item}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Industry Pills */}
                  <div className="metadata-group">
                    <h3 className="metadata-group-title">Industry</h3>
                    <ul className="metadata-list">
                      {industryItems.map((item, idx) => (
                        <li key={idx}>
                          <button 
                            type="button"
                            className="metadata-item-btn"
                            onClick={() => navigate(`/sections?q=${encodeURIComponent(item)}`)}
                          >
                            {item}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Section Type */}
                  <div className="metadata-group">
                    <h3 className="metadata-group-title">Section Type</h3>
                    <ul className="metadata-list">
                      <li>
                        <button 
                          type="button"
                          className="metadata-item-btn"
                          onClick={() => navigate(`/sections?category=${encodeURIComponent(displayCategory)}`)}
                        >
                          {displayCategory}
                        </button>
                      </li>
                    </ul>
                  </div>

                  {/* Source Website */}
                  {domain && (
                    <div className="metadata-group">
                      <h3 className="metadata-group-title">Source Website</h3>
                      <div className="section-source-website-block">
                        <a 
                          href={visitUrl || '#'} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="section-source-url-link"
                        >
                          <span>{domain}</span>
                          <ArrowUpRight size={13} />
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Added Date */}
                  <div className="metadata-group">
                    <h3 className="metadata-group-title">Added</h3>
                    <span className="metadata-date-text">
                      {section.created_at 
                        ? new Date(section.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
                        : '08/09/2026'}
                    </span>
                  </div>
                </aside>

              </div>
            </div>
          ) : (
            /* ──────────────────────────────────────────────────────────
                SECTIONS TAB: Collection screens + other collections
                ────────────────────────────────────────────────────────── */
            <div className="sections-grid-container">
              {mediaList.length > 1 && (
                <div className="collection-screens-section">
                  <div className="collection-screens-header">
                    <h3 className="collection-screens-title">Screens in this Collection ({mediaList.length})</h3>
                    <span className="collection-screens-subtitle">Select any screen to view in canvas</span>
                  </div>
                  <div className="collection-screens-grid">
                    {mediaList.map((screen, idx) => {
                      const isCurrent = idx === activeMediaIndex;
                      return (
                        <div 
                          key={screen.id || idx}
                          className={`collection-screen-card ${isCurrent ? 'is-current' : ''}`}
                          onClick={() => {
                            setActiveMediaIndex(idx);
                            setViewMode('preview');
                          }}
                          role="button"
                          tabIndex={0}
                        >
                          <div className="collection-screen-card-media-wrap">
                            {screen.isVideo ? (
                              <video src={screen.url} className="collection-screen-card-media" />
                            ) : (
                              <img 
                                src={screen.thumbnailUrl || screen.url} 
                                alt={screen.title || `Screen ${idx + 1}`} 
                                className="collection-screen-card-media" 
                                loading="lazy"
                              />
                            )}
                            <div className="collection-screen-badge-overlay">
                              Screen {idx + 1}
                              {screen.isCover && <span className="collection-screen-cover-pill">Cover</span>}
                            </div>
                            {isCurrent && (
                              <div className="collection-screen-active-indicator">
                                <Check size={12} /> Viewing
                              </div>
                            )}
                          </div>
                          <div className="collection-screen-card-info">
                            <span className="collection-screen-card-title">
                              {screen.title || `Screen ${idx + 1}`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Other Collections / Sections in the same category */}
              {relatedSections.length > 0 && (
                <div className="related-collections-section">
                  {mediaList.length > 1 && (
                    <div className="related-collections-header">
                      <h3 className="related-collections-title">Other Collections in {displayCategory}</h3>
                    </div>
                  )}
                  <div className="card-grid">
                    {relatedSections.map((sec) => (
                      <SectionCard 
                        key={sec.id} 
                        id={sec.id}
                        section_type={sec.section_type}
                        section_title={sec.section_title}
                        image_url={sec.image_url}
                        thumbnail_url={sec.thumbnail_url}
                        submissions={sec.submissions}
                        media={sec.media}
                        isSaved={false}
                        onToggleSave={() => {}}
                      />
                    ))}
                  </div>
                </div>
              )}

              {mediaList.length <= 1 && relatedSections.length === 0 && (
                <div className="empty-sections-state">
                  <p>No other sections found in {displayCategory}.</p>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* ── Fullscreen Lightbox Viewer ── */}
      {isFullscreen && (
        <div 
          className="section-fullscreen-lightbox"
          onClick={() => setIsFullscreen(false)}
        >
          <button 
            type="button" 
            className="section-lightbox-close"
            onClick={() => setIsFullscreen(false)}
            aria-label="Exit fullscreen"
          >
            <X size={20} />
          </button>
          
          <div className="section-lightbox-content" onClick={(e) => e.stopPropagation()}>
            {isVideo ? (
              <video 
                src={currentMediaUrl} 
                controls 
                autoPlay 
                loop 
                className="section-lightbox-media" 
              />
            ) : (
              <img 
                src={currentMediaUrl} 
                alt={cleanTitle} 
                className="section-lightbox-media" 
              />
            )}
          </div>
        </div>
      )}

      {/* ── Toast Notifications ── */}
      {toasts.length > 0 && typeof document !== 'undefined' && createPortal(
        <div className="lm-toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className="lm-toast">
              <div className={`lm-toast-icon lm-toast-${toast.type || 'success'}`}>
                {toast.type === 'error' ? <X size={13} strokeWidth={2.5} /> : <Check size={13} strokeWidth={2.5} />}
              </div>
              <span className="lm-toast-msg">{toast.message}</span>
              <button 
                type="button" 
                className="lm-toast-close" 
                onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                aria-label="Close notification"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
