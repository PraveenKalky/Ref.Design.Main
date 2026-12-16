import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Trash2 } from 'lucide-react';
import UITasteInput from './UITasteInput';
import UITasteCard from './UITasteCard';
import UITasteDetailModal from './UITasteDetailModal';
import UITasteHero from './UITasteHero';
import UITasteFilterBar, { UI_TASTES_CATEGORIES, SORT_OPTIONS } from './UITasteFilterBar';
import '../../components/card-grid/card-grid.css'; // For reusing card hover states
import './ui-tastes.css';
import '../../components/navbar/login-modal.css'; // Reuse existing toast styles
import { supabase } from '../../lib/supabase';
import { detectPlatform } from '../../utils/platformIcons';
import { deleteMultipleTastesFromDB, parseSocialPost } from '../../utils/tasteActions';
import { getDisplayImageUrl } from '../../utils/mediaUtils';
import { useAuth } from '../../context/AuthContext';
import { ConfirmationModal } from '../../components/modal/Modal';
import { uiSounds } from '@/lib/sounds/ui';
import { useEditorialCurtainScroll } from '@/hooks/useEditorialCurtainScroll';

export default function UITastesPage({ savedItems, toggleSave }) {
  const [posts, setPosts] = useState([]);
  const [isFetching, setIsFetching] = useState(false);
  const [resolvingIds, setResolvingIds] = useState(new Set());
  const [toasts, setToasts] = useState([]);
  const [isExtensionConnected, setIsExtensionConnected] = useState(false);
  const hasNotifiedConnectedRef = useRef(false);

  // Multi-Select & Bulk Deletion State
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  const [isDeletingBulk, setIsDeletingBulk] = useState(false);

  // In-App Post Preview Detail Modal State
  const [activeDetailPost, setActiveDetailPost] = useState(null);

  // Authentication check
  let user = null;
  try {
    const auth = useAuth();
    user = auth?.user;
  } catch (e) {
    user = null;
  }
  const isAuthorized = Boolean(user) || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'));

  // Lock background scroll and body state when bulk delete modal is open
  useEffect(() => {
    if (showBulkDeleteModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      document.body.classList.add('has-modal-open');

      const handleGlobalKeyDown = (e) => {
        if (e.key === 'Escape' && !isDeletingBulk) {
          setShowBulkDeleteModal(false);
        }
      };
      window.addEventListener('keydown', handleGlobalKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        document.body.classList.remove('has-modal-open');
        window.removeEventListener('keydown', handleGlobalKeyDown);
      };
    }
  }, [showBulkDeleteModal, isDeletingBulk]);

  // Discovery Filter State (Category, Type, Tag matching approved layout)
  const gridRef = useRef(null);
  const [activePlatform, setActivePlatform] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedType, setSelectedType] = useState('all');
  const [selectedTag, setSelectedTag] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'popular' | 'oldest'

  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  useEffect(() => {
    const handleConnected = () => {
      setIsExtensionConnected(true);
      if (!hasNotifiedConnectedRef.current) {
        hasNotifiedConnectedRef.current = true;
        addToast('Extension Helper active', 'success');
      }
    };

    const handleDisconnected = () => {
      setIsExtensionConnected(false);
      if (hasNotifiedConnectedRef.current) {
        hasNotifiedConnectedRef.current = false;
        addToast('Extension Helper disconnected', 'error');
      }
    };

    window.addEventListener("REF_DESIGN_EXT_CONNECTED", handleConnected);
    window.addEventListener("REF_DESIGN_EXT_DISCONNECTED", handleDisconnected);
    
    // Synced immediate detection check
    if (document.documentElement.dataset.refDesignExtension === "connected") {
      setIsExtensionConnected(true);
      if (!hasNotifiedConnectedRef.current) {
        hasNotifiedConnectedRef.current = true;
        addToast('Extension Helper active', 'success');
      }
    }

    // Initial fetch
    fetchPosts();

    // Subscribe to real-time changes so the page updates immediately when records change
    const subscription = supabase
      .channel('ui_tastes_changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ui_tastes' }, (payload) => {
        setPosts((currentPosts) => [payload.new, ...currentPosts]);
        migratePlaceholders([payload.new]);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'ui_tastes' }, (payload) => {
        setPosts((currentPosts) => currentPosts.filter(p => p.id !== payload.old.id));
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ui_tastes' }, (payload) => {
        setPosts((currentPosts) => currentPosts.map(p => p.id === payload.new.id ? { ...p, ...payload.new } : p));
      })
      .subscribe();

    return () => {
      window.removeEventListener("REF_DESIGN_EXT_CONNECTED", handleConnected);
      window.removeEventListener("REF_DESIGN_EXT_DISCONNECTED", handleDisconnected);
      supabase.removeChannel(subscription);
    };
  }, []);

  const handleUpdatePost = (postId, updates) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, ...updates };
      }
      return p;
    }));
    setActiveDetailPost(prev => (prev && prev.id === postId ? { ...prev, ...updates } : prev));
  };

  const handleDeletePost = (postId) => {
    setPosts(prev => prev.filter(p => p.id !== postId));
    setActiveDetailPost(prev => (prev && prev.id === postId ? null : prev));
  };

  const scrapeWithExtension = (url, id = null) => {
    return new Promise((resolve, reject) => {
      const requestId = Math.random().toString(36).substring(2, 15);
      
      const handleResponse = (event) => {
        if (event.detail.requestId === requestId) {
          window.removeEventListener("REF_DESIGN_SCRAPE_RESPONSE", handleResponse);
          if (event.detail.success) {
            resolve(event.detail.data);
          } else {
            reject(new Error(event.detail.error));
          }
        }
      };
      
      window.addEventListener("REF_DESIGN_SCRAPE_RESPONSE", handleResponse);
      
      // Dispatch scrape request custom event
      window.dispatchEvent(new CustomEvent("REF_DESIGN_SCRAPE_REQUEST", {
        detail: { url, id, requestId }
      }));

      // 15 seconds request timeout
      setTimeout(() => {
        window.removeEventListener("REF_DESIGN_SCRAPE_RESPONSE", handleResponse);
        reject(new Error("Helper Extension scraper request timed out."));
      }, 15000);
    });
  };

  const fetchPosts = async () => {
    const { data, error } = await supabase
      .from('ui_tastes')
      .select('*')
      .order('created_at', { ascending: false });
      
    if (error) {
      console.error('Error fetching posts:', error);
    } else {
      setPosts(data || []);
      // Trigger migration for existing placeholders in the background
      if (data) {
        migratePlaceholders(data);
      }
    }
  };

  // Helper to migrate existing placeholders
  const migratePlaceholders = async (currentPosts) => {
    const placeholderUrl = 'photo-1618761714954-0b8cd0026356';
    const postsToMigrate = currentPosts.filter(p => 
      !p.media_url || 
      p.media_url.includes(placeholderUrl) ||
      (p.platform === 'Dribbble' && p.media_url.includes('thum.io'))
    );
    
    if (postsToMigrate.length === 0) return;

    // Mark all as resolving immediately
    setResolvingIds(prev => {
      const next = new Set(prev);
      postsToMigrate.forEach(post => next.add(post.id));
      return next;
    });

    for (const post of postsToMigrate) {
      try {
        console.log(`Migrating placeholder for post: ${post.url}`);
        
        let meta;
        if (isExtensionConnected) {
          console.log(`[migrate] Resolving client-side via extension helper for: ${post.url}`);
          meta = await scrapeWithExtension(post.url, post.id);
          
          // Send scraped metadata to Edge Function to bypass client-side RLS limits
          const { data: edgeData, error: edgeError } = await supabase.functions.invoke('telegram-bot', {
            body: { url: post.url, id: post.id, metadata: meta }
          });
          
          if (edgeError) throw edgeError;
        } else {
          // Fall back to serverless function
          const { data: edgeData, error: edgeError } = await supabase.functions.invoke('telegram-bot', {
            body: { url: post.url, id: post.id }
          });
          if (edgeError) throw edgeError;
          meta = edgeData?.data;
        }

        if (meta && meta.mediaUrl) {
          const mediaUrl = meta.mediaUrl;
          const isVideo = !!meta.isVideo;
          const description = meta.description || post.description;
          const username = meta.title || post.username;
          const avatarUrl = meta.avatarUrl || post.avatar_url;

          // Update React state directly
          setPosts(prev => prev.map(p => p.id === post.id ? { ...p, media_url: mediaUrl, is_video: isVideo, description, username, ...(avatarUrl ? { avatar_url: avatarUrl } : {}) } : p));
        }
      } catch (err) {
        console.error('Failed to migrate post:', post.id, err);
      } finally {
        // Remove from resolving
        setResolvingIds(prev => {
          const next = new Set(prev);
          next.delete(post.id);
          return next;
        });
      }
    }
  };

  const handleAddPost = async (url, category) => {
    setIsFetching(true);
    
    try {
      console.log(`[handleAddPost] Processing URL: ${url}`);
      
      let meta;
      if (isExtensionConnected) {
        console.log('[handleAddPost] Extension detected! Scraping metadata client-side...');
        meta = await scrapeWithExtension(url);
        
        // Delegate database insert to Edge Function to bypass client RLS limits
        const { data: edgeData, error: edgeError } = await supabase.functions.invoke('telegram-bot', {
          body: { url, insert: true, category, metadata: meta }
        });
        
        if (edgeError) {
          throw new Error(`Edge Function error: ${edgeError.message}`);
        } else if (edgeData?.status === 'error') {
          throw new Error(`Insert failed: ${edgeData.message}`);
        } else if (edgeData?.status === 'success') {
          uiSounds.success();
          addToast('Post added successfully!', 'success');
          fetchPosts();
        }
      } else {
        // Fall back to serverless function (cloud scraper)
        const { data: edgeData, error: edgeError } = await supabase.functions.invoke('telegram-bot', {
          body: { url, insert: true, category }
        });

        if (edgeError) {
          throw new Error(`Edge Function error: ${edgeError.message}`);
        } else if (edgeData?.status === 'error') {
          throw new Error(`Scraper failed: ${edgeData.message}`);
        } else if (edgeData?.status === 'success') {
          uiSounds.success();
          addToast('Post added successfully!', 'success');
          fetchPosts();
        } else {
          throw new Error('Unexpected response format from serverless worker.');
        }
      }
    } catch (err) {
      console.error('[handleAddPost] Error:', err);
      uiSounds.error();
      addToast(err.message || 'Failed to parse page metadata. Please try again.', 'error');
    } finally {
      setIsFetching(false);
    }
  };

  // Client-side multi-tier filter & sort calculation
  const filteredPosts = React.useMemo(() => {
    let list = [...posts];

    // 1. Source Platform Tab Filter
    if (activePlatform === 'saved') {
      list = list.filter(p => savedItems && savedItems[p.id]);
    } else if (activePlatform === 'upload') {
      list = list.filter(p => p.url && p.url.includes('/manual-upload/'));
    } else if (activePlatform !== 'all') {
      list = list.filter(p => detectPlatform(p.url, p.platform).toLowerCase() === activePlatform.toLowerCase());
    }

    // 2. Category Filter (multi-select or single-select)
    if (selectedCategories && selectedCategories.length > 0) {
      const lowerCats = selectedCategories.map(c => c.toLowerCase());
      list = list.filter(p => {
        const postCat = (p.category || '').toLowerCase();
        const postDesc = (p.description || '').toLowerCase();
        return lowerCats.some(c => postCat === c || postCat.includes(c) || postDesc.includes(c));
      });
    } else if (selectedCategory && selectedCategory !== 'All') {
      const cLower = selectedCategory.toLowerCase();
      list = list.filter(p => {
        const postCat = (p.category || '').toLowerCase();
        const postDesc = (p.description || '').toLowerCase();
        return postCat === cLower || postCat.includes(cLower) || postDesc.includes(cLower);
      });
    }

    // 3. Media Type Filter
    if (selectedType === 'video') {
      list = list.filter(p => Boolean(p.is_video));
    } else if (selectedType === 'image') {
      list = list.filter(p => !p.is_video);
    }

    // 4. Tag Filter
    if (selectedTag) {
      const tagLower = selectedTag.toLowerCase();
      list = list.filter(p => {
        const desc = (p.description || '').toLowerCase();
        const cat = (p.category || '').toLowerCase();
        return desc.includes(tagLower) || cat.includes(tagLower);
      });
    }

    // 5. Keyword Search (Designer / Username / Description / Category)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(p => {
        const username = (p.username || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const platform = (p.platform || '').toLowerCase();
        const cat = (p.category || '').toLowerCase();
        return username.includes(q) || desc.includes(q) || platform.includes(q) || cat.includes(q);
      });
    }

    // 6. Sort
    list.sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.created_at || 0) - new Date(b.created_at || 0);
      }
      if (sortBy === 'popular') {
        return (b.likes || b.views || 0) - (a.likes || a.views || 0) || new Date(b.created_at || 0) - new Date(a.created_at || 0);
      }
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

    return list;
  }, [posts, activePlatform, selectedCategory, selectedCategories, selectedType, selectedTag, searchQuery, sortBy, savedItems]);

  // Dynamic category counts calculated from actual published ui_tastes data, respecting active non-category filters
  const categoryCounts = React.useMemo(() => {
    let baseList = [...posts];

    // 1. Source Platform Tab Filter
    if (activePlatform === 'saved') {
      baseList = baseList.filter(p => savedItems && savedItems[p.id]);
    } else if (activePlatform === 'upload') {
      baseList = baseList.filter(p => p.url && p.url.includes('/manual-upload/'));
    } else if (activePlatform !== 'all') {
      baseList = baseList.filter(p => detectPlatform(p.url, p.platform).toLowerCase() === activePlatform.toLowerCase());
    }

    // 2. Media Type Filter
    if (selectedType === 'video') {
      baseList = baseList.filter(p => Boolean(p.is_video));
    } else if (selectedType === 'image') {
      baseList = baseList.filter(p => !p.is_video);
    }

    // 3. Keyword Search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      baseList = baseList.filter(p => {
        const username = (p.username || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const platform = (p.platform || '').toLowerCase();
        const cat = (p.category || '').toLowerCase();
        return username.includes(q) || desc.includes(q) || platform.includes(q) || cat.includes(q);
      });
    }

    // 4. Calculate dynamic counts for each category
    const counts = {};
    (UI_TASTES_CATEGORIES || []).forEach(cat => {
      const cLower = cat.toLowerCase();
      counts[cat] = baseList.filter(p => {
        const postCat = (p.category || '').toLowerCase();
        const postDesc = (p.description || '').toLowerCase();
        return postCat === cLower || postCat.includes(cLower) || postDesc.includes(cLower);
      }).length;
    });

    return counts;
  }, [posts, activePlatform, selectedType, searchQuery, savedItems]);

  const handleResetFilters = () => {
    setActivePlatform('all');
    setSelectedCategory('All');
    setSelectedCategories([]);
    setSelectedType('all');
    setSelectedTag(null);
    setSearchQuery('');
    setSortBy('newest');
  };

  const savedCount = React.useMemo(() => {
    if (!savedItems) return 0;
    return Object.values(savedItems).filter(Boolean).length;
  }, [savedItems]);

  // Multi-Select Handlers
  const handleToggleSelectMode = () => {
    setIsSelectMode(prev => {
      if (prev) {
        setSelectedIds(new Set());
      }
      return !prev;
    });
  };

  const handleToggleSelect = (postId) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(postId)) {
        next.delete(postId);
        uiSounds.pop();
      } else {
        next.add(postId);
        uiSounds.snap();
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    uiSounds.snap();
    const allIds = filteredPosts.map(p => p.id);
    setSelectedIds(new Set(allIds));
  };

  const handleDeselectAll = () => {
    uiSounds.pop();
    setSelectedIds(new Set());
  };

  const handleOpenBulkDeleteModal = () => {
    if (selectedIds.size === 0) return;
    setShowBulkDeleteModal(true);
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsDeletingBulk(true);

    const postsToDelete = posts.filter(p => selectedIds.has(p.id));
    const count = postsToDelete.length;

    try {
      const { count: deletedCount, error } = await deleteMultipleTastesFromDB(postsToDelete);
      if (error) throw error;

      uiSounds.trash();
      setPosts(prev => prev.filter(p => !selectedIds.has(p.id)));
      setSelectedIds(new Set());
      setIsSelectMode(false);
      setShowBulkDeleteModal(false);
      addToast(`Deleted ${count} ${count === 1 ? 'post' : 'posts'} successfully`, 'success');
    } catch (err) {
      console.error('Error during bulk deletion:', err);
      uiSounds.error();
      addToast('Failed to delete selected posts. Please try again.', 'error');
    } finally {
      setIsDeletingBulk(false);
    }
  };

  useEditorialCurtainScroll(
    gridRef,
    {
      cardSelector: '.taste-card:not(.taste-card-skeleton)',
      mediaSelector: '.taste-card-media-wrapper',
      innerSelector: '.taste-card-image',
      radius: '16px',
      batchMax: 4,
      enabled: filteredPosts.length > 0,
    },
    [
      filteredPosts.length > 0,
      activePlatform,
      selectedCategory,
      selectedCategories.join(','),
      selectedType,
      searchQuery,
      sortBy,
    ]
  );

  return (
    <div className={`ui-tastes-page ${isSelectMode ? 'has-active-select-mode' : ''}`}>
      {/* Full-bleed Editorial Filmstrip Hero */}
      <UITasteHero posts={posts} onOpenDetail={setActiveDetailPost}>
        <UITasteInput 
          onAddPost={handleAddPost} 
          isFetching={isFetching}
          onUploadSuccess={(item) => {
            addToast(`Screenshot inspiration added to ${item?.category || 'feed'}!`, 'success');
            fetchPosts();
          }}
        />
      </UITasteHero>

      <div className="ui-tastes-container">
        {/* Discovery Filter Bar (Exact Approved Layout + Fonts Style without Outlines) */}
        <UITasteFilterBar
          activePlatform={activePlatform}
          setActivePlatform={setActivePlatform}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          selectedCategories={selectedCategories}
          setSelectedCategories={setSelectedCategories}
          selectedType={selectedType}
          setSelectedType={setSelectedType}
          selectedTag={selectedTag}
          setSelectedTag={setSelectedTag}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          sortBy={sortBy}
          setSortBy={setSortBy}
          filteredCount={filteredPosts.length}
          categoryCounts={categoryCounts}
          savedCount={savedCount}
          onResetFilters={handleResetFilters}
          isSelectMode={isSelectMode}
          onToggleSelectMode={isAuthorized ? handleToggleSelectMode : undefined}
          selectedCount={selectedIds.size}
        />

        {filteredPosts.length === 0 ? (
          <div className="ui-tastes-empty-state">
            <p className="ui-tastes-empty-title">No inspirations match your filters</p>
            <p className="ui-tastes-empty-subtitle">
              Try selecting a different platform tab, clearing the search query, or resetting filters.
            </p>
            <button 
              type="button" 
              className="ui-tastes-empty-reset-btn"
              onClick={handleResetFilters}
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="ui-tastes-grid" ref={gridRef}>
            {filteredPosts.map(post => (
              <div key={post.id} className="ui-tastes-grid-item">
                <UITasteCard 
                  post={post} 
                  isSaved={savedItems ? savedItems[post.id] : false}
                  toggleSave={toggleSave}
                  isResolving={resolvingIds.has(post.id)}
                  onUpdatePost={handleUpdatePost}
                  onDeletePost={handleDeletePost}
                  onToast={addToast}
                  isSelectMode={isSelectMode}
                  isSelected={selectedIds.has(post.id)}
                  onToggleSelect={handleToggleSelect}
                  onOpenDetail={setActiveDetailPost}
                />
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Floating Bottom Action Dock (Visible when Select Mode is active) */}
      {isSelectMode && (
        <div className="taste-bulk-dock-container">
          <div className="taste-bulk-dock">
            <div className="taste-bulk-dock-info">
              <span className="taste-bulk-dock-badge">{selectedIds.size}</span>
              <span className="taste-bulk-dock-label">
                {selectedIds.size === 1 ? 'item selected' : 'items selected'}
              </span>
            </div>

            <div className="taste-bulk-dock-divider" />

            <div className="taste-bulk-dock-actions">
              {selectedIds.size < filteredPosts.length ? (
                <button
                  type="button"
                  className="taste-bulk-dock-btn secondary"
                  onClick={handleSelectAllFiltered}
                  title="Select all currently visible posts"
                >
                  Select All ({filteredPosts.length})
                </button>
              ) : (
                <button
                  type="button"
                  className="taste-bulk-dock-btn secondary"
                  onClick={handleDeselectAll}
                  title="Deselect all posts"
                >
                  Deselect All
                </button>
              )}

              <button
                type="button"
                className="taste-bulk-dock-btn secondary"
                onClick={() => {
                  setSelectedIds(new Set());
                  setIsSelectMode(false);
                }}
                title="Exit selection mode"
              >
                Cancel
              </button>

              <button
                type="button"
                className="taste-bulk-dock-btn danger"
                disabled={selectedIds.size === 0}
                onClick={handleOpenBulkDeleteModal}
                title={selectedIds.size === 0 ? "Select posts to delete" : `Delete ${selectedIds.size} posts`}
              >
                <Trash2 size={14} />
                <span>Delete {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal (Standardized) */}
      <ConfirmationModal
        isOpen={showBulkDeleteModal}
        onClose={() => setShowBulkDeleteModal(false)}
        onConfirm={handleConfirmBulkDelete}
        title={`Delete ${selectedIds.size} ${selectedIds.size === 1 ? 'Post' : 'Posts'}?`}
        description={`Are you sure you want to permanently delete ${selectedIds.size === 1 ? 'this post' : `these ${selectedIds.size} posts`} and their associated media? This action cannot be undone.`}
        confirmText={`Delete ${selectedIds.size} ${selectedIds.size === 1 ? 'Post' : 'Posts'}`}
        confirmIcon={<Trash2 size={15} style={{ marginRight: 6 }} />}
        isLoading={isDeletingBulk}
        loadingText="Deleting…"
        size="md"
      >
        {/* Visual Thumbnail Strip of Target Posts */}
        <div className="taste-bulk-previews-strip" style={{ marginBottom: 20 }}>
          {posts.filter(p => selectedIds.has(p.id)).slice(0, 10).map(p => {
            const previewImg = getDisplayImageUrl(p.thumbnail_url || p.media_url);
            const { displayName } = parseSocialPost(p);
            return (
              <div key={p.id} className="taste-bulk-preview-item" title={displayName}>
                {previewImg ? (
                  <img src={previewImg} alt={displayName} />
                ) : (
                  <div className="taste-bulk-preview-placeholder">
                    {displayName ? displayName.charAt(0).toUpperCase() : 'P'}
                  </div>
                )}
              </div>
            );
          })}
          {selectedIds.size > 10 && (
            <div className="taste-bulk-preview-more">
              +{selectedIds.size - 10}
            </div>
          )}
        </div>
      </ConfirmationModal>

      {/* UI Taste Detail Modal (In-App Post Preview) */}
      <UITasteDetailModal
        post={activeDetailPost}
        isOpen={Boolean(activeDetailPost)}
        onClose={() => setActiveDetailPost(null)}
        isSaved={activeDetailPost && savedItems ? Boolean(savedItems[activeDetailPost.id]) : false}
        toggleSave={toggleSave}
        onDeletePost={(deletedId) => {
          handleDeletePost(deletedId);
          setActiveDetailPost(null);
        }}
        onToast={addToast}
        isAuthorized={isAuthorized}
      />

      {/* Toast Notification Container */}
      <div className="lm-toast-container" style={{ zIndex: 999999 }}>
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              className="lm-toast"
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
              transition={{ duration: 0.3, ease: 'backOut' }}
            >
              <div className={`lm-toast-icon lm-toast-${toast.type}`}>
                {toast.type === 'success' ? <Check size={14} strokeWidth={3} /> : <X size={14} strokeWidth={3} />}
              </div>
              <span className="lm-toast-msg">{toast.message}</span>
              <button className="lm-toast-close" onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}>
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
