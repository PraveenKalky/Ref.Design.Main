import React, { useRef } from 'react';
import StackPile from './components/StackPile';
import './websitesHeroV2.css';

export default function WebsitesHeroV2() {
  const heroSectionRef = useRef(null);

  return (
    <section
      ref={heroSectionRef}
      className="websites-hero-section relative mb-24 overflow-hidden"
    >
      {/* ── Physics Falling Elements & Stacked Objects (Matter.js) ── */}
      <StackPile interactionRef={heroSectionRef} />

      {/* ── Hero text — constrained above the pile ── */}
      <div className="relative z-10 pointer-events-none select-none">
        <div
          className="max-w-[1440px] mx-auto px-6 md:px-8"
        >
          <div className="flex flex-col pt-10 pb-6 md:pt-32 lg:pt-40 md:pb-12">
            <h1 className="websites-hero-title max-w-[15em] text-balance text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
              <span className="sr-only">WebInspoo - </span>
              The right SaaS reference. Found fast.
            </h1>
            <p className="websites-hero-desc mt-4 max-w-2xl text-balance text-base md:text-lg lg:text-xl">
              Browse 1,200+ curated SaaS websites and find references fast with filters for category, typography, color palette, and technology stack.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
