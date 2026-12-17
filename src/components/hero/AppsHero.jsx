import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  EXPERIMENTS,
  PALETTES,
  CROSS_VIDEO_URL,
  DEFAULT_DARK_BASE,
  DEFAULT_LIGHT_BASE,
  PITCH_RATIO,
  TOTAL_CARDS,
  buildImageUrl,
  randomScrambleCode,
  wrapStripX,
  cardPt,
  getGridRect,
  playBlip,
} from './vektorData';
import {
  BG_VERTEX_SHADER,
  BG_FRAGMENT_SHADER,
  CARD_VERTEX_SHADER,
  CARD_FRAGMENT_SHADER,
  GLASS_VERTEX_SHADER,
  GLASS_FRAGMENT_SHADER,
} from './vektorShaders';
import './appsHero.css';

const OVERLAY_BLOCKS = Array.from({ length: 35 }, (_, idx) => idx);

const AppsHero = () => {
  const heroRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const titleRef = useRef(null);
  const labelsRef = useRef([]);
  const audioCtxRef = useRef(null);
  const closeTimerRef = useRef(null);

  const [isGrid, setIsGrid] = useState(false);
  const [sfxOn, setSfxOn] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activePalette, setActivePalette] = useState(null);
  const [selectedExp, setSelectedExp] = useState(null);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [blockDelays, setBlockDelays] = useState([]);
  const [isLightTheme, setIsLightTheme] = useState(
    () => document.documentElement.getAttribute('data-theme') === 'light'
  );

  // Mutable refs accessed inside the WebGL rAF loop without re-initializing WebGL
  const stateRef = useRef({
    target: 0,
    pos: 0,
    gridTarget: 0,
    gridProgress: 0,
    sfxOn: false,
    activeIdx: 0,
    hoveredMeshIdx: -1,
    activePalette: null,
    isLight: isLightTheme,
    retriggerGridReveal: false,
    scrambleTick: 0,
    lastTitleWasScramble: false,
  });

  useEffect(() => {
    stateRef.current.sfxOn = sfxOn;
  }, [sfxOn]);

  useEffect(() => {
    stateRef.current.gridTarget = isGrid ? 1 : 0;
    stateRef.current.retriggerGridReveal = true;
  }, [isGrid]);

  useEffect(() => {
    stateRef.current.activePalette = activePalette;
  }, [activePalette]);

  // Sync with Ref.Design global [data-theme="light" | "dark"]
  useEffect(() => {
    const syncTheme = () => {
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      setIsLightTheme(light);
      stateRef.current.isLight = light;
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  const openDetail = useCallback((expIdx) => {
    const exp = EXPERIMENTS[expIdx];
    if (!exp) return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (stateRef.current.sfxOn) {
      playBlip(audioCtxRef, 440, 0.06, 0.04);
    }
    setBlockDelays(OVERLAY_BLOCKS.map(() => 300 + Math.random() * 700));
    setSelectedExp({ ...exp, number: expIdx + 1 });
    setOverlayOpen(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setOverlayOpen(true));
    });
  }, []);

  const closeDetail = useCallback(() => {
    setOverlayOpen(false);
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = setTimeout(() => {
      setSelectedExp(null);
      closeTimerRef.current = null;
    }, 700);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Esc key closes overlay
  useEffect(() => {
    if (!selectedExp) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeDetail();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedExp, closeDetail]);

  const handleToggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    if (next) {
      playBlip(audioCtxRef, 660, 0.05, 0.04);
    }
  };

  const handleCrossClick = () => {
    const jumpCards = 3 + Math.floor(Math.random() * 4); // 3-6 cards ahead
    stateRef.current.target += jumpCards * PITCH_RATIO;
    if (stateRef.current.sfxOn) {
      playBlip(audioCtxRef, 220, 0.07, 0.045);
    }
  };

  const handleSelectPalette = (name) => {
    setActivePalette((prev) => (prev === name ? null : name));
  };

  // Main WebGL lifecycle (Three.js r128)
  useEffect(() => {
    const container = heroRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return undefined;

    let disposed = false;
    let rafId = null;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.autoClear = false;

    const getSize = () => {
      const rect = container.getBoundingClientRect();
      return {
        W: Math.max(1, rect.width),
        H: Math.max(1, rect.height),
      };
    };

    let { W, H } = getSize();
    const dpr = renderer.getPixelRatio();
    renderer.setSize(W, H, false);

    const renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(W * dpr)),
      Math.max(1, Math.floor(H * dpr)),
      {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        format: THREE.RGBAFormat,
        depthBuffer: false,
        stencilBuffer: false,
      }
    );

    // Orthographic camera in CSS pixels (top = 0, bottom = H)
    const camera = new THREE.OrthographicCamera(0, W, 0, H, -10, 10);
    camera.position.z = 1;

    // Pass 1A: Background scene
    const bgScene = new THREE.Scene();
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const initialBase = stateRef.current.isLight ? DEFAULT_LIGHT_BASE : DEFAULT_DARK_BASE;
    const bgUniforms = {
      uBase: { value: new THREE.Vector3(...initialBase) },
      uTime: { value: 0 },
    };
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgMat = new THREE.ShaderMaterial({
      vertexShader: BG_VERTEX_SHADER,
      fragmentShader: BG_FRAGMENT_SHADER,
      uniforms: bgUniforms,
      depthTest: false,
      depthWrite: false,
    });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgScene.add(bgMesh);

    // Pass 1B: Card strip scene (30 meshes = 3 copies x 10 experiments)
    const cardsScene = new THREE.Scene();
    const cardGeo = new THREE.PlaneGeometry(1, 1, 48, 1);
    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin('anonymous');

    const textures = EXPERIMENTS.map((exp, idx) => {
      const url = buildImageUrl(exp.id, 800);
      const texMeta = {
        texture: null,
        loaded: false,
        aspect: 0.68,
      };
      const tex = texLoader.load(
        url,
        (loadedTex) => {
          if (disposed) {
            loadedTex.dispose();
            return;
          }
          loadedTex.minFilter = THREE.LinearFilter;
          loadedTex.magFilter = THREE.LinearFilter;
          loadedTex.generateMipmaps = false;
          loadedTex.needsUpdate = true;
          texMeta.loaded = true;
          if (loadedTex.image && loadedTex.image.width && loadedTex.image.height) {
            texMeta.aspect = loadedTex.image.width / loadedTex.image.height;
          }
          // Update all 3 meshes sharing this experiment texture
          for (let c = 0; c < 3; c += 1) {
            const mIdx = c * EXPERIMENTS.length + idx;
            const m = cardMeshes[mIdx];
            if (m) {
              m.material.uniforms.uLoaded.value = 1.0;
              m.material.uniforms.uTexAspect.value = texMeta.aspect;
            }
          }
        },
        undefined,
        () => {
          // Keep flat dark fallback if image fails
        }
      );
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      texMeta.texture = tex;
      return texMeta;
    });

    const cardMeshes = [];
    const cardRuntime = [];
    const span = TOTAL_CARDS * PITCH_RATIO;

    for (let i = 0; i < TOTAL_CARDS; i += 1) {
      const expIdx = i % EXPERIMENTS.length;
      const texMeta = textures[expIdx];
      const uXInit = wrapStripX(i * PITCH_RATIO, span);
      const gr = getGridRect(expIdx, W, H);

      const mat = new THREE.ShaderMaterial({
        vertexShader: CARD_VERTEX_SHADER,
        fragmentShader: CARD_FRAGMENT_SHADER,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uX: { value: uXInit },
          uRes: { value: new THREE.Vector2(W, H) },
          uS: { value: 1.0 },
          uGrid: { value: 0.0 },
          uGR: { value: new THREE.Vector4(gr.x, gr.y, gr.w, gr.h) },
          uMobile: { value: W < 760 ? 1.0 : 0.0 },
          uTex: { value: texMeta.texture },
          uTexAspect: { value: texMeta.aspect },
          uLoaded: { value: texMeta.loaded ? 1.0 : 0.0 },
          uRev: { value: 0.0 },
          uSeed: { value: i * 17.31 + 1.13 },
          uHover: { value: 0.0 },
          uAlpha: { value: 1.0 },
        },
      });

      const mesh = new THREE.Mesh(cardGeo, mat);
      mesh.frustumCulled = false;
      cardsScene.add(mesh);
      cardMeshes.push(mesh);

      cardRuntime.push({
        uX: uXInit,
        wasVisible: Math.abs(uXInit) < 0.62,
        revealStart: null,
        introDone: false,
        hoverLerp: 0,
        scaleLerp: 1,
      });
    }

    // Pass 2: Full-screen glass-rim post-process
    const glassScene = new THREE.Scene();
    const glassCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const glassGeo = new THREE.PlaneGeometry(2, 2);
    const glassUniforms = {
      uScene: { value: renderTarget.texture },
      uRes: { value: new THREE.Vector2(W * dpr, H * dpr) },
      uTime: { value: 0 },
      uLightTheme: { value: stateRef.current.isLight ? 1.0 : 0.0 },
    };
    const glassMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERTEX_SHADER,
      fragmentShader: GLASS_FRAGMENT_SHADER,
      uniforms: glassUniforms,
      depthTest: false,
      depthWrite: false,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassScene.add(glassMesh);

    // ResizeObserver scoped to .hero
    const handleResize = () => {
      const next = getSize();
      W = next.W;
      H = next.H;
      const curDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(curDpr);
      renderer.setSize(W, H, false);
      renderTarget.setSize(
        Math.max(1, Math.floor(W * curDpr)),
        Math.max(1, Math.floor(H * curDpr))
      );

      camera.left = 0;
      camera.right = W;
      camera.top = 0;
      camera.bottom = H;
      camera.updateProjectionMatrix();

      glassUniforms.uRes.value.set(W * curDpr, H * curDpr);

      const mobileFlag = W < 760 ? 1.0 : 0.0;
      for (let i = 0; i < TOTAL_CARDS; i += 1) {
        const u = cardMeshes[i].material.uniforms;
        u.uRes.value.set(W, H);
        u.uMobile.value = mobileFlag;
        const gr = getGridRect(i % EXPERIMENTS.length, W, H);
        u.uGR.value.set(gr.x, gr.y, gr.w, gr.h);
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Pointer / drag / hover / click picking
    const pointerState = {
      isDown: false,
      startX: 0,
      startY: 0,
      startTarget: 0,
      moved: false,
      clientX: -9999,
      clientY: -9999,
    };

    const pickCard = (clientX, clientY) => {
      const rect = container.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      if (px < 0 || py < 0 || px > rect.width || py > rect.height) return -1;

      const gridVal = stateRef.current.gridProgress;
      const limit = gridVal > 0.5 ? EXPERIMENTS.length : TOTAL_CARDS;

      // Check closest to center first so overlapping edges prefer frontmost
      for (let i = 0; i < limit; i += 1) {
        const rt = cardRuntime[i];
        if (gridVal < 0.1 && Math.abs(rt.uX) > 0.72) continue;
        const gr = getGridRect(i % EXPERIMENTS.length, W, H);
        const tl = cardPt(rt.uX, -0.5, 0, W, H, rt.scaleLerp, gridVal, gr);
        const br = cardPt(rt.uX, 0.5, 1, W, H, rt.scaleLerp, gridVal, gr);
        if (px >= tl.x && px <= br.x && py >= tl.y && py <= br.y) {
          return i;
        }
      }
      return -1;
    };

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      // Do not hijack clicks on UI buttons or video cross
      if (e.target.closest('button, a, .vl-cross-btn')) return;
      pointerState.isDown = true;
      pointerState.startX = e.clientX;
      pointerState.startY = e.clientY;
      pointerState.startTarget = stateRef.current.target;
      pointerState.moved = false;
      container.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      pointerState.clientX = e.clientX;
      pointerState.clientY = e.clientY;

      if (pointerState.isDown) {
        const dx = e.clientX - pointerState.startX;
        const dy = e.clientY - pointerState.startY;
        if (Math.hypot(dx, dy) > 5) {
          pointerState.moved = true;
        }
        if (stateRef.current.gridTarget < 0.5) {
          stateRef.current.target = pointerState.startTarget - (dx / W) * 1.1;
        }
      }

      if (!e.target.closest('button, a, .vl-cross-btn')) {
        const hit = pickCard(e.clientX, e.clientY);
        stateRef.current.hoveredMeshIdx = hit;
        container.style.cursor = hit >= 0 ? 'pointer' : pointerState.isDown ? 'grabbing' : '';
      } else {
        stateRef.current.hoveredMeshIdx = -1;
        container.style.cursor = '';
      }
    };

    const onPointerUp = (e) => {
      if (!pointerState.isDown) return;
      const wasClick = !pointerState.moved;
      pointerState.isDown = false;
      container.releasePointerCapture?.(e.pointerId);
      container.style.cursor = stateRef.current.hoveredMeshIdx >= 0 ? 'pointer' : '';

      if (wasClick) {
        const hit = pickCard(e.clientX, e.clientY);
        if (hit >= 0) {
          openDetail(hit % EXPERIMENTS.length);
        }
      }
    };

    const onPointerLeave = () => {
      stateRef.current.hoveredMeshIdx = -1;
      if (!pointerState.isDown) {
        container.style.cursor = '';
      }
    };

    // Wheel: horizontal wheel or Shift+wheel drives the strip; vertical deltaY scrolls the page normally
    const onWheel = (e) => {
      if (stateRef.current.gridTarget > 0.5) return;
      const useHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (useHorizontal || e.shiftKey) {
        e.preventDefault();
        const delta = useHorizontal ? e.deltaX : e.deltaY;
        const mul = W < 760 ? 2.0 : 1.0;
        stateRef.current.target += delta * 0.00042 * mul;
      }
    };

    // Arrow keys when hero is visible in viewport
    const onKeyDown = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const rect = container.getBoundingClientRect();
      if (rect.bottom < 100 || rect.top > window.innerHeight) return;
      if (stateRef.current.gridTarget > 0.5) return;

      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const snapped =
        Math.round(stateRef.current.target / PITCH_RATIO) * PITCH_RATIO + dir * PITCH_RATIO;
      stateRef.current.target = snapped;
    };

    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('pointerleave', onPointerLeave);
    container.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);

    // Start render loop after document.fonts.ready
    let startTime = performance.now();
    let prevTime = startTime;

    const tick = (now) => {
      if (disposed) return;
      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const elapsed = (now - startTime) / 1000;

      const st = stateRef.current;

      // Eased inertia: pos += (target - pos) * (1 - (1 - 0.12)^(dt*30))
      const easeFactor = 1 - Math.pow(1 - 0.12, dt * 30);
      st.pos += (st.target - st.pos) * easeFactor;

      // Grid morph progress: 1 - 0.88^(dt*60)
      const gridEase = 1 - Math.pow(0.88, dt * 60);
      st.gridProgress += (st.gridTarget - st.gridProgress) * gridEase;

      // Retrigger block reveal on LIST/GRID toggle
      if (st.retriggerGridReveal) {
        st.retriggerGridReveal = false;
        for (let i = 0; i < TOTAL_CARDS; i += 1) {
          cardRuntime[i].revealStart = now + Math.random() * 120;
          cardRuntime[i].introDone = true;
        }
      }

      // Lerp background base color at 5% per frame
      const pal = st.activePalette
        ? PALETTES.find((p) => p.name === st.activePalette)
        : null;
      const targetArr = pal
        ? st.isLight
          ? pal.lightRgb
          : pal.rgb
        : st.isLight
        ? DEFAULT_LIGHT_BASE
        : DEFAULT_DARK_BASE;
      const baseLerp = 1 - Math.pow(0.95, dt * 60);
      bgUniforms.uBase.value.x += (targetArr[0] - bgUniforms.uBase.value.x) * baseLerp;
      bgUniforms.uBase.value.y += (targetArr[1] - bgUniforms.uBase.value.y) * baseLerp;
      bgUniforms.uBase.value.z += (targetArr[2] - bgUniforms.uBase.value.z) * baseLerp;
      bgUniforms.uTime.value = elapsed;

      glassUniforms.uTime.value = elapsed;
      glassUniforms.uLightTheme.value +=
        ((st.isLight ? 1.0 : 0.0) - glassUniforms.uLightTheme.value) * baseLerp;

      // Update cards, detect center card, update DOM labels
      let bestMeshIdx = 0;
      let bestAbsX = Infinity;

      for (let i = 0; i < TOTAL_CARDS; i += 1) {
        const uX = wrapStripX(i * PITCH_RATIO - st.pos, span);
        const rt = cardRuntime[i];
        rt.uX = uX;

        const absX = Math.abs(uX);
        if (absX < bestAbsX) {
          bestAbsX = absX;
          bestMeshIdx = i;
        }

        const isVisible = absX < 0.62;
        if (isVisible && !rt.wasVisible && rt.introDone) {
          rt.revealStart = now + Math.random() * 120;
        }
        rt.wasVisible = isVisible;

        // Intro reveal vs re-entry reveal (750 ms)
        let rev = 1.0;
        if (!rt.introDone) {
          rev = Math.max(0, Math.min(1, (elapsed - 0.2 - absX * 0.8) / 0.9));
          if (elapsed > 1.8) {
            rt.introDone = true;
          }
        } else if (rt.revealStart !== null) {
          rev = Math.max(0, Math.min(1, (now - rt.revealStart) / 750));
          if (rev >= 1) {
            rt.revealStart = null;
          }
        }

        // Hover state
        const isHovered = st.hoveredMeshIdx === i ? 1.0 : 0.0;
        rt.hoverLerp += (isHovered - rt.hoverLerp) * 0.18;
        rt.scaleLerp = 1.0 + 0.015 * rt.hoverLerp;

        // In grid mode, only first 10 meshes stay visible
        const copyAlpha = i < EXPERIMENTS.length ? 1.0 : Math.max(0, 1.0 - st.gridProgress * 3.0);

        const u = cardMeshes[i].material.uniforms;
        u.uX.value = uX;
        u.uRev.value = rev;
        u.uHover.value = rt.hoverLerp;
        u.uS.value = rt.scaleLerp;
        u.uGrid.value = st.gridProgress;
        u.uAlpha.value = copyAlpha;

        // Update DOM label position & tilt from cardPt CPU mirror
        const labelEl = labelsRef.current[i];
        if (labelEl) {
          const isGridCopy = i < EXPERIMENTS.length;
          const showInStrip = absX < 0.68;
          const labelOpacity = isGridCopy
            ? showInStrip || st.gridProgress > 0.02
              ? 1 - st.gridProgress
              : 0
            : showInStrip
            ? Math.max(0, 1 - st.gridProgress * 3.0)
            : 0;

          if (labelOpacity <= 0.01) {
            labelEl.style.opacity = '0';
          } else {
            const gr = getGridRect(i % EXPERIMENTS.length, W, H);
            const pLeft = cardPt(uX, -0.5, 0, W, H, rt.scaleLerp, st.gridProgress, gr);
            const pRight = cardPt(uX, 0.5, 0, W, H, rt.scaleLerp, st.gridProgress, gr);
            const angleDeg =
              (Math.atan2(pRight.y - pLeft.y, pRight.x - pLeft.x) * 180) / Math.PI;
            const lx = pLeft.x + 2;
            const ly = pLeft.y - 0.006 * H;
            labelEl.style.opacity = String(labelOpacity);
            labelEl.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(
              1
            )}px, 0) translateY(-100%) rotate(${angleDeg.toFixed(2)}deg)`;
          }
        }
      }

      // Center card change -> update tick & play 1400 Hz blip
      const nextCenterIdx = bestMeshIdx % EXPERIMENTS.length;
      if (nextCenterIdx !== st.activeIdx) {
        st.activeIdx = nextCenterIdx;
        setActiveIdx(nextCenterIdx);
        if (st.sfxOn && st.gridTarget < 0.5) {
          playBlip(audioCtxRef, 1400, 0.035, 0.028);
        }
      }

      // Title scramble while |target - pos| > 0.004
      const velocity = Math.abs(st.target - st.pos);
      if (titleRef.current) {
        if (velocity > 0.004) {
          st.scrambleTick += 1;
          if (st.scrambleTick % 3 === 0 || !st.lastTitleWasScramble) {
            titleRef.current.textContent = randomScrambleCode();
            st.lastTitleWasScramble = true;
          }
        } else if (st.lastTitleWasScramble || titleRef.current.textContent !== EXPERIMENTS[nextCenterIdx].label) {
          titleRef.current.textContent = EXPERIMENTS[nextCenterIdx].label;
          st.lastTitleWasScramble = false;
        }
      }

      // Modulate spinning cross video playbackRate with scroll speed
      if (videoRef.current && videoRef.current.readyState >= 2) {
        const rate = 1.0 + Math.min(4.0, velocity * 22.0);
        if (Math.abs(videoRef.current.playbackRate - rate) > 0.05) {
          videoRef.current.playbackRate = rate;
        }
      }

      // Render Pass 1 into renderTarget: clear -> background -> cards
      renderer.setRenderTarget(renderTarget);
      renderer.clear();
      renderer.render(bgScene, bgCamera);
      renderer.render(cardsScene, camera);

      // Render Pass 2 to screen: glass-rim post-process
      renderer.setRenderTarget(null);
      renderer.render(glassScene, glassCamera);

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (disposed) return;
      startTime = performance.now();
      prevTime = startTime;
      rafId = requestAnimationFrame(tick);
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startLoop);
    } else {
      startLoop();
    }

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);

      bgGeo.dispose();
      bgMat.dispose();
      cardGeo.dispose();
      cardMeshes.forEach((m) => m.material.dispose());
      textures.forEach((t) => t.texture?.dispose());
      glassGeo.dispose();
      glassMat.dispose();
      renderTarget.dispose();
      renderer.dispose();

      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [openDetail]);

  return (
    <section
      className={`hero vl-hero ${isLightTheme ? 'vl-theme-light' : 'vl-theme-dark'}`}
      ref={heroRef}
      aria-label="Interactive curved WebGL gallery"
    >
      <canvas className="vl-canvas" ref={canvasRef} />

      {/* Card labels positioned by CPU mirror of vertex shader */}
      <div className="vl-labels-layer" aria-hidden="true">
        {Array.from({ length: TOTAL_CARDS }, (_, i) => {
          const exp = EXPERIMENTS[i % EXPERIMENTS.length];
          return (
            <span
              key={i}
              className="vl-card-label"
              ref={(el) => {
                labelsRef.current[i] = el;
              }}
            >
              {exp.label}
            </span>
          );
        })}
      </div>

      {/* Hero-scoped LIST/GRID control */}
      <button
        type="button"
        className="vl-ui-link vl-grid-btn"
        onClick={() => setIsGrid((g) => !g)}
      >
        {isGrid ? 'LIST' : 'GRID'}
      </button>

      {/* Spinning cross video */}
      <button
        type="button"
        className={`vl-cross-btn ${isGrid ? 'vl-faded' : ''}`}
        onClick={handleCrossClick}
        aria-label="Advance gallery"
      >
        <video
          ref={videoRef}
          className="vl-cross-video"
          src={CROSS_VIDEO_URL}
          autoPlay
          muted
          loop
          playsInline
          crossOrigin="anonymous"
        />
      </button>

      {/* Giant scrambling title */}
      <h1
        ref={titleRef}
        className={`vl-title ${isGrid ? 'vl-faded' : ''}`}
      >
        {EXPERIMENTS[0].label}
      </h1>

      {/* 1px rule + sliding index tick */}
      <div className={`vl-rule ${isGrid ? 'vl-faded' : ''}`} aria-hidden="true">
        <span
          className="vl-rule-tick"
          style={{ left: `${(activeIdx / 9) * 100}%` }}
        />
      </div>

      {/* Hero-scoped SFX toggle */}
      <button
        type="button"
        className="vl-ui-link vl-sfx-btn"
        onClick={handleToggleSfx}
        aria-pressed={sfxOn}
      >
        <svg
          className="vl-speaker-icon"
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2.5 6H5.5L9 3V13L5.5 10H2.5V6Z"
            fill="currentColor"
          />
          {sfxOn && (
            <>
              <path
                d="M11 5.5C11.8 6.3 12.2 7.1 12.2 8C12.2 8.9 11.8 9.7 11 10.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M12.9 3.8C14.2 5 14.8 6.4 14.8 8C14.8 9.6 14.2 11 12.9 12.2"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
        <span>SFX</span>
      </button>

      {/* Hero-scoped background palette selector */}
      <div className="vl-palette-list" role="group" aria-label="Stage background palette">
        {PALETTES.map((pal) => {
          const isActive = activePalette === pal.name;
          return (
            <button
              key={pal.name}
              type="button"
              className={`vl-palette-item ${isActive ? 'active' : ''}`}
              onClick={() => handleSelectPalette(pal.name)}
            >
              {isActive ? `▪ ${pal.name}` : pal.name}
            </button>
          );
        })}
      </div>

      {/* Experiment Detail Overlay */}
      {selectedExp && (
        <div
          className={`vl-overlay ${overlayOpen ? 'open' : ''} ${
            isLightTheme ? 'vl-theme-light' : 'vl-theme-dark'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={selectedExp.label}
        >
          <button
            type="button"
            className="vl-ui-link vl-overlay-close"
            onClick={closeDetail}
          >
            CLOSE
          </button>

          <div className="vl-overlay-grid">
            <div className="vl-overlay-media">
              <img
                src={buildImageUrl(selectedExp.id, 1100)}
                alt={selectedExp.label}
                crossOrigin="anonymous"
              />
              <div className="vl-overlay-blocks" aria-hidden="true">
                {OVERLAY_BLOCKS.map((idx) => (
                  <span
                    key={idx}
                    className={`vl-overlay-block ${overlayOpen ? 'vanish' : ''}`}
                    style={{ transitionDelay: `${blockDelays[idx] ?? 400}ms` }}
                  />
                ))}
              </div>
            </div>

            <div className="vl-overlay-copy">
              <div className="vl-overlay-num">
                EXPERIMENT {String(selectedExp.number).padStart(2, '0')}
              </div>
              <h2 className="vl-overlay-title">{selectedExp.label}</h2>
              <p className="vl-overlay-desc">{selectedExp.description}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default AppsHero;
