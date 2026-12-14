import * as React from "react";

export type Slide = {
  id?: string;
  jenis?: "foto" | "video";
  videoSrc?: string;
  tampil?: "carousel" | "grid" | "keduanya";
  srcSet?: string;
  image?: string;
  title?: string;
  caption?: string;
  alt?: string;
  fokus?: string;
  width?: number;
  height?: number;
};

export type PolaroidLineCarouselProps = {
  slides?: Slide[];
  /** Any CSS length. Default 70svh. */
  height?: number | string;
  /** Width of a print in px (it shrinks on narrow screens). */
  cardWidth?: number;
  /** How far the string sags in the middle, px. */
  sag?: number;
  /** How much the prints swing; 0 holds them still. */
  swing?: number;
  /** ms per print; 0 turns autoplay off. */
  autoplay?: number;
  /** Colour of the string and pegs. */
  string?: string;
  background?: string;
  ink?: string;
  onChange?: (index: number) => void;
  onOpen?: (slide: Slide, index: number) => void;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
};

// #region math logic
export function wrap(i: number, n: number): number {
  return n ? ((i % n) + n) % n : 0;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.min(b, Math.max(a, v));
}

export function stringY(x: number, w: number, y0: number, sag: number): number {
  const t = clamp(x / w, 0, 1);
  return y0 + 4 * sag * t * (1 - t);
}

export function springStep(x: number, v: number, target: number, dt: number, k = 70): [number, number] {
  const c = 2 * Math.sqrt(k);
  const nv = v + (k * (target - x) - c * v) * dt;
  return [x + nv * dt, nv];
}

export function swingStep(a: number, w: number, lineVel: number, dt: number, gain: number): [number, number] {
  const nw = w + (-38 * a - 4.2 * w + lineVel * 0.0034 * gain) * dt;
  return [clamp(a + nw * dt, -0.6, 0.6), nw];
}

export function nearestAt(off: number, spacing: number, n: number): number {
  return clamp(Math.round(off / spacing), 0, Math.max(0, n - 1));
}

export function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}
// #endregion math logic

export default function PolaroidLineCarousel({
  slides = [],
  height = "70svh",
  cardWidth = 280,
  sag = 42,
  swing = 1,
  autoplay = 0,
  string = "#8a7f72",
  background = "transparent",
  ink = "currentColor",
  onChange,
  onOpen,
  className,
  style,
  ariaLabel = "Galeri Foto Polaroid",
}: PolaroidLineCarouselProps) {
  const n = slides.length;
  const [active, setActive] = React.useState(0);
  const [targetIdx, setTargetIdx] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [size, setSize] = React.useState({ w: 1200, h: 420, cw: cardWidth });
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const pathRef = React.useRef<SVGPathElement | null>(null);
  const cards = React.useRef<(HTMLDivElement | null)[]>([]);
  const videos = React.useRef<(HTMLVideoElement | null)[]>([]);
  const sim = React.useRef({ off: 0, vel: 0, target: 0, a: [] as number[], w: [] as number[] });
  const drag = React.useRef<null | { x: number; off: number; lx: number; lt: number; v: number; moved: boolean }>(null);
  const lastTouch = React.useRef(0);
  const activeRef = React.useRef(0);
  const targetIdxRef = React.useRef(0);
  const opts = React.useRef({ sag, swing });
  opts.current = { sag, swing };

  const spacing = size.cw * 1.08;
  const goTo = React.useCallback(
    (i: number) => {
      const clamped = clamp(i, 0, Math.max(0, n - 1));
      targetIdxRef.current = clamped;
      setTargetIdx(clamped);
      sim.current.target = clamped * spacing;
    },
    [n, spacing]
  );

  React.useEffect(() => {
    activeRef.current = active;
    videos.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === active) {
        if (vid.paused) void vid.play().catch(() => {});
      } else {
        if (!vid.paused) vid.pause();
        if (vid.currentTime > 0.05) vid.currentTime = 0;
      }
    });
  }, [active]);

  React.useEffect(() => {
    sim.current.a = new Array(n).fill(0);
    sim.current.w = new Array(n).fill(0);
    sim.current.off = 0;
    sim.current.target = 0;
    activeRef.current = 0;
    targetIdxRef.current = 0;
    setActive(0);
    setTargetIdx(0);
  }, [n]);

  // Keep current target slide aligned when responsive card spacing changes
  React.useEffect(() => {
    const aligned = clamp(targetIdxRef.current, 0, Math.max(0, n - 1)) * spacing;
    sim.current.target = aligned;
    sim.current.off = aligned;
  }, [spacing, n]);

  // Handle Resize
  React.useEffect(() => {
    const el = stageRef.current || rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth || 1200;
      const h = el.clientHeight || 420;
      const cw = clamp(Math.round(w * (w < 640 ? 0.62 : 0.65)), 200, cardWidth);
      setSize({ w, h, cw });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [cardWidth]);

  // Main Physics / RAF Loop
  React.useEffect(() => {
    let raf: number;
    let lt = performance.now();
    let visible = true;
    const el = rootRef.current;
    if (!el) return;

    const frame = (t: number) => {
      const dt = clamp((t - lt) / 1000, 0.001, 0.05);
      lt = t;
      const o = opts.current;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Autoplay
      if (autoplay > 0 && !drag.current && t - lastTouch.current > autoplay && n > 1) {
        lastTouch.current = t;
        const next = (targetIdxRef.current + 1) % n;
        goTo(next);
      }

      // String sag path update
      const { w, h, cw } = size;
      const stageSag = w < 640 ? Math.min(o.sag, 20) : Math.min(o.sag, 34);
      const y0 = Math.max(16, Math.round(h * 0.09));
      if (pathRef.current) {
        pathRef.current.setAttribute("d", `M 0 ${y0} Q ${w / 2} ${y0 + 2 * stageSag} ${w} ${y0}`);
      }

      // Spring tracking to target
      if (!drag.current) {
        const [nx, nv] = springStep(sim.current.off, sim.current.vel, sim.current.target, dt, 75);
        sim.current.off = nx;
        sim.current.vel = nv;
      }

      // Update nearest card index
      const near = nearestAt(sim.current.off, spacing, n);
      if (near !== activeRef.current) {
        activeRef.current = near;
        setActive(near);
        onChange?.(near);
      }

      // Update Card Positions
      const g = reduce ? 0 : o.swing;
      const mid = w / 2;
      for (let i = 0; i < n; i++) {
        const cardEl = cards.current[i];
        if (!cardEl) continue;
        const x = mid - cw / 2 + (i * spacing - sim.current.off);
        const y = stringY(x + cw / 2, w, y0, stageSag);

        const [na, nw] = swingStep(sim.current.a[i] || 0, sim.current.w[i] || 0, sim.current.vel, dt, g);
        sim.current.a[i] = na;
        sim.current.w[i] = nw;

        const breeze = reduce ? 0 : Math.sin(t * 0.0018 + i * 0.9) * 1.15 * g;
        const deg = (na * 180) / Math.PI + breeze;
        cardEl.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${deg}deg)`;
      }

      if (visible && !document.hidden) {
        raf = requestAnimationFrame(frame);
      }
    };

    const syncActiveVideoPlayback = () => {
      const activeVid = videos.current[activeRef.current];
      if (!activeVid) return;
      if (visible && !document.hidden) {
        if (activeVid.paused) void activeVid.play().catch(() => {});
      } else if (!activeVid.paused) {
        activeVid.pause();
      }
    };

    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      visible = entry.isIntersecting;
      syncActiveVideoPlayback();
      if (visible && !document.hidden) {
        lt = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(el);
    const visibility = () => {
      cancelAnimationFrame(raf);
      syncActiveVideoPlayback();
      if (visible && !document.hidden) { lt = performance.now(); raf = requestAnimationFrame(frame); }
    };
    document.addEventListener("visibilitychange", visibility);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [n, size, spacing, autoplay, goTo, onChange]);

  // Pointer Drag Handlers
  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    lastTouch.current = performance.now();
    drag.current = {
      x: e.clientX,
      off: sim.current.off,
      lx: e.clientX,
      lt: performance.now(),
      v: 0,
      moved: false,
    };
    setDragging(true);
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 4 && !d.moved) {
      d.moved = true;
      try {
        stageRef.current?.setPointerCapture(e.pointerId);
      } catch {}
    }

    if (d.moved) {
      sim.current.off = clamp(d.off - dx, -spacing * 0.4, (n - 1) * spacing + spacing * 0.4);

      const now = performance.now();
      const dt = (now - d.lt) / 1000;
      if (dt > 0.015) {
        d.v = (e.clientX - d.lx) / dt;
        d.lx = e.clientX;
        d.lt = now;
        sim.current.vel = -d.v;
      }
    }
  };

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setDragging(false);
    try {
      if (stageRef.current?.hasPointerCapture(e.pointerId)) {
        stageRef.current?.releasePointerCapture(e.pointerId);
      }
    } catch {}

    if (d.moved) {
      const pred = sim.current.off - d.v * 0.15;
      const nextIdx = nearestAt(pred, spacing, n);
      goTo(nextIdx);
    } else {
      // Direct click / tap without drag
      const targetEl = (e.target as HTMLElement).closest(".pl-card");
      if (targetEl) {
        const iAttr = targetEl.getAttribute("data-i");
        if (iAttr !== null) {
          const idx = parseInt(iAttr, 10);
          handleCardClick(idx);
        }
      }
    }
    drag.current = null;
  };

  // Pointer cancel (e.g. mobile vertical scroll takeover): abort drag without triggering a false tap/Lightbox open
  const onCancel = (e: React.PointerEvent) => {
    if (!drag.current) return;
    setDragging(false);
    try {
      if (stageRef.current?.hasPointerCapture(e.pointerId)) {
        stageRef.current?.releasePointerCapture(e.pointerId);
      }
    } catch {}
    if (drag.current.moved) {
      goTo(nearestAt(sim.current.off, spacing, n));
    }
    drag.current = null;
  };

  const step = (dir: number) => {
    lastTouch.current = performance.now();
    goTo(clamp(targetIdxRef.current + dir, 0, Math.max(0, n - 1)));
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Enter" || e.key === " ") {
      if (slides[active]) onOpen?.(slides[active], active);
    } else return;
    e.preventDefault();
  };

  const handleCardClick = (i: number) => {
    if (i === active) {
      onOpen?.(slides[i], i);
    } else {
      goTo(i);
    }
  };

  const s = slides[active] || {};

  return (
    <div
      ref={rootRef}
      className={["pl-root", className].filter(Boolean).join(" ")}
      style={{
        ["--pl-bg" as string]: background,
        ["--pl-ink" as string]: ink,
        ["--pl-muted" as string]: "var(--pl-ink)",
        ["--pl-line" as string]: "color-mix(in srgb, var(--pl-ink) 25%, transparent)",
        ["--pl-cw" as string]: size.cw + "px",
        ...(height && height !== "70svh" ? { ["--pl-stage-h" as string]: typeof height === "number" ? `${height}px` : height } : {}),
        ...style,
      }}
      data-drag={dragging ? "1" : "0"}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={onKey}
    >
      <div
        ref={stageRef}
        className="pl-stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
      >
        <svg className="pl-string" aria-hidden="true">
          <path ref={pathRef} fill="none" stroke={string} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        {slides.map((sl, i) => (
          <div
            key={i}
            className="pl-card"
            data-i={i}
            data-on={i === active ? "1" : "0"}
            ref={(el) => void (cards.current[i] = el)}
            aria-hidden={i === active ? undefined : true}
            onPointerEnter={() => {
              if (!drag.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                sim.current.w[i] = (sim.current.w[i] || 0) + (i % 2 === 0 ? 0.65 : -0.65);
              }
              const vid = videos.current[i];
              if (vid && vid.paused) void vid.play().catch(() => {});
            }}
            onPointerLeave={() => {
              const vid = videos.current[i];
              if (vid && i !== activeRef.current) {
                if (!vid.paused) vid.pause();
                if (vid.currentTime > 0.05) vid.currentTime = 0;
              }
            }}
          >
            <div className="pl-print">
              <div className="pl-shot">
                <span className="pl-piece" aria-hidden="true">{i + 1}</span>
                {sl.jenis === "video" && sl.videoSrc ? (
                  <>
                    <video
                      ref={(el) => void (videos.current[i] = el)}
                      src={sl.videoSrc}
                      poster={sl.image}
                      width={600}
                      height={600}
                      {...({ loading: "lazy" } as Record<string, string>)}
                      data-lazy-video="true"
                      muted
                      loop
                      playsInline
                      preload="none"
                      aria-label={sl.alt || sl.title || ""}
                      style={{ objectPosition: sl.fokus || "center" }}
                    />
                    <span className="pl-badge">
                      <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                        <path d="M2.5 1.5v9l7.5-4.5-7.5-4.5z" />
                      </svg>
                      Video
                    </span>
                  </>
                ) : sl.image ? (
                  <img
                    src={sl.image}
                    srcSet={sl.srcSet}
                    sizes="300px"
                    width={600}
                    height={600}
                    alt={sl.alt || sl.title || ""}
                    loading={Math.abs(i - active) <= 3 ? "eager" : "lazy"}
                    decoding="sync"
                    style={{ objectPosition: sl.fokus || "center" }}
                    draggable={false}
                  />
                ) : null}
              </div>
              <div lang="id" className="pl-note">{sl.title || ""}</div>
            </div>
            <div className="pl-peg" />
          </div>
        ))}
      </div>
      <div className="pl-bar">
        <div lang="id" className="pl-cap">
          {s.title ? <span className="pl-title">{s.title}</span> : null}
          {s.caption ? <span className="pl-sub">{s.caption}</span> : null}
        </div>
        <div className="pl-controls">
          <span className="pl-count" aria-hidden="true">
            <b>{pad2(active + 1)}</b> / {pad2(n)}
          </span>
          <button
            type="button"
            className="pl-btn"
            aria-label="Foto sebelumnya"
            disabled={targetIdx <= 0}
            onClick={() => step(-1)}
          >
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            className="pl-btn"
            aria-label="Foto berikutnya"
            disabled={targetIdx >= n - 1}
            onClick={() => step(1)}
          >
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="m6 3 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
      <div className="pl-sr" aria-live="polite">
        {"Foto " + (active + 1) + " dari " + n + (s.title ? ": " + s.title : "")}
      </div>
    </div>
  );
}
