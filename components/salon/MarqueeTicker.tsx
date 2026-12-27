'use client';

import React from 'react';

interface MarqueeTickerProps {
  brandName?: string;
  subBrandName?: string;
  locality?: string;
  hoursDisplay?: string;
}

export const MarqueeTicker: React.FC<MarqueeTickerProps> = ({
  brandName = 'FRESH SALON',
  subBrandName = 'FRESH UNISEX SALOON',
  locality = 'BALMATTA • HAMPANKATTA, MANGALORE',
  hoursDisplay = 'OPEN DAILY 8:30 AM – 9:00 PM',
}) => {
  const items = [
    brandName.toUpperCase(),
    subBrandName.toUpperCase(),
    'HAIRCUTS & BEARD SCULPTING',
    'KERATIN • HAIR BOTOX • SMOOTHENING',
    'FACIALS & SKIN CARE',
    hoursDisplay.toUpperCase(),
    locality.toUpperCase(),
  ];
  const repeated = [...items, ...items, ...items];

  return (
    <div
      aria-hidden="true"
      className="relative z-10 overflow-hidden border-y border-border/40 bg-[#0d0d10]/85 backdrop-blur-md py-3.5 select-none"
    >
      <div className="flex w-max animate-marquee whitespace-nowrap">
        {repeated.map((item, idx) => (
          <div key={idx} className="inline-flex items-center gap-6 px-6">
            <span className="font-mono text-[11px] sm:text-xs tracking-[0.28em] text-foreground/80 uppercase font-medium">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-bronze/70" />
          </div>
        ))}
      </div>
    </div>
  );
};
