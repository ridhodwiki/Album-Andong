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

const PL_CSS = [
  ".pl-root{position:relative;width:100%;display:flex;flex-direction:column;background:var(--pl-bg);color:var(--pl-ink);user-select:none;-webkit-user-select:none;outline:none}",
  ".pl-root:focus-visible{box-shadow:inset 0 0 0 2px #B9312C}",
  ".pl-stage{position:relative;width:100%;height:var(--pl-stage-h, clamp(360px, 52svh, 470px));overflow:hidden;touch-action:pan-y;cursor:grab}",
  ".pl-root[data-drag='1'] .pl-stage{cursor:grabbing}",
  ".pl-string{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible}",
  ".pl-card{position:absolute;left:0;top:0;width:var(--pl-cw);transform-origin:50% 0;will-change:transform;cursor:pointer;z-index:1;transition:z-index 0s}",
  ".pl-card[data-on='1']{z-index:10}",
  ".pl-card:hover{z-index:25}",
  ".pl-print{margin-top:10px;background:#FAF5E8;border:1.5px solid rgba(31,31,31,.28);padding:10px 10px 0;box-shadow:0 2px 6px rgba(31,31,31,.12),0 16px 28px -12px rgba(31,31,31,.35);transition:transform .38s cubic-bezier(.22,1,.36,1),filter .38s ease,box-shadow .38s ease,border-color .25s ease;border-radius:2px}",
  ".pl-card[data-on='1'] .pl-print{transform:translateY(-3px) scale(1.02);border-color:#B9312C;border-style:dashed;box-shadow:0 4px 12px rgba(185,49,44,.16),0 22px 36px -10px rgba(31,31,31,.42)}",
  ".pl-card[data-on='0'] .pl-print{transform:scale(.91);filter:saturate(.82) brightness(.95)}",
  ".pl-card:hover .pl-print{transform:translateY(-10px) scale(1.06) rotate(-2deg);border-color:#B9312C;border-style:dashed;filter:saturate(1.06) brightness(1.02);box-shadow:0 8px 18px rgba(185,49,44,.2),0 30px 48px -10px rgba(31,31,31,.48)}",
  ".pl-card[data-on='0']:hover .pl-print{transform:translateY(-8px) scale(1.01) rotate(1.5deg);filter:saturate(1) brightness(1);box-shadow:0 6px 14px rgba(31,31,31,.2),0 24px 38px -10px rgba(31,31,31,.42)}",
  ".pl-card:active .pl-print{transform:translateY(-4px) scale(.97) rotate(-.5deg);transition-duration:.12s}",
  ".pl-shot{position:relative;aspect-ratio:1;overflow:hidden;background:#E7DEC9}",
  ".pl-shot::after{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(250,245,232,.32) 50%,transparent 70%);transform:translateX(-120%);transition:transform .65s cubic-bezier(.22,1,.36,1);pointer-events:none}",
  ".pl-card:hover .pl-shot::after{transform:translateX(120%)}",
  ".pl-shot img,.pl-shot video{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block;pointer-events:none;transition:transform .5s cubic-bezier(.22,1,.36,1)}",
  ".pl-card:hover .pl-shot img,.pl-card:hover .pl-shot video{transform:scale(1.07)}",
  ".pl-piece{position:absolute;top:8px;left:8px;z-index:2;width:24px;height:24px;border-radius:999px;background:#FAF5E8;border:1.5px solid #1F1F1F;color:#1F1F1F;font:600 11px/1 var(--font-mono,monospace);display:grid;place-items:center;pointer-events:none}",
  ".pl-card[data-on='1'] .pl-piece{border-color:#B9312C;color:#9E2521}",
  ".pl-badge{position:absolute;top:8px;right:8px;z-index:2;padding:4px 9px;border-radius:3px;background:#B9312C;color:#FAF5E8;font:600 11px/1.1 var(--font-mono,monospace);letter-spacing:.06em;text-transform:uppercase;display:inline-flex;align-items:center;gap:5px;box-shadow:0 2px 6px rgba(31,31,31,.3);pointer-events:none}",
  ".pl-note{min-height:46px;display:flex;align-items:center;justify-content:center;padding:6px 8px;font:italic 500 16px/1.2 var(--font-serif, ui-serif, Georgia, serif);color:#1F1F1F;white-space:normal;overflow-wrap:anywhere;text-align:center;transition:color .25s ease}",
  ".pl-card:hover .pl-note{color:#9E2521}",
  ".pl-peg{position:absolute;left:50%;top:0;width:10px;height:26px;margin-left:-5px;border-radius:2px;background:linear-gradient(90deg,#c9a67a,#e3c9a1 45%,#b8915f);border:1px solid rgba(31,31,31,.35);box-shadow:0 2px 4px rgba(31,31,31,.25);transition:transform .32s cubic-bezier(.22,1,.36,1)}",
  ".pl-card:hover .pl-peg{transform:translateY(-3px) scale(1.1) rotate(2deg)}",
  ".pl-peg::after{content:'';position:absolute;left:3px;top:8px;width:2px;height:7px;background:rgba(80,60,30,.55);border-radius:1px}",
  ".pl-bar{position:relative;z-index:30;width:100%;padding:14px clamp(16px,4vw,56px) 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px clamp(12px,2vw,24px);cursor:default;border-top:1px dashed var(--pl-line)}",
  ".pl-cap{flex:1 1 240px;min-width:0;overflow:visible;padding-bottom:.15em}",
  ".pl-cap>*{display:block;animation:pl-in .45s cubic-bezier(.2,.8,.2,1) both}",
  ".pl-controls{display:flex;align-items:center;gap:10px;margin-left:auto;flex-shrink:0}",
  ".pl-title{font:600 clamp(20px,2.4vw,26px)/1.2 var(--font-display, ui-sans-serif, sans-serif);text-transform:uppercase;letter-spacing:.01em;white-space:normal;overflow-wrap:anywhere}",
  ".pl-sub{margin-top:4px;font:400 16px/1.5 var(--font-sans, ui-sans-serif, system-ui, sans-serif);color:var(--pl-muted);display:block;white-space:normal;overflow-wrap:anywhere}",
  ".pl-count{font:600 13px/1 var(--font-mono, monospace);font-variant-numeric:tabular-nums;letter-spacing:.12em;color:var(--pl-muted)}",
  ".pl-count b{color:var(--pl-ink);font-weight:700;text-decoration:underline;text-underline-offset:3px}",
  ".pl-btn{appearance:none;width:44px;height:44px;border-radius:5px;border:1.5px solid var(--pl-ink);background:#FAF5E8;color:#1F1F1F;display:grid;place-items:center;cursor:pointer;flex-shrink:0;transition:background .2s ease,color .2s ease,border-color .2s ease,transform .15s ease}",
  ".pl-btn:hover{background:#B9312C;border-color:#B9312C;color:#FAF5E8;transform:translateY(-1px)}",
  ".pl-btn:focus-visible{outline:2px dashed #B9312C;outline-offset:2px}",
  ".pl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
  "@media (max-width:639px){.pl-stage{height:clamp(340px, 50svh, 410px)}.pl-bar{padding:10px 16px 12px}.pl-cap{flex-basis:100%}}",
  "@keyframes pl-in{from{transform:translateY(80%);opacity:0}to{transform:none;opacity:1}}",
  "@media (prefers-reduced-motion:reduce){.pl-cap>*{animation:none}.pl-print{transition:none}}",
].join("\n");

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
  const opts = React.useRef({ sag, swing });
  opts.current = { sag, swing };

  const spacing = size.cw * 1.08;
  const goTo = React.useCallback(
    (i: number) => {
      sim.current.target = clamp(i, 0, n - 1) * spacing;
    },
    [n, spacing]
  );

  React.useEffect(() => {
    activeRef.current = active;
    videos.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === active) {
        void vid.play().catch(() => {});
      } else {
        vid.pause();
        vid.currentTime = 0;
      }
    });
  }, [active]);

  React.useEffect(() => {
    sim.current.a = new Array(n).fill(0);
    sim.current.w = new Array(n).fill(0);
    sim.current.off = 0;
    sim.current.target = 0;
    activeRef.current = 0;
    setActive(0);
  }, [n]);

  // Keep current active slide aligned when responsive card spacing changes
  React.useEffect(() => {
    const aligned = clamp(activeRef.current, 0, Math.max(0, n - 1)) * spacing;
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
        const next = (activeRef.current + 1) % n;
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
        void activeVid.play().catch(() => {});
      } else {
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
      const targetIdx = nearestAt(pred, spacing, n);
      goTo(targetIdx);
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
    goTo(clamp(activeRef.current + dir, 0, n - 1));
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
      <style>{PL_CSS}</style>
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
              if (vid) void vid.play().catch(() => {});
            }}
            onPointerLeave={() => {
              const vid = videos.current[i];
              if (vid && i !== activeRef.current) {
                vid.pause();
                vid.currentTime = 0;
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
                    loading="lazy"
                    decoding="async"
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
        <div lang="id" className="pl-cap" key={active}>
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
