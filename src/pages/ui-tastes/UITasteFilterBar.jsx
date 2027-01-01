import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ChevronDown, CheckSquare, SlidersHorizontal } from 'lucide-react';
import { 
  CaretDown, 
  MagnifyingGlass, 
  X as XPhosphor,
  PlayCircle,
  Image as ImageIcon,
  Check,
  Globe,
  LinkedinLogo
} from '@phosphor-icons/react';
import './UITasteFilterBar.css';
import { uiSounds } from '@/lib/sounds/ui';
import iconAllPng from '../../assets/platform-icons/all.png';
import iconInstagramPng from '../../assets/platform-icons/instagram.png';
import iconDribbblePng from '../../assets/platform-icons/dribbble.png';
import iconLinkedinPng from '../../assets/platform-icons/linkedin.png';
import iconXPng from '../../assets/platform-icons/x.png';
import iconBehancePng from '../../assets/platform-icons/behance.png';
import iconPinterestPng from '../../assets/platform-icons/pinterest.png';
import iconWebPng from '../../assets/platform-icons/web.png';

// Platform icons
const IconAll = () => (
  <img src={iconAllPng} alt="" width={14} height={14} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconInstagram = () => (
  <img src={iconInstagramPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconX = () => (
  <img src={iconXPng} alt="" width={14} height={14} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconDribbble = () => (
  <img src={iconDribbblePng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconBehance = () => (
  <img src={iconBehancePng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconPinterest = () => (
  <img src={iconPinterestPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconLinkedIn = () => (
  <img src={iconLinkedinPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconWeb = () => (
  <img src={iconWebPng} alt="" width={15} height={15} style={{ objectFit: 'contain', display: 'block', imageRendering: '-webkit-optimize-contrast' }} draggable={false} />
);

const IconAgentUX = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2L2 7l10 5 10-5-10-5z" />
    <path d="M2 17l10 5 10-5" />
    <path d="M2 12l10 5 10-5" />
  </svg>
);

export const PLATFORM_TABS = [
  { id: 'all', label: 'All', icon: IconAll },
  { id: 'Instagram', label: 'Instagram', icon: IconInstagram },
  { id: 'Dribbble', label: 'Dribbble', icon: IconDribbble },
  { id: 'LinkedIn', label: 'LinkedIn', icon: IconLinkedIn },
  { id: 'X', label: 'X (Twitter)', icon: IconX },
  { id: 'Behance', label: 'Behance', icon: IconBehance },
  { id: 'Pinterest', label: 'Pinterest', icon: IconPinterest },
  { id: 'Web', label: 'Web', icon: IconWeb },
  { id: 'AgentUX', label: 'AgentUX', icon: IconAgentUX },
];

export const UI_TASTES_CATEGORIES = [
  'Landing Pages',
  'Dashboard',
  'Mobile App',
  'Forms',
  'SaaS',
  'Fintech',
  'E-commerce',
  'Components',
  'Pricing',
  'Testimonials',
  'Navigation',
  'Cards',
  'CTA',
  'Blog',
  'Changelog',
  'Features',
  'AI',
  'FAQ',
  'Animated',
  'About Us',
  'Contact Us',
  'Customers',
  'Careers',
  'Content',
  'Demo',
  'Integrations',
  'Development',
  'API',
  'Productivity',
  'Developer Tools',
  'Design Tool',
  'Software',
  'Analytics',
  'Data',
  'B2B',
  'Infrastructure'
];

const CATEGORY_ICON_MAP = {
  'Landing Pages': {
    color: '#2dd4bf',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5.5 3.2L19.8 10.6C20.9 11.2 20.7 12.8 19.5 13.1L13.5 14.6L10.8 20.1C10.2 21.2 8.6 21 8.3 19.8L4.2 4.5C3.9 3.4 4.5 2.7 5.5 3.2Z" fill="currentColor" opacity=".5" />
        <path d="M13.5 14.6L18.2 19.3C18.6 19.7 18.6 20.3 18.2 20.7C17.8 21.1 17.2 21.1 16.8 20.7L12.1 16L13.5 14.6Z" fill="currentColor" />
      </svg>
    ),
  },
  'Dashboard': {
    color: '#60a5fa',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2" y="2" width="9" height="20" rx="3" fill="currentColor" opacity=".5" />
        <rect x="13" y="2" width="9" height="7" rx="2.5" fill="currentColor" />
        <rect x="13" y="11" width="9" height="11" rx="3" fill="currentColor" />
      </svg>
    ),
  },
  'Mobile App': {
    color: '#a78bfa',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="5" y="2" width="14" height="20" rx="3.5" fill="currentColor" opacity=".5" />
        <path d="M10 18.5H14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="5.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
  'Forms': {
    color: '#38bdf8',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" opacity=".5" />
        <path d="M8 9H16M8 13H13M8 17H11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  'SaaS': {
    color: '#818cf8',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2C15.5 4.5 18 8.5 18 13C18 15.5 17 17.5 15.5 19H8.5C7 17.5 6 15.5 6 13C6 8.5 8.5 4.5 12 2Z" fill="currentColor" opacity=".5" />
        <circle cx="12" cy="10.5" r="2.2" fill="currentColor" />
        <path d="M9.5 19L8 22H16L14.5 19H9.5Z" fill="currentColor" />
      </svg>
    ),
  },
  'Fintech': {
    color: '#34d399',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <path d="M12 6.5V17.5M14.8 9.2C14.8 8.1 13.6 7.5 12 7.5C10.4 7.5 9.2 8.2 9.2 9.4C9.2 10.6 10.4 11.2 12 11.6C13.6 12 14.8 12.6 14.8 14C14.8 15.3 13.6 16.2 12 16.2C10.3 16.2 9.1 15.4 9.1 14.3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  'E-commerce': {
    color: '#fb923c',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 8.5C4 7.4 4.9 6.5 6 6.5H18C19.1 6.5 20 7.4 20 8.5L19 19C18.9 20.1 18 21 16.9 21H7.1C6 21 5.1 20.1 5 19L4 8.5Z" fill="currentColor" opacity=".5" />
        <path d="M8.5 6.5V5.5C8.5 3.6 10.1 2 12 2C13.9 2 15.5 3.6 15.5 5.5V6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Components': {
    color: '#f472b6',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".5" />
        <rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" />
        <rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" />
        <rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" opacity=".5" />
      </svg>
    ),
  },
  'Pricing': {
    color: '#fbbf24',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 11.5V5C3 3.9 3.9 3 5 3H11.5C12.3 3 13 3.3 13.6 3.9L20.1 10.4C21.3 11.6 21.3 13.4 20.1 14.6L14.6 20.1C13.4 21.3 11.6 21.3 10.4 20.1L3.9 13.6C3.3 13 3 12.3 3 11.5Z" fill="currentColor" opacity=".5" />
        <circle cx="8" cy="8" r="1.6" fill="currentColor" />
      </svg>
    ),
  },
  'Testimonials': {
    color: '#c084fc',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 5C4 3.9 4.9 3 6 3H18C19.1 3 20 3.9 20 5V14C20 15.1 19.1 16 18 16H9L4 20V5Z" fill="currentColor" opacity=".5" />
        <circle cx="9" cy="9.5" r="1.2" fill="currentColor" />
        <circle cx="12" cy="9.5" r="1.2" fill="currentColor" />
        <circle cx="15" cy="9.5" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
  'Navigation': {
    color: '#22d3ee',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <path d="M15.5 8.5L13.5 13.5L8.5 15.5L10.5 10.5L15.5 8.5Z" fill="currentColor" />
      </svg>
    ),
  },
  'Cards': {
    color: '#fb7185',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2" y="5" width="20" height="14" rx="3.5" fill="currentColor" opacity=".5" />
        <path d="M2 10H22" stroke="currentColor" strokeWidth="2" />
        <rect x="5" y="13.5" width="5" height="2" rx="1" fill="currentColor" />
      </svg>
    ),
  },
  'CTA': {
    color: '#a3e635',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M13 2L4 14H12L11 22L20 10H12L13 2Z" fill="currentColor" opacity=".5" />
        <path d="M13 2L11 10H16L11 22" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  'Blog': {
    color: '#22d3ee',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 5C4 3.9 4.9 3 6 3H18C19.1 3 20 3.9 20 5V15C20 16.1 19.1 17 18 17H9L4 21V5Z" fill="currentColor" opacity=".5" />
        <path d="M12 12.2C12 12.2 9.5 10.6 9.5 8.9C9.5 8.1 10.1 7.5 10.9 7.5C11.4 7.5 11.8 7.8 12 8.2C12.2 7.8 12.6 7.5 13.1 7.5C13.9 7.5 14.5 8.1 14.5 8.9C14.5 10.6 12 12.2 12 12.2Z" fill="currentColor" />
      </svg>
    ),
  },
  'Changelog': {
    color: '#60a5fa',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <path d="M8.5 9.5C9.4 8.2 10.8 7.5 12.3 7.5C14.7 7.5 16.6 9.3 16.8 11.6M15.5 14.5C14.6 15.8 13.2 16.5 11.7 16.5C9.3 16.5 7.4 14.7 7.2 12.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Features': {
    color: '#fb923c',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="2.5" fill="currentColor" opacity=".5" />
        <rect x="13" y="13" width="8" height="8" rx="2.5" fill="currentColor" opacity=".5" />
        <rect x="3" y="13" width="8" height="8" rx="2.5" fill="currentColor" />
        <path d="M17 4V10M14 7H20" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  'AI': {
    color: '#2dd4bf',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" fill="currentColor" opacity=".5" />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      </svg>
    ),
  },
  'FAQ': {
    color: '#22d3ee',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <path d="M9.8 9.2C9.8 8 10.8 7.2 12 7.2C13.3 7.2 14.2 8 14.2 9.1C14.2 10.2 13.3 10.8 12.4 11.4C12 11.7 12 12.1 12 12.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.2" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
  'Animated': {
    color: '#a3e635',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z" fill="currentColor" opacity=".5" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    ),
  },
  'About Us': {
    color: '#f472b6',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" opacity=".5" />
        <circle cx="12" cy="8.2" r="1.3" fill="currentColor" />
        <path d="M12 11.5V16.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Contact Us': {
    color: '#818cf8',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="4" fill="currentColor" opacity=".5" />
        <path d="M5.5 8.5L12 13L18.5 8.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  'Customers': {
    color: '#4ade80',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <circle cx="9.2" cy="10" r="1.2" fill="currentColor" />
        <circle cx="14.8" cy="10" r="1.2" fill="currentColor" />
        <path d="M8.8 14.5C9.6 15.8 10.7 16.4 12 16.4C13.3 16.4 14.4 15.8 15.2 14.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  'Careers': {
    color: '#a3e635',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="7" width="18" height="13" rx="3" fill="currentColor" opacity=".5" />
        <path d="M9 7V5C9 3.9 9.9 3 11 3H13C14.1 3 15 3.9 15 5V7" stroke="currentColor" strokeWidth="2" />
      </svg>
    ),
  },
  'Content': {
    color: '#4ade80',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="2.5" width="16" height="19" rx="3.5" fill="currentColor" opacity=".5" />
        <path d="M8 8.5H16M8 12.5H16M8 16.5H12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Demo': {
    color: '#fb923c',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <path d="M10 8.5L16 12L10 15.5V8.5Z" fill="currentColor" />
      </svg>
    ),
  },
  'Integrations': {
    color: '#fb7185',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="8" cy="12" r="5" fill="currentColor" opacity=".5" />
        <circle cx="16" cy="12" r="5" fill="currentColor" />
      </svg>
    ),
  },
  'Development': {
    color: '#fb7185',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2.5" y="3.5" width="19" height="17" rx="4" fill="currentColor" opacity=".5" />
        <path d="M9 9.5L6.5 12L9 14.5M15 9.5L17.5 12L15 14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  'API': {
    color: '#fbbf24',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="4" fill="currentColor" opacity=".5" />
        <path d="M8 10L10.5 12L8 14M12.5 14H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  'Productivity': {
    color: '#22d3ee',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".5" />
        <path d="M8.5 12.2L10.8 14.5L15.8 9.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  'Developer Tools': {
    color: '#f472b6',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" fill="currentColor" opacity=".5" />
        <circle cx="6.5" cy="17.5" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  'Design Tool': {
    color: '#818cf8',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 20L8.5 18.8L18.5 8.8C19.3 8 19.3 6.7 18.5 5.9L18.1 5.5C17.3 4.7 16 4.7 15.2 5.5L5.2 15.5L4 20Z" fill="currentColor" opacity=".5" />
        <path d="M14 6.7L17.3 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Software': {
    color: '#f87171',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="2.5" y="3.5" width="19" height="14" rx="3" fill="currentColor" opacity=".5" />
        <path d="M8 20.5H16M12 17.5V20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Analytics': {
    color: '#fbbf24',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" opacity=".5" />
        <path d="M8 16V12M12 16V8M16 16V10.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  'Data': {
    color: '#22d3ee',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="6" rx="8" ry="3" fill="currentColor" />
        <path d="M4 6V18C4 19.7 7.6 21 12 21C16.4 21 20 19.7 20 18V6" fill="currentColor" opacity=".5" />
      </svg>
    ),
  },
  'B2B': {
    color: '#fbbf24',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="10" height="16" rx="2.5" fill="currentColor" opacity=".5" />
        <rect x="11" y="8" width="10" height="12" rx="2.5" fill="currentColor" />
      </svg>
    ),
  },
  'Infrastructure': {
    color: '#a3e635',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="7" rx="2.5" fill="currentColor" opacity=".5" />
        <rect x="3" y="14" width="18" height="7" rx="2.5" fill="currentColor" />
        <circle cx="7" cy="6.5" r="1" fill="currentColor" />
        <circle cx="7" cy="17.5" r="1" fill="currentColor" />
      </svg>
    ),
  },
};

export const TYPE_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'video', label: 'Videos & Reels', icon: PlayCircle },
  { id: 'image', label: 'Static Screenshots', icon: ImageIcon }
];

export const SORT_OPTIONS = [
  { id: 'newest', label: 'Latest' },
  { id: 'popular', label: 'Most Popular' },
  { id: 'oldest', label: 'Oldest' }
];

export default function UITasteFilterBar({
  activePlatform,
  setActivePlatform,
  selectedCategory,
  setSelectedCategory,
  selectedCategories = [],
  setSelectedCategories = () => {},
  selectedType,
  setSelectedType,
  selectedTag,
  setSelectedTag,
  searchQuery,
  setSearchQuery,
  sortBy,
  setSortBy,
  filteredCount,
  categoryCounts = {},
  savedCount = 0,
  onResetFilters,
  isSelectMode = false,
  onToggleSelectMode,
  selectedCount = 0
}) {
  // Expand state for full-width categories tray
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(false);
  // Manage which dropdown on the right is open ('type' | 'sort' | null)
  const [openDropdown, setOpenDropdown] = useState(null);
  const rightControlsRef = useRef(null);
  const tabsTrackRef = useRef(null);
  const tabRefs = useRef({});
  const activePillRef = useRef(null);

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [typedPlaceholder, setTypedPlaceholder] = useState('Search inspirations, creators, or tags...');
  const searchIconRef = useRef(null);

  // Typewriter cycling placeholder when search input is idle
  useEffect(() => {
    if (isSearchFocused || searchQuery) return;
    const phrases = [
      'Search inspirations, creators, or tags...',
      'Try "minimalist fintech dashboard"...',
      'Search Dribbble shots or Reels...',
      'Find "3D hero", "GSAP", "typography"...',
    ];
    let pIdx = 0;
    let cIdx = 0;
    let deleting = false;
    let timerId;

    const tick = () => {
      const word = phrases[pIdx];
      if (!deleting) {
        cIdx += 1;
        setTypedPlaceholder(word.slice(0, cIdx));
        if (cIdx === word.length) {
          deleting = true;
          timerId = setTimeout(tick, 1800);
          return;
        }
        timerId = setTimeout(tick, 42);
      } else {
        cIdx -= 1;
        setTypedPlaceholder(word.slice(0, cIdx));
        if (cIdx === 0) {
          deleting = false;
          pIdx = (pIdx + 1) % phrases.length;
          timerId = setTimeout(tick, 350);
          return;
        }
        timerId = setTimeout(tick, 22);
      }
    };

    timerId = setTimeout(tick, 400);
    return () => clearTimeout(timerId);
  }, [isSearchFocused, searchQuery]);

  // Subtle periodic wiggle/shake on the search icon alongside the typewriter
  useEffect(() => {
    if (isSearchFocused || searchQuery) return;
    const triggerWiggle = () => {
      if (!searchIconRef.current) return;
      gsap.timeline({ overwrite: 'auto' })
        .to(searchIconRef.current, { rotate: -12, scale: 1.1, duration: 0.12, ease: 'power2.out' })
        .to(searchIconRef.current, { rotate: 10, scale: 1.1, duration: 0.14, ease: 'power2.inOut' })
        .to(searchIconRef.current, { rotate: -6, scale: 1.04, duration: 0.12, ease: 'power2.inOut' })
        .to(searchIconRef.current, { rotate: 0, scale: 1, duration: 0.2, ease: 'power2.out' });
    };
    const initial = setTimeout(triggerWiggle, 600);
    const interval = setInterval(triggerWiggle, 3400);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [isSearchFocused, searchQuery]);

  // Smooth GSAP sliding pill animation across platform tabs
  useLayoutEffect(() => {
    const track = tabsTrackRef.current;
    const pill = activePillRef.current;
    const activeEl = tabRefs.current[activePlatform];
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
  }, [activePlatform]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (rightControlsRef.current && !rightControlsRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openDropdown]);

  // Close dropdown on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
      }
    };
    if (openDropdown) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [openDropdown]);

  // Category multi-select toggle
  const toggleCategory = (cat) => {
    setSelectedCategories(prev => {
      const exists = prev.includes(cat);
      const next = exists ? prev.filter(c => c !== cat) : [...prev, cat];
      if (setSelectedCategory) {
        setSelectedCategory(next.length === 1 ? next[0] : (next.length === 0 ? 'All' : next[0]));
      }
      return next;
    });
  };

  const removeCategory = (cat) => {
    setSelectedCategories(prev => {
      const next = prev.filter(c => c !== cat);
      if (setSelectedCategory) {
        setSelectedCategory(next.length === 1 ? next[0] : (next.length === 0 ? 'All' : next[0]));
      }
      return next;
    });
  };

  const isTypeActive = selectedType && selectedType !== 'all';
  const isSortActive = sortBy && sortBy !== 'newest';
  const hasActiveCategories = selectedCategories.length > 0 || (selectedCategory && selectedCategory !== 'All');

  const hasAnyActiveFilter = 
    activePlatform !== 'all' || 
    hasActiveCategories || 
    isTypeActive || 
    selectedTag !== null ||
    searchQuery.trim().length > 0 ||
    isSortActive;

  const currentTypeOption = TYPE_OPTIONS.find(t => t.id === selectedType) || TYPE_OPTIONS[0];
  const currentSortOption = SORT_OPTIONS.find(s => s.id === sortBy) || (sortBy === 'latest' ? SORT_OPTIONS[0] : null) || SORT_OPTIONS[0];

  return (
    <div className="ui-taste-filter-bar ui-taste-filter-bar--editorial">
      {/* ── ROW 1: GSAP Animated Pill Tabs on Left · Wide Search Pill on Right ── */}
      <div className="ui-taste-top-row">
        <div className="ui-taste-tabs-track ui-taste-tabs-track--gsap" ref={tabsTrackRef} role="tablist" aria-label="Filter by platform">
          <span className="ui-taste-active-pill" ref={activePillRef} aria-hidden="true" />
          {PLATFORM_TABS.map((tab) => {
            const isActive = activePlatform === tab.id;
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                ref={(el) => { tabRefs.current[tab.id] = el; }}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`ui-taste-tab-btn ${isActive ? 'is-active' : ''}`}
                onClick={(e) => {
                  uiSounds.select();
                  const btn = e.currentTarget;
                  const iconEl = btn.querySelector('.ui-taste-tab-icon');
                  const textEl = btn.querySelector('.ui-taste-tab-label');
                  gsap.fromTo(
                    btn,
                    { scale: 0.94 },
                    { scale: 1, duration: 0.36, ease: 'back.out(2)', overwrite: 'auto', clearProps: 'transform' }
                  );
                  if (iconEl) {
                    gsap.fromTo(
                      iconEl,
                      { scale: 0.72, rotate: -10 },
                      { scale: 1, rotate: 0, duration: 0.42, ease: 'back.out(2.2)', overwrite: 'auto', clearProps: 'transform' }
                    );
                  }
                  if (textEl) {
                    gsap.fromTo(
                      textEl,
                      { y: 2, opacity: 0.7 },
                      { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' }
                    );
                  }
                  setActivePlatform(tab.id);
                }}
              >
                {IconComponent && (
                  <span className="ui-taste-tab-icon" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <IconComponent size={14} weight="bold" />
                  </span>
                )}
                <span className="ui-taste-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ui-taste-top-right">
          <div className="ui-taste-search-pill ui-taste-search-pill--wide" style={{ position: 'relative' }}>
            <span ref={searchIconRef} style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
              <MagnifyingGlass size={15} weight="bold" className="ui-taste-search-icon" />
            </span>
            <input
              type="text"
              placeholder={isSearchFocused ? 'Search inspirations, creators, or tags...' : ''}
              value={searchQuery}
              onFocus={() => {
                setIsSearchFocused(true);
                if (searchIconRef.current) {
                  gsap.fromTo(
                    searchIconRef.current,
                    { scale: 0.82, rotate: -16 },
                    { scale: 1.14, rotate: 0, duration: 0.42, ease: 'back.out(2.2)', overwrite: 'auto' }
                  );
                }
              }}
              onBlur={() => {
                setIsSearchFocused(false);
                if (searchIconRef.current) {
                  gsap.to(searchIconRef.current, { scale: 1, rotate: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' });
                }
              }}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (searchIconRef.current) {
                  gsap.fromTo(
                    searchIconRef.current,
                    { scale: 1.2 },
                    { scale: 1.05, duration: 0.24, ease: 'power2.out', overwrite: 'auto' }
                  );
                }
              }}
              className="ui-taste-search-input"
            />
            {!isSearchFocused && !searchQuery && (
              <span className="ui-taste-custom-placeholder" aria-hidden="true">
                {typedPlaceholder}
                <span className="ui-taste-typewriter-cursor" />
              </span>
            )}
            {searchQuery && (
              <button
                type="button"
                className="ui-taste-search-clear"
                onClick={() => {
                  uiSounds.pop();
                  setSearchQuery('');
                }}
                aria-label="Clear search"
              >
                <XPhosphor size={12} weight="bold" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── ROW 2: TAGS Strip (Horizontal Scrollable Borderless Category Pills) ── */}
      <div className="ui-taste-tags-row">
        <span className="ui-taste-tags-label">TAGS</span>
        <div
          className="ui-taste-tags-strip"
          role="group"
          aria-label="Category tags"
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.currentTarget.scrollLeft += e.deltaY;
            }
          }}
        >
          {UI_TASTES_CATEGORIES.map((cat) => {
            const isSelected = selectedCategories.includes(cat);
            const meta = CATEGORY_ICON_MAP[cat];
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isSelected}
                className={`ui-taste-tag-chip ${isSelected ? "is-selected" : ""}`}
                onClick={() => {
                  uiSounds.select();
                  toggleCategory(cat);
                }}
              >
                {meta && (
                  <span className="ui-taste-tag-icon" style={{ '--tag-icon-color': meta.color }}>
                    {meta.icon}
                  </span>
                )}
                <span>{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── ROW 3: Editorial Count + Reset (Left) · Type + Sort + Select (Right) ── */}
      <div className="ui-taste-bottom-row">
        <div className="ui-taste-bottom-left">
          <span className="ui-taste-count-label">
            {filteredCount} {filteredCount === 1 ? "INSPIRATION" : "INSPIRATIONS"}
          </span>
          {hasAnyActiveFilter && (
            <button
              type="button"
              className="ui-taste-reset-link"
              onClick={() => {
                uiSounds.pop();
                setSelectedCategories([]);
                onResetFilters();
              }}
            >
              Reset
            </button>
          )}
        </div>

        <div className="ui-taste-bottom-right" ref={rightControlsRef}>
          {/* Type Dropdown */}
          <div className="ui-taste-dropdown-wrapper">
            <button
              type="button"
              className={`ui-taste-dropdown-btn ${openDropdown === "type" ? "is-open" : ""} ${isTypeActive ? "is-active" : ""}`}
              onClick={() => {
                uiSounds.tap();
                setOpenDropdown(openDropdown === "type" ? null : "type");
              }}
              aria-haspopup="listbox"
              aria-expanded={openDropdown === "type"}
            >
              <span>Type: <strong>{currentTypeOption.label}</strong></span>
              <CaretDown
                size={12}
                weight="bold"
                className={`ui-taste-caret ${openDropdown === "type" ? "is-open" : ""}`}
              />
            </button>

            {openDropdown === "type" && (
              <div className="ui-taste-dropdown-menu" role="listbox">
                {TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = selectedType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ui-taste-dropdown-item ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        uiSounds.select();
                        setSelectedType(opt.id);
                        setOpenDropdown(null);
                      }}
                    >
                      <span className="ui-taste-item-label">
                        {Icon && <Icon size={14} weight="bold" />}
                        <span>{opt.label}</span>
                        <span className="cfe-tag-count ui-taste-dropdown-count">{filteredCount}</span>
                      </span>
                      {isSelected && <Check size={13} weight="bold" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sort Dropdown */}
          <div className="ui-taste-dropdown-wrapper">
            <button
              type="button"
              className={`ui-taste-dropdown-btn ${openDropdown === "sort" ? "is-open" : ""} ${isSortActive ? "is-active" : ""}`}
              onClick={() => {
                uiSounds.tap();
                setOpenDropdown(openDropdown === "sort" ? null : "sort");
              }}
              aria-haspopup="listbox"
              aria-expanded={openDropdown === "sort"}
            >
              <span>Sort: <strong>{currentSortOption.label}</strong></span>
              <CaretDown
                size={12}
                weight="bold"
                className={`ui-taste-caret ${openDropdown === "sort" ? "is-open" : ""}`}
              />
            </button>

            {openDropdown === "sort" && (
              <div className="ui-taste-dropdown-menu align-right" role="listbox">
                {SORT_OPTIONS.map((opt) => {
                  const isSelected = (!sortBy && opt.id === "newest") || sortBy === opt.id || (sortBy === "latest" && opt.id === "newest");
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`ui-taste-dropdown-item ${isSelected ? "is-selected" : ""}`}
                      onClick={() => {
                        uiSounds.select();
                        setSortBy(opt.id);
                        setOpenDropdown(null);
                      }}
                    >
                      <span className="ui-taste-item-label">
                        <span>{opt.label}</span>
                        <span className="cfe-tag-count ui-taste-dropdown-count">{filteredCount}</span>
                      </span>
                      {isSelected && <Check size={13} weight="bold" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Multi-Select Toggle Button */}
          {onToggleSelectMode && (
            <button
              type="button"
              className={`ui-taste-select-toggle-btn ${isSelectMode ? "is-active" : ""}`}
              onClick={() => {
                isSelectMode ? uiSounds.toggleOff() : uiSounds.toggleOn();
                onToggleSelectMode();
              }}
              title={isSelectMode ? "Exit Selection Mode" : "Select items to delete or organize"}
              aria-pressed={isSelectMode}
            >
              {isSelectMode ? (
                <>
                  <Check size={14} weight="bold" />
                  <span>Done</span>
                  {selectedCount > 0 && (
                    <span className="ui-taste-select-badge">{selectedCount}</span>
                  )}
                </>
              ) : (
                <>
                  <CheckSquare size={14} strokeWidth={2.2} />
                  <span>Select</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}