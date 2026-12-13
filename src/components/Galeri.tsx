import * as React from "react";
import { motion } from "motion/react";
import PolaroidLineCarousel, { type Slide } from "./ui/polaroid-line-carousel";
import Lightbox from "./Lightbox";
import { isLightMode } from "../lib/gerak";

export type GaleriProps = {
  slides: Slide[];
  tampil?: "carousel" | "grid" | "keduanya";
  background?: string;
  ink?: string;
  string?: string;
  ariaLabel?: string;
};

const INITIAL_GRID_COUNT = 5;
const MAX_CAROUSEL_COUNT = 20;

export default function Galeri({
  slides = [],
  tampil = "keduanya",
  background = "transparent",
  ink = "currentColor",
  string = "#B9312C",
  ariaLabel = "Galeri Kenangan",
}: GaleriProps) {
  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [animated, setAnimated] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAnimated(!isLightMode());
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    document.dispatchEvent(new Event("galeri-ready"));
  }, [animated, expanded]);

  // Hydrate offscreen video metadata lazily: native loading="lazy" where supported, IntersectionObserver fallback otherwise
  React.useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const lazyVideos = Array.from(root.querySelectorAll<HTMLVideoElement>('video[data-lazy-video="true"]'));
    if (lazyVideos.length === 0) return;

    if (typeof HTMLMediaElement !== "undefined" && Object.hasOwn(HTMLMediaElement.prototype, "loading")) {
      lazyVideos.forEach((v) => {
        v.preload = "metadata";
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const video = entry.target as HTMLVideoElement;
          video.preload = "metadata";
          observer.unobserve(video);
        }
      },
      { rootMargin: "300px 0px" }
    );
    lazyVideos.forEach((v) => observer.observe(v));
    return () => observer.disconnect();
  }, [animated, expanded, slides]);

  const handleOpen = (_: Slide, index: number) => {
    setActiveIndex(index);
    setLightboxOpen(true);
  };

  const handleClose = () => {
    setLightboxOpen(false);
  };

  if (!slides || slides.length === 0) return null;

  const carouselSlides = slides
    .filter((s) => s.tampil !== "grid")
    .slice(0, MAX_CAROUSEL_COUNT);
  const visibleGridSlides = expanded ? slides : slides.slice(0, INITIAL_GRID_COUNT);
  const hiddenCount = Math.max(0, slides.length - INITIAL_GRID_COUNT);

  const handleCarouselOpen = (slide: Slide, carouselIdx: number) => {
    const fullIdx = slides.indexOf(slide);
    handleOpen(slide, fullIdx >= 0 ? fullIdx : carouselIdx);
  };

  return (
    <div ref={containerRef} className="w-full flex flex-col items-center gap-10 my-4">
      {/* 1. Carousel Mode (Pinned Tissue Clothesline) */}
      {(tampil === "carousel" || tampil === "keduanya") && carouselSlides.length > 0 && (
        <div className="carousel-slot w-full relative flex flex-col items-center">
          {animated && (
            <PolaroidLineCarousel
              slides={carouselSlides}
              background={background}
              ink={ink}
              string={string}
              ariaLabel={ariaLabel}
              onOpen={handleCarouselOpen}
            />
          )}
          <p
            className="mt-2 text-[11px] sm:text-xs font-mono uppercase tracking-[0.08em] sm:tracking-[0.12em] opacity-90 text-center select-none px-2"
            style={{ color: ink }}
          >
            Geser benang · Ketuk foto untuk penuh
          </p>
        </div>
      )}

      {/* 2. Asymmetric Pattern-Plate Grid Mode (Portrait-safe aspect ratios) */}
      {slides.length > 0 && (
        <div className="w-full max-w-6xl px-0.5 sm:px-4 md:px-6 mt-1">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6 md:gap-7 items-start">
            {visibleGridSlides.map((s, idx) => {
              const hasDesktopFeatured = tampil === "keduanya" && visibleGridSlides.length !== 3;
              const isMobileFeatured = idx === 0 && tampil === "keduanya";
              const isDesktopFeatured = isMobileFeatured && hasDesktopFeatured;
              const desktopCol = (idx + (hasDesktopFeatured && idx > 0 ? 1 : 0)) % 3;
              const isLandscape = s.jenis !== "video" && !!s.width && !!s.height && s.width > s.height;
              const aspectClass = isLandscape
                ? "aspect-[4/3]"
                : isMobileFeatured
                  ? "aspect-[4/5]"
                  : "aspect-[3/4] sm:aspect-[4/5]";
              return (
                <div
                  key={idx}
                  data-gallery-wrap
                  data-col={desktopCol}
                  data-featured={isDesktopFeatured ? "true" : "false"}
                  className={isMobileFeatured ? (isDesktopFeatured ? "col-span-2 lg:col-span-2" : "col-span-2 lg:col-span-1") : ""}
                >
                <motion.button
                  initial={idx >= INITIAL_GRID_COUNT && animated ? { opacity: 0, scale: 0.94, y: 18 } : false}
                  animate={idx >= INITIAL_GRID_COUNT && animated ? { opacity: 1, scale: 1, y: 0 } : undefined}
                  whileHover={animated ? { y: -5, rotate: -0.75, scale: 1.015 } : undefined}
                  whileTap={animated ? { scale: 0.98 } : undefined}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  type="button"
                  onClick={() => handleOpen(s, idx)}
                  data-gallery-card
                  className="w-full group cursor-pointer text-left bg-[#FAF5E8] border-[1.5px] border-[#1F1F1F]/30 hover:border-dashed hover:border-[#B9312C] p-2 sm:p-3 pb-3 sm:pb-4 rounded-sm shadow-[0_4px_14px_rgba(31,31,31,0.1)] hover:shadow-[0_14px_28px_rgba(31,31,31,0.18)] transition-colors"
                >
                  <div className={`relative ${aspectClass} overflow-hidden bg-[#E7DEC9] rounded-[1px]`}>
                    {/* Circled Pattern Piece Number */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2.5 left-2.5 z-10 w-6 h-6 rounded-full bg-[#FAF5E8] border-[1.5px] border-[#1F1F1F] group-hover:border-[#B9312C] text-[#1F1F1F] group-hover:text-[#9E2521] font-mono text-[11px] font-semibold inline-flex items-center justify-center"
                    >
                      {idx + 1}
                    </span>

                    {s.jenis === "video" && s.videoSrc ? (
                      <>
                        <video
                          src={s.videoSrc}
                          poster={s.image}
                          width={600}
                          height={800}
                          {...({ loading: "lazy" } as Record<string, string>)}
                          data-lazy-video="true"
                          muted
                          loop
                          playsInline
                          preload="none"
                          aria-label={s.alt || s.title || ""}
                          onMouseEnter={(e) => {
                            void e.currentTarget.play().catch(() => {});
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.pause();
                            e.currentTarget.currentTime = 0;
                          }}
                          className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                          style={{ objectPosition: s.fokus || "center" }}
                        />
                        <span className="pointer-events-none absolute top-2.5 right-2.5 px-2.5 py-1 rounded-sm bg-[#B9312C] text-[#FAF5E8] font-mono text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm">
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                            <path d="M2.5 1.5v9l7.5-4.5-7.5-4.5z" />
                          </svg>
                          Video
                        </span>
                      </>
                    ) : (
                      s.image && (
                        <img
                          src={s.image}
                          srcSet={s.srcSet}
                          sizes="(max-width: 599px) 90vw, (max-width: 1023px) 45vw, 600px"
                          width={600}
                          height={800}
                          alt={s.alt || s.title || ""}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                          style={{ objectPosition: s.fokus || "center" }}
                        />
                      )
                    )}
                  </div>

                  {s.title && (
                    <p className="mt-2.5 sm:mt-3 text-center font-serif italic font-semibold text-sm sm:text-lg text-[#1F1F1F] group-hover:text-[#9E2521] tracking-wide transition-colors leading-snug">
                      {s.title}
                    </p>
                  )}
                  {s.caption && (
                    <p className="mt-1 text-center font-sans text-xs sm:text-sm md:text-base text-[#433D35] px-0.5 sm:px-1 leading-snug sm:leading-relaxed">
                      {s.caption}
                    </p>
                  )}
                </motion.button>
                </div>
              );
            })}
          </div>

          {hiddenCount > 0 && (
            <div className="mt-10 flex justify-center">
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="btn-tissue-outline"
              >
                {expanded
                  ? "Sembunyikan sebagian pelat"
                  : `Buka ${hiddenCount} pelat kenangan lainnya`}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Shared Lightbox Component */}
      <Lightbox
        isOpen={lightboxOpen}
        slides={slides}
        currentIndex={activeIndex}
        onClose={handleClose}
        onIndexChange={setActiveIndex}
      />
    </div>
  );
}
