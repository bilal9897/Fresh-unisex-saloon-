'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

interface UseHorizontalCardCarouselOptions {
  itemCount: number;
  autoRotateMs?: number;
}

/**
 * Coordinates a snap-based horizontal card deck supporting native touch swipe,
 * desktop mouse drag-to-swipe, prev/next stepping, pagination dots, and optional auto-rotation.
 */
export function useHorizontalCardCarousel({
  itemCount,
  autoRotateMs = 0,
}: UseHorizontalCardCarouselOptions) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const dragState = useRef<{
    isDragging: boolean;
    startX: number;
    startScrollLeft: number;
    hasMoved: boolean;
  }>({
    isDragging: false,
    startX: 0,
    startScrollLeft: 0,
    hasMoved: false,
  });

  const getTrackPaddingLeft = (el: HTMLDivElement): number => {
    const pad = parseFloat(window.getComputedStyle(el).paddingLeft || '0');
    return Number.isFinite(pad) ? pad : 0;
  };

  const scrollToIndex = useCallback(
    (index: number) => {
      const el = trackRef.current;
      if (!el || itemCount <= 0) return;
      const safeIndex = ((index % itemCount) + itemCount) % itemCount;
      const targetChild = el.children[safeIndex] as HTMLElement | undefined;
      if (!targetChild) return;

      const padLeft = getTrackPaddingLeft(el);
      const delta = targetChild.getBoundingClientRect().left - el.getBoundingClientRect().left - padLeft;
      el.scrollBy({ left: delta, behavior: 'smooth' });
      setActiveIndex(safeIndex);
    },
    [itemCount]
  );

  const goPrev = useCallback(() => {
    if (itemCount <= 1) return;
    scrollToIndex(activeIndex <= 0 ? itemCount - 1 : activeIndex - 1);
  }, [activeIndex, itemCount, scrollToIndex]);

  const goNext = useCallback(() => {
    if (itemCount <= 1) return;
    scrollToIndex((activeIndex + 1) % itemCount);
  }, [activeIndex, itemCount, scrollToIndex]);

  // Sync active index while user manually scrolls/swipes
  useEffect(() => {
    const el = trackRef.current;
    if (!el || itemCount <= 0) return;

    const handleScroll = () => {
      const elRect = el.getBoundingClientRect();
      const padLeft = getTrackPaddingLeft(el);
      let closest = 0;
      let minDist = Infinity;

      const len = Math.min(itemCount, el.children.length);
      for (let i = 0; i < len; i++) {
        const child = el.children[i] as HTMLElement;
        const dist = Math.abs(child.getBoundingClientRect().left - elRect.left - padLeft);
        if (dist < minDist) {
          minDist = dist;
          closest = i;
        }
      }
      setActiveIndex(closest);
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [itemCount]);

  // Optional auto-rotate (pauses when hovered, focused, hidden, or user prefers reduced motion)
  useEffect(() => {
    if (!autoRotateMs || itemCount <= 1 || isPaused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const id = window.setInterval(() => {
      if (document.hidden) return;
      const next = (activeIndex + 1) % itemCount;
      scrollToIndex(next);
    }, autoRotateMs);

    return () => window.clearInterval(id);
  }, [activeIndex, autoRotateMs, isPaused, itemCount, scrollToIndex]);

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return;
    const el = trackRef.current;
    if (!el) return;

    dragState.current = {
      isDragging: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      hasMoved: false,
    };
    setIsPaused(true);
  };

  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragState.current.isDragging || !trackRef.current) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 4) {
      dragState.current.hasMoved = true;
    }
    trackRef.current.scrollLeft = dragState.current.startScrollLeft - dx;
  };

  const stopDrag = () => {
    if (dragState.current.isDragging) {
      dragState.current.isDragging = false;
    }
    setIsPaused(false);
  };

  return {
    trackRef,
    activeIndex,
    isPaused,
    setIsPaused,
    scrollToIndex,
    goPrev,
    goNext,
    interactionProps: {
      onMouseDown,
      onMouseMove,
      onMouseUp: stopDrag,
      onMouseEnter: () => setIsPaused(true),
      onMouseLeave: stopDrag,
      onTouchStart: () => setIsPaused(true),
      onTouchEnd: () => setIsPaused(false),
    },
  };
}
