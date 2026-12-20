import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function HeroCarousel({
  slides = [],
  intervalMs = 5000,
  children,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTabActive, setIsTabActive] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleVisibility = () => {
      setIsTabActive(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    slides.forEach((slide) => {
      if (!slide?.src) return;
      const img = new Image();
      img.src = slide.src;
    });
  }, [slides]);

  const goNext = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || !isTabActive) return undefined;
    const timer = setInterval(goNext, intervalMs);
    return () => clearInterval(timer);
  }, [slides.length, isTabActive, intervalMs, goNext]);

  if (!slides.length) return null;

  return (
    <section
      id="section-home"
      className="relative flex h-screen min-h-[100dvh] w-full flex-col justify-end overflow-hidden bg-navy-950 text-white"
      aria-roledescription="carousel"
      aria-label="Orbit International Hotel Showcase"
    >
      {/* Full-Screen Background Slides Stack */}
      <div className="pointer-events-none absolute inset-0 h-full w-full">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={slide.id || slide.src}
              aria-hidden={!isActive}
              className={`absolute inset-0 h-full w-full transition-opacity ${
                prefersReducedMotion ? 'duration-500' : 'duration-[1500ms]'
              } ease-in-out ${isActive ? 'z-10 opacity-100' : 'z-0 opacity-0'}`}
            >
              <img
                key={isActive ? `kb-${activeIndex}` : `idle-${index}`}
                src={slide.src}
                alt={slide.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
                style={{ objectPosition: slide.objectPosition || 'center center' }}
                className={`h-full w-full object-cover ${
                  isActive && !prefersReducedMotion ? 'animate-ken-burns' : ''
                }`}
              />
            </div>
          );
        })}

        {/* Subtle gradient overlay preserving crisp photo brightness & full-bleed bottom coverage */}
        <div className="absolute inset-0 z-20 bg-gradient-to-t from-navy-950/70 via-navy-950/10 to-navy-950/40" />
      </div>

      {/* Subtle Previous / Next Controls */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-30 hidden -translate-y-1/2 rounded-full border border-white/25 bg-navy-950/40 p-2.5 text-white/90 backdrop-blur-md transition hover:border-gold-400/60 hover:bg-navy-950/70 hover:text-gold-300 sm:left-6 sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-30 hidden -translate-y-1/2 rounded-full border border-white/25 bg-navy-950/40 p-2.5 text-white/90 backdrop-blur-md transition hover:border-gold-400/60 hover:bg-navy-950/70 hover:text-gold-300 sm:right-6 sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Minimal Foreground Content + Navigation Dots */}
      <div className="relative z-30 mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pb-10 pt-28 sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8 lg:pb-14">
        <div>{children}</div>

        {slides.length > 1 && (
          <div className="flex items-center gap-2 pb-1" role="tablist" aria-label="Slide selector">
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={slide.id || idx}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View slide ${idx + 1}: ${slide.alt}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-7 bg-gold-400'
                      : 'w-2 bg-white/45 hover:bg-white/80'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
