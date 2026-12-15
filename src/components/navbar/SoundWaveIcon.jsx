import React from 'react';

const BARS = [
  { x: 0.75, y: 10.5, height: 3.0, delay: '0s' },
  { x: 3.75, y: 8.2, height: 7.6, delay: '-0.15s' },
  { x: 6.75, y: 3.7, height: 16.6, delay: '-0.30s' },
  { x: 9.75, y: 10.5, height: 3.0, delay: '-0.45s' },
  { x: 12.75, y: 8.2, height: 7.6, delay: '-0.60s' },
  { x: 15.75, y: 3.7, height: 16.6, delay: '-0.75s' },
  { x: 18.75, y: 8.2, height: 7.6, delay: '-0.90s' },
  { x: 21.75, y: 10.5, height: 3.0, delay: '-1.05s' },
];

/**
 * Animated Icons8 Audio Wave (h2CTbvLSMiHx) icon inside the navbar circle button.
 * Preserves the exact 8-bar S-M-L-S-M-L-M-S silhouette with smooth undulating
 * height motion when sound is active and settles flat when muted.
 */
export default function SoundWaveIcon({ isPlaying = true }) {
  return (
    <svg
      className={`audio-wave-svg ${isPlaying ? 'is-playing' : 'is-muted'}`}
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {BARS.map((bar, idx) => (
        <rect
          key={idx}
          className={`audio-wave-bar audio-wave-bar--${idx}`}
          x={bar.x}
          y={bar.y}
          width="1.65"
          height={bar.height}
          style={{ '--wave-delay': bar.delay }}
        />
      ))}
    </svg>
  );
}
