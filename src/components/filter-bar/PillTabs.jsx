import React, { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

export default function PillTabs({
  tabs,
  activeTab,
  onTabChange,
  ariaLabel = 'Tabs',
  darkPill = false,
}) {
  const trackRef = useRef(null);
  const pillRef = useRef(null);
  const tabRefs = useRef({});

  useLayoutEffect(() => {
    const track = trackRef.current;
    const pill = pillRef.current;
    const activeEl = tabRefs.current[activeTab];
    if (!track || !pill || !activeEl) return;

    const x = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    gsap.to(pill, {
      x,
      width,
      duration: 0.62,
      ease: 'elastic.out(1, 0.58)',
      overwrite: 'auto',
    });
  }, [activeTab, tabs]);

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      className="relative flex p-[2px] rounded-full items-center"
      style={{ backgroundColor: 'var(--dv-surface-dark)' }}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="absolute top-[2px] bottom-[2px] left-0 rounded-full pointer-events-none"
        style={{
          backgroundColor: darkPill ? 'var(--dv-text)' : 'var(--dv-bg)',
        }}
      />
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onTabChange(tab.id)}
            className={`relative z-10 h-[36px] px-4 flex items-center justify-center rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
              isActive ? '' : 'opacity-70 hover:opacity-100'
            }`}
            style={
              isActive
                ? { color: darkPill ? 'var(--dv-bg)' : 'var(--dv-text)' }
                : { color: 'var(--dv-text-ghost)' }
            }
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
