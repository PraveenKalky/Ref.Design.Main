import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(ScrollTrigger, CustomEase);
if (!CustomEase.get('studioOut')) {
  CustomEase.create('studioOut', '0.16, 1, 0.3, 1');
}

/**
 * Applies a smooth, soft Editorial Curtain Wipe (1x Studio speed) via GSAP ScrollTrigger.
 *
 * Animates only the card wrapper (`y: 24 -> 0`, `autoAlpha: 0 -> 1`) and soft
 * bottom curtain (`clipPath: inset(20% 0% 0% 0%) -> inset(0%)`) without scaling
 * down inner images, preventing any thumbnail shrinking, re-rasterization, or
 * height glitching.
 */
export function useEditorialCurtainScroll(containerRef, config = {}, deps = []) {
  const {
    cardSelector = '.card-container',
    mediaSelector = null,
    radius = '24px',
    start = 'top 92%',
    enabled = true,
  } = config;

  useLayoutEffect(() => {
    const container = containerRef?.current;
    if (!enabled || !container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let refreshTimer = null;
    let remainingCount = 0;
    let resizeObserver = null;
    let preloaderListener = null;
    let disposed = false;

    const scheduleRefresh = () => {
      if (disposed || remainingCount <= 0) return;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (!disposed && remainingCount > 0) {
          ScrollTrigger.refresh();
        }
      }, 160);
    };

    let lastHeight = container.offsetHeight || 0;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        const nextHeight = container.offsetHeight || 0;
        if (nextHeight > lastHeight + 24) {
          lastHeight = nextHeight;
          scheduleRefresh();
        }
      });
      resizeObserver.observe(container);
    }

    const ctx = gsap.context(() => {
      const rawCards = Array.from(container.querySelectorAll(cardSelector));
      if (rawCards.length === 0) return;

      // Sort visually (top -> left) so multi-column masonry flows smoothly row-by-row
      const allCards = rawCards
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .sort((a, b) =>
          Math.abs(a.rect.top - b.rect.top) > 16
            ? a.rect.top - b.rect.top
            : a.rect.left - b.rect.left
        )
        .map((entry) => entry.el);

      const collectMedia = (list) =>
        mediaSelector
          ? list.map((c) => c.querySelector(mediaSelector)).filter(Boolean)
          : [];

      const setCssTransitionOverride = (elements, suspend) => {
        elements.forEach((el) => {
          if (!el || !el.style) return;
          if (suspend) {
            el.style.transition = 'none';
          } else {
            el.style.removeProperty('transition');
          }
        });
      };

      if (prefersReduced) {
        gsap.set([...allCards, ...collectMedia(allCards)], { clearProps: 'all' });
        return;
      }

      const aboveCards = [];
      const triggerCards = [];

      allCards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom < 0) {
          aboveCards.push(card);
        } else {
          triggerCards.push(card);
        }
      });

      if (aboveCards.length > 0) {
        gsap.set([...aboveCards, ...collectMedia(aboveCards)], {
          autoAlpha: 1,
          clearProps: 'clipPath,transform,transition',
        });
      }

      if (triggerCards.length === 0) return;
      remainingCount = triggerCards.length;

      const triggerMedia = collectMedia(triggerCards);
      setCssTransitionOverride([...triggerCards, ...triggerMedia], true);

      if (triggerMedia.length > 0) {
        gsap.set(triggerCards, { autoAlpha: 0, y: 24 });
        gsap.set(triggerMedia, { clipPath: `inset(20% 0% 0% 0% round ${radius})` });
      } else {
        gsap.set(triggerCards, {
          autoAlpha: 0,
          y: 22,
          clipPath: `inset(18% 0% 0% 0% round ${radius})`,
        });
      }

      const playReveal = (batch) => {
        if (disposed || batch.length === 0) return;

        remainingCount = Math.max(0, remainingCount - batch.length);
        if (remainingCount === 0 && resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }

        const batchMedia = collectMedia(batch);
        const allAffected = [...batch, ...batchMedia];

        const releaseCssTransitions = () => {
          setCssTransitionOverride(allAffected, false);
        };

        if (batchMedia.length > 0) {
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            duration: 0.78,
            stagger: 0.05,
            ease: 'studioOut',
            overwrite: 'auto',
            clearProps: 'transform',
            onComplete: releaseCssTransitions,
          });
          gsap.to(batchMedia, {
            clipPath: `inset(0% 0% 0% 0% round ${radius})`,
            duration: 0.86,
            stagger: 0.05,
            ease: 'studioOut',
            overwrite: 'auto',
            clearProps: 'clipPath',
          });
        } else {
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            clipPath: `inset(0% 0% 0% 0% round ${radius})`,
            duration: 0.82,
            stagger: 0.05,
            ease: 'studioOut',
            overwrite: 'auto',
            clearProps: 'clipPath,transform',
            onComplete: releaseCssTransitions,
          });
        }
      };

      const startTriggers = () => {
        if (disposed) return;
        ScrollTrigger.batch(triggerCards, {
          interval: 0.07,
          batchMax: 16,
          start,
          once: true,
          onEnter: playReveal,
        });
        scheduleRefresh();
      };

      if (document.body?.dataset?.preloaderDone === '0') {
        preloaderListener = () => {
          preloaderListener = null;
          window.requestAnimationFrame(startTriggers);
        };
        window.addEventListener('ref-preloader-done', preloaderListener, { once: true });
      } else {
        startTriggers();
      }
    }, containerRef);

    return () => {
      disposed = true;
      if (preloaderListener) {
        window.removeEventListener('ref-preloader-done', preloaderListener);
      }
      if (refreshTimer) window.clearTimeout(refreshTimer);
      if (resizeObserver) resizeObserver.disconnect();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}
