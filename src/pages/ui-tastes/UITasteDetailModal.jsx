import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { Bookmark, ExternalLink, Trash2, Edit2, X, Calendar, Tag, ShieldCheck, Heart, MessageCircle, Play, Loader2, Link2, Share2, Check, ArrowUp, BadgeCheck } from 'lucide-react';
import { Heart as PhosphorHeart, ChatCircle } from '@phosphor-icons/react';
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
import ditherAvatar1 from '../../assets/dither-avatars/dither-1.jpg';
import ditherAvatar2 from '../../assets/dither-avatars/dither-2.jpg';
import ditherAvatar3 from '../../assets/dither-avatars/dither-3.jpg';

const DITHER_AVATARS = [ditherAvatar1, ditherAvatar2, ditherAvatar3];
import './UITasteDetailModal.css';

gsap.registerPlugin(CustomEase);
if (!CustomEase.get('studioOut')) {
  CustomEase.create('studioOut', '0.16, 1, 0.3, 1');
}
if (!CustomEase.get('silkInOut')) {
  CustomEase.create('silkInOut', '0.76, 0, 0.24, 1');
}

const AnimatedText = ({ text }) => (
  <span className="animated-text">
    {[...text].map((c, i) => (
      <span key={i} className="char" style={{ '--i': i }}>
        {c === ' ' ? '\u00A0' : c}
      </span>
    ))}
  </span>
);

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
  const [showEditModal, setShowEditModal] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editCat, setEditCat] = useState('UI/UX');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [userNotes, setUserNotes] = useState([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [copyToast, setCopyToast] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const shareBackdropRef = useRef(null);
  const shareModalRef = useRef(null);
  const shareCopyBtnRef = useRef(null);
  const shareCopyIconRef = useRef(null);
  const shareCheckIconRef = useRef(null);
  const shareCheckPathRef = useRef(null);
  const shareRingRef = useRef(null);
  const isClosingShareRef = useRef(false);

  useEffect(() => {
    if (!showShareModal || !shareBackdropRef.current || !shareModalRef.current) return;
    isClosingShareRef.current = false;
    const backdrop = shareBackdropRef.current;
    const modal = shareModalRef.current;
    const icons = modal.querySelectorAll('.taste-share-social-item');
    const ctx = gsap.context(() => {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.24, ease: 'power2.out' });
      gsap.fromTo(
        modal,
        { opacity: 0, scaleX: 0.45, scaleY: 0.22 },
        { opacity: 1, scaleX: 1, scaleY: 1, duration: 0.42, ease: 'expo.out' }
      );
      if (icons.length) {
        gsap.fromTo(
          icons,
          { opacity: 0, y: 14, scale: 0.6 },
          { opacity: 1, y: 0, scale: 1, duration: 0.38, stagger: 0.045, delay: 0.08, ease: 'back.out(2)' }
        );
      }
    });
    return () => ctx.revert();
  }, [showShareModal]);

  const handleCloseShareModal = () => {
    if (isClosingShareRef.current) return;
    const backdrop = shareBackdropRef.current;
    const modal = shareModalRef.current;
    if (!backdrop || !modal) {
      setShowShareModal(false);
      return;
    }
    isClosingShareRef.current = true;
    const icons = modal.querySelectorAll('.taste-share-social-item');
    const tl = gsap.timeline({
      onComplete: () => {
        isClosingShareRef.current = false;
        setShowShareModal(false);
      },
    });
    if (icons.length) {
      tl.to(
        icons,
        { opacity: 0, y: 6, scale: 0.75, duration: 0.16, stagger: { each: 0.025, from: 'center' }, ease: 'power2.in' },
        0
      );
    }
    tl.to(
      modal,
      { opacity: 0, scaleX: 0.35, scaleY: 0.16, y: 12, duration: 0.28, ease: 'expo.inOut' },
      0.04
    ).to(
      backdrop,
      { opacity: 0, duration: 0.26, ease: 'power2.out' },
      0.06
    );
  };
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
                  className="taste-detail-header-action-btn"
                  onClick={() => {
                    const targetUrl = post.url || window.location.href;
                    navigator.clipboard?.writeText(targetUrl);
                    uiSounds.copy?.() || uiSounds.select();
                    setCopyToast(true);
                    setTimeout(() => setCopyToast(false), 2200);
                  }}
                  title="Copy link"
                  aria-label="Copy link"
                >
                  <Link2 size={15} />
                </button>
                <button
                  type="button"
                  className="taste-detail-header-action-btn"
                  onClick={() => {
                    uiSounds.tap();
                    setShowShareModal(true);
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
                  <PlatformIcon platform={displayPlatform} url={post.url} size={14} />
                  <span>{displayPlatform}</span>
                </span>
                <span className="taste-detail-category-badge">
                  <Tag size={14} strokeWidth={2.2} />
                  {post.category && post.category !== 'Uncategorized' ? post.category : 'UI/UX'}
                </span>
              </div>
              <h2 className="taste-detail-title">{title}</h2>
            </div>

            {/* Engagement Metrics Row */}
            <div className="taste-detail-stats-row">
              <span className="taste-detail-stat" title={`${likes || 0} likes`}>
                <PhosphorHeart size={15} weight="fill" className="taste-detail-stat-icon" />
                <span>{formatStatCount(likes || 0)}</span>
              </span>
              <span className="taste-detail-stat" title={`${comments || 0} comments`}>
                <ChatCircle size={15} weight="duotone" className="taste-detail-stat-icon" />
                <span>{formatStatCount(comments || 0)}</span>
              </span>
              {(relativeDate || formattedDate) && (
                <span className="taste-detail-date">
                  <Calendar size={13} />
                  <span>{relativeDate || formattedDate}</span>
                </span>
              )}
            </div>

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

            <div className="taste-detail-section-divider" aria-hidden="true" />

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
                        <span className="taste-detail-thread-avatar taste-detail-thread-avatar--gradient">
                          <img
                            src={DITHER_AVATARS[idx % DITHER_AVATARS.length]}
                            alt={c.author}
                            className="taste-detail-thread-avatar--img"
                            draggable={false}
                          />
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
                <span className="taste-detail-thread-avatar taste-detail-thread-avatar--gradient">
                  <img
                    src={ditherAvatar3}
                    alt="praveen"
                    className="taste-detail-thread-avatar--img"
                    draggable={false}
                  />
                </span>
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
                  <div className="btn-content">
                    <AnimatedText text="Open Original Post" />
                  </div>
                </button>
              )}

              <div className="taste-detail-actions-right">
                <button
                  type="button"
                  className={`taste-detail-btn taste-detail-btn-icon taste-detail-btn-save ${isSaved ? 'is-saved' : ''}`}
                  onClick={() => {
                    if (toggleSave) {
                      toggleSave(post.id);
                      uiSounds.select?.();
                      if (onToast) onToast(isSaved ? 'Removed from saved' : 'Saved to bookmarks', 'success');
                    }
                  }}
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
                        if (onEdit) {
                          onClose();
                          onEdit();
                        } else {
                          setEditDesc(post.description || '');
                          setEditCat(post.category || 'UI/UX');
                          setShowEditModal(true);
                        }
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

      {/* Share Modal */}
      {showShareModal && createPortal(
        <div
          ref={shareBackdropRef}
          className="taste-share-backdrop"
          onClick={handleCloseShareModal}
          role="dialog"
          aria-modal="true"
          aria-label="Share post"
        >
          <div ref={shareModalRef} className="taste-share-modal" onClick={(e) => e.stopPropagation()}>
            <div className="taste-share-header">
              <span className="taste-share-title">Share</span>
              <button
                type="button"
                className="taste-detail-header-action-btn"
                onClick={handleCloseShareModal}
                aria-label="Close share modal"
              >
                <X size={15} />
              </button>
            </div>

            <div className="taste-share-subtitle">Share this with your community</div>

            <div className="taste-share-socials">
              {[
                {
                  label: 'X',
                  href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(post.url || window.location.href)}&text=${encodeURIComponent(title)}`,
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  ),
                },
                {
                  label: 'LinkedIn',
                  href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(post.url || window.location.href)}`,
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#0A66C2" aria-hidden="true">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                    </svg>
                  ),
                },
                {
                  label: 'Telegram',
                  href: `https://t.me/share/url?url=${encodeURIComponent(post.url || window.location.href)}&text=${encodeURIComponent(title)}`,
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#229ED9" aria-hidden="true">
                      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
                    </svg>
                  ),
                },
                {
                  label: 'WhatsApp',
                  href: `https://wa.me/?text=${encodeURIComponent(`${title} ${post.url || window.location.href}`)}`,
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#25D366" aria-hidden="true">
                      <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.109 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969S17.547 2 12.031 2zm5.813 14.125c-.25.703-1.438 1.344-2 1.422-.516.078-1.172.109-1.891-.125-.438-.141-1-.328-1.719-.641-3.031-1.312-5-4.375-5.156-4.578-.156-.203-1.234-1.641-1.234-3.125s.781-2.219 1.063-2.516c.281-.297.609-.375.813-.375.203 0 .406.016.578.016.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.328-.313.5-.156.172-.328.391-.469.516-.156.141-.313.297-.141.594.172.297.766 1.266 1.641 2.047 1.125 1 2.078 1.312 2.375 1.469.297.156.469.125.641-.078.172-.203.75-.875.953-1.172.203-.297.406-.25.672-.156.266.094 1.703.813 2 .953.297.141.484.219.563.344.078.125.078.719-.172 1.422z" />
                    </svg>
                  ),
                },
                {
                  label: 'Pinterest',
                  href: `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(post.url || window.location.href)}&description=${encodeURIComponent(title)}`,
                  icon: (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#E60023" aria-hidden="true">
                      <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
                    </svg>
                  ),
                },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="taste-share-social-item"
                  onClick={() => uiSounds.tap()}
                >
                  <span className="taste-share-social-circle" style={{ background: 'transparent', color: '#111111' }}>
                    {s.icon}
                  </span>
                </a>
              ))}
            </div>

            <div className="taste-share-copy-label">or copy link</div>
            <div className="taste-share-copy-bar">
              <span className="taste-share-copy-url">{post.url || window.location.href}</span>
              <button
                ref={shareCopyBtnRef}
                type="button"
                className="taste-share-copy-btn"
                aria-label="Copy link"
                title="Copy link"
                style={{
                  position: 'relative',
                  background: 'transparent',
                  color: '#111111',
                  width: '28px',
                  height: '28px',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'visible',
                }}
                onClick={() => {
                  const targetUrl = post.url || window.location.href;
                  navigator.clipboard?.writeText(targetUrl);
                  uiSounds.copy?.() || uiSounds.select();
                  setCopyToast(true);
                  setTimeout(() => setCopyToast(false), 2200);

                  const copyEl = shareCopyIconRef.current;
                  const checkEl = shareCheckIconRef.current;
                  const pathEl = shareCheckPathRef.current;
                  const ringEl = shareRingRef.current;
                  if (!copyEl || !checkEl || !pathEl || !ringEl) return;

                  gsap.killTweensOf([copyEl, checkEl, pathEl, ringEl]);
                  const len = pathEl.getTotalLength();
                  gsap.set(pathEl, { strokeDasharray: len, strokeDashoffset: len });

                  const tl = gsap.timeline();
                  tl.to(copyEl, { opacity: 0, scale: 0.75, duration: 0.12, ease: 'power2.in' })
                    .set(checkEl, { opacity: 1, scale: 1 })
                    .to(pathEl, { strokeDashoffset: 0, duration: 0.26, ease: 'power2.out' })
                    .fromTo(ringEl, { opacity: 0.55, scale: 0.5 }, { opacity: 0, scale: 1.6, duration: 0.45, ease: 'power2.out' }, '<')
                    .to(checkEl, { opacity: 0, duration: 0.18, delay: 1.2 })
                    .to(copyEl, { opacity: 1, scale: 1, duration: 0.2, ease: 'power2.out' });
                }}
              >
                <span
                  ref={shareRingRef}
                  style={{
                    position: 'absolute',
                    width: '24px',
                    height: '24px',
                    borderRadius: '9999px',
                    border: '1.5px solid #16a34a',
                    opacity: 0,
                    pointerEvents: 'none',
                  }}
                />
                <svg
                  ref={shareCopyIconRef}
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{ position: 'absolute' }}
                >
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
                <svg
                  ref={shareCheckIconRef}
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#16a34a"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{ position: 'absolute', opacity: 0 }}
                >
                  <path ref={shareCheckPathRef} d="M20 6 9 17l-5-5" />
                </svg>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Copy Link Toast */}
      {copyToast && createPortal(
        <div className="lm-toast-container" style={{ zIndex: 999999 }}>
          <div className="lm-toast">
            <div className="lm-toast-icon lm-toast-success">
              <Check size={14} strokeWidth={3} />
            </div>
            <span className="lm-toast-msg">Link copied to clipboard</span>
          </div>
        </div>,
        document.body
      )}

      {/* Edit Inspiration Modal */}
      {showEditModal && createPortal(
        <div
          className="taste-share-backdrop"
          style={{ zIndex: 999999 }}
          onClick={() => setShowEditModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Edit inspiration"
        >
          <div className="taste-share-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="taste-share-header">
              <span className="taste-share-title">Edit Inspiration</span>
              <button
                type="button"
                className="taste-detail-header-action-btn"
                onClick={() => setShowEditModal(false)}
                aria-label="Close edit modal"
              >
                <X size={15} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 500, color: '#52525b' }}>
                Category
                <input
                  type="text"
                  value={editCat}
                  onChange={(e) => setEditCat(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: 6,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#f4f4f5',
                    fontSize: 13.5,
                    color: '#111111',
                    outline: 'none',
                  }}
                />
              </label>
              <label style={{ fontSize: 12, fontWeight: 500, color: '#52525b' }}>
                Description
                <textarea
                  rows={4}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  style={{
                    width: '100%',
                    marginTop: 6,
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: 'none',
                    background: '#f4f4f5',
                    fontSize: 13.5,
                    color: '#111111',
                    resize: 'vertical',
                    outline: 'none',
                  }}
                />
              </label>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={async () => {
                  setIsSavingEdit(true);
                  const { error } = await supabase
                    .from('ui_tastes')
                    .update({ description: editDesc, category: editCat })
                    .eq('id', post.id);
                  setIsSavingEdit(false);
                  if (!error) {
                    post.description = editDesc;
                    post.category = editCat;
                    setShowEditModal(false);
                    if (onToast) onToast('Inspiration updated', 'success');
                  } else if (onToast) {
                    onToast(error.message || 'Failed to update', 'error');
                  }
                }}
                style={{
                  marginTop: 4,
                  padding: '10px 16px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#111111',
                  color: '#ffffff',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: isSavingEdit ? 'wait' : 'pointer',
                }}
              >
                {isSavingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Sub-Modal */}
      {showDeleteConfirm && createPortal(
        <div
          className="taste-share-backdrop"
          style={{ zIndex: 999999 }}
          onClick={() => !isDeleting && setShowDeleteConfirm(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Delete inspiration?"
        >
          <div className="taste-share-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <div className="taste-share-header">
              <span className="taste-share-title">Delete inspiration?</span>
              <button
                type="button"
                className="taste-detail-header-action-btn"
                onClick={() => !isDeleting && setShowDeleteConfirm(false)}
                aria-label="Close delete confirmation"
              >
                <X size={15} />
              </button>
            </div>
            <p style={{ fontSize: 13.5, color: '#52525b', lineHeight: 1.5, margin: '0 0 20px' }}>
              Are you sure you want to permanently delete <strong>"{title}"</strong>? This action cannot be undone and will remove associated media safely.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  padding: '9px 16px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#f4f4f5',
                  color: '#111111',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleDeleteConfirm}
                style={{
                  padding: '9px 16px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#dc2626',
                  color: '#ffffff',
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  cursor: isDeleting ? 'wait' : 'pointer',
                }}
              >
                <Trash2 size={14} />
                {isDeleting ? 'Deleting…' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>,
    document.body
  );
}
