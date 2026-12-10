import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import './footer.css';

const DESKTOP_BREAKPOINT = 991;
const ALPHA_LEVELS = [0.25, 0.5, 0.75, 1];
const CANVAS_HEIGHT_MULTIPLIER = 2.5;
const MOUSE_IDLE_MS = 100;

const FOOTER_COLUMNS = [
  {
    title: 'Explore',
    links: [
      { label: 'Websites', to: '/websites' },
      { label: 'Sections', to: '/sections' },
      { label: 'Fonts', to: '/fonts' },
      { label: 'UI/UX Tastes', to: '/ui-tastes' },
      { label: 'Skills', to: '/skills' },
      { label: 'Landing Pages', to: '/sections' },
      { label: 'Hero Sections', to: '/sections' },
      { label: 'Pricing Pages', to: '/sections' },
    ],
  },
  {
    title: 'Categories',
    links: [
      { label: 'SaaS', to: '/search-results?q=SaaS' },
      { label: 'Portfolio', to: '/search-results?q=Portfolio' },
      { label: 'Agency', to: '/search-results?q=Agency' },
      { label: 'E-Commerce', to: '/search-results?q=E-Commerce' },
      { label: 'Fintech', to: '/search-results?q=Fintech' },
      { label: 'AI & Tech', to: '/search-results?q=AI' },
      { label: 'Editorial', to: '/search-results?q=Editorial' },
      { label: 'Minimal', to: '/search-results?q=Minimal' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'UI Kits', to: '/search-results?q=UI+Kits' },
      { label: 'Design Systems', to: '/search-results?q=Design+Systems' },
      { label: 'Icons & Mockups', to: '/search-results?q=Mockups' },
      { label: 'Submit', to: '/submit' },
      { label: 'Changelog', to: '/changelog' },
      { label: 'About', to: '/' },
    ],
  },
  {
    title: 'Popular Stacks',
    links: [
      { label: 'React', to: '/search-results?q=React' },
      { label: 'Next.js', to: '/search-results?q=Next.js' },
      { label: 'Webflow', to: '/search-results?q=Webflow' },
      { label: 'Framer', to: '/search-results?q=Framer' },
      { label: 'Tailwind CSS', to: '/search-results?q=Tailwind+CSS' },
      { label: 'GSAP', to: '/search-results?q=GSAP' },
      { label: 'Three.js', to: '/search-results?q=Three.js' },
      { label: 'View all', to: '/websites', muted: true },
    ],
  },
  {
    title: 'Popular Tags',
    links: [
      { label: 'Minimalism', to: '/search-results?q=Minimalism' },
      { label: 'Typography', to: '/search-results?q=Typography' },
      { label: 'Brutalism', to: '/search-results?q=Brutalism' },
      { label: 'Glassmorphism', to: '/search-results?q=Glassmorphism' },
      { label: 'Dark Mode', to: '/search-results?q=Dark+Mode' },
      { label: 'Bento Grid', to: '/search-results?q=Bento+Grid' },
      { label: 'Motion Design', to: '/search-results?q=Motion+Design' },
      { label: 'View all', to: '/ui-tastes', muted: true },
    ],
  },
  {
    title: 'Popular Fonts',
    links: [
      { label: 'Neue Montreal', to: '/fonts/1' },
      { label: 'PP Fragment', to: '/fonts/2' },
      { label: 'Right Grotesk', to: '/fonts/3' },
      { label: 'Mori', to: '/fonts/4' },
      { label: 'Pangram Sans', to: '/fonts/5' },
      { label: 'Editorial New', to: '/fonts/7' },
      { label: 'Inter', to: '/fonts' },
      { label: 'View all', to: '/fonts', muted: true },
    ],
  },
  {
    title: 'Styles & Colors',
    links: [
      { label: 'Monochrome', to: '/search-results?q=Monochrome' },
      { label: 'Dark', to: '/search-results?q=Dark' },
      { label: 'Light & Clean', to: '/search-results?q=Clean' },
      { label: 'Gradient', to: '/search-results?q=Gradient' },
      { label: 'Vibrant', to: '/search-results?q=Vibrant' },
      { label: 'Pastel', to: '/search-results?q=Pastel' },
      { label: 'Neon', to: '/search-results?q=Neon' },
      { label: 'View all', to: '/websites', muted: true },
    ],
  },
];

const LEGAL_LINKS = [
  { label: 'Support', to: '/submit' },
  { label: 'Privacy Policy', to: '/changelog' },
  { label: 'Terms of Service', to: '/changelog' },
];

function WaveText({ text }) {
  return (
    <span className="footer-wave-text" aria-hidden="true">
      {[...text].map((ch, idx) => (
        <span key={`${ch}-${idx}`} className="footer-wave-char-wrap">
          <span className="footer-wave-char-stack" style={{ '--i': idx }}>
            <span>{ch === ' ' ? '\u00A0' : ch}</span>
            <span>{ch === ' ' ? '\u00A0' : ch}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

function parseCssColorToRgb(colorStr) {
  if (!colorStr) return [17, 17, 17];
  const trimmed = colorStr.trim();
  if (trimmed.startsWith('#')) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    const num = parseInt(hex, 16);
    if (!Number.isNaN(num)) {
      return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
    }
  }
  const match = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (match) {
    return [Number(match[1]), Number(match[2]), Number(match[3])];
  }
  return [17, 17, 17];
}

function getThemeRgb() {
  const rootStyle = getComputedStyle(document.documentElement);
  const varVal = rootStyle.getPropertyValue('--dv-text').trim();
  if (varVal) return parseCssColorToRgb(varVal);
  return document.documentElement.getAttribute('data-theme') === 'dark'
    ? [240, 240, 240]
    : [17, 17, 17];
}

function drawWordmarkForSampling(ctx, wordmarkEl, canvasRect, dpr) {
  const text = wordmarkEl.textContent || 'Ref.Design';
  const cs = getComputedStyle(wordmarkEl);
  const fontSize = parseFloat(cs.fontSize) * dpr;
  const fontWeight = cs.fontWeight || '700';
  const fontFamily = cs.fontFamily || "'PolySans Neutral', 'PolySans Trial', sans-serif";
  const letterSpacing =
    cs.letterSpacing && cs.letterSpacing !== 'normal'
      ? parseFloat(cs.letterSpacing) * dpr
      : 0;

  const textRect = wordmarkEl.getBoundingClientRect();
  const offsetX = (textRect.left - canvasRect.left) * dpr;
  const offsetY = (textRect.top - canvasRect.top) * dpr;
  const boxW = textRect.width * dpr;
  const boxH = textRect.height * dpr;

  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = '#ffffff';
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${letterSpacing}px`;
  }

  const metrics = ctx.measureText(text);
  const centerX = offsetX + boxW / 2;
  let baselineY = offsetY + boxH / 2;
  if (
    typeof metrics.fontBoundingBoxAscent === 'number' &&
    typeof metrics.fontBoundingBoxDescent === 'number'
  ) {
    ctx.textBaseline = 'alphabetic';
    baselineY =
      offsetY + (boxH + metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
  } else {
    ctx.textBaseline = 'middle';
  }

  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx || letterSpacing === 0) {
    ctx.fillText(text, centerX, baselineY);
  } else {
    // Fallback for browsers without CanvasRenderingContext2D.letterSpacing
    let totalW = 0;
    for (let i = 0; i < text.length; i++) {
      totalW += ctx.measureText(text[i]).width + (i < text.length - 1 ? letterSpacing : 0);
    }
    let cursorX = centerX - totalW / 2;
    ctx.textAlign = 'left';
    for (let i = 0; i < text.length; i++) {
      ctx.fillText(text[i], cursorX, baselineY);
      cursorX += ctx.measureText(text[i]).width + letterSpacing;
    }
  }
  ctx.restore();

  const pad = Math.ceil(fontSize * 0.25);
  return {
    minX: Math.max(0, Math.floor(offsetX - pad)),
    maxX: Math.min(ctx.canvas.width, Math.ceil(offsetX + boxW + pad)),
    minY: Math.max(0, Math.floor(offsetY - pad)),
    maxY: Math.min(ctx.canvas.height, Math.ceil(offsetY + boxH + pad))
  };
}

export default function Footer() {
  const containerRef = useRef(null);
  const wordmarkRef = useRef(null);
  const canvasRef = useRef(null);
  const [isParticleReady, setIsParticleReady] = useState(false);

  useEffect(() => {
    const el = wordmarkRef.current;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!el || !container) return;

    const fit = () => {
      const available = container.clientWidth - 48; // 24px padding each side
      el.style.fontSize = '10px';
      let low = 10, high = 800, mid;
      while (low <= high) {
        mid = Math.floor((low + high) / 2);
        el.style.fontSize = mid + 'px';
        if (el.scrollWidth <= available) {
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      el.style.fontSize = high + 'px';
    };

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!canvas || prefersReducedMotion) {
      const resizeObserver = new ResizeObserver(fit);
      resizeObserver.observe(container);
      if (document.fonts) {
        document.fonts.ready.then(fit);
      }
      fit();
      return () => resizeObserver.disconnect();
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = window.devicePixelRatio || 1;
    let particles = [];
    let buckets = [[], [], [], []];
    let themeRgb = getThemeRgb();
    let isTicking = false;
    let isVisible = false;
    let isSettled = false;
    let lastSignature = '';

    const mouse = {
      radius: 3000 * dpr,
      actualRadius: Math.sqrt(3000 * dpr),
      x: -1000,
      y: -1000,
      isActive: false,
      timeout: null
    };

    const rebuildParticles = (force = false) => {
      if (window.innerWidth <= DESKTOP_BREAKPOINT) {
        particles = [];
        buckets = [[], [], [], []];
        lastSignature = '';
        setIsParticleReady(false);
        return;
      }

      dpr = window.devicePixelRatio || 1;
      const wrapW = container.clientWidth;
      const wrapH = container.clientHeight;
      if (!wrapW || !wrapH) return;

      const computedFontSize = getComputedStyle(el).fontSize;
      const signature = `${wrapW}x${wrapH}@${dpr}:${computedFontSize}`;
      if (!force && signature === lastSignature && particles.length > 0) {
        return;
      }
      lastSignature = signature;

      const cssW = wrapW;
      const cssH = wrapH * CANVAS_HEIGHT_MULTIPLIER;
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      mouse.radius = 3000 * dpr;
      mouse.actualRadius = Math.sqrt(mouse.radius);

      const canvasRect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const bounds = drawWordmarkForSampling(ctx, el, canvasRect, dpr);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const gap = Math.max(1, Math.round(4 * dpr));
      const nextParticles = [];
      const nextBuckets = [[], [], [], []];
      const { data } = imageData;
      const width = canvas.width;
      const height = canvas.height;

      for (let y = bounds.minY; y < bounds.maxY; y += gap) {
        for (let x = bounds.minX; x < bounds.maxX; x += gap) {
          const idx = 4 * (y * width + x);
          const alpha = data[idx + 3];
          if (alpha > 20) {
            const bucketIdx = Math.min(3, Math.floor((alpha / 255) * 4));
            const p = {
              originX: x,
              originY: y,
              x: Math.random() * width,
              y: Math.random() * height,
              vx: 0,
              vy: 0,
              ease: 0.04 + 0.04 * Math.random(),
              targetEase: 0.2 + 0.2 * Math.random(),
              friction: 0.8 + 0.15 * Math.random(),
              bucket: bucketIdx
            };
            nextParticles.push(p);
            nextBuckets[bucketIdx].push(p);
          }
        }
      }

      particles = nextParticles;
      buckets = nextBuckets;
      isSettled = false;
      setIsParticleReady(particles.length > 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const radius = dpr; // particle size = 2 * dpr => radius = dpr
      const [r, g, bCol] = themeRgb;

      for (let b = 0; b < buckets.length; b++) {
        const list = buckets[b];
        if (list.length === 0) continue;
        ctx.fillStyle = `rgba(${r}, ${g}, ${bCol}, ${ALPHA_LEVELS[b]})`;
        ctx.beginPath();
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          ctx.moveTo(p.x + radius, p.y);
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    const tick = () => {
      if (particles.length === 0) return;
      if (isSettled && !mouse.isActive) return;

      const dt = Math.min(gsap.ticker.deltaRatio(60), 2);
      let allSettled = !mouse.isActive;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (mouse.isActive) {
          const dx = mouse.x - p.x;
          const dy = mouse.y - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < mouse.radius) {
            p.ease = p.targetEase;
            const dist = Math.sqrt(distSq);
            const force =
              -((mouse.actualRadius - dist) / mouse.actualRadius) *
              150 *
              (0.5 + Math.random());
            if (dist > 0.0001) {
              p.vx += (dx / dist) * force + (Math.random() - 0.5);
              p.vy += (dy / dist) * force + (Math.random() - 0.5);
            } else {
              const angle = Math.random() * Math.PI * 2;
              p.vx += Math.cos(angle) * force;
              p.vy += Math.sin(angle) * force;
            }
          }
        }

        const frictionFactor = dt === 1 ? p.friction : Math.pow(p.friction, dt);
        const easeFactor = dt === 1 ? p.ease : 1 - Math.pow(1 - p.ease, dt);

        p.vx *= frictionFactor;
        p.vy *= frictionFactor;
        p.x += p.vx + (p.originX - p.x) * easeFactor;
        p.y += p.vy + (p.originY - p.y) * easeFactor;

        if (
          allSettled &&
          (Math.abs(p.vx) > 0.01 ||
            Math.abs(p.vy) > 0.01 ||
            Math.abs(p.originX - p.x) > 0.05 ||
            Math.abs(p.originY - p.y) > 0.05)
        ) {
          allSettled = false;
        }
      }

      if (allSettled) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x = p.originX;
          p.y = p.originY;
          p.vx = 0;
          p.vy = 0;
        }
        isSettled = true;
      }

      drawFrame();
    };

    const syncTicker = () => {
      if (isVisible && particles.length > 0 && !isTicking) {
        isTicking = true;
        gsap.ticker.add(tick);
      } else if ((!isVisible || particles.length === 0) && isTicking) {
        isTicking = false;
        gsap.ticker.remove(tick);
      }
    };

    const handleLayoutUpdate = (forceRebuild = false) => {
      fit();
      rebuildParticles(forceRebuild);
      syncTicker();
    };

    const handleMouseMove = (e) => {
      if (!isVisible || particles.length === 0) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) * dpr;
      mouse.y = (e.clientY - rect.top) * dpr;
      mouse.isActive = true;
      isSettled = false;
      clearTimeout(mouse.timeout);
      mouse.timeout = setTimeout(() => {
        mouse.isActive = false;
      }, MOUSE_IDLE_MS);
    };

    const handleMouseLeave = () => {
      mouse.isActive = false;
      clearTimeout(mouse.timeout);
    };

    const resizeObserver = new ResizeObserver(() => handleLayoutUpdate(false));
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isVisible = entry.isIntersecting;
        syncTicker();
      });
    });
    intersectionObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      themeRgb = getThemeRgb();
      if (particles.length > 0) {
        isSettled = false;
        if (isVisible) drawFrame();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class']
    });

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    if (document.fonts) {
      document.fonts.ready.then(() => handleLayoutUpdate(true));
    }
    handleLayoutUpdate(true);

    return () => {
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      clearTimeout(mouse.timeout);
      if (isTicking) {
        gsap.ticker.remove(tick);
      }
    };
  }, []);

  const handleBackToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-main-grid">
          <div className="footer-brand-col">
            <Link
              to="/"
              className="footer-brand-link"
              onClick={handleBackToTop}
              aria-label="Ref.Design home"
            >
              <span className="footer-brand-mark" aria-hidden="true">RD</span>
              <span className="footer-brand-name">Ref.Design</span>
            </Link>
            <p className="footer-tagline">
              Curated web design inspiration, sections &amp; typography.
            </p>
          </div>

          <div className="footer-nav-grid" aria-label="Footer navigation">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title} className="footer-col">
                <h4 className="footer-col-title">{column.title}</h4>
                <ul className="footer-col-list">
                  {column.links.map((item) => (
                    <li key={item.label}>
                      <Link
                        to={item.to}
                        aria-label={item.label}
                        className={
                          item.muted
                            ? 'footer-col-link footer-col-link--muted'
                            : 'footer-col-link'
                        }
                      >
                        <WaveText text={item.label} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="footer-meta-bar">
          <p className="footer-copyright">
            &copy; Ref.Design {new Date().getFullYear()}. All rights reserved.
          </p>

          <div className="footer-meta-right">
            {LEGAL_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                aria-label={item.label}
                className="footer-meta-link"
              >
                <WaveText text={item.label} />
              </Link>
            ))}

            <button
              type="button"
              className="footer-back-to-top"
              onClick={handleBackToTop}
              aria-label="Back to top"
              title="Back to top"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 19V5" />
                <path d="M5 12l7-7 7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="footer-big-text-wrap" ref={containerRef}>
        <canvas
          className="footer-particle-canvas"
          ref={canvasRef}
          aria-hidden="true"
        />
        <span
          className={`footer-big-text${isParticleReady ? ' is-particle-active' : ''}`}
          aria-hidden="true"
          ref={wordmarkRef}
        >
          Ref.Design
        </span>
      </div>
    </footer>
  );
}
