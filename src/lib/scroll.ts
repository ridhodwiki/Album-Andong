import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { isLightMode } from "./gerak";

export function initScroll() {
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  mm.add(
    {
      full: "(prefers-reduced-motion: no-preference)",
      calm: "(prefers-reduced-motion: reduce)",
      desktop: "(min-width: 1024px)",
    },
    (ctx) => {
      const { full, desktop } = ctx.conditions!;
      const isCalm = !full || isLightMode();

      document.documentElement.dataset.ringan = String(isCalm);
      document.documentElement.dataset.motion = isCalm ? "calm" : "full";

      const titleOriginal = document.getElementById("hero-title")?.textContent;
      const loops: gsap.core.Tween[] = [];
      const visibleLoops = new Set<gsap.core.Tween>();
      const loop = (target: string, chapter: string, vars: gsap.TweenVars) => {
        const tween = gsap.to(target, { ...vars, paused: true });
        loops.push(tween);
        ScrollTrigger.create({
          trigger: chapter,
          start: "top bottom",
          end: "bottom top",
          onToggle: (self) => {
            if (self.isActive) visibleLoops.add(tween);
            else visibleLoops.delete(tween);
            tween.paused(!self.isActive || document.hidden);
          },
        });
      };
      const visibility = () =>
        loops.forEach((t) => t.paused(document.hidden || !visibleLoops.has(t)));
      document.addEventListener("visibilitychange", visibility);

      let lenis: Lenis | null = null;
      let tick: ((time: number) => void) | null = null;

      if (!isCalm) {
        lenis = new Lenis({ duration: 1.1, smoothWheel: true, anchors: true });
        if (location.hash) {
          const hashTarget = document.querySelector(location.hash) as HTMLElement | null;
          if (hashTarget) lenis.scrollTo(hashTarget, { immediate: true });
        }
        tick = (time: number) => lenis?.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(tick);
      }

      // 0. Global Top Red Stitched Scroll Progress Bar (GSAP fallback when CSS scroll-driven animations unsupported)
      const stitchBar = document.getElementById("scroll-stitch-bar");
      const supportsNativeScrollTimeline =
        typeof CSS !== "undefined" && CSS.supports?.("animation-timeline", "scroll()");
      if (stitchBar && !isCalm && !supportsNativeScrollTimeline) {
        gsap.fromTo(
          stitchBar,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.body,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
            },
          }
        );
      }

      // 1. Bab 00: Pembuka (Hero split, red seam stitch, fold parallax, View A/B/C depth)
      if (!isCalm) {
        const titleEl = document.getElementById("hero-title");
        if (titleEl && !titleEl.dataset.split) {
          const text = titleEl.textContent?.trim() || "";
          titleEl.textContent = "";
          const chars: HTMLSpanElement[] = [];
          const words = text.split(/\s+/);
          words.forEach((word, wi) => {
            const wordSpan = document.createElement("span");
            wordSpan.style.display = "inline-block";
            wordSpan.style.whiteSpace = "nowrap";
            wordSpan.setAttribute("aria-hidden", "true");
            word.split("").forEach((ch) => {
              const span = document.createElement("span");
              span.textContent = ch;
              span.style.display = "inline-block";
              wordSpan.appendChild(span);
              chars.push(span);
            });
            titleEl.appendChild(wordSpan);
            if (wi < words.length - 1) {
              titleEl.appendChild(document.createTextNode(" "));
            }
          });
          titleEl.dataset.split = "true";

          gsap.from(chars, {
            y: 20,
            duration: 0.7,
            stagger: { amount: 0.35 },
            ease: "power3.out",
          });
        }

        gsap.fromTo(
          "#pembuka-seam-svg",
          { clipPath: "inset(0 100% 0 0)" },
          { clipPath: "inset(0 0% 0 0)", duration: 0.72, ease: "power3.out" }
        );

        gsap.to("#pembuka-draft-bg", {
          yPercent: 6,
          ease: "none",
          scrollTrigger: {
            trigger: "#pembuka",
            start: "top top",
            end: "bottom top",
            scrub: 0.3,
          },
        });

        if (desktop) {
          const viewDepths: [string, number][] = [
            ['[data-view-card="a"]', -5],
            ['[data-view-card="b"]', -11],
            ['[data-view-card="c"]', -3],
            ["[data-elevation-table]", -4],
          ];
          viewDepths.forEach(([sel, yPct]) => {
            if (!document.querySelector(sel)) return;
            gsap.to(sel, {
              yPercent: yPct,
              ease: "none",
              scrollTrigger: {
                trigger: "#pembuka",
                start: "top top",
                end: "bottom top",
                scrub: 0.35,
              },
            });
          });
        }

        loop("#hero-scroll-dot", "#pembuka", {
          y: 8,
          duration: 0.8,
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
        });

        // Elevation Rail (#pembuka -> #puncak, GPU scaleY + readout)
        const rail = document.getElementById("rel-ketinggian-mobile");
        if (rail) {
          const base = Number(rail.dataset.base);
          const summit = Number(rail.dataset.summit);
          const labels = document.querySelectorAll("#live-elevasi-angka, #live-elevasi-mobile");
          const bar = document.getElementById("meter-progress-bar");
          const setBarScale = bar ? gsap.quickSetter(bar, "scaleY") : null;
          let lastMeter = -1;
          const applyElevation = (progress: number) => {
            const meter = Math.round(base + (summit - base) * progress);
            if (meter !== lastMeter) {
              lastMeter = meter;
              const label = `${meter.toLocaleString("id-ID")} mdpl`;
              labels.forEach((el) => {
                el.textContent = label;
              });
            }
            setBarScale?.(progress);
          };
          if (bar) gsap.set(bar, { transformOrigin: "bottom" });
          applyElevation(0);
          ScrollTrigger.create({
            trigger: "#pembuka",
            start: "top top",
            endTrigger: "#puncak",
            end: "top top",
            onUpdate: (self) => applyElevation(self.progress),
            onRefresh: (self) => applyElevation(self.progress),
          });
        }
      }

      // Shared Chapter Seam Scissors, Paper Unfold Headers & Grain Trail (DOM order)
      if (!isCalm) {
        document.querySelectorAll<HTMLElement>("section[data-tema]").forEach((section) => {
          const scissors = section.querySelector<SVGElement>("[data-seam-scissors]");
          if (scissors) {
            gsap.fromTo(
              scissors,
              { x: 0 },
              {
                x: 26,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top 92%",
                  end: "top 32%",
                  scrub: 0.3,
                },
              }
            );
          }

          const seamLines = section.querySelectorAll<HTMLElement>("[data-seam-line]");
          if (seamLines.length > 0) {
            gsap.fromTo(
              seamLines,
              { scaleX: 0.84, transformOrigin: "left center" },
              {
                scaleX: 1,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top 92%",
                  end: "top 40%",
                  scrub: 0.3,
                },
              }
            );
          }

          const header = section.querySelector<HTMLElement>("[data-chapter-header]");
          if (header) {
            gsap.fromTo(
              header,
              { y: 14, rotationX: 6, transformPerspective: 900, transformOrigin: "50% 0%" },
              {
                y: 0,
                rotationX: 0,
                duration: 0.65,
                ease: "power3.out",
                scrollTrigger: {
                  trigger: header,
                  start: "top 90%",
                  once: true,
                },
              }
            );
          }

          const trail = section.querySelector<SVGPathElement>("[data-trail]");
          if (trail) {
            const length = trail.getTotalLength();
            gsap.fromTo(
              trail,
              { strokeDasharray: length, strokeDashoffset: length },
              {
                strokeDashoffset: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: section,
                  start: "top 85%",
                  end: "top 30%",
                  scrub: true,
                },
              }
            );
          }
        });

        ScrollTrigger.batch(".data-muncul:not(.tanpa-dok-line)", {
          start: "top 92%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { y: 16 },
              { y: 0, duration: 0.55, stagger: 0.08, ease: "power3.out", overwrite: "auto" }
            ),
        });
      } else {
        document
          .querySelectorAll<HTMLElement>(".data-muncul:not(.tanpa-dok-line), [data-gallery-card]")
          .forEach((el) => {
            el.style.opacity = "1";
            el.style.transform = "none";
          });
      }

      // 2. Bab 01: Sabana (3-layer grass parallax + offscreen-paused breeze sway)
      if (!isCalm) {
        gsap.to("#sabana-rumput-1", {
          yPercent: -10,
          ease: "none",
          scrollTrigger: {
            trigger: "#sabana",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.3,
          },
        });
        gsap.to("#sabana-rumput-2", {
          yPercent: -20,
          ease: "none",
          scrollTrigger: {
            trigger: "#sabana",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.2,
          },
        });
        gsap.to("#sabana-rumput-3", {
          yPercent: -30,
          ease: "none",
          scrollTrigger: {
            trigger: "#sabana",
            start: "top bottom",
            end: "bottom top",
            scrub: 0.1,
          },
        });

        loop("#sabana-breeze-1", "#sabana", {
          xPercent: 3.5,
          duration: 7.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        loop("#sabana-breeze-2", "#sabana", {
          xPercent: -3,
          duration: 9,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        loop("#sabana-rumput-1, #sabana-rumput-3", "#sabana", {
          xPercent: 1.8,
          skewX: 1.2,
          duration: 6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.8,
        });
      }

      // 3. Bab 02: Tanpa Dokumentasi (Zero backgroundColor repaint; SVG contours + narrative cadence)
      if (!isCalm) {
        gsap.from(".tanpa-dok-line", {
          y: 18,
          stagger: 0.22,
          ease: "none",
          scrollTrigger: {
            trigger: "#tanpa-dokumentasi",
            start: "top 78%",
            end: "center center",
            scrub: 0.3,
          },
        });
        gsap.fromTo(
          "#tanpa-topo-svg",
          { clipPath: "inset(0 75% 0 0)" },
          {
            clipPath: "inset(0 0% 0 0)",
            ease: "none",
            scrollTrigger: {
              trigger: "#tanpa-dokumentasi",
              start: "top 88%",
              end: "center 40%",
              scrub: true,
            },
          }
        );
      }

      const pathEl = document.getElementById("tanpa-dok-path") as SVGPathElement | null;
      if (pathEl) {
        const length = pathEl.getTotalLength ? pathEl.getTotalLength() : 200;
        if (!isCalm) {
          gsap.set(pathEl, { strokeDasharray: length, strokeDashoffset: length });
          gsap.to(pathEl, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: {
              trigger: "#tanpa-dokumentasi",
              start: "top 80%",
              end: "center center",
              scrub: true,
            },
          });
          gsap.fromTo(
            "#tanpa-dok-dot",
            { scale: 0, opacity: 0 },
            {
              scale: 1,
              opacity: 1,
              duration: 0.4,
              delay: 0.4,
              scrollTrigger: {
                trigger: "#tanpa-dokumentasi",
                start: "top 75%",
                once: true,
              },
            }
          );
        } else {
          gsap.set(pathEl, { strokeDashoffset: 0 });
        }
      }

      // 4. Bab 03: Puncak (Sequential Pos 1-5 reveal + counter 1.726 mdpl + engraved cloud drift)
      if (!isCalm) {
        ScrollTrigger.batch("[data-pos-step]", {
          start: "top 88%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { y: 14, scale: 0.97 },
              {
                y: 0,
                scale: 1,
                duration: 0.5,
                stagger: 0.08,
                ease: "power3.out",
                overwrite: "auto",
              }
            ),
        });

        const targetPuncak = document.getElementById("puncak-counter-target");
        if (targetPuncak) {
          const counterObj = { val: 1300 };
          let lastPuncak = 1300;
          gsap.to(counterObj, {
            val: 1726,
            ease: "none",
            scrollTrigger: {
              trigger: "#puncak",
              start: "top bottom",
              end: "top top",
              scrub: true,
            },
            onUpdate: () => {
              const next = Math.round(counterObj.val);
              if (next !== lastPuncak) {
                lastPuncak = next;
                targetPuncak.textContent = `${next.toLocaleString("id-ID")} mdpl`;
              }
            },
          });
        }

        loop("#puncak-cloud-1", "#puncak", {
          xPercent: 4,
          duration: 14,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        loop("#puncak-cloud-2", "#puncak", {
          xPercent: -2.5,
          duration: 16,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      // 5. Bab 04: Langit Cerah (Counter-rotating compass + wind arcs; no heavy img bobbing loop)
      if (!isCalm) {
        if (document.getElementById("langit-sun-rays")) {
          loop("#langit-sun-rays", "#langit-cerah", {
            rotation: 360,
            transformOrigin: "center center",
            repeat: -1,
            duration: 38,
            ease: "none",
          });
        }
        if (document.getElementById("langit-compass-ring")) {
          loop("#langit-compass-ring", "#langit-cerah", {
            rotation: -360,
            transformOrigin: "center center",
            repeat: -1,
            duration: 58,
            ease: "none",
          });
        }
        loop("#langit-wind-arcs", "#langit-cerah", {
          xPercent: 3,
          duration: 11,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }

      // 6. Bab 05: Sunrise (100% GPU-composited opacity crossfade + promoted SVG horizon rise)
      const sunriseApricot = document.getElementById("sunrise-wash-apricot");
      const sunriseButter = document.getElementById("sunrise-wash-butter");
      if (sunriseApricot && sunriseButter) {
        if (!isCalm) {
          gsap
            .timeline({
              scrollTrigger: {
                trigger: "#sunrise",
                start: "top bottom",
                end: "bottom top",
                scrub: 0.35,
              },
            })
            .fromTo(sunriseApricot, { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.5 })
            .fromTo(sunriseButter, { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.5 });

          gsap.fromTo(
            "#sunrise-sun-group",
            { yPercent: 26, scale: 0.92, transformOrigin: "50% 100%" },
            {
              yPercent: -4,
              scale: 1.05,
              ease: "none",
              scrollTrigger: {
                trigger: "#sunrise",
                start: "top bottom",
                end: "bottom 75%",
                scrub: 0.35,
              },
            }
          );

          gsap.fromTo(
            "#sunrise-silhouette",
            { xPercent: -2 },
            {
              xPercent: 2,
              ease: "none",
              scrollTrigger: {
                trigger: "#sunrise",
                start: "top bottom",
                end: "bottom top",
                scrub: 0.35,
              },
            }
          );
        } else {
          gsap.set(sunriseApricot, { opacity: 0 });
          gsap.set(sunriseButter, { opacity: 1 });
        }
      }

      // 7. Bab 06: Penutup (V-fold seam reveal + stagger lift + subtle CTA pulse)
      if (!isCalm) {
        gsap.fromTo(
          "#penutup-flap-svg",
          { clipPath: "inset(0 0 65% 0)" },
          {
            clipPath: "inset(0 0 0% 0)",
            ease: "none",
            scrollTrigger: {
              trigger: "#penutup",
              start: "top 85%",
              end: "top 25%",
              scrub: true,
            },
          }
        );

        gsap.from(".penutup-stagger", {
          y: 18,
          stagger: 0.12,
          duration: 0.65,
          ease: "power3.out",
          scrollTrigger: {
            trigger: "#penutup",
            start: "top 90%",
            once: true,
          },
        });

        loop("#btn-buka-rahasia", "#penutup", {
          scale: 1.02,
          yoyo: true,
          repeat: -1,
          duration: 1.2,
          ease: "power1.inOut",
        });
      }

      // 8. Desktop-only subtle opposite-column micro parallax on non-featured gallery plates
      if (!isCalm && desktop) {
        ["#sabana", "#puncak", "#langit-cerah", "#sunrise"].forEach((chapterId) => {
          const leftCards = document.querySelectorAll<HTMLElement>(
            `${chapterId} [data-gallery-card][data-featured="false"][data-col="0"]`
          );
          const rightCards = document.querySelectorAll<HTMLElement>(
            `${chapterId} [data-gallery-card][data-featured="false"][data-col="2"]`
          );
          if (leftCards.length > 0) {
            gsap.fromTo(
              leftCards,
              { y: 10 },
              {
                y: -10,
                ease: "none",
                scrollTrigger: {
                  trigger: chapterId,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.4,
                },
              }
            );
          }
          if (rightCards.length > 0) {
            gsap.fromTo(
              rightCards,
              { y: -8 },
              {
                y: 8,
                ease: "none",
                scrollTrigger: {
                  trigger: chapterId,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.4,
                },
              }
            );
          }
        });
      }

      // Debounced refresh when React Galeri islands mount or expand
      let refreshTimer: number | undefined;
      const refresh = () => {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => {
          lenis?.resize();
          ScrollTrigger.refresh();
        }, 80);
      };
      document.addEventListener("galeri-ready", refresh);

      return () => {
        window.clearTimeout(refreshTimer);
        if (tick) gsap.ticker.remove(tick);
        lenis?.destroy();
        document.removeEventListener("visibilitychange", visibility);
        document.removeEventListener("galeri-ready", refresh);
        document
          .querySelectorAll("#live-elevasi-angka, #live-elevasi-mobile")
          .forEach((el) => {
            el.textContent = `${document.getElementById("rel-ketinggian-mobile")?.dataset.summit ?? 1726} mdpl`;
          });
        const title = document.getElementById("hero-title");
        if (title && titleOriginal) {
          title.textContent = titleOriginal;
          delete title.dataset.split;
        }
      };
    }
  );
  return () => mm.revert();
}
