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
      className="relative z-20 -my-1 overflow-hidden py-2 sm:py-2.5 border-y border-black/10 bg-white text-[#080707] select-none"
    >
      <div className="flex w-max animate-marquee whitespace-nowrap">
        {repeated.map((item, idx) => (
          <div key={idx} className="inline-flex items-center gap-4 px-4 sm:gap-6 sm:px-6">
            <span className="font-archivo text-xs sm:text-sm md:text-base font-semibold tracking-wider uppercase text-[#080707]">
              {item}
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-[#080707]/45" />
          </div>
        ))}
      </div>
    </div>
  );
};
