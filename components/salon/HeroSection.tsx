'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import NextImage from 'next/image';
import { ArrowDown, Calendar, Phone, Play, X } from 'lucide-react';
import { SiteSettings } from '@/lib/types';
import { trackEvent } from '@/lib/analytics';

interface HeroSectionProps {
  settings: SiteSettings;
  onOpenBooking: () => void;
  onHeroActiveChange?: (isActive: boolean) => void;
}

const TOTAL_FRAMES = 240;
const PLAY_PORTION = 0.86;
// Bounded sliding-window cache (24 frames max) so mobile WebKit never exhausts GPU memory
const MAX_CACHE_SIZE = 24;

const getFramePath = (index: number) =>
  `/videos/frames/frame_${String(index).padStart(4, '0')}.webp`;

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  onOpenBooking,
  onHeroActiveChange,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);

  const framesCache = useRef<Map<number, HTMLImageElement>>(new Map());
  const pendingRequests = useRef<Set<number>>(new Set());
  const currentDrawnFrame = useRef<number>(1);
  const targetFrameRef = useRef<number>(1);

  const evictExcessFrames = useCallback(() => {
    if (framesCache.current.size <= MAX_CACHE_SIZE) return;

    let furthestFrame = -1;
    let maxDistance = -1;
    const target = targetFrameRef.current;

    for (const frameNum of framesCache.current.keys()) {
      if (frameNum === 1) continue;
      const dist = Math.abs(frameNum - target);
      if (dist > maxDistance) {
        maxDistance = dist;
        furthestFrame = frameNum;
      }
    }

    if (furthestFrame !== -1) {
      const img = framesCache.current.get(furthestFrame);
      if (img) {
        img.onload = null;
        img.onerror = null;
        img.src = '';
      }
      framesCache.current.delete(furthestFrame);
    }
  }, []);

  const requestFrame = useCallback(
    (frameNum: number, priority = false) => {
      if (framesCache.current.has(frameNum) || pendingRequests.current.has(frameNum)) return;
      if (pendingRequests.current.size >= 4 && !priority) return;

      pendingRequests.current.add(frameNum);
      const img = new Image();
      img.src = getFramePath(frameNum);
      img.onload = () => {
        pendingRequests.current.delete(frameNum);
        framesCache.current.set(frameNum, img);
        evictExcessFrames();

        if (Math.abs(frameNum - targetFrameRef.current) <= 1) {
          const canvas = canvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              currentDrawnFrame.current = frameNum;
            }
          }
        }
      };
      img.onerror = () => {
        pendingRequests.current.delete(frameNum);
      };
    },
    [evictExcessFrames]
  );

  const drawFrame = useCallback(
    (frameNum: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const targetImg = framesCache.current.get(frameNum);
      if (targetImg && targetImg.complete && targetImg.naturalWidth > 0) {
        ctx.drawImage(targetImg, 0, 0, canvas.width, canvas.height);
        currentDrawnFrame.current = frameNum;
        return;
      }

      let bestFrame = currentDrawnFrame.current;
      let minDiff = Infinity;
      for (const [f, img] of framesCache.current.entries()) {
        if (img.complete && img.naturalWidth > 0) {
          const diff = Math.abs(f - frameNum);
          if (diff < minDiff) {
            minDiff = diff;
            bestFrame = f;
          }
        }
      }

      const nearestImg = framesCache.current.get(bestFrame);
      if (nearestImg && nearestImg.complete && nearestImg.naturalWidth > 0) {
        ctx.drawImage(nearestImg, 0, 0, canvas.width, canvas.height);
      }

      requestFrame(frameNum, true);
      if (frameNum < TOTAL_FRAMES) requestFrame(frameNum + 1);
      if (frameNum > 1) requestFrame(frameNum - 1);
    },
    [requestFrame]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let initialized = false;
    let keyIdx = 0;

    const keyframes: number[] = [];
    for (let i = 1; i <= TOTAL_FRAMES; i += 16) {
      if (i !== 1) keyframes.push(i);
    }

    const preloadNextKeyframe = () => {
      if (disposed || keyIdx >= keyframes.length) return;
      const f = keyframes[keyIdx++];
      const img = new Image();
      img.decoding = 'async';
      img.src = getFramePath(f);
      const scheduleNext = () => {
        if (!disposed) window.setTimeout(preloadNextKeyframe, 40);
      };
      img.onload = () => {
        if (disposed) return;
        framesCache.current.set(f, img);
        scheduleNext();
      };
      img.onerror = scheduleNext;
    };

    const initializeCanvasScrubber = () => {
      if (initialized || disposed) return;
      initialized = true;

      const firstImg = new Image();
      firstImg.decoding = 'async';
      firstImg.src = getFramePath(1);
      firstImg.onload = () => {
        if (disposed) return;
        if (canvas) {
          const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
          const baseWidth = firstImg.naturalWidth || 1080;
          const baseHeight = firstImg.naturalHeight || 1920;
          const targetWidth = isMobile ? Math.min(720, baseWidth) : baseWidth;
          const targetHeight = Math.round(targetWidth * (baseHeight / baseWidth));

          canvas.width = targetWidth;
          canvas.height = targetHeight;
        }
        framesCache.current.set(1, firstImg);
        drawFrame(1);
        setIsReady(true);
        preloadNextKeyframe();
      };
    };

    const onInteract = () => initializeCanvasScrubber();
    window.addEventListener('scroll', onInteract, { once: true, passive: true });
    window.addEventListener('touchstart', onInteract, { once: true, passive: true });
    window.addEventListener('pointerdown', onInteract, { once: true, passive: true });
    window.addEventListener('wheel', onInteract, { once: true, passive: true });

    return () => {
      disposed = true;
      window.removeEventListener('scroll', onInteract);
      window.removeEventListener('touchstart', onInteract);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('wheel', onInteract);
      framesCache.current.forEach((img) => {
        img.onload = null;
        img.onerror = null;
        img.src = '';
      });
      framesCache.current.clear();
      pendingRequests.current.clear();
    };
  }, [drawFrame]);

  useEffect(() => {
    let animationFrameId: number;

    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const totalScrollable = Math.max(1, containerRef.current.scrollHeight - window.innerHeight);
      const currentScroll = -rect.top;
      const rawProgress = Math.max(0, Math.min(1, currentScroll / totalScrollable));

      setProgress(rawProgress);

      const maxActiveFrames = Math.floor((TOTAL_FRAMES - 1) * PLAY_PORTION);
      const targetFrame = Math.max(
        1,
        Math.min(TOTAL_FRAMES, Math.floor(rawProgress * maxActiveFrames) + 1)
      );
      targetFrameRef.current = targetFrame;

      drawFrame(targetFrame);

      if (targetFrame + 1 <= TOTAL_FRAMES) requestFrame(targetFrame + 1);
      if (targetFrame + 2 <= TOTAL_FRAMES) requestFrame(targetFrame + 2);
      if (targetFrame - 1 >= 1) requestFrame(targetFrame - 1);

      const isHeroActive = rect.bottom > window.innerHeight && rawProgress < 0.94;
      onHeroActiveChange?.(isHeroActive);
    };

    const onScroll = () => {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = requestAnimationFrame(handleScroll);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(animationFrameId);
    };
  }, [drawFrame, requestFrame, onHeroActiveChange]);

  const beat1Active = progress >= 0 && progress < 0.28;
  const beat2Active = progress >= 0.28 && progress < 0.52;
  const beat3Active = progress >= 0.52 && progress < 0.78;
  const beat4Active = progress >= 0.78;

  return (
    <section
      ref={containerRef}
      aria-label={`${settings.brandName} Introduction`}
      className="relative h-[320vh] md:h-[400vh] section-surface-hero"
    >
      <div className="sticky top-0 h-screen min-h-[100dvh] w-full overflow-hidden grain">
        {/* Scrim overlays for cinematic contrast */}
        <div className="absolute inset-x-0 top-0 h-40 scrim-top z-10 pointer-events-none" />
        <div className="absolute inset-0 scrim-bottom opacity-75 z-10 pointer-events-none" />

        {/* Shared alignment container so both poster & canvas align the door seam cleanly with centered logo */}
        <div
          className="absolute inset-0 h-full w-full overflow-hidden origin-center"
          style={{
            transform: 'translateX(calc(0.0293 * max(100vw, 56.25dvh))) scale(1.09)',
          }}
        >
          <NextImage
            src={getFramePath(1)}
            alt={`${settings.brandName} — ${settings.subBrandName} studio ambiance in ${settings.locality}`}
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-center opacity-85"
          />

          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300 ${
              isReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Ambient Dark Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/35 to-black/80 z-[5] pointer-events-none" />

        {/* Scroll timeline indicator */}
        <div className="pointer-events-none absolute bottom-8 right-8 z-20 hidden sm:block">
          <div className="text-right font-mono text-[10px] tracking-widest text-muted-foreground/60 uppercase">
            <span>SCROLL TIMELINE</span> [{(progress * 100).toFixed(0)}%]
          </div>
        </div>

        {/* Kinetic Beat 1: WELCOME. */}
        <div
          aria-hidden={!beat1Active}
          className={`absolute inset-0 flex flex-col items-center justify-center px-6 text-center z-20 transition-all duration-700 pointer-events-none ${
            beat1Active ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <div className="mb-3 sm:mb-4 relative h-16 w-20 sm:h-20 sm:w-24">
            <NextImage
              src={settings.logoUrl || '/images/brand/fresh-logo.webp'}
              alt={`${settings.brandName} Logo`}
              fill
              sizes="96px"
              className="object-contain"
              priority
              fetchPriority="high"
            />
          </div>

          <span className="eyebrow mb-3 sm:mb-4 text-bronze tracking-[0.25em]">
            {settings.brandName} • {settings.subBrandName}
          </span>
          <span className="display text-6xl sm:text-8xl md:text-9xl tracking-tight text-foreground block">
            WELCOME.
          </span>
          <h1 className="mt-4 max-w-lg font-sans text-sm sm:text-base text-foreground/95 font-semibold">
            {settings.headline} — {settings.locality}, {settings.region}
          </h1>
          <p className="mt-1.5 max-w-xl font-sans text-xs sm:text-sm text-muted-foreground">
            {settings.subBrandName} • {settings.subheadline} • {settings.hoursDisplay}
          </p>

          {settings.heroVideoUrl && (
            <div className="mt-5 pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  trackEvent('gallery_item_open', { source: 'hero_watch_tour', media_type: 'video' });
                  setIsTourOpen(true);
                }}
                className="btn-line !py-2.5 !px-4 text-xs inline-flex items-center gap-2"
              >
                <Play className="h-3.5 w-3.5 text-bronze fill-current" />
                <span>Watch Studio Tour</span>
              </button>
            </div>
          )}
        </div>

        {/* Centered Scroll Down Cue */}
        {beat1Active && (
          <div className="pointer-events-none absolute inset-x-0 bottom-24 sm:bottom-28 md:bottom-24 z-30 flex flex-col items-center justify-center text-center transition-opacity duration-500">
            <div className="flex flex-col items-center gap-2 text-muted-foreground/90 animate-bounce">
              <span className="font-mono text-[10px] sm:text-xs tracking-[0.25em] text-muted-foreground/90 uppercase font-semibold">
                SCROLL DOWN
              </span>
              <ArrowDown className="h-4 w-4 text-bronze" />
            </div>
          </div>
        )}

        {/* Kinetic Beat 2: Step inside */}
        <div
          aria-hidden={!beat2Active}
          className={`absolute bottom-[18vh] left-6 sm:left-12 md:left-20 z-20 transition-all duration-700 pointer-events-none ${
            beat2Active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          <span className="eyebrow text-muted-foreground block mb-2">
            {settings.landmark} • {settings.locality}
          </span>
          <h2 className="display text-5xl sm:text-7xl md:text-8xl text-foreground">
            Step inside
          </h2>
          <p className="mt-2 text-sm text-foreground/80 max-w-sm">
            Open daily {settings.openingTime}–{settings.closingTime} ({settings.hoursDisplay}) with precision grooming, Keratin &amp; skincare rituals.
          </p>
        </div>

        {/* Kinetic Beat 3: THE CRAFT */}
        <div
          aria-hidden={!beat3Active}
          className={`absolute right-6 sm:right-12 md:right-20 top-1/2 -translate-y-1/2 text-right z-20 transition-all duration-700 pointer-events-none ${
            beat3Active ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'
          }`}
        >
          <span className="eyebrow text-bronze block mb-2">
            {settings.tagline}
          </span>
          <h2 className="display text-5xl sm:text-7xl md:text-8xl text-foreground">
            THE CRAFT
          </h2>
          <p className="mt-3 text-sm text-muted-foreground max-w-xs ml-auto">
            Technical fades, beard sculpting, Hair Botox, smoothening and facials tailored in {settings.locality}.
          </p>
        </div>

        {/* Kinetic Beat 4: ELEVATE YOUR STYLE. */}
        <div
          aria-hidden={!beat4Active}
          className={`absolute inset-0 flex flex-col items-center justify-center px-6 text-center z-20 transition-all duration-700 ${
            beat4Active ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-8 pointer-events-none'
          }`}
        >
          <span className="eyebrow text-bronze mb-3">
            {settings.brandName} • {settings.subBrandName}
          </span>
          <h2 className="display text-6xl sm:text-8xl md:text-9xl text-foreground">
            ELEVATE YOUR STYLE.
          </h2>
          <p className="mt-3 max-w-md text-sm sm:text-base text-foreground/85">
            {settings.headline}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                trackEvent('booking_click', { source: 'hero_final_beat' });
                onOpenBooking();
              }}
              className="ios-btn-dark-pill !py-3 !pl-5 !pr-4 text-xs sm:text-sm font-bold hover:border-bronze shadow-2xl"
            >
              <Calendar className="h-4 w-4 text-bronze" />
              <span>Book Appointment</span>
            </button>
            <a
              href={`tel:${settings.phone.replace(/[^\d+]/g, '')}`}
              onClick={() => trackEvent('call_click', { source: 'hero_final_beat', phone_type: 'mobile' })}
              className="btn-line !py-3 !px-5 text-xs flex items-center gap-2"
            >
              <Phone className="h-3.5 w-3.5 text-bronze" />
              <span>{settings.phone}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Salon Tour Video Lightbox */}
      {isTourOpen && settings.heroVideoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${settings.brandName} Studio Tour`}
          className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4"
          onClick={() => setIsTourOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl overflow-hidden border border-white/20 bg-black shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setIsTourOpen(false)}
              className="absolute top-3 right-3 z-20 h-9 w-9 rounded-full bg-black/70 border border-white/20 text-white flex items-center justify-center hover:bg-black"
              aria-label="Close tour video"
            >
              <X className="h-4 w-4" />
            </button>
            <video
              src={settings.heroVideoUrl}
              poster={settings.heroPlaceholderImage || '/images/hero/salon-placeholder.webp'}
              controls
              autoPlay
              playsInline
              className="w-full max-h-[82vh] object-contain"
            />
          </div>
        </div>
      )}
    </section>
  );
};
