'use client';

import React, { useRef, useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Play,
  Pause,
  X,
  Volume2,
  VolumeX,
  Calendar,
  Film,
} from 'lucide-react';
import { GalleryRecord, SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface GallerySectionProps {
  settings: SiteSettings;
  galleryItems: GalleryRecord[];
  onOpenBooking: () => void;
  onModalStateChange?: (isOpen: boolean) => void;
}

export const GallerySection: React.FC<GallerySectionProps> = ({
  settings,
  galleryItems,
  onOpenBooking,
  onModalStateChange,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedItem, setSelectedItem] = useState<GalleryRecord | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [showPlayIcon, setShowPlayIcon] = useState(false);

  const previewItems = galleryItems.slice(0, 12);
  const reelsCount = galleryItems.filter((i) => i.mediaType === 'video').length;

  useEffect(() => {
    onModalStateChange?.(selectedItem !== null);
  }, [selectedItem, onModalStateChange]);

  useEffect(() => {
    if (!selectedItem) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedItem]);

  const currentIndex = selectedItem
    ? previewItems.findIndex((i) => i.id === selectedItem.id)
    : -1;

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!previewItems.length) return;
    const newIdx = currentIndex > 0 ? currentIndex - 1 : previewItems.length - 1;
    setSelectedItem(previewItems[newIdx]);
    setIsPlaying(true);
    setVideoProgress(0);
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!previewItems.length) return;
    const newIdx = currentIndex < previewItems.length - 1 ? currentIndex + 1 : 0;
    setSelectedItem(previewItems[newIdx]);
    setIsPlaying(true);
    setVideoProgress(0);
  };

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setIsPlaying(true);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
    setShowPlayIcon(true);
    setTimeout(() => setShowPlayIcon(false), 600);
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  };

  const checkScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setCanScrollLeft(scrollLeft > 20);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 20);
    const itemWidth = clientWidth * 0.75;
    setActiveIndex(Math.min(previewItems.length - 1, Math.max(0, Math.round(scrollLeft / itemWidth))));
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
  }, [previewItems.length]);

  const scroll = (dir: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    scrollContainerRef.current.scrollBy({
      left: (dir === 'left' ? -1 : 1) * scrollContainerRef.current.clientWidth * 0.75,
      behavior: 'smooth',
    });
  };

  if (previewItems.length === 0) return null;

  return (
    <section
      id="gallery"
      className="relative z-10 px-4 py-8 sm:py-12 md:py-16 sm:px-8 md:px-16 section-surface-gallery overflow-hidden"
    >
      <div className="mx-auto max-w-7xl space-y-6 sm:space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="eyebrow text-bronze text-[10px] tracking-[0.26em]">
                PORTFOLIO &amp; REELS
              </span>
              {reelsCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/[0.04] border border-white/15 text-[9.5px] font-mono text-bronze uppercase">
                  <Film className="h-2.5 w-2.5" />
                  <span>{reelsCount} Reels</span>
                </span>
              )}
            </div>
            <h2 className="display text-5xl sm:text-7xl md:text-8xl text-foreground">Our Work.</h2>
            <p className="max-w-md font-sans text-sm sm:text-base text-muted-foreground">
              Explore master haircuts, beard sculpts, and live studio reels from {settings.brandName}, {settings.locality}.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="font-mono text-xs text-muted-foreground tracking-widest hidden sm:block">
              <span className="text-foreground font-bold font-doto text-sm">
                {String(activeIndex + 1).padStart(2, '0')}
              </span>
              <span> / {String(previewItems.length).padStart(2, '0')}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scroll('left')}
                disabled={!canScrollLeft}
                className="ios-glass-btn-circle disabled:opacity-30 cursor-pointer"
                aria-label="Previous gallery item"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                disabled={!canScrollRight}
                className="ios-glass-btn-circle disabled:opacity-30 cursor-pointer"
                aria-label="Next gallery item"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={scrollContainerRef}
          className="flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory pb-2 scrollbar-none ios-smooth-scroll -mx-4 px-4 sm:mx-0 sm:px-0"
        >
          {previewItems.map((item) => {
            const coverSrc =
              item.mediaType === 'video'
                ? item.posterUrl || '/images/hero/salon-placeholder.webp'
                : item.mediaUrl;
            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                aria-label={item.title}
                onClick={() => {
                  trackEvent('gallery_item_open', {
                    source: 'home_lookbook',
                    item_id: item.id,
                    media_type: item.mediaType,
                  });
                  setSelectedItem(item);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedItem(item);
                  }
                }}
                className="relative shrink-0 w-[76vw] sm:w-[360px] md:w-[400px] aspect-[3/4] min-h-[420px] rounded-2xl sm:rounded-3xl snap-center group overflow-hidden border border-white/10 bg-[#141417] ios-hardware-card shadow-2xl transition-all duration-500 hover:border-bronze cursor-pointer"
              >
                <Image
                  src={coverSrc}
                  alt={item.altText || item.title}
                  fill
                  sizes="(max-width: 768px) 76vw, 400px"
                  className="object-cover object-center grayscale contrast-110 transition-transform duration-700 group-hover:scale-105 group-hover:grayscale-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 pointer-events-none" />

                {item.mediaType === 'video' && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                    <div className="h-14 w-14 rounded-full bg-black/60 border border-white/25 backdrop-blur-md flex items-center justify-center text-white shadow-2xl group-hover:scale-110 group-hover:bg-bronze group-hover:text-black transition-all">
                      <Play className="h-6 w-6 fill-current ml-0.5" />
                    </div>
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 p-4 z-10">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-bronze block">
                    {item.category}
                  </span>
                  <h3 className="font-archivo text-sm sm:text-base text-white font-bold truncate mt-0.5">
                    {item.title}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-1 pb-4 flex justify-end border-b border-border/30">
          <Link
            href="/gallery"
            className="ios-glass-capsule rounded-full !py-2.5 !px-5 text-xs font-semibold hover:border-bronze transition-all group flex items-center gap-2 text-foreground/90 hover:text-foreground shadow-lg"
          >
            <span>View Full Gallery ({galleryItems.length})</span>
            <ArrowRight className="h-3.5 w-3.5 text-bronze transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedItem.title}
          className="fixed inset-0 z-[70] flex items-center justify-center p-2 sm:p-6 bg-black/95 backdrop-blur-2xl"
          onClick={() => setSelectedItem(null)}
        >
          <div className="relative flex items-center justify-center w-full max-w-[420px] h-[88vh] max-h-[820px]">
            <button
              type="button"
              onClick={handlePrev}
              className="hidden md:flex absolute -left-16 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/70 border border-white/20 text-white items-center justify-center cursor-pointer"
              aria-label="Previous item"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="hidden md:flex absolute -right-16 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/70 border border-white/20 text-white items-center justify-center cursor-pointer"
              aria-label="Next item"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full h-full rounded-[28px] border border-white/20 bg-black overflow-hidden flex flex-col justify-between"
            >
              {selectedItem.mediaType === 'video' ? (
                <>
                  <video
                    ref={videoRef}
                    key={selectedItem.id}
                    src={selectedItem.mediaUrl}
                    poster={selectedItem.posterUrl || '/images/hero/salon-placeholder.webp'}
                    playsInline
                    autoPlay
                    muted={isMuted}
                    loop
                    onTimeUpdate={() => {
                      const vid = videoRef.current;
                      if (vid && vid.duration) setVideoProgress((vid.currentTime / vid.duration) * 100);
                    }}
                    onClick={togglePlay}
                    className="absolute inset-0 h-full w-full object-cover cursor-pointer z-0"
                  />
                  {showPlayIcon && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                      <div className="h-16 w-16 rounded-full bg-black/60 border border-white/25 flex items-center justify-center text-white">
                        {isPlaying ? <Play className="h-7 w-7 fill-current" /> : <Pause className="h-7 w-7 fill-current" />}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <Image
                  src={selectedItem.mediaUrl}
                  alt={selectedItem.altText || selectedItem.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 420px"
                  className="object-cover z-0"
                />
              )}

              <div className="relative z-20 p-4 bg-gradient-to-b from-black/90 to-transparent flex items-center justify-between">
                <span className="px-3 py-1 rounded-full bg-black/60 border border-white/20 text-[11px] font-mono text-white">
                  {selectedItem.category} • {currentIndex + 1}/{previewItems.length}
                </span>

                <div className="flex items-center gap-2">
                  {selectedItem.mediaType === 'video' && (
                    <button
                      type="button"
                      onClick={toggleMute}
                      className="h-9 w-9 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white cursor-pointer"
                      aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                    >
                      {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="h-9 w-9 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white cursor-pointer"
                    aria-label="Close modal"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="relative z-20 pt-12 px-4 pb-5 bg-gradient-to-t from-black/95 via-black/75 to-transparent space-y-3">
                {selectedItem.mediaType === 'video' && (
                  <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
                    <div className="h-full bg-bronze" style={{ width: `${videoProgress}%` }} />
                  </div>
                )}
                <div>
                  <h3 className="font-archivo text-base font-bold text-white">{selectedItem.title}</h3>
                  {selectedItem.description && (
                    <p className="font-sans text-xs text-white/80 line-clamp-2 mt-1">
                      {selectedItem.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent('booking_click', { source: 'home_gallery_modal', item_id: selectedItem.id });
                      setSelectedItem(null);
                      onOpenBooking();
                    }}
                    className="flex-1 ios-btn-dark-pill justify-center !py-2.5 text-xs font-bold hover:border-bronze"
                  >
                    <Calendar className="h-3.5 w-3.5 text-bronze" />
                    <span>Book This Style</span>
                  </button>
                  <Link
                    href="/gallery"
                    onClick={() => setSelectedItem(null)}
                    className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white"
                  >
                    Gallery
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
