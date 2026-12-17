import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import HeroContent from './HeroContent';
import { ClotheslineGallery } from '@/components/tweakit/clothesline-gallery/adapters/react/ClotheslineGallery.js';
import baseOptions from '@/components/tweakit/clothesline-gallery/clothesline-gallery.options.js';
import '@/components/tweakit/clothesline-gallery/src/styles.css';
import { supabase } from '../../lib/supabase';
import { isVideoMedia } from '../../utils/mediaUtils';
import './hero.css';

const DEFAULT_SECTION_IMAGES = [
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb-original-59680ddc290b409b2da6e4aae03b4a9-f1e3xl.jpg',
    alt: 'Dribble Hero section',
  },
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb-original-96d9228bca02311c205ad9ed91c8b35-bvymqa.jpg',
    alt: 'Cryptocurrency Website Design Hero section',
  },
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb---m2mzuc.jpg',
    alt: 'Sign In section',
  },
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb-9caff64b6b74985662630ee2d86e0bbd-1--u7qdsr.jpg',
    alt: 'Sign Mobile section',
  },
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb-screenshot-2026-10-12-at-10-34-03-pm-97wdxo.jpg',
    alt: 'Crypto Dashboard Search Modal section',
  },
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb-f720f94f97ab5933db092bf5ab98bda1-unsezc.jpg',
    alt: 'Health Hero section',
  },
  {
    src: 'https://ciquazqdnbwsxuomdmci.supabase.co/storage/v1/object/public/submissions/thumbnails/thumb-f3182adac4020451dc7d5e3a6774d22f-c7icoo.jpg',
    alt: 'Crypto Dashboard section',
  },
];

const Hero = () => {
  const [sectionImages, setSectionImages] = useState(DEFAULT_SECTION_IMAGES);
  const [galleryReady, setGalleryReady] = useState(false);
  const stageRef = useRef(null);

  const handleGalleryReady = useCallback(() => {
    setGalleryReady(true);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const fetchSectionImages = async () => {
      try {
        const { data } = await supabase
          .from('website_sections')
          .select('section_title, section_type, image_url, thumbnail_url, media, status')
          .order('created_at', { ascending: false })
          .limit(20);

        if (!isMounted || !data) return;

        const resolved = [];
        for (const sec of data) {
          if (sec.status === 'Draft') continue;
          const cover = Array.isArray(sec.media) && sec.media.length > 0
            ? (sec.media.find((m) => m.isCover) || sec.media[0])
            : null;
          const url = cover?.thumbnailUrl || sec.thumbnail_url || cover?.url || sec.image_url;
          if (!url || isVideoMedia(url)) continue;
          resolved.push({
            src: url,
            alt: sec.section_title || sec.section_type || 'Website section reference',
          });
          if (resolved.length === 7) break;
        }

        if (isMounted && resolved.length === 7) {
          setSectionImages((prev) =>
            prev.every((item, idx) => item.src === resolved[idx].src) ? prev : resolved
          );
        }
      } catch {
        // Keep initial uploaded website_sections thumbnails on error.
      }
    };

    fetchSectionImages();
    return () => { isMounted = false; };
  }, []);

  const galleryOptions = useMemo(() => {
    const count = sectionImages.length;
    return {
      ...baseOptions,
      imageCount: count,
      printWidth: 300,
      printHeight: 244,
      cornerRadius: 0,
      spacing: 102,
      lineSag: 230,
      swing: 24,
      settleTime: 2.3,
      imageUrls: sectionImages.map((item) => item.src),
      imageAlt: sectionImages.map((item) => item.alt),
    };
  }, [sectionImages]);

  useEffect(() => {
    if (!galleryReady || !stageRef.current) return;

    const mm = gsap.matchMedia();

    mm.add(
      {
        reduceMotion: '(prefers-reduced-motion: reduce)',
        hasHover: '(hover: hover) and (pointer: fine)',
      },
      (context) => {
        const { reduceMotion, hasHover } = context.conditions;
        const stageEl = stageRef.current;
        const galleryEl = stageEl?.querySelector('.clothesline-gallery');
        const cordEl = stageEl?.querySelector('.clothesline-gallery__cord');
        const images = stageEl?.querySelectorAll('.clothesline-gallery__image');
        if (!galleryEl || !images?.length) return;

        let glideTween = null;
        let resumeCall = null;
        let breezeTween = null;
        let activePrint = null;
        let activeImg = null;
        let rotXTo = null;
        let rotYTo = null;

        if (!reduceMotion) {
          if (cordEl) {
            gsap.from(cordEl, {
              autoAlpha: 0,
              duration: 0.6,
              ease: 'power2.out',
              clearProps: 'visibility',
            });
          }

          gsap.from(images, {
            y: -26,
            scale: 0.92,
            rotationX: 10,
            autoAlpha: 0,
            duration: 0.8,
            ease: 'back.out(1.3)',
            stagger: { amount: 0.45, from: 'center' },
            clearProps: 'y,scale,rotationX,visibility',
          });

          gsap.set(images, { transformOrigin: '50% 0%' });
          breezeTween = gsap.to(images, {
            rotation: (i) => (i % 2 === 0 ? 1.15 : -1.15),
            duration: 2.6,
            ease: 'sine.inOut',
            repeat: -1,
            yoyo: true,
            stagger: { each: 0.3, from: 'center' },
          });
        }

        const startGlide = () => {
          if (reduceMotion) return;
          const max = Math.max(0, galleryEl.scrollHeight - galleryEl.clientHeight);
          if (max <= 0) return;
          const cur = galleryEl.scrollTop;
          const goingEnd = cur < max * 0.5;
          const targetTop = goingEnd ? max : 0;
          const distRatio = Math.abs(targetTop - cur) / max;

          glideTween?.kill();
          glideTween = gsap.to(galleryEl, {
            scrollTop: targetTop,
            duration: Math.max(2, 24 * distRatio),
            ease: 'sine.inOut',
            onComplete: () => {
              glideTween = gsap.to(galleryEl, {
                scrollTop: goingEnd ? 0 : max,
                duration: 24,
                ease: 'sine.inOut',
                repeat: -1,
                yoyo: true,
              });
            },
          });
        };

        const pauseGlide = () => {
          resumeCall?.kill();
          glideTween?.kill();
          glideTween = null;
        };

        const scheduleResume = () => {
          if (reduceMotion) return;
          resumeCall?.kill();
          resumeCall = gsap.delayedCall(2.0, startGlide);
        };

        if (!reduceMotion) {
          resumeCall = gsap.delayedCall(1.1, startGlide);
        }

        const resetCard = (img) => {
          if (!img) return;
          gsap.to(img, {
            scale: 1,
            y: 0,
            rotationX: 0,
            rotationY: 0,
            opacity: 1,
            duration: 0.55,
            ease: 'elastic.out(1, 0.55)',
            overwrite: 'auto',
          });
        };

        const onPointerEnter = () => {
          pauseGlide();
          breezeTween?.pause();
        };

        const onPointerDown = () => {
          pauseGlide();
        };

        const onWheel = () => {
          pauseGlide();
          scheduleResume();
        };

        const onPointerOver = (e) => {
          if (!hasHover || reduceMotion) return;
          const print = e.target.closest?.('.clothesline-gallery__print');
          if (!print || print === activePrint) return;

          if (activeImg) resetCard(activeImg);
          activePrint = print;
          activeImg = print.querySelector('.clothesline-gallery__image');
          if (!activeImg) return;

          const allImgs = stageEl.querySelectorAll('.clothesline-gallery__image');
          allImgs.forEach((img) => {
            if (img === activeImg) return;
            gsap.to(img, {
              opacity: 0.72,
              scale: 0.97,
              duration: 0.35,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          });

          gsap.to(activeImg, {
            scale: 1.07,
            y: -10,
            opacity: 1,
            duration: 0.38,
            ease: 'power3.out',
            overwrite: 'auto',
          });

          rotYTo = gsap.quickTo(activeImg, 'rotationY', { duration: 0.32, ease: 'power3.out' });
          rotXTo = gsap.quickTo(activeImg, 'rotationX', { duration: 0.32, ease: 'power3.out' });
        };

        const onPointerMove = (e) => {
          if (!hasHover || reduceMotion || !activePrint || !rotXTo || !rotYTo) return;
          const rect = activePrint.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          rotYTo(nx * 14);
          rotXTo(-ny * 12);
        };

        const onPointerOut = (e) => {
          if (!activePrint) return;
          if (e.relatedTarget && activePrint.contains(e.relatedTarget)) return;
          resetCard(activeImg);
          activePrint = null;
          activeImg = null;
          rotXTo = null;
          rotYTo = null;
        };

        const onPointerLeave = () => {
          activePrint = null;
          activeImg = null;
          rotXTo = null;
          rotYTo = null;
          const allImgs = stageEl.querySelectorAll('.clothesline-gallery__image');
          if (allImgs.length) {
            gsap.to(allImgs, {
              scale: 1,
              y: 0,
              rotationX: 0,
              rotationY: 0,
              opacity: 1,
              duration: 0.45,
              ease: 'power3.out',
              overwrite: 'auto',
            });
          }
          breezeTween?.play();
          scheduleResume();
        };

        galleryEl.addEventListener('pointerenter', onPointerEnter);
        galleryEl.addEventListener('pointerdown', onPointerDown);
        galleryEl.addEventListener('wheel', onWheel, { passive: true });
        galleryEl.addEventListener('pointerover', onPointerOver);
        galleryEl.addEventListener('pointermove', onPointerMove);
        galleryEl.addEventListener('pointerout', onPointerOut);
        galleryEl.addEventListener('pointerleave', onPointerLeave);

        return () => {
          pauseGlide();
          breezeTween?.kill();
          galleryEl.removeEventListener('pointerenter', onPointerEnter);
          galleryEl.removeEventListener('pointerdown', onPointerDown);
          galleryEl.removeEventListener('wheel', onWheel);
          galleryEl.removeEventListener('pointerover', onPointerOver);
          galleryEl.removeEventListener('pointermove', onPointerMove);
          galleryEl.removeEventListener('pointerout', onPointerOut);
          galleryEl.removeEventListener('pointerleave', onPointerLeave);
        };
      },
      stageRef,
    );

    return () => mm.revert();
  }, [galleryReady]);

  return (
    <section className="hero hero--clothesline">
      <div className="hero-center-content hero-center-content--above">
        <HeroContent />
      </div>
      <div className="hero-clothesline-stage" ref={stageRef}>
        <ClotheslineGallery
          options={galleryOptions}
          onReady={handleGalleryReady}
          style={{ width: '100%', height: '100%' }}
        />
      </div>
    </section>
  );
};

export default Hero;
