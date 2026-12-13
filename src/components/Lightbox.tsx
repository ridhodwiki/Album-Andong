import * as React from "react";
import { motion } from "motion/react";
import { isLightMode } from "../lib/gerak";
import type { Slide } from "./ui/polaroid-line-carousel";

export type LightboxProps = {
  isOpen: boolean;
  slides: Slide[];
  currentIndex: number;
  onClose: () => void;
  onIndexChange: (index: number) => void;
};

export function openLightboxDialog(dialog: Pick<HTMLDialogElement, "showModal" | "close"> & { open?: boolean }) {
  const trigger = document.activeElement as HTMLElement | null;
  if (!dialog.open) dialog.showModal();
  return () => {
    if (dialog.open !== false) dialog.close();
    trigger?.focus({ preventScroll: true });
  };
}

export default function Lightbox({
  isOpen,
  slides,
  currentIndex,
  onClose,
  onIndexChange,
}: LightboxProps) {
  const touchStart = React.useRef<{ x: number; y: number } | null>(null);
  const imageRef = React.useRef<HTMLImageElement>(null);
  const dialogRef = React.useRef<HTMLDialogElement>(null);

  const slide = slides[currentIndex];
  const n = slides.length;

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    return openLightboxDialog(dialog);
  }, [isOpen]);

  // Smoothly duck background music ("Mazzy Star — Fade Into You") when viewing a video clip with audio
  React.useEffect(() => {
    const isVideo = isOpen && slide?.jenis === "video";
    document.dispatchEvent(new CustomEvent("andong:music-duck", { detail: { duck: isVideo } }));
    return () => {
      document.dispatchEvent(new CustomEvent("andong:music-duck", { detail: { duck: false } }));
    };
  }, [isOpen, slide?.jenis]);

  const prev = React.useCallback(() => {
    onIndexChange((currentIndex - 1 + n) % n);
  }, [currentIndex, n, onIndexChange]);

  const next = React.useCallback(() => {
    onIndexChange((currentIndex + 1) % n);
  }, [currentIndex, n, onIndexChange]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        prev();
      } else if (e.key === "ArrowRight") {
        next();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, prev, next]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;

    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0) prev();
      else next();
    }
  };

  if (!isOpen || !slide) return null;

  const calm = typeof window !== "undefined" && isLightMode();

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (isOpen) onClose();
      }}
      className="lightbox-dialog fixed inset-0 z-[100] m-0 h-full w-full max-w-none max-h-none border-0 bg-[#1A1918]/95 p-0 text-[#F4EBD6] flex flex-col justify-between overflow-y-auto outline-none"
      data-lenis-prevent
      onClick={(e) => {
        // Fallback light-dismiss for browsers without native dialog closedby support (e.g. Safari)
        if (!("closedBy" in HTMLDialogElement.prototype) && e.target === e.currentTarget) {
          onClose();
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      aria-label="Penampil Pelat Kenangan Layar Penuh"
    >
      {/* Top Header Controls */}
      <div className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-dashed border-[#F4EBD6]/25 z-10">
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#F2D28A] tabular-nums">
          Pelat {currentIndex + 1} / {n}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md w-11 h-11 flex items-center justify-center bg-[#FAF5E8] hover:bg-[#B9312C] text-[#1F1F1F] hover:text-[#FAF5E8] border border-[#1F1F1F] transition cursor-pointer"
          aria-label="Tutup penampil foto"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      {/* Main Plate Area with Spring Pop-Up Animation */}
      <div
        className="relative flex-1 min-h-48 flex items-center justify-center px-3 sm:px-16 py-4 overflow-hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        {/* Nav Left */}
        {n > 1 && (
          <button
            type="button"
            onClick={prev}
            className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 rounded-md w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center bg-[#FAF5E8] hover:bg-[#B9312C] text-[#1F1F1F] hover:text-[#FAF5E8] border border-[#1F1F1F] shadow-lg transition z-10 cursor-pointer"
            aria-label="Foto sebelumnya"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
        )}

        <motion.div
          key={currentIndex}
          initial={calm ? false : { opacity: 0, scale: 0.84, y: 24, rotate: -1 }}
          animate={calm ? undefined : { opacity: 1, scale: 1, y: 0, rotate: 0 }}
          transition={{ type: "spring", stiffness: 310, damping: 24, mass: 0.85 }}
          className="max-w-[calc(100vw-2rem)] sm:max-w-4xl max-h-[72vh] flex flex-col items-center select-none bg-[#FAF5E8] border-[1.5px] border-dashed border-[#B9312C] p-2.5 sm:p-3.5 pb-4 sm:pb-5 rounded-sm shadow-2xl"
        >
          {slide.jenis === "video" && slide.videoSrc ? (
            <video
              src={slide.videoSrc}
              poster={slide.image}
              controls
              autoPlay
              playsInline
              aria-label={slide.alt || slide.title || ""}
              className="max-h-[58vh] w-auto max-w-full object-contain rounded-[1px] bg-[#1A1918]"
            />
          ) : (
            <img
              ref={imageRef}
              src={slide.image}
              srcSet={slide.srcSet}
              sizes="90vw"
              alt={slide.alt || slide.title || ""}
              className="max-h-[58vh] w-auto max-w-full object-contain rounded-[1px]"
              draggable={false}
            />
          )}
          {slide.title && (
            <p className="mt-3 font-serif italic font-semibold text-base sm:text-xl text-[#1F1F1F] tracking-wide text-center px-1">
              {slide.title}
            </p>
          )}
        </motion.div>

        {/* Nav Right */}
        {n > 1 && (
          <button
            type="button"
            onClick={next}
            className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 rounded-md w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center bg-[#FAF5E8] hover:bg-[#B9312C] text-[#1F1F1F] hover:text-[#FAF5E8] border border-[#1F1F1F] shadow-lg transition z-10 cursor-pointer"
            aria-label="Foto berikutnya"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        )}
      </div>

      {/* Bottom Caption */}
      <motion.div
        key={`cap-${currentIndex}`}
        initial={calm ? false : { opacity: 0, y: 10 }}
        animate={calm ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.05 }}
        className="px-6 py-5 border-t border-dashed border-[#F4EBD6]/25 text-center max-w-2xl mx-auto z-10"
      >
        {slide.caption && (
          <p className="text-base sm:text-lg text-[#F4EBD6] font-sans leading-relaxed">
            {slide.caption}
          </p>
        )}
      </motion.div>
    </dialog>
  );
}
