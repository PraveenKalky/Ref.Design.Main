"use client"

// A full-bleed editorial hero driven by a filmstrip.
//
// Every card shares one top edge. The focused card unfurls to full height while
// its neighbours stay clipped to half, so the strip reads as a row of cropped
// heads with one complete portrait standing in the middle of it. Changing the
// focus adapts the full-bleed background and text contrast automatically.
import * as React from "react"
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion"
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { uiSounds } from "@/lib/sounds/ui"

export interface HeroCarouselItem {
  /** Stable key; falls back to the index. @default undefined */
  id?: string | number
  /** Headline for the active slide. Newlines become separate reveal lines. */
  title: string
  /** Image URL, used both in the card and as the adaptive background. */
  image: string
  /** Byline printed beside the headline, e.g. "BY AURELIA STUDIO." @default undefined */
  credit?: string
  /** Right-aligned facts, e.g. ["SAT NOV 15", "5-10 PM", "MIAMI"]. @default undefined */
  meta?: string[]
  /**
   * Optional fallback CSS colour for the background tint when canvas sampling
   * is unavailable due to CORS.
   * @default undefined
   */
  accent?: string
}

export interface HeroCarouselProps {
  /** Slides, in strip order. */
  items: HeroCarouselItem[]
  /** Focused slide when controlled. Leave unset for internal state. @default undefined */
  index?: number
  /** Focused slide on mount when uncontrolled. @default 0 */
  defaultIndex?: number
  /** Fires on every focus change, from any input. @default undefined */
  onIndexChange?: (index: number) => void
  /** Fires when clicking the currently focused card. @default undefined */
  onActiveClick?: (item: HeroCarouselItem, index: number) => void
  /** Wordmark in the middle of the top bar. @default undefined */
  brand?: React.ReactNode
  /** Renders the "Back" control when provided. @default undefined */
  onBack?: () => void
  /** Renders the "Menu" control when provided. @default undefined */
  onMenu?: () => void
  /** Advance on a timer. Pauses only on active drag unless pauseOnHover is true. @default false */
  autoplay?: boolean
  /** Pause autoplay when hovering or focusing the stage. @default false */
  pauseOnHover?: boolean
  /** Allow mouse wheel / trackpad to step slides (disabled by default to avoid hijacking page scroll). @default false */
  enableWheel?: boolean
  /** Milliseconds between autoplay steps. @default 4000 */
  autoplayDelay?: number
  /** Extra classes for the stage. @default undefined */
  className?: string
}

/* Ratios lifted from the reference layout, all relative to the stage box. */
const CARD_H = 0.272 // active card height ÷ stage height
const CARD_AR = 0.75 // active card is 3:4
const GAP = 0.042 // gap ÷ card width
const STRIP_TOP = 0.49 // strip's shared top edge, down the stage
const TITLE = 0.067 // headline cap size ÷ stage height
const LABEL = 0.0103 // small mono label ÷ stage height
const PAD = 0.017 // page gutter ÷ stage width
const RAIL = 0.22 // progress rail width ÷ stage width

const WHEEL_THRESHOLD = 60
const WHEEL_COOLDOWN = 420

/* Film grain, as a self-contained SVG so the component carries no assets. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n))

interface SampledTone {
  tint: string
  isDark: boolean
}

function rgbLuminance(r: number, g: number, b: number) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

function parseHexTone(hex?: string): SampledTone {
  if (!hex || !hex.startsWith("#")) {
    return { tint: "rgb(20, 20, 24)", isDark: true }
  }
  const raw = hex.slice(1)
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw.slice(0, 6)
  const num = parseInt(full, 16)
  if (Number.isNaN(num)) {
    return { tint: "rgb(20, 20, 24)", isDark: true }
  }
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return {
    tint: `rgb(${r}, ${g}, ${b})`,
    isDark: rgbLuminance(r, g, b) < 0.62,
  }
}

/**
 * Samples dominant colour and upper-region brightness from an image via an
 * offscreen canvas so background tint and text contrast adapt per card.
 */
function useImageTone(imageUrl: string, fallbackAccent?: string): SampledTone {
  const [toneCache, setToneCache] = React.useState<Record<string, SampledTone>>({})

  React.useEffect(() => {
    if (!imageUrl || toneCache[imageUrl]) return
    let cancelled = false

    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      if (cancelled) return
      try {
        const size = 16
        const canvas = document.createElement("canvas")
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        if (!ctx) return

        ctx.drawImage(img, 0, 0, size, size)
        const { data } = ctx.getImageData(0, 0, size, size)

        let totalR = 0
        let totalG = 0
        let totalB = 0
        let totalCount = 0

        let headlineLumSum = 0
        let headlineCount = 0

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4
            const a = data[idx + 3]
            if (a < 20) continue
            const r = data[idx]
            const g = data[idx + 1]
            const b = data[idx + 2]

            totalR += r
            totalG += g
            totalB += b
            totalCount++

            if (y < size * 0.55) {
              headlineLumSum += rgbLuminance(r, g, b)
              headlineCount++
            }
          }
        }

        if (totalCount > 0) {
          const avgR = Math.round(totalR / totalCount)
          const avgG = Math.round(totalG / totalCount)
          const avgB = Math.round(totalB / totalCount)
          const regionLum =
            headlineCount > 0
              ? headlineLumSum / headlineCount
              : rgbLuminance(avgR, avgG, avgB)

          setToneCache((prev) => ({
            ...prev,
            [imageUrl]: {
              tint: `rgb(${avgR}, ${avgG}, ${avgB})`,
              isDark: regionLum < 0.62,
            },
          }))
        }
      } catch {
        // Cross-origin tainted canvas falls back cleanly to accent/dark contrast
      }
    }
    img.src = imageUrl

    return () => {
      cancelled = true
    }
  }, [imageUrl, toneCache])

  if (toneCache[imageUrl]) {
    return toneCache[imageUrl]
  }
  return parseHexTone(fallbackAccent)
}

export function HeroCarousel({
  items,
  index: controlled,
  defaultIndex = 0,
  onIndexChange,
  onActiveClick,
  brand,
  onBack,
  onMenu,
  autoplay = false,
  pauseOnHover = false,
  enableWheel = false,
  autoplayDelay = 4000,
  className,
}: HeroCarouselProps) {
  const stageRef = React.useRef<HTMLDivElement>(null)
  const [box, setBox] = React.useState({ w: 0, h: 0 })
  const [uncontrolled, setUncontrolled] = React.useState(defaultIndex)
  const [dragging, setDragging] = React.useState(false)
  const [paused, setPaused] = React.useState(false)
  const [hoveredCard, setHoveredCard] = React.useState<number | null>(null)
  const reduced = useReducedMotion()

  // Smooth GPU-composited cursor parallax (zero re-renders on pointer move)
  const rawPointerX = useMotionValue(0)
  const rawPointerY = useMotionValue(0)
  const parallaxX = useSpring(rawPointerX, { stiffness: 120, damping: 24, mass: 0.6 })
  const parallaxY = useSpring(rawPointerY, { stiffness: 120, damping: 24, mass: 0.6 })

  const last = items.length - 1
  const index = clamp(controlled ?? uncontrolled, 0, Math.max(0, last))

  const go = React.useCallback(
    (next: number, userInitiated = false) => {
      const clamped = clamp(next, 0, Math.max(0, last))
      if (controlled === undefined) setUncontrolled(clamped)
      if (clamped !== index) {
        if (userInitiated) uiSounds.swipe()
        onIndexChange?.(clamped)
      }
    },
    [controlled, index, last, onIndexChange]
  )

  React.useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const read = () =>
      setBox({ w: stage.clientWidth, h: stage.clientHeight })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(stage)
    return () => ro.disconnect()
  }, [])

  const fullH = clamp(box.h * CARD_H, 96, 360)
  const halfH = fullH / 2
  const cardW = fullH * CARD_AR
  const gap = Math.max(4, Math.round(cardW * GAP))
  const step = cardW + gap
  const pad = Math.max(16, Math.round(box.w * PAD))
  const label = Math.max(9, Math.round(box.h * LABEL))

  const xFor = React.useCallback(
    (i: number) => box.w / 2 - (i * step + cardW / 2),
    [box.w, step, cardW]
  )
  const x = useMotionValue(0)
  const target = xFor(index)

  const swing = reduced
    ? { duration: 0 }
    : { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const }
  const spring = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 210, damping: 28, mass: 0.85 }
  const cardSpring = reduced
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 240, damping: 28, mass: 0.8 }

  React.useEffect(() => {
    if (dragging) return
    const run = animate(x, target, spring)
    return () => run.stop()
  }, [target, dragging, reduced, x]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    if (!enableWheel) return
    const stage = stageRef.current
    if (!stage) return
    let acc = 0
    let until = 0

    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const stuck = (delta > 0 && index === last) || (delta < 0 && index === 0)
      if (stuck) {
        acc = 0
        return
      }
      e.preventDefault()
      const now = e.timeStamp
      if (now < until) return
      acc += delta
      if (Math.abs(acc) < WHEEL_THRESHOLD) return
      go(index + Math.sign(acc), true)
      acc = 0
      until = now + WHEEL_COOLDOWN
    }

    stage.addEventListener("wheel", onWheel, { passive: false })
    return () => stage.removeEventListener("wheel", onWheel)
  }, [enableWheel, go, index, last])

  const isInteractingWithCard = hoveredCard !== null
  React.useEffect(() => {
    if (
      !autoplay ||
      (pauseOnHover && paused) ||
      isInteractingWithCard ||
      dragging ||
      items.length < 2
    ) {
      return
    }
    const id = window.setTimeout(
      () => go(index === last ? 0 : index + 1),
      autoplayDelay
    )
    return () => window.clearTimeout(id)
  }, [
    autoplay,
    autoplayDelay,
    dragging,
    go,
    index,
    isInteractingWithCard,
    items.length,
    last,
    pauseOnHover,
    paused,
  ])

  const active = items[index]
  const tone = useImageTone(active?.image ?? "", active?.accent)

  if (!active) return null

  const lines = active.title.split("\n")
  const fgColor = tone.isDark ? "#ffffff" : "#111111"
  const railTrackBg = tone.isDark
    ? "rgba(255, 255, 255, 0.22)"
    : "rgba(17, 17, 17, 0.16)"
  const railFillBg = tone.isDark ? "#ffffff" : "#111111"
  const pillBg = tone.isDark
    ? "rgba(255, 255, 255, 0.14)"
    : "rgba(17, 17, 17, 0.08)"

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || !stageRef.current) return
    const rect = stageRef.current.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    rawPointerX.set(nx * -18)
    rawPointerY.set(ny * -12)
  }

  const handlePointerLeave = () => {
    rawPointerX.set(0)
    rawPointerY.set(0)
    if (pauseOnHover) setPaused(false)
  }

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="group"
      aria-roledescription="carousel"
      aria-label="Featured looks"
      onKeyDown={(e) => {
        const keys: Record<string, number> = {
          ArrowLeft: index - 1,
          ArrowRight: index + 1,
          Home: 0,
          End: last,
        }
        if (!(e.key in keys)) return
        e.preventDefault()
        go(keys[e.key]!, true)
      }}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => {
        if (pauseOnHover) setPaused(true)
      }}
      onPointerLeave={handlePointerLeave}
      onFocus={() => {
        if (pauseOnHover) setPaused(true)
      }}
      onBlur={() => {
        if (pauseOnHover) setPaused(false)
      }}
      className={cn(
        "relative h-full min-h-[24rem] w-full overflow-hidden select-none outline-none transition-colors duration-700",
        className
      )}
      style={{ backgroundColor: tone.tint, color: fgColor }}
    >
      {/* ── Background: entire active card artwork with parallax & smooth crossfade ── */}
      <AnimatePresence initial={false}>
        <motion.div
          key={index}
          className="absolute inset-0"
          style={{ x: parallaxX, y: parallaxY }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={swing}
        >
          <motion.img
            src={active.image}
            alt=""
            aria-hidden
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ scale: reduced ? 1.12 : 1.22 }}
            animate={{ scale: 1.1 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: Math.max(4, autoplayDelay / 1000 + 1.5), ease: "easeOut" }
            }
          />
          <div
            className="absolute inset-0 opacity-35 transition-colors duration-700"
            style={{ backgroundColor: tone.tint, mixBlendMode: "color" }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Adaptive legibility wash matched to light vs dark/saturated card tones */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: tone.isDark
            ? "linear-gradient(to bottom, rgba(0, 0, 0, 0.5) 0%, rgba(0, 0, 0, 0.16) 50%, rgba(0, 0, 0, 0.55) 100%)"
            : "linear-gradient(to bottom, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.28) 50%, rgba(255, 255, 255, 0.58) 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-overlay"
        style={{ backgroundImage: GRAIN, backgroundSize: "180px 180px" }}
      />

      {/* ── Top bar ── */}
      <div
        className="absolute inset-x-0 flex items-center justify-center"
        style={{
          top: Math.max(16, box.h * 0.029),
          gap: `${Math.max(20, box.w * 0.06)}px`,
          color: fgColor,
        }}
      >
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="opacity-90 transition-opacity hover:opacity-100"
            style={{ fontSize: label * 1.15, color: fgColor }}
          >
            <span aria-hidden>↖</span> Back
          </button>
        ) : null}
        {brand ? (
          <div
            className="font-semibold tracking-[0.06em]"
            style={{ fontSize: label * 1.35, color: fgColor }}
          >
            {brand}
          </div>
        ) : null}
        {onMenu ? (
          <button
            type="button"
            onClick={onMenu}
            className="opacity-90 transition-opacity hover:opacity-100"
            style={{ fontSize: label * 1.15, color: fgColor }}
          >
            Menu <span aria-hidden>☰</span>
          </button>
        ) : null}
      </div>

      {/* ── Headline block, sitting just above the strip's top edge ── */}
      <div
        className="absolute inset-x-0 top-0 flex flex-col justify-end"
        style={{
          height: `${STRIP_TOP * 100}%`,
          paddingLeft: pad,
          paddingRight: pad,
          paddingBottom: Math.round(box.h * 0.028),
          color: fgColor,
        }}
      >
        <div className="flex w-full flex-wrap items-end gap-x-[6vw] gap-y-2">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.h2
              key={index}
              className="font-semibold leading-[0.88] tracking-[-0.03em]"
              style={{
                fontSize: Math.max(24, Math.round(box.h * TITLE)),
                color: fgColor,
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              {lines.map((line, i) => (
                <span key={i} className="block overflow-hidden">
                  <motion.span
                    className="block"
                    initial={{ y: "115%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { duration: 0.68, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }
                    }
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </motion.h2>
          </AnimatePresence>

          {active.credit ? (
            <motion.p
              key={`credit-${index}`}
              className="font-mono uppercase tracking-[0.14em]"
              style={{ fontSize: label, color: fgColor }}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 0.85, y: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }
              }
            >
              {active.credit}
            </motion.p>
          ) : null}

          {active.meta?.length ? (
            <div
              className="ml-auto flex items-end"
              style={{ gap: `${Math.max(16, box.w * 0.055)}px`, color: fgColor }}
            >
              {active.meta.map((fact, i) => (
                <motion.span
                  key={`${index}-${fact}`}
                  className="font-mono whitespace-nowrap uppercase tracking-[0.14em]"
                  style={{ fontSize: label, color: fgColor }}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 0.85, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          duration: 0.5,
                          delay: 0.14 + i * 0.06,
                          ease: [0.16, 1, 0.3, 1],
                        }
                  }
                >
                  {fact}
                </motion.span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* ── The strip: shared top edge with interactive peek + smooth spring ── */}
      <div
        className="absolute inset-x-0"
        style={{ top: `${STRIP_TOP * 100}%`, height: fullH }}
      >
        <motion.div
          className="flex items-start"
          style={{ gap, x, cursor: dragging ? "grabbing" : "grab" }}
          drag="x"
          dragMomentum={false}
          dragElastic={0.08}
          dragConstraints={{ left: xFor(last), right: xFor(0) }}
          onDragStart={() => setDragging(true)}
          onDragEnd={(_, info) => {
            setDragging(false)
            const thrown = x.get() + info.velocity.x * 0.14
            go(Math.round((box.w / 2 - thrown - cardW / 2) / step))
          }}
        >
          {items.map((item, i) => {
            const isActive = i === index
            const isCardHovered = hoveredCard === i
            const targetHeight = isActive
              ? fullH
              : isCardHovered
                ? halfH * 1.24
                : halfH

            return (
              <motion.button
                key={item.id ?? i}
                type="button"
                aria-label={item.title.replace(/\n/g, " ")}
                aria-current={isActive}
                onMouseEnter={() => setHoveredCard(i)}
                onMouseLeave={() => setHoveredCard(null)}
                onClick={() => {
                  if (isActive) {
                    onActiveClick?.(item, i)
                  } else {
                    go(i, true)
                  }
                }}
                whileTap={{ scale: 0.97 }}
                className="group relative shrink-0 overflow-hidden bg-white/5 outline-none cursor-pointer"
                style={{
                  width: cardW,
                  borderRadius: "10px",
                  // @ts-ignore CSS corner-shape squircle progressive enhancement
                  cornerShape: "squircle",
                }}
                animate={{ height: targetHeight }}
                transition={cardSpring}
              >
                <motion.img
                  src={item.image}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover"
                  style={{ objectPosition: "50% 26%" }}
                  animate={{
                    scale: isActive && isCardHovered ? 1.04 : isCardHovered ? 1.03 : 1,
                  }}
                  transition={cardSpring}
                />
                <motion.span
                  aria-hidden
                  className="absolute inset-0 bg-black"
                  animate={{
                    opacity: isActive ? 0 : isCardHovered ? 0.02 : 0.16,
                  }}
                  transition={cardSpring}
                />
                {isActive && onActiveClick ? (
                  <motion.span
                    aria-hidden
                    initial={false}
                    animate={{
                      opacity: isCardHovered ? 1 : 0,
                      y: isCardHovered ? 0 : 6,
                    }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white backdrop-blur-md"
                    style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
                  >
                    <span>Preview</span>
                    <ArrowUpRight size={11} />
                  </motion.span>
                ) : null}
              </motion.button>
            )
          })}
        </motion.div>
      </div>

      {/* ── Interactive Position Rail ── */}
      <div
        className="absolute"
        style={{
          left: pad,
          bottom: Math.max(14, box.h * 0.022),
          width: box.w * RAIL,
          color: fgColor,
        }}
      >
        <div
          className="flex justify-between font-mono tabular-nums opacity-85"
          style={{ fontSize: label, color: fgColor }}
        >
          <span>{String(index + 1).padStart(2, "0")}</span>
          <span>{String(items.length).padStart(2, "0")}</span>
        </div>
        <div className="relative mt-2 flex h-2 w-full items-center gap-1">
          {items.map((item, i) => {
            const isSegmentActive = i === index
            return (
              <button
                key={item.id ?? i}
                type="button"
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => go(i, true)}
                className="relative h-[2px] flex-1 overflow-hidden rounded-full transition-all duration-200 hover:h-[4px]"
                style={{ backgroundColor: railTrackBg }}
              >
                {isSegmentActive ? (
                  autoplay && !isInteractingWithCard && !dragging && !reduced ? (
                    <motion.span
                      key={`progress-${index}`}
                      className="absolute inset-0 origin-left rounded-full"
                      style={{ backgroundColor: railFillBg }}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: autoplayDelay / 1000,
                        ease: "linear",
                      }}
                    />
                  ) : (
                    <span
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: railFillBg }}
                    />
                  )
                ) : i < index ? (
                  <span
                    className="absolute inset-0 rounded-full opacity-60"
                    style={{ backgroundColor: railFillBg }}
                  />
                ) : null}
              </button>
            )
          })}
        </div>
      </div>

      {/* ── Borderless Prev / Next Controls ── */}
      {items.length > 1 ? (
        <div
          className="absolute flex items-center gap-2"
          style={{
            right: pad,
            bottom: Math.max(14, box.h * 0.022),
          }}
        >
          <motion.button
            type="button"
            aria-label="Previous slide"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => go(index === 0 ? last : index - 1, true)}
            className="flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors outline-none"
            style={{ backgroundColor: pillBg, color: fgColor }}
          >
            <ChevronLeft size={16} />
          </motion.button>
          <motion.button
            type="button"
            aria-label="Next slide"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={() => go(index === last ? 0 : index + 1, true)}
            className="flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors outline-none"
            style={{ backgroundColor: pillBg, color: fgColor }}
          >
            <ChevronRight size={16} />
          </motion.button>
        </div>
      ) : null}
    </div>
  )
}
