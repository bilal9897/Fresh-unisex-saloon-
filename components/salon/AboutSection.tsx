'use client';

import React from 'react';
import { SiteSettings } from '@/lib/types';
import { Reveal } from './Reveal';

interface AboutSectionProps {
  settings: SiteSettings;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ settings }) => {
  return (
    <section
      id="about"
      aria-label={`About ${settings.brandName}`}
      className="relative z-10 px-4 pt-12 pb-10 sm:pt-16 sm:pb-12 md:pt-20 md:pb-16 sm:px-8 md:px-16 scroll-mt-20 overflow-hidden section-surface-heritage"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-14 items-start">
          <div className="lg:col-span-7 space-y-5">
            <Reveal className="space-y-3">
              <span className="eyebrow text-bronze block">{settings.aboutEyebrow}</span>
              <h2 className="display text-4xl sm:text-6xl md:text-7xl text-foreground leading-[0.94]">
                {settings.aboutHeading}
              </h2>
              <p className="font-serif italic text-xl sm:text-2xl text-foreground/90 pt-1">
                {settings.subBrandName} — {settings.addressLine}
              </p>
            </Reveal>

            <Reveal className="space-y-3.5 max-w-2xl">
              <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
                {settings.aboutSummary}
              </p>
            </Reveal>

            <Reveal className="grid grid-cols-3 gap-4 sm:gap-6 border-t border-border/40 pt-5 max-w-xl">
              <div>
                <div className="font-doto text-xl sm:text-3xl font-bold text-foreground">
                  {settings.experienceStat}
                </div>
                <div className="eyebrow text-[9px] sm:text-[10px] text-muted-foreground mt-1">
                  Experience
                </div>
              </div>
              <div>
                <div className="font-doto text-xl sm:text-3xl font-bold text-foreground">
                  {settings.milestoneStat}
                </div>
                <div className="eyebrow text-[9px] sm:text-[10px] text-muted-foreground mt-1">
                  Milestone
                </div>
              </div>
              <div>
                <div className="font-doto text-xl sm:text-3xl font-bold text-bronze">
                  {settings.teamStat}
                </div>
                <div className="eyebrow text-[9px] sm:text-[10px] text-muted-foreground mt-1">
                  Stylists
                </div>
              </div>
            </Reveal>
          </div>

          {/* Right Card: Studio Pillars & Team (when configured in CMS) */}
          <div className="lg:col-span-5">
            <Reveal className="relative rounded-2xl border border-white/10 bg-[#141417] ios-hardware-card p-6 sm:p-8 shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
                <span className="eyebrow text-bronze text-[10px]">STUDIO STANDARDS</span>
                <span className="font-mono text-[10px] text-muted-foreground uppercase">
                  {settings.locality} • {settings.postalCode}
                </span>
              </div>

              <ul className="space-y-4">
                <li className="border-b border-white/5 pb-3">
                  <span className="font-mono text-[10px] text-bronze uppercase tracking-widest block">01 • UNISEX LOUNGE</span>
                  <h3 className="font-archivo text-base text-white mt-0.5">Men, Women &amp; Kids</h3>
                  <p className="font-sans text-xs text-muted-foreground mt-1">
                    Dedicated haircut, beard sculpting, smoothing, keratin, and skin care under one roof.
                  </p>
                </li>
                <li className="border-b border-white/5 pb-3">
                  <span className="font-mono text-[10px] text-bronze uppercase tracking-widest block">02 • TRANSPARENT MENU</span>
                  <h3 className="font-archivo text-base text-white mt-0.5">Complimentary Consultation</h3>
                  <p className="font-sans text-xs text-muted-foreground mt-1">
                    Honest guidance matched to hair texture and length, with walk-ins and online reservations welcome.
                  </p>
                </li>
                <li>
                  <span className="font-mono text-[10px] text-bronze uppercase tracking-widest block">03 • OPEN DAILY</span>
                  <h3 className="font-archivo text-base text-white mt-0.5">{settings.hoursDisplay}</h3>
                  <p className="font-sans text-xs text-muted-foreground mt-1">
                    Conveniently located at {settings.addressLine}, {settings.locality}.
                  </p>
                </li>
              </ul>

              {settings.teamMembers.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <span className="font-mono text-[10px] text-bronze uppercase tracking-widest block">
                    STUDIO TEAM
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {settings.teamMembers.map((m, idx) => (
                      <div key={idx} className="rounded-xl bg-white/[0.03] border border-white/10 p-2.5">
                        <p className="font-archivo text-xs text-white font-bold">{m.name}</p>
                        <p className="font-mono text-[10px] text-bronze">{m.role}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
};
