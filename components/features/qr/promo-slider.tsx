"use client";

import * as React from "react";
import { resolveMediaUrl } from "@/lib/media-url";
import { cn } from "@/lib/utils";

type PromoSliderProps = {
  images: string[];
};

export function PromoSlider({ images }: PromoSliderProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(0);
  const pausedRef = React.useRef(false);
  const urls = React.useMemo(
    () => images.map((src) => resolveMediaUrl(src)).filter((src): src is string => Boolean(src)),
    [images],
  );

  const goTo = React.useCallback((next: number) => {
    const root = scrollerRef.current;
    const slide = root?.children[next] as HTMLElement | undefined;
    if (!root || !slide) return;
    root.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
    setIndex(next);
  }, []);

  React.useEffect(() => {
    setIndex(0);
    const root = scrollerRef.current;
    if (root) root.scrollTo({ left: 0 });
  }, [urls]);

  React.useEffect(() => {
    if (urls.length < 2) return;
    const timer = window.setInterval(() => {
      if (pausedRef.current) return;
      setIndex((current) => {
        const next = (current + 1) % urls.length;
        const root = scrollerRef.current;
        const slide = root?.children[next] as HTMLElement | undefined;
        if (root && slide) root.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
        return next;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [urls.length]);

  if (urls.length === 0) return null;

  return (
    <div className="mb-1 min-w-0">
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="region"
        aria-roledescription="carousel"
        aria-label="Offers"
        onScroll={(event) => {
          const root = event.currentTarget;
          const slide = root.children[0] as HTMLElement | undefined;
          if (!slide) return;
          const width = slide.getBoundingClientRect().width + 8;
          if (width <= 0) return;
          const next = Math.round(root.scrollLeft / width);
          setIndex(Math.min(urls.length - 1, Math.max(0, next)));
        }}
        onPointerDown={() => {
          pausedRef.current = true;
        }}
        onPointerUp={() => {
          window.setTimeout(() => {
            pausedRef.current = false;
          }, 6000);
        }}
        onPointerCancel={() => {
          pausedRef.current = false;
        }}
      >
        {urls.map((src, slideIndex) => (
          <div
            key={`${src}-${slideIndex}`}
            className={cn(
              "shrink-0 snap-center overflow-hidden rounded-[1.25rem] bg-muted shadow-[0_10px_24px_-16px_rgba(42,32,22,0.45)] ring-1 ring-black/[0.05] dark:ring-white/10",
              urls.length === 1 ? "w-full" : "w-[86%]",
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              className="aspect-[2/1] w-full object-cover"
              draggable={false}
            />
          </div>
        ))}
      </div>
      {urls.length > 1 ? (
        <div className="mt-2 flex items-center justify-center gap-1.5" role="tablist" aria-label="Offer images">
          {urls.map((src, slideIndex) => (
            <button
              key={`${src}-dot-${slideIndex}`}
              type="button"
              role="tab"
              aria-selected={slideIndex === index}
              aria-label={`Image ${slideIndex + 1} of ${urls.length}`}
              className={cn(
                "h-1.5 rounded-full transition-all",
                slideIndex === index ? "w-4 bg-primary" : "w-1.5 bg-foreground/25",
              )}
              onClick={() => goTo(slideIndex)}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
