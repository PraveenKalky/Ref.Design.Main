import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { Bookmark, ExternalLink, Trash2, Edit2, X, Calendar, Tag, ShieldCheck, Heart, MessageCircle, Play, Loader2, Link2, Share2, Check, ArrowUp, BadgeCheck } from 'lucide-react';
import { isVideoMedia, getDisplayImageUrl } from '../../utils/mediaUtils';
import {
  getCleanTasteTitle,
  getDisplayPlatform,
  deleteTasteFromDB,
  parseSocialPost,
  formatStatCount
} from '../../utils/tasteActions';
import { PlatformIcon } from '../../utils/platformIcons';
import { ConfirmationModal } from '../../components/modal/Modal';
import { supabase } from '../../lib/supabase';
import { uiSounds } from '@/lib/sounds/ui';
import './UITasteDetailModal.css';

gsap.registerPlugin(CustomEase);
if (!CustomEase.get('studioOut')) {
  CustomEase.create('studioOut', '0.16, 1, 0.3, 1');
}
if (!CustomEase.get('silkInOut')) {
  CustomEase.create('silkInOut', '0.76, 0, 0.24, 1');
}

export default function UITasteDetailModal({
  post,
  isOpen,
  onClose,
  isSaved,
  toggleSave,
  onEdit,
  onDeletePost,
  onToast,
  isAuthorized
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userNotes, setUserNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [isNoteFocused, setIsNoteFocused] = useState(false);
  const [typedNotePlaceholder, setTypedNotePlaceholder] = useState('Enter your comment...');

  useEffect(() => {
    if (isNoteFocused || noteDraft) return;
    const phrases = [
      'Enter your comment...',
      'Add a design note...',
      'Save a quick thought...',
    ];
    let pIdx = 0;
    let cIdx = 0;
    let deleting = false;
    let timerId;

    const tick = () => {
      const word = phrases[pIdx];
      if (!deleting) {
        cIdx += 1;
        setTypedNotePlaceholder(word.slice(0, cIdx));
        if (cIdx === word.length) {
          deleting = true;
          timerId = setTimeout(tick, 1800);
          return;
        }
        timerId = setTimeout(tick, 45);
      } else {
        cIdx -= 1;
        setTypedNotePlaceholder(word.slice(0, cIdx));
        if (cIdx === 0) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          timerId = setTimeout(tick, 350);
          return;
        }
        timerId = setTimeout(tick, 24);
      }
    };

    timerId = setTimeout(tick, 400);
    return () => clearTimeout(timerId);
  }, [isNoteFocused, noteDraft]);

  const postKey = post?.id || post?.url || 'default';

  useEffect(() => {
    if (!post) return;
    try {
      const saved = localStorage.getItem(`ref_design_taste_comments_${postKey}`);
      setUserNotes(saved ? JSON.parse(saved) : []);
    } catch {
      setUserNotes([]);
    }
    setNoteDraft('');
  }, [post, postKey]);

  const handleDeleteComment = (commentId) => {
    const next = userNotes.filter((c) => c.id !== commentId);
    setUserNotes(next);
    try {
      localStorage.setItem(`ref_design_taste_comments_${postKey}`, JSON.stringify(next));
    } catch {}
    uiSounds.trash();
  };

  const handleSaveComment = () => {
    const text = noteDraft.trim();
    if (!text) return;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const timestamp = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    const next = [...userNotes, { id: Date.now(), author: 'praveen', text, timestamp }];
    setUserNotes(next);
    setNoteDraft('');
    try {
      localStorage.setItem(`ref_design_taste_comments_${postKey}`, JSON.stringify(next));
    } catch {}
    uiSounds.select();
  };
  const [isDeleting, setIsDeleting] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState(null);
  const [isResolvingVideo, setIsResolvingVideo] = useState(false);
  const [videoPlaybackError, setVideoPlaybackError] = useState(false);

  const scopeRef = useRef(null);
  const mediaWrapRef = useRef(null);
  const mediaItemRef = useRef(null);
  const infoPanelRef = useRef(null);
  const closeBtnRef = useRef(null);
  const isClosingRef = useRef(false);
  const openTlRef = useRef(null);
  const closeTlRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const activePostIdRef = useRef(post?.id);

  onCloseRef.current = onClose;
  activePostIdRef.current = post?.id;

  useEffect(() => {
    setVideoError(false);
    setImageError(false);
    setResolvedVideoUrl(null);
    setIsResolvingVideo(false);
    setVideoPlaybackError(false);
    isClosingRef.current = false;
  }, [post?.id, isOpen]);

  const handleAnimatedClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    uiSounds.close();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !scopeRef.current) {
      isClosingRef.current = false;
      onCloseRef.current?.();
      return;
    }

    openTlRef.current?.kill();
    closeTlRef.current?.kill();

    const infoChildren = infoPanelRef.current
      ? Array.from(infoPanelRef.current.children)
      : [];

    const tl = gsap.timeline({
      defaults: { overwrite: 'auto' },
      onComplete: () => {
        isClosingRef.current = false;
        onCloseRef.current?.();
      }
    });

    if (closeBtnRef.current) {
      tl.to(
        closeBtnRef.current,
        {
          scale: 0.5,
          autoAlpha: 0,
          duration: 0.34,
          ease: 'power2.in'
        },
        0
      );
    }

    if (infoChildren.length > 0) {
      tl.to(
        infoChildren,
        {
          x: 20,
          autoAlpha: 0,
          duration: 0.34,
          stagger: { each: 0.025, from: 'end' },
          ease: 'power2.in'
        },
        0
      );
    }

    if (infoPanelRef.current) {
      tl.to(
        infoPanelRef.current,
        {
          x: 100,
          autoAlpha: 0,
          duration: 0.66,
          ease: 'silkInOut'
        },
        0.08
      );
    }

    if (mediaItemRef.current) {
      tl.fromTo(
        mediaItemRef.current,
        { clipPath: 'circle(88% at 50% 50%)' },
        {
          clipPath: 'circle(0% at 50% 50%)',
          scale: 0.92,
          autoAlpha: 0,
          duration: 0.82,
          ease: 'silkInOut'
        },
        0.06
      );
    }

    tl.to(
      scopeRef.current,
      {
        autoAlpha: 0,
        duration: 0.5,
        ease: 'power2.inOut'
      },
      0.4
    );

    closeTlRef.current = tl;
  }, []);

  useEffect(() => {
    return () => {
      openTlRef.current?.kill();
      closeTlRef.current?.kill();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('has-modal-open');

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (showDeleteConfirm) {
          setShowDeleteConfirm(false);
        } else {
          handleAnimatedClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.classList.remove('has-modal-open');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, showDeleteConfirm, handleAnimatedClose]);

  // Spatial Iris Aperture (1x Studio speed) GSAP reveal timeline scoped via gsap.context()
  useLayoutEffect(() => {
    if (!isOpen || !post || !scopeRef.current) return;
    uiSounds.reveal();

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        gsap.set(
          [
            scopeRef.current,
            mediaWrapRef.current,
            mediaItemRef.current,
            infoPanelRef.current,
            closeBtnRef.current
          ].filter(Boolean),
          { clearProps: 'all' }
        );
        return;
      }

      const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
      const infoChildren = infoPanelRef.current
        ? Array.from(infoPanelRef.current.children)
        : [];

      tl.fromTo(
        scopeRef.current,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: 0.6, ease: 'power2.out' },
        0
      )
        .fromTo(
          mediaWrapRef.current,
          { autoAlpha: 1 },
          { autoAlpha: 1, duration: 0.2 },
          0
        )
        .fromTo(
          mediaItemRef.current,
          {
            clipPath: 'circle(0% at 50% 50%)',
            scale: 1.16,
            autoAlpha: 0.4
          },
          {
            clipPath: 'circle(88% at 50% 50%)',
            scale: 1,
            autoAlpha: 1,
            duration: 1.35,
            ease: 'studioOut',
            clearProps: 'clipPath,transform'
          },
          0.06
        )
        .fromTo(
          infoPanelRef.current,
          { x: 96, autoAlpha: 0 },
          {
            x: 0,
            autoAlpha: 1,
            duration: 1.05,
            ease: 'studioOut',
            clearProps: 'transform'
          },
          0.16
        );

      if (infoChildren.length > 0) {
        tl.fromTo(
          infoChildren,
          { x: 24, autoAlpha: 0 },
          {
            x: 0,
            autoAlpha: 1,
            duration: 0.82,
            stagger: 0.07,
            ease: 'studioOut',
            clearProps: 'transform'
          },
          0.3
        );
      }

      if (closeBtnRef.current) {
        tl.fromTo(
          closeBtnRef.current,
          { scale: 0.6, autoAlpha: 0 },
          {
            scale: 1,
            autoAlpha: 1,
            duration: 0.6,
            ease: 'studioOut',
            clearProps: 'transform'
          },
          0.42
        );
      }

      openTlRef.current = tl;
    }, scopeRef);

    return () => {
      openTlRef.current?.kill();
      ctx.revert();
    };
  }, [isOpen, post?.id]);

  if (!isOpen || !post) return null;

  const {
    avatarUrl,
    displayName,
    handle,
    shortDesc,
    likes,
    comments,
    formattedDate: relativeDate,
    displayPlatform
  } = parseSocialPost(post);

  const title = getCleanTasteTitle(post);
  const platform = displayPlatform || getDisplayPlatform(post.platform, post.url);
  const mediaUrl = post.media_url;
  const activeVideoSrc = resolvedVideoUrl || (isVideoMedia(mediaUrl) && !videoError ? (displayMedia || mediaUrl) : null);
  const isVideoPost = Boolean(post.is_video || isVideoMedia(mediaUrl));
  const displayMedia = getDisplayImageUrl(mediaUrl);
  const posterImage = post.thumbnail_url ? getDisplayImageUrl(post.thumbnail_url) : undefined;

  const formattedDate = post.created_at
    ? new Date(post.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : null;

  const handlePlayVideo = async () => {
    if (isResolvingVideo || resolvedVideoUrl) return;
    uiSounds.press();
    if (!post.url || post.url.includes('/manual-upload/')) {
      handleOpenSource();
      return;
    }

    const requestPostId = post.id;
    setIsResolvingVideo(true);
    setVideoPlaybackError(false);

    try {
      const { data, error } = await supabase.functions.invoke('telegram-bot', {
        body: { action: 'resolve-video', url: post.url }
      });

      if (activePostIdRef.current !== requestPostId) return;

      if (!error && data?.status === 'success' && data?.data?.videoUrl) {
        setResolvedVideoUrl(data.data.videoUrl);
      } else {
        uiSounds.error();
        setVideoPlaybackError(true);
        if (onToast) {
          onToast(
            data?.message || 'Unable to stream video inline — click Open Original Post to watch.',
            'error'
          );
        }
      }
    } catch {
      if (activePostIdRef.current !== requestPostId) return;
      uiSounds.error();
      setVideoPlaybackError(true);
      if (onToast) {
        onToast('Unable to load video stream — try Open Original Post.', 'error');
      }
    } finally {
      if (activePostIdRef.current === requestPostId) {
        setIsResolvingVideo(false);
      }
    }
  };

  const handleOpenSource = () => {
    uiSounds.open();
    if (post.url && !post.url.includes('/manual-upload/')) {
      window.open(post.url, '_blank', 'noopener,noreferrer');
    } else if (mediaUrl) {
      window.open(mediaUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    const { error } = await deleteTasteFromDB(post);
    if (error) {
      uiSounds.error();
      if (onToast) onToast('Failed to delete post: ' + (error.message || 'error'), 'error');
      setIsDeleting(false);
    } else {
      uiSounds.trash();
      if (onDeletePost) onDeletePost(post.id);
      if (onToast) onToast('Inspiration deleted successfully');
      setShowDeleteConfirm(false);
      handleAnimatedClose();
    }
  };

  return createPortal(
    <div
      ref={scopeRef}
      className="taste-detail-overlay"
      onClick={handleAnimatedClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="taste-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* Close Button Top Left */}
        <button
          ref={closeBtnRef}
          type="button"
          className="taste-detail-close-btn"
          onClick={handleAnimatedClose}
          aria-label="Close details"
        >
          <X size={18} />
        </button>

        <div className="taste-detail-content">
          {/* Media Container */}
          <div ref={mediaWrapRef} className="taste-detail-media-wrap">
            <div ref={mediaItemRef} className="taste-detail-media-stage">
              {activeVideoSrc && !videoPlaybackError ? (
                <video
                  key={`${post.id}-${resolvedVideoUrl ? 'resolved' : 'direct'}`}
                  src={activeVideoSrc}
                  poster={posterImage || displayMedia || mediaUrl}
                  className="taste-detail-media"
                  controls
                  autoPlay
                  playsInline
                  loop
                  onError={() => {
                    if (resolvedVideoUrl) {
                      setResolvedVideoUrl(null);
                      setVideoPlaybackError(true);
                      if (onToast) {
                        onToast('Video stream could not play inline — click Open Original Post to watch.', 'error');
                      }
                    } else {
                      setVideoError(true);
                    }
                  }}
                />
              ) : !imageError && (displayMedia || mediaUrl || posterImage) ? (
                <div className="taste-detail-image-frame">
                  <img
                    src={displayMedia || mediaUrl || posterImage}
                    alt={title}
                    className="taste-detail-media"
                    onError={() => setImageError(true)}
                  />
                  {isVideoPost && (
                    <button
                      type="button"
                      className={`taste-detail-play-trigger${isResolvingVideo ? ' is-loading' : ''}`}
                      onClick={handlePlayVideo}
                      disabled={isResolvingVideo}
                      aria-label={isResolvingVideo ? 'Loading video stream' : 'Play video'}
                      title={isResolvingVideo ? 'Loading video...' : 'Play video'}
                    >
                      {isResolvingVideo ? (
                        <Loader2 size={24} className="taste-detail-play-spinner" />
                      ) : (
                        <Play size={26} fill="currentColor" className="taste-detail-play-icon" />
                      )}
                    </button>
                  )}
                </div>
              ) : (
                <div className="taste-detail-media-fallback">
                  <span>{platform}</span>
                  <small>Preview unavailable — open original post to view</small>
                </div>
              )}
            </div>
          </div>

          {/* Details Sidebar / Panel */}
          <div ref={infoPanelRef} className="taste-detail-info">
            {/* Creator Profile Row */}
            <div className="taste-detail-creator-row">
              <div className="taste-detail-creator-left">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="taste-detail-avatar"
                    referrerPolicy="no-referrer"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                ) : (
                  <div className="taste-detail-avatar-fallback">
                    {displayName ? displayName.charAt(0).toUpperCase() : 'U'}
                  </div>
                )}
                <div className="taste-detail-creator-text">
                  <span className="taste-detail-creator-name" title={displayName}>
                    {displayName}
                  </span>
                  {handle && (
                    <span className="taste-detail-creator-handle">
                      {handle.startsWith('@') ? handle : `@${handle}`}
                    </span>
                  )}
                </div>
              </div>

              <div className="taste-detail-creator-right">
                <button
                  type="button"
                  className="taste-detail-sidebar-close-btn"
                  onClick={() => {
                    const targetUrl = post.url || window.location.href;
                    navigator.clipboard?.writeText(targetUrl);
                    uiSounds.copy?.() || uiSounds.select();
                  }}
                  title="Copy link"
                  aria-label="Copy link"
                >
                  <Link2 size={15} />
                </button>
                <button
                  type="button"
                  className="taste-detail-sidebar-close-btn"
                  onClick={() => {
                    const targetUrl = post.url || window.location.href;
                    uiSounds.tap();
                    if (navigator.share) {
                      navigator.share({ title: cleanTitle || displayPlatform, url: targetUrl }).catch(() => {});
                    } else {
                      navigator.clipboard?.writeText(targetUrl);
                    }
                  }}
                  title="Share"
                  aria-label="Share"
                >
                  <Share2 size={15} />
                </button>
                <button
                  type="button"
                  className="taste-detail-sidebar-close-btn"
                  onClick={handleAnimatedClose}
                  aria-label="Close"
                  title="Close (Esc)"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Header: Title & Category */}
            <div className="taste-detail-header">
              <div className="taste-detail-badges">
                <span className="taste-detail-platform-pill">
                  <PlatformIcon platform={displayPlatform} url={post.url} size={15} />
                  <span>{displayPlatform}</span>
                </span>
                {post.category && post.category !== 'Uncategorized' && (
                  <span className="taste-detail-category-badge">
                    <Tag size={12} />
                    {post.category}
                  </span>
                )}
              </div>
              <h2 className="taste-detail-title">{title}</h2>
            </div>

            {/* Engagement Metrics Row */}
            {(likes || comments || relativeDate || formattedDate) && (
              <div className="taste-detail-stats-row">
                {likes ? (
                  <span className="taste-detail-stat" title={`${likes} likes`}>
                    <Heart size={14} className="taste-detail-stat-icon" fill="currentColor" />
                    <span>{formatStatCount(likes)}</span>
                  </span>
                ) : null}
                {comments ? (
                  <span className="taste-detail-stat" title={`${comments} comments`}>
                    <MessageCircle size={14} className="taste-detail-stat-icon" />
                    <span>{formatStatCount(comments)}</span>
                  </span>
                ) : null}
                {(relativeDate || formattedDate) && (
                  <span className="taste-detail-date">
                    <Calendar size={13} />
                    <span>{relativeDate || formattedDate}</span>
                  </span>
                )}
              </div>
            )}

            {/* Description / Caption */}
            {(post.description || shortDesc) && (
              <div className="taste-detail-desc-box">
                <h4 className="taste-detail-section-label">Description</h4>
                <p className="taste-detail-desc-text">{post.description || shortDesc}</p>
              </div>
            )}

            {/* Metadata info */}
            <div className="taste-detail-meta-list">
              {formattedDate && (
                <div className="taste-detail-meta-item">
                  <Calendar size={14} className="taste-detail-meta-icon" />
                  <span>Imported on {formattedDate}</span>
                </div>
              )}
              {isAuthorized && (
                <div className="taste-detail-meta-item authorized">
                  <ShieldCheck size={14} className="taste-detail-meta-icon" />
                  <span>Admin access active</span>
                </div>
              )}
            </div>

            {/* Comments Thread Card */}
            <div className="taste-detail-comment-box">
              <div className="taste-detail-comment-box-header">
                <span className="taste-detail-comment-box-title">Add comment</span>
                {noteDraft && (
                  <button
                    type="button"
                    className="taste-detail-comment-box-clear"
                    onClick={() => setNoteDraft('')}
                    aria-label="Clear comment"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {userNotes.length > 0 && (
                <div className="taste-detail-comment-thread">
                  {userNotes.map((c, idx) => (
                    <div key={c.id} className="taste-detail-thread-item">
                      <div className={`taste-detail-thread-avatar-col ${idx < userNotes.length - 1 ? 'has-line' : ''}`}>
                        <span className="taste-detail-thread-avatar" style={{ background: idx % 2 === 0 ? 'linear-gradient(135deg, #ec4899 0%, #8b5cf6 100%)' : 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)' }}>
                          {(c.author || 'P').charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="taste-detail-thread-body">
                        <div className="taste-detail-thread-meta">
                          <span className="taste-detail-thread-author">{c.author}</span>
                          <div className="taste-detail-thread-right">
                            <span className="taste-detail-thread-time">{c.timestamp}</span>
                            <button
                              type="button"
                              className="taste-detail-thread-delete"
                              onClick={() => handleDeleteComment(c.id)}
                              title="Delete comment"
                              aria-label="Delete comment"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                        <p className="taste-detail-thread-text">{c.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form
                className="taste-detail-comment-input-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveComment();
                }}
              >
                <span className="taste-detail-thread-avatar" style={{ background: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)' }}>P</span>
                <input
                  type="text"
                  className="taste-detail-comment-line-input"
                  placeholder={isNoteFocused ? 'Enter your comment...' : ''}
                  value={noteDraft}
                  onFocus={() => setIsNoteFocused(true)}
                  onBlur={() => setIsNoteFocused(false)}
                  onChange={(e) => setNoteDraft(e.target.value)}
                />
                {!isNoteFocused && !noteDraft && (
                  <span className="taste-detail-comment-custom-ph" aria-hidden="true">
                    {typedNotePlaceholder}
                    <span className="taste-detail-comment-cursor" />
                  </span>
                )}
                <button
                  type="submit"
                  className="taste-detail-comment-send-btn"
                  disabled={!noteDraft.trim()}
                  aria-label="Send comment"
                >
                  <ArrowUp size={15} strokeWidth={2.5} />
                </button>
              </form>
            </div>

            {/* Action Bar: Split Bar (Primary Left + Icon Group Right) */}
            <div className="taste-detail-actions taste-detail-actions--split">
              {post.url && (
                <button
                  type="button"
                  className="taste-detail-btn taste-detail-btn-primary"
                  onClick={handleOpenSource}
                >
                  <span>Open Original Post</span>
                  <ExternalLink size={14} />
                </button>
              )}

              <div className="taste-detail-actions-right">
                <button
                  type="button"
                  className={`taste-detail-btn taste-detail-btn-icon taste-detail-btn-save ${isSaved ? 'is-saved' : ''}`}
                  onClick={() => toggleSave && toggleSave(post.id)}
                  title={isSaved ? 'Saved' : 'Save'}
                  aria-label={isSaved ? 'Saved' : 'Save'}
                >
                  <Bookmark size={16} className={isSaved ? 'save-icon-filled' : ''} />
                </button>

                {isAuthorized && (
                  <>
                    <button
                      type="button"
                      className="taste-detail-btn taste-detail-btn-icon taste-detail-btn-edit"
                      onClick={() => {
                        onClose();
                        if (onEdit) onEdit();
                      }}
                      title="Edit inspiration"
                      aria-label="Edit inspiration"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      type="button"
                      className="taste-detail-btn taste-detail-btn-icon taste-detail-btn-delete"
                      onClick={() => setShowDeleteConfirm(true)}
                      title="Delete inspiration"
                      aria-label="Delete inspiration"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Sub-Modal (Standardized) */}
      <ConfirmationModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete inspiration?"
        description={
          <>
            Are you sure you want to permanently delete <strong>"{title}"</strong>? This action cannot be undone and will remove associated media safely.
          </>
        }
        confirmText="Delete Permanently"
        confirmIcon={<Trash2 size={15} style={{ marginRight: 6 }} />}
        isLoading={isDeleting}
        loadingText="Deleting…"
        size="md"
      />
    </div>,
    document.body
  );
}
