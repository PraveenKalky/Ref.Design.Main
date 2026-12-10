import React from 'react';

export default function TextPill({ content, bgClass, colorClass }) {
  return (
    <div 
      className={`flex h-[28px] md:h-[44px] items-center justify-center overflow-clip px-[11px] md:px-[20px] relative rounded-[200px] ${bgClass || 'bg-white'}`}
    >
      <span className={`font-semibold text-[11.5px] md:text-[16px] whitespace-nowrap ${colorClass || 'text-black'}`}>
        {content}
      </span>
    </div>
  );
}
