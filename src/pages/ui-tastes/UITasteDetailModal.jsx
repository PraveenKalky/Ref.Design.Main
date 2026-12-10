import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Bookmark, ExternalLink, Trash2, Edit2, X, Calendar, Tag, ShieldCheck, Heart, MessageCircle } from 'lucide-react';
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
import './UITasteDetailModal.css';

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
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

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
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.classList.remove('has-modal-open');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, showDeleteConfirm, onClose]);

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
  const isVideo = Boolean(post.is_video || isVideoMedia(mediaUrl));
  const displayImage = getDisplayImageUrl(mediaUrl);

  const formattedDate = post.created_at
    ? new Date(post.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : null;

  const handleOpenSource = () => {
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
      if (onToast) onToast('Failed to delete post: ' + (error.message || 'error'), 'error');
      setIsDeleting(false);
    } else {
      if (onDeletePost) onDeletePost(post.id);
      if (onToast) onToast('Inspiration deleted successfully');
      setShowDeleteConfirm(false);
      onClose();
    }
  };

  return createPortal(
    <div className="taste-detail-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="taste-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* Close Button Top Right */}
        <button
          type="button"
          className="taste-detail-close-btn"
          onClick={onClose}
          aria-label="Close details"
        >
          <X size={18} />
        </button>

        <div className="taste-detail-content">
          {/* Media Container */}
          <div className="taste-detail-media-wrap">
            {isVideo ? (
              <video
                src={mediaUrl}
                poster={post.thumbnail_url || undefined}
                className="taste-detail-media"
                controls
                autoPlay
                playsInline
                loop
              />
            ) : (
              <img
                src={displayImage || mediaUrl}
                alt={title}
                className="taste-detail-media"
              />
            )}
          </div>

          {/* Details Sidebar / Panel */}
          <div className="taste-detail-info">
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
                <span className="taste-detail-platform-pill">
                  <PlatformIcon platform={displayPlatform} url={post.url} size={15} />
                  <span>{displayPlatform}</span>
                </span>
                <button
                  type="button"
                  className="taste-detail-sidebar-close-btn"
                  onClick={onClose}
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

            {/* Action Bar */}
            <div className="taste-detail-actions">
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

              <button
                type="button"
                className={`taste-detail-btn taste-detail-btn-save ${isSaved ? 'is-saved' : ''}`}
                onClick={() => toggleSave && toggleSave(post.id)}
              >
                <Bookmark size={15} className={isSaved ? 'save-icon-filled' : ''} />
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>

              {isAuthorized && (
                <>
                  <button
                    type="button"
                    className="taste-detail-btn taste-detail-btn-edit"
                    onClick={() => {
                      onClose();
                      if (onEdit) onEdit();
                    }}
                    title="Edit inspiration"
                  >
                    <Edit2 size={15} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    className="taste-detail-btn taste-detail-btn-delete"
                    onClick={() => setShowDeleteConfirm(true)}
                    title="Delete inspiration"
                  >
                    <Trash2 size={15} />
                    <span>Delete</span>
                  </button>
                </>
              )}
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
