import React, { useEffect, useRef } from 'react';
import Matter from 'matter-js';
import TextPill from './TextPill';
import CircularToken from './CircularToken';
import { PILE_ITEMS } from '../data/pileConfig';

const FIXED_STEP_MS = 1000 / 60;
const WALL_THICKNESS = 120;
const STAGGER_STEP_Y = 22;

function createShuffledBuckets(count, minX, maxX) {
  const span = Math.max(1, maxX - minX);
  const buckets = Array.from({ length: count }, (_, idx) => {
    const bucketWidth = span / count;
    const jitter = (0.15 + Math.random() * 0.7) * bucketWidth;
    return minX + idx * bucketWidth + jitter;
  });
  for (let i = buckets.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [buckets[i], buckets[j]] = [buckets[j], buckets[i]];
  }
  return buckets;
}

export default function StackPile({ interactionRef }) {
  const containerRef = useRef(null);
  const itemRefs = useRef([]);

  useEffect(() => {
    const container = containerRef.current;
    const mouseTarget = interactionRef?.current || container;
    if (!container || !mouseTarget) return undefined;

    let disposed = false;
    let rafId = null;
    let resizeRafId = null;

    const { Engine, Bodies, Body, Composite, MouseConstraint, Events } = Matter;

    const engine = Engine.create({
      enableSleeping: false,
      positionIterations: 10,
      velocityIterations: 6,
      gravity: { x: 0, y: 2.45, scale: 0.001 },
    });

    const rect = container.getBoundingClientRect();
    let W = Math.max(320, rect.width);
    let H = Math.max(480, rect.height);

    // Measure actual DOM dimensions of all 33 items (pills + circular brand tokens)
    const itemMeta = PILE_ITEMS.map((item, idx) => {
      const el = itemRefs.current[idx];
      const w = el ? Math.max(24, el.offsetWidth) : 90;
      const h = el ? Math.max(24, el.offsetHeight) : 44;
      return { item, el, w, h };
    });

    const xs = createShuffledBuckets(itemMeta.length, 40, Math.max(80, W - 40));

    const bodies = itemMeta.map((meta, idx) => {
      const halfW = meta.w * 0.5;
      const halfH = meta.h * 0.5;
      const clampedX = Math.max(halfW + 6, Math.min(W - halfW - 6, xs[idx]));
      const spawnY = -halfH - idx * STAGGER_STEP_Y;

      const commonOpts = {
        restitution: 0.2,
        friction: 0.35,
        frictionStatic: 0.5,
        frictionAir: 0.022,
        density: 0.001,
        angle: 0,
        label: meta.item.id,
      };

      const body =
        meta.item.type === 'token'
          ? Bodies.circle(clampedX, spawnY, Math.max(halfW, halfH), commonOpts)
          : Bodies.rectangle(clampedX, spawnY, meta.w, meta.h, {
              ...commonOpts,
              chamfer: { radius: halfH },
            });

      meta.body = body;
      if (meta.el) {
        meta.el.style.zIndex = String(1 + (idx % 6));
      }
      return body;
    });

    const wallOpts = {
      isStatic: true,
      restitution: 0.2,
      friction: 0.4,
      label: 'wall',
    };

    const makeWalls = (width, height) => ({
      floor: Bodies.rectangle(
        width * 0.5,
        height - 2 + WALL_THICKNESS * 0.5,
        width + WALL_THICKNESS * 2,
        WALL_THICKNESS,
        wallOpts
      ),
      ceiling: Bodies.rectangle(
        width * 0.5,
        2 - WALL_THICKNESS * 0.5,
        width + WALL_THICKNESS * 2,
        WALL_THICKNESS,
        wallOpts
      ),
      left: Bodies.rectangle(
        2 - WALL_THICKNESS * 0.5,
        height * 0.5,
        WALL_THICKNESS,
        height * 3,
        wallOpts
      ),
      right: Bodies.rectangle(
        width - 2 + WALL_THICKNESS * 0.5,
        height * 0.5,
        WALL_THICKNESS,
        height * 3,
        wallOpts
      ),
    });

    let walls = makeWalls(W, H);
    let ceilingAdded = false;

    Composite.add(engine.world, [...bodies, walls.floor, walls.left, walls.right]);

    // Direct Pointer-Event-backed Matter Mouse object for exact CSS-pixel picking
    // regardless of sticky navbar offset, page scroll, or touch input.
    const mouse = {
      element: container,
      absolute: { x: 0, y: 0 },
      position: { x: 0, y: 0 },
      mousedownPosition: { x: 0, y: 0 },
      mouseupPosition: { x: 0, y: 0 },
      offset: { x: 0, y: 0 },
      scale: { x: 1, y: 1 },
      wheelDelta: 0,
      button: -1,
      pixelRatio: 1,
      sourceEvents: { mousemove: null, mousedown: null, mouseup: null, mousewheel: null },
    };

    const syncMouseCoords = (e) => {
      const box = container.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      mouse.absolute.x = x;
      mouse.absolute.y = y;
      mouse.position.x = x;
      mouse.position.y = y;
    };

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      syncMouseCoords(e);
      mouse.button = 0;
      mouse.mousedownPosition.x = mouse.position.x;
      mouse.mousedownPosition.y = mouse.position.y;
      mouse.sourceEvents.mousedown = e;
      if (e.target.closest('.websites-physics-item')) {
        e.preventDefault();
      }
    };

    const onPointerMove = (e) => {
      syncMouseCoords(e);
      mouse.sourceEvents.mousemove = e;
    };

    const onPointerUp = (e) => {
      syncMouseCoords(e);
      mouse.button = -1;
      mouse.mouseupPosition.x = mouse.position.x;
      mouse.mouseupPosition.y = mouse.position.y;
      mouse.sourceEvents.mouseup = e;
    };

    mouseTarget.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.2,
        damping: 0.1,
        render: { visible: false },
      },
    });
    Composite.add(engine.world, mouseConstraint);

    let activeDragMeta = null;
    let topZ = 30;

    Events.on(mouseConstraint, 'startdrag', (evt) => {
      const dragged = itemMeta.find((m) => m.body === evt.body);
      if (!dragged) return;
      activeDragMeta = dragged;
      topZ += 1;
      if (dragged.el) {
        dragged.el.classList.add('is-dragging');
        dragged.el.style.zIndex = String(topZ);
      }
      mouseTarget.classList.add('websites-physics-dragging');
      window.getSelection?.()?.removeAllRanges();
    });

    Events.on(mouseConstraint, 'enddrag', () => {
      if (activeDragMeta?.el) {
        activeDragMeta.el.classList.remove('is-dragging');
      }
      activeDragMeta = null;
      mouseTarget.classList.remove('websites-physics-dragging');
    });

    const handleResize = () => {
      if (disposed) return;
      const nextRect = container.getBoundingClientRect();
      const nextW = Math.max(320, nextRect.width);
      const nextH = Math.max(480, nextRect.height);

      itemMeta.forEach((meta) => {
        if (!meta.el || !meta.body) return;
        const newW = Math.max(24, meta.el.offsetWidth);
        const newH = Math.max(24, meta.el.offsetHeight);
        if (Math.abs(newW - meta.w) > 1 || Math.abs(newH - meta.h) > 1) {
          Body.scale(meta.body, newW / meta.w, newH / meta.h);
          meta.w = newW;
          meta.h = newH;
        }
      });

      if (Math.abs(nextW - W) > 1 || Math.abs(nextH - H) > 1) {
        W = nextW;
        H = nextH;

        const oldWalls = [walls.floor, walls.left, walls.right];
        if (ceilingAdded) oldWalls.push(walls.ceiling);
        Composite.remove(engine.world, oldWalls);

        walls = makeWalls(W, H);
        const nextWalls = [walls.floor, walls.left, walls.right];
        if (ceilingAdded) nextWalls.push(walls.ceiling);
        Composite.add(engine.world, nextWalls);

        itemMeta.forEach((meta) => {
          const b = meta.body;
          if (!b) return;
          const padX = meta.w * 0.5 + 4;
          const padY = meta.h * 0.5 + 4;
          let cx = b.position.x;
          let cy = b.position.y;
          let changed = false;
          if (cx < padX) {
            cx = padX;
            changed = true;
          } else if (cx > W - padX) {
            cx = W - padX;
            changed = true;
          }
          if (cy > H - padY) {
            cy = H - padY;
            changed = true;
          }
          if (ceilingAdded && cy < padY) {
            cy = padY;
            changed = true;
          }
          if (changed) {
            Body.setPosition(b, { x: cx, y: cy });
            Body.setVelocity(b, { x: 0, y: 0 });
          }
        });
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(handleResize);
    });
    resizeObserver.observe(container);

    const startTime = performance.now();
    let prevTime = startTime;
    let accumulator = 0;

    const tick = (now) => {
      if (disposed) return;

      const frameMs = Math.min(now - prevTime, 50);
      prevTime = now;
      accumulator += frameMs;

      while (accumulator >= FIXED_STEP_MS) {
        Engine.update(engine, FIXED_STEP_MS);
        accumulator -= FIXED_STEP_MS;
      }

      if (!ceilingAdded) {
        const allInside = bodies.every((b) => b.bounds.min.y >= 4);
        if (allInside || now - startTime > 1800) {
          ceilingAdded = true;
          Composite.add(engine.world, walls.ceiling);
        }
      }

      for (let i = 0; i < itemMeta.length; i += 1) {
        const { el, body, w, h } = itemMeta[i];
        if (!el || !body) continue;

        if (body.bounds.max.y >= 0) {
          const x = body.position.x - w * 0.5;
          const y = body.position.y - h * 0.5;
          el.style.visibility = 'visible';
          el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${body.angle.toFixed(4)}rad)`;
        } else {
          el.style.visibility = 'hidden';
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (resizeRafId !== null) cancelAnimationFrame(resizeRafId);
      resizeObserver.disconnect();
      mouseTarget.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      mouseTarget.classList.remove('websites-physics-dragging');
      Events.off(mouseConstraint);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, [interactionRef]);

  const renderItem = (item) => {
    switch (item.type) {
      case 'text':
      case 'pill':
        return <TextPill content={item.content} bgClass={item.bgClass} colorClass={item.colorClass} />;
      case 'token':
        return <CircularToken src={item.src} innerBgClass={item.innerBgClass} />;
      default:
        return null;
    }
  };

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none overflow-hidden z-0"
    >
      {PILE_ITEMS.map((item, idx) => (
        <div
          key={item.id}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          className="websites-physics-item"
        >
          {renderItem(item)}
        </div>
      ))}
    </div>
  );
}
