import React, { useMemo } from 'react';
import { HeroCarousel } from '@/components/ui/hero-carousel';
import { getDisplayImageUrl, isVideoMedia } from '../../utils/mediaUtils';
import {
  parseSocialPost,
  getCleanTasteTitle,
  formatStatCount,
} from '../../utils/tasteActions';
import './UITasteHero.css';

const FALLBACK_SLIDES = [
  {
    id: 'fallback-1',
    title: 'One Standard.\nCurated Craft.',
    image:
      'https://pub-45c4a3d9611041d08fe82d52599b72b0.r2.dev/primary-showcase-assets/celestial-light-figure.jpg',
    credit: 'BY REF.DESIGN.',
    meta: ['UI/UX TASTES', 'CURATED FEED'],
    accent: '#2f7bff',
  },
  {
    id: 'fallback-2',
    title: 'Prismatic\nInterfaces',
    image:
      'https://pub-45c4a3d9611041d08fe82d52599b72b0.r2.dev/primary-showcase-assets/prismatic-rift-anime.jpg',
    credit: 'BY REF.DESIGN.',
    meta: ['DRIBBBLE', 'FEATURED'],
    accent: '#7b61ff',
  },
  {
    id: 'fallback-3',
    title: 'Indigo\nSystems',
    image:
      'https://pub-45c4a3d9611041d08fe82d52599b72b0.r2.dev/primary-showcase-assets/indigo-liquid-marble.jpg',
    credit: 'BY REF.DESIGN.',
    meta: ['BEHANCE', 'DESIGN'],
    accent: '#4356c8',
  },
];

/** Formats a post title into at most two balanced lines for the hero reveal. */
function formatHeroTitle(rawTitle) {
  const cleaned = (rawTitle || 'Curated\nInspiration')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').filter(Boolean);
  if (words.length <= 1) return cleaned;

  const limited = words.slice(0, 4);
  const mid = Math.ceil(limited.length / 2);
  const line1 = limited.slice(0, mid).join(' ');
  const line2 = limited.slice(mid).join(' ');
  return line2 ? `${line1}\n${line2}` : line1;
}

/** Picks a displayable image URL for a post (preferring static thumbnail over video). */
function resolveHeroPostImage(post) {
  if (!post) return null;
  if (post.thumbnail_url && !isVideoMedia(post.thumbnail_url)) {
    return getDisplayImageUrl(post.thumbnail_url);
  }
  if (
    post.media_url &&
    !isVideoMedia(post.media_url) &&
    !post.media_url.includes('photo-1618761714954-0b8cd0026356')
  ) {
    return getDisplayImageUrl(post.media_url);
  }
  return null;
}

/**
 * UITasteHero:
 * Full-bleed filmstrip editorial hero backed by `@/components/ui/hero-carousel`
 * and live UI/UX Tastes posts, paired with the submission bar below.
 */
export default function UITasteHero({ posts = [], onOpenDetail, children }) {
  const { items, postById } = useMemo(() => {
    const map = new Map();
    const mapped = [];

    for (const post of posts) {
      if (mapped.length >= 9) break;
      const img = resolveHeroPostImage(post);
      if (!img) continue;

      const {
        displayName,
        likes,
        formattedDate,
        relativeDate,
        displayPlatform,
      } = parseSocialPost(post);

      const meta = [
        displayPlatform ? displayPlatform.toUpperCase() : null,
        likes ? `${formatStatCount(likes)} LIKES` : null,
        (relativeDate || formattedDate || '').toUpperCase() || null,
      ].filter(Boolean);

      map.set(post.id, post);
      mapped.push({
        id: post.id,
        title: formatHeroTitle(getCleanTasteTitle(post)),
        image: img,
        credit: displayName ? `BY ${displayName.toUpperCase()}.` : undefined,
        meta: meta.length ? meta : undefined,
      });
    }

    return {
      items: mapped.length > 0 ? mapped : FALLBACK_SLIDES,
      postById: map,
    };
  }, [posts]);

  const handleActiveClick = (item) => {
    if (!onOpenDetail) return;
    const matchedPost = postById.get(item.id);
    if (matchedPost) {
      onOpenDetail(matchedPost);
    }
  };

  return (
    <section className="ui-taste-hero">
      <div className="ui-taste-hero-carousel-stage">
        <HeroCarousel
          key={items.length > 0 && items[0].id !== 'fallback-1' ? 'live' : 'fallback'}
          items={items}
          defaultIndex={0}
          brand="ONE STANDARD · EVERY UI/UX INSPIRATION"
          autoplay={true}
          pauseOnHover={false}
          enableWheel={false}
          autoplayDelay={3800}
          onActiveClick={handleActiveClick}
        />
      </div>

      {/* Subtitle & Submission Bar Area */}
      <div className="ui-taste-hero-bottom">
        <p className="ui-taste-hero-subtitle">
          Curated digital craft from the best designers on Dribbble, Behance, X, and Instagram.
        </p>

        {/* Existing Paste URL + Category + Add Post component */}
        <div className="ui-taste-hero-input-anchor">
          {children}
        </div>
      </div>

      {/* Full-width divider line */}
      <div className="ui-taste-hero-divider" />
    </section>
  );
}
