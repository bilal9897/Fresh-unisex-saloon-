'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Search, Filter, Clock, Check, ArrowRight, Sparkles, Scissors } from 'lucide-react';
import {
  OfferRecord,
  PackageRecord,
  ServiceCategoryRecord,
  ServiceRecord,
  SiteSettings,
} from '@/lib/types';
import { trackEvent } from '@/lib/analytics';
import { AuraBackground } from './AuraBackground';
import { Header } from './Header';
import { Footer } from './Footer';
import { BookingModal } from './BookingModal';

interface ServicesClientProps {
  settings: SiteSettings;
  categories: ServiceCategoryRecord[];
  services: ServiceRecord[];
  packages: PackageRecord[];
  activeOffers: OfferRecord[];
}

export const ServicesClient: React.FC<ServicesClientProps> = ({
  settings,
  categories,
  services,
  packages,
  activeOffers,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  useEffect(() => {
    trackEvent('service_view', { page_path: '/services' });
  }, []);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return services.filter((svc) => {
      const catMatch = selectedCategory === 'all' || svc.categoryId === selectedCategory;
      const qMatch =
        !q ||
        svc.name.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q) ||
        (categoryMap.get(svc.categoryId)?.title.toLowerCase().includes(q) ?? false);
      return catMatch && qMatch;
    });
  }, [services, selectedCategory, searchQuery, categoryMap]);

  const handleBook = (id: string | null, label: string | null) => {
    trackEvent('booking_click', {
      source: 'services_directory',
      service_id: id || '',
      service_name: label || '',
    });
    setSelectedId(id);
    setSelectedLabel(label);
    setIsBookingOpen(true);
  };

  return (
    <main className="min-h-screen bg-background text-foreground relative">
      <AuraBackground />
      <Header settings={settings} onOpenBooking={() => handleBook(null, null)} isHidden={isBookingOpen} />

      <div className="pt-28 sm:pt-36 pb-20 px-4 sm:px-8 md:px-16 max-w-7xl mx-auto space-y-10 relative z-10">
        <nav aria-label="Breadcrumb" className="flex items-center justify-between border-b border-border/30 pb-4 text-xs font-mono text-muted-foreground">
          <Link href="/" className="inline-flex items-center gap-2 hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
          <span className="eyebrow text-bronze text-xs">SERVICES &amp; PRICING</span>
        </nav>

        <section className="space-y-4 max-w-3xl">
          <span className="eyebrow text-bronze">{settings.brandName.toUpperCase()} RATE CARD</span>
          <h1 className="display text-5xl sm:text-7xl text-foreground">Services &amp; Pricing.</h1>
          <p className="font-sans text-sm sm:text-base text-muted-foreground leading-relaxed">
            Quality grooming at honest prices at {settings.subBrandName}, {settings.addressLine}, {settings.locality}. {settings.hoursDisplay}.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/services/${cat.slug}`}
                className="px-3 py-1 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 hover:border-bronze font-mono text-[10px] uppercase tracking-wider text-foreground/85"
              >
                {cat.title} Guide
              </Link>
            ))}
          </div>
        </section>

        {/* Active Offers Strip */}
        {activeOffers.length > 0 && (
          <section aria-label="Active Offers" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeOffers.map((offer) => (
              <div key={offer.id} className="rounded-2xl border border-bronze/40 bg-[#141417] p-5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-[10px] uppercase text-bronze">{offer.badge}</span>
                  <h2 className="font-archivo text-base text-white font-bold">{offer.title}</h2>
                  <p className="font-sans text-xs text-muted-foreground">{offer.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleBook(null, `Offer: ${offer.title}`)}
                  className="ios-btn-dark-pill !py-2 !px-4 text-xs font-bold shrink-0 hover:border-bronze"
                >
                  <span>Claim</span>
                  <ArrowRight className="h-3.5 w-3.5 text-bronze" />
                </button>
              </div>
            ))}
          </section>
        )}

        {/* Package Deals */}
        {packages.length > 0 && (
          <section id="packages" aria-label="Grooming Packages" className="space-y-4">
            <h2 className="display text-3xl sm:text-4xl text-foreground">Package Deals</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {packages.map((pkg) => (
                <div key={pkg.id} className="rounded-2xl border border-white/15 bg-[#141417] p-5 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="text-bronze uppercase">{pkg.badge}</span>
                      {pkg.savingsText && <span className="text-emerald-400 font-bold">{pkg.savingsText}</span>}
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-archivo text-lg text-white font-bold">{pkg.name}</h3>
                      <div className="text-right">
                        <span className="font-doto text-2xl font-extrabold text-white">
                          ₹{pkg.priceInr.toLocaleString('en-IN')}
                        </span>
                        {pkg.originalPriceInr != null && (
                          <span className="block font-mono text-[11px] text-neutral-500 line-through">
                            ₹{pkg.originalPriceInr.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">{pkg.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleBook(pkg.id, pkg.name)}
                    className="ios-btn-dark-pill w-full justify-center !py-2.5 text-xs font-bold hover:border-bronze"
                  >
                    <span>Select {pkg.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-bronze" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Filter & Search */}
        <div className="space-y-4 border-b border-border/30 pb-5">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search services (e.g., haircut, keratin, facial)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#141417] border border-white/10 text-xs font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-bronze"
            />
          </div>

          <div className="flex items-center flex-nowrap gap-2 overflow-x-auto pb-1 scrollbar-none">
            <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-4 py-2 text-xs font-mono uppercase rounded-full shrink-0 cursor-pointer ${
                selectedCategory === 'all'
                  ? 'border border-bronze bg-elevated text-foreground font-bold'
                  : 'text-muted-foreground border border-white/10'
              }`}
            >
              All ({services.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 text-xs font-mono uppercase rounded-full shrink-0 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'border border-bronze bg-elevated text-foreground font-bold'
                    : 'text-muted-foreground border border-white/10'
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </div>

        {/* Services Grid */}
        {filteredServices.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-border/40 rounded-2xl space-y-3">
            <Scissors className="h-7 w-7 text-muted-foreground mx-auto" />
            <p className="font-archivo text-lg text-foreground">No matching services found</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="ios-btn-dark-pill !py-2 !px-4 text-xs"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredServices.map((svc) => {
              const cat = categoryMap.get(svc.categoryId);
              return (
                <article
                  key={svc.id}
                  className="rounded-2xl overflow-hidden border border-white/10 bg-[#141417] shadow-2xl hover:border-bronze transition-colors flex flex-col justify-between group"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-background">
                    <Image
                      src={svc.imageUrl || cat?.imageUrl || '/images/gallery/new-gallery-1.webp'}
                      alt={svc.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover object-center grayscale contrast-105 group-hover:scale-105 group-hover:grayscale-0 transition-all duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#141417] via-[#141417]/40 to-transparent" />

                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                      <span className="eyebrow bg-background/90 px-2.5 py-1 text-[10px] text-bronze border border-white/15 rounded-full">
                        {cat?.title || 'Service'}
                      </span>
                      {svc.isPopular && (
                        <span className="eyebrow bg-bronze text-background px-2.5 py-1 text-[9px] font-bold rounded-full flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          POPULAR
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                      <div>
                        <span className="font-doto text-2xl font-extrabold text-foreground">
                          {svc.priceDisplay}
                        </span>
                        {svc.originalPriceInr != null && svc.originalPriceInr > svc.priceInr && (
                          <span className="ml-2 font-mono text-xs text-neutral-400 line-through">
                            ₹{svc.originalPriceInr.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      {svc.durationMinutes && (
                        <span className="font-mono text-xs text-muted-foreground bg-background/90 px-2.5 py-1 rounded-full border border-white/10 inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-bronze" />
                          {svc.durationMinutes}m
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <h3 className="font-archivo text-lg text-foreground font-bold">{svc.name}</h3>
                      <p className="font-sans text-xs text-muted-foreground leading-relaxed">
                        {svc.description}
                      </p>
                    </div>

                    {svc.features.length > 0 && (
                      <div className="pt-2 border-t border-white/10 space-y-1 font-mono text-xs text-foreground/80">
                        {svc.features.map((f, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <Check className="h-3.5 w-3.5 text-bronze shrink-0" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleBook(svc.id, svc.name)}
                      className="ios-btn-dark-pill w-full justify-center !py-2.5 text-xs font-bold hover:border-bronze"
                    >
                      <span>Book {svc.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-bronze" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Footer settings={settings} categories={categories} services={services} onOpenBooking={() => handleBook(null, null)} />

      <BookingModal
        settings={settings}
        categories={categories}
        services={services}
        packages={packages}
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        initialServiceId={selectedId}
        initialServiceLabel={selectedLabel}
      />
    </main>
  );
};
