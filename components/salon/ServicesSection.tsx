'use client';

import React, { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight, Sparkles, Check } from 'lucide-react';
import { PackageRecord, ServiceCategoryRecord, ServiceRecord, SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';
import { useHorizontalCardCarousel } from './useHorizontalCardCarousel';

interface ServicesSectionProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  onSelectService: (serviceId: string, serviceName: string) => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  settings,
  categories,
  services,
  packages,
  onSelectService,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [selectedServiceByCat, setSelectedServiceByCat] = useState<Record<string, ServiceRecord>>({});

  const packagesCarousel = useHorizontalCardCarousel({
    itemCount: packages.length,
  });

  const visibleCategories =
    selectedCategory === 'all'
      ? categories
      : categories.filter((c) => c.id === selectedCategory);

  const checkScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setCanScrollLeft(scrollLeft > 20);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 20);
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.addEventListener('scroll', checkScroll, { passive: true });
    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            checkScroll();
            obs.disconnect();
          }
        },
        { rootMargin: '200px 0px' }
      );
      obs.observe(el);
      return () => {
        el.removeEventListener('scroll', checkScroll);
        obs.disconnect();
      };
    }
    return () => el.removeEventListener('scroll', checkScroll);
  }, [visibleCategories.length]);

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = scrollContainerRef.current.clientWidth * 0.8;
    scrollContainerRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="services"
      className="relative z-10 px-4 pt-8 pb-8 sm:pt-12 sm:pb-12 md:pt-14 md:pb-14 sm:px-8 md:px-16 section-surface-services overflow-hidden"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="text-left space-y-3 max-w-3xl">
          <span className="eyebrow text-bronze text-xs sm:text-sm tracking-widest">
            SERVICES &amp; PRICING
          </span>
          <h2 className="display text-4xl sm:text-6xl md:text-7xl text-foreground">
            Services &amp; Rates.
          </h2>
          <p className="font-sans text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Quality grooming at honest prices at {settings.brandName} ({settings.subBrandName}), {settings.locality}. Tap any service below to select and reserve.
          </p>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/20 pb-3">
          <div className="flex items-center flex-nowrap gap-2 overflow-x-auto pb-1 scrollbar-none ios-smooth-scroll -mx-4 px-4 sm:mx-0 sm:px-0 min-w-0">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                trackEvent('service_category_filter', { source: 'home_services', category_id: 'all' });
              }}
              className={`px-3.5 py-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-wider rounded-full transition-all shrink-0 whitespace-nowrap cursor-pointer ${
                selectedCategory === 'all'
                  ? 'border border-white/80 bg-white text-background font-bold shadow-md'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/5 border border-white/10'
              }`}
            >
              All ({categories.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  trackEvent('service_category_filter', { source: 'home_services', category_id: cat.id });
                }}
                className={`px-3.5 py-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-wider rounded-full transition-all shrink-0 whitespace-nowrap cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'border border-white/80 bg-white text-background font-bold shadow-md'
                    : 'text-muted-foreground hover:text-foreground hover:bg-white/5 border border-white/10'
                }`}
              >
                {cat.title}
              </button>
            ))}

            {packages.length > 0 && (
              <a
                href="#packages"
                className="px-3.5 py-1.5 text-[11px] sm:text-xs font-mono uppercase tracking-wider rounded-full transition-all shrink-0 whitespace-nowrap border border-bronze/50 bg-white/[0.06] text-bronze hover:bg-white/15 hover:border-bronze flex items-center gap-1.5"
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>Packages</span>
              </a>
            )}
          </div>

          {visibleCategories.length > 1 && (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => scroll('left')}
                disabled={!canScrollLeft}
                className="ios-glass-btn-circle disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Previous service card"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                disabled={!canScrollRight}
                className="ios-glass-btn-circle disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Next service card"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Category Rate Cards Carousel */}
        <div
          ref={scrollContainerRef}
          className={`flex items-stretch gap-5 sm:gap-6 pb-2 overflow-x-auto snap-x snap-mandatory scrollbar-none ios-smooth-scroll -mx-4 px-4 sm:mx-0 sm:px-0 ${
            visibleCategories.length === 1 ? 'justify-center' : ''
          }`}
        >
          {visibleCategories.map((cat) => {
            const catServices = services.filter((s) => s.categoryId === cat.id);
            const selectedSvc =
              selectedServiceByCat[cat.id] && catServices.some((s) => s.id === selectedServiceByCat[cat.id].id)
                ? selectedServiceByCat[cat.id]
                : catServices[0];

            return (
              <div
                key={cat.id}
                className="relative shrink-0 w-[86vw] sm:w-[380px] md:w-[400px] h-[460px] sm:h-[480px] snap-center rounded-2xl overflow-hidden border border-white/10 bg-[#141417] ios-hardware-card shadow-2xl transition-all duration-500 hover:border-bronze flex flex-col group p-4 sm:p-5"
              >
                <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                  <Image
                    src={cat.imageUrl || '/images/gallery/new-gallery-1.webp'}
                    alt={cat.title}
                    fill
                    sizes="(max-width: 768px) 86vw, 400px"
                    className="object-cover object-center grayscale contrast-115 brightness-[0.38] blur-[2px] opacity-30 scale-105 transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#141417]/80 via-[#141417]/95 to-[#141417]" />
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <span className="eyebrow bg-background/90 px-2.5 py-1 text-[10px] text-bronze border border-white/15 rounded-full font-bold truncate">
                    {cat.badge || cat.title.toUpperCase()}
                  </span>
                  <Link
                    href={`/services/${cat.slug}`}
                    className="text-[10px] font-mono text-muted-foreground hover:text-bronze transition-colors shrink-0"
                  >
                    View Guide →
                  </Link>
                </div>

                <div className="relative z-10 flex items-end justify-between gap-3 pt-3 pb-2">
                  <div className="min-w-0">
                    <h3 className="font-archivo text-lg sm:text-xl text-foreground font-bold tracking-wide leading-tight">
                      {cat.title}
                    </h3>
                    <span className="text-[11px] font-mono text-muted-foreground block mt-0.5">
                      {catServices.length} items • {cat.subtitle}
                    </span>
                  </div>
                  {selectedSvc && (
                    <div className="text-right shrink-0">
                      <span className="text-[9px] font-mono uppercase text-muted-foreground tracking-wider block">
                        PRICE
                      </span>
                      <span className="font-doto text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                        {selectedSvc.priceDisplay || `₹${selectedSvc.priceInr.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                  )}
                </div>

                <div className="relative z-10 my-2 flex-1 min-h-0 space-y-1 overflow-y-auto pr-1 scrollbar-thin divide-y divide-white/5 border-t border-b border-white/10 py-1">
                  {catServices.map((svc) => {
                    const isSelected = selectedSvc?.id === svc.id;
                    return (
                      <div
                        key={svc.id}
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          setSelectedServiceByCat((prev) => ({ ...prev, [cat.id]: svc }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedServiceByCat((prev) => ({ ...prev, [cat.id]: svc }));
                          }
                        }}
                        className={`w-full flex items-center justify-between py-2 px-2.5 rounded-xl transition-all cursor-pointer text-left ${
                          isSelected
                            ? 'bg-white/15 border border-bronze text-foreground shadow-sm'
                            : 'hover:bg-white/5 border border-transparent text-foreground/85 hover:text-foreground'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <span className="text-xs sm:text-sm font-medium block leading-snug">
                            {svc.name}
                          </span>
                          {svc.durationMinutes && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {svc.durationMinutes} min
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {svc.originalPriceInr != null && svc.originalPriceInr > svc.priceInr && (
                            <span className="font-mono text-[11px] text-muted-foreground line-through">
                              ₹{svc.originalPriceInr.toLocaleString('en-IN')}
                            </span>
                          )}
                          <span className="font-mono text-xs sm:text-sm font-bold text-foreground">
                            {svc.priceDisplay || `₹${svc.priceInr.toLocaleString('en-IN')}`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="relative z-10 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedSvc;
                      if (!target) return;
                      trackEvent('booking_click', {
                        source: 'home_services_card',
                        service_id: target.id,
                        service_name: target.name,
                      });
                      onSelectService(target.id, target.name);
                    }}
                    className="ios-btn-dark-pill w-full justify-center !py-2.5 !px-3.5 text-[11px] sm:text-xs font-bold shadow-md hover:border-bronze cursor-pointer"
                  >
                    <span className="truncate">
                      {selectedSvc
                        ? `Book ${selectedSvc.name} (${selectedSvc.priceDisplay})`
                        : `Book ${cat.title}`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-bronze shrink-0" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Grooming Package Deals (Swipe Left to Next Card) */}
        {packages.length > 0 && (
          <div id="packages" className="relative scroll-mt-24 pt-4 space-y-5 section-surface-packages-glow rounded-3xl">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1.5">
                <span className="eyebrow text-bronze text-[10px] block">BEST VALUE COMBOS</span>
                <h3 className="display text-3xl sm:text-5xl text-foreground">Package Deals</h3>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  Swipe left for next combo ({packagesCarousel.activeIndex + 1}/{packages.length})
                </p>
              </div>

              {packages.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={packagesCarousel.goPrev}
                    className="ios-glass-btn-circle cursor-pointer"
                    aria-label="Previous package deal"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={packagesCarousel.goNext}
                    className="ios-glass-btn-circle cursor-pointer"
                    aria-label="Next package deal"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div
              ref={packagesCarousel.trackRef}
              {...packagesCarousel.interactionProps}
              className="flex items-stretch gap-4 sm:gap-6 pb-2 overflow-x-auto snap-x snap-mandatory scrollbar-none ios-smooth-scroll -mx-4 px-4 sm:mx-0 sm:px-0 cursor-grab active:cursor-grabbing select-none"
            >
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="relative isolate overflow-hidden shrink-0 w-[85vw] sm:w-[370px] md:w-[400px] snap-center rounded-2xl border border-white/15 bg-[#141417] p-5 sm:p-6 flex flex-col justify-between gap-5 shadow-2xl hover:border-bronze transition-colors ios-hardware-card"
                >
                  {pkg.imageUrl && (
                    <div className="absolute inset-0 -z-10 pointer-events-none" aria-hidden="true">
                      <img src={pkg.imageUrl} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-center" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
                      <div className="absolute inset-0 bg-black/65 bg-gradient-to-b from-black/25 via-transparent to-black/75" />
                    </div>
                  )}
                  <div className="relative space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      {pkg.badge && <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/15 font-mono text-[10px] text-bronze uppercase">
                        {pkg.badge}
                      </span>}
                      {pkg.savingsText && (
                        <span className="font-mono text-[11px] font-bold text-emerald-400">
                          {pkg.savingsText}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="font-archivo text-xl text-white font-bold">{pkg.name}</h4>
                      <div className="text-right shrink-0">
                        <span className="font-doto text-2xl font-extrabold text-white">
                          ₹{pkg.priceInr.toLocaleString('en-IN')}
                        </span>
                        {pkg.originalPriceInr != null && pkg.originalPriceInr > pkg.priceInr && (
                          <span className="block font-mono text-[11px] text-neutral-400 line-through">
                            ₹{pkg.originalPriceInr.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className={`font-sans text-xs ${pkg.imageUrl ? 'text-neutral-200' : 'text-muted-foreground'}`}>{pkg.description}</p>
                    {pkg.durationMinutes != null && <p className="font-mono text-xs text-neutral-400">{pkg.durationMinutes} min</p>}

                    <ul className="space-y-1.5 pt-2 border-t border-white/10">
                      {pkg.includes.map((item, idx) => (
                        <li key={idx} className="flex items-center gap-2 text-xs text-foreground/90 font-sans">
                          <Check className="h-3.5 w-3.5 text-bronze shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      trackEvent('booking_click', {
                        source: 'home_packages_card',
                        service_id: pkg.id,
                        service_name: pkg.name,
                        value: pkg.priceInr,
                        currency: 'INR',
                      });
                      onSelectService(pkg.id, pkg.name);
                    }}
                    className="ios-btn-dark-pill w-full justify-center !py-2.5 text-xs font-bold hover:border-bronze"
                  >
                    <span>Select {pkg.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-bronze" />
                  </button>
                </div>
              ))}
            </div>

            {packages.length > 1 && (
              <div className="flex items-center justify-center gap-1 pt-1">
                {packages.map((pkg, idx) => (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => packagesCarousel.scrollToIndex(idx)}
                    aria-label={`Go to ${pkg.name}`}
                    className="p-2.5 flex items-center justify-center cursor-pointer"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        packagesCarousel.activeIndex === idx
                          ? 'w-6 bg-bronze'
                          : 'w-2 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Internal Links + Full Services Directory CTA */}
        <div className="pt-2 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/30">
          <div className="flex items-center flex-wrap gap-1.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/services/${cat.slug}`}
                className="px-2.5 py-1 rounded-full bg-white/[0.03] hover:bg-white/10 border border-white/10 font-mono text-[10px] text-muted-foreground hover:text-foreground transition-colors"
              >
                {cat.title}
              </Link>
            ))}
          </div>

          <Link
            href="/services"
            className="ios-glass-capsule rounded-full !py-2 !px-5 text-xs font-semibold hover:border-bronze transition-all group flex items-center gap-2 text-foreground/90 hover:text-foreground shadow-lg shrink-0 self-end sm:self-auto"
          >
            <span>Full Directory &amp; Pricing</span>
            <ArrowRight className="h-3.5 w-3.5 text-bronze transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
};
