import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { isLightMode } from "./gerak";
import { sunriseText } from "./kontras";

export function initScroll() {
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();

  mm.add(
    {
      full: "(prefers-reduced-motion: no-preference)",
      calm: "(prefers-reduced-motion: reduce)",
    },
    (ctx) => {
      const { full } = ctx.conditions!;
      const isCalm = !full || isLightMode();

      document.documentElement.dataset.ringan = String(isCalm);
      document.documentElement.dataset.motion = isCalm ? "calm" : "full";

      // 0. Smooth Scroll (Lenis di desktop saja saat mode penuh)
      const titleOriginal = document.getElementById("hero-title")?.textContent;
      const loops: gsap.core.Tween[] = [];
      const visibleLoops = new Set<gsap.core.Tween>();
      const loop = (target: string, chapter: string, vars: gsap.TweenVars) => {
        const tween = gsap.to(target, { ...vars, paused: true }); loops.push(tween);
        ScrollTrigger.create({ trigger: chapter, start: "top bottom", end: "bottom top", onToggle: self => {
          if (self.isActive) visibleLoops.add(tween); else visibleLoops.delete(tween);
          tween.paused(!self.isActive || document.hidden);
        } });
      };
      const visibility = () => loops.forEach(t => t.paused(document.hidden || !visibleLoops.has(t)));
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

      // 1. Bab 00: Pembuka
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

        loop("#hero-scroll-dot", "#pembuka", {
          y: 8,
          duration: 0.8,
          repeat: -1,
          yoyo: true,
          ease: "power1.inOut",
        });
      }

      // Reveal elemen umum .data-muncul (always visible by default, subtle lift only)
      const munculElements = document.querySelectorAll<HTMLElement>(".data-muncul:not(.tanpa-dok-line), [data-gallery-card]");
      if (!isCalm) {
        munculElements.forEach((el) => {
          gsap.fromTo(
            el,
            { y: 18 },
            {
              y: 0,
              duration: 0.55,
              ease: "power2.out",
              scrollTrigger: {
                trigger: el,
                start: "top 92%",
                once: true,
              },
            }
          );
        });
      } else {
        munculElements.forEach((el) => {
          el.style.opacity = "1";
          el.style.transform = "none";
        });
      }

      // 2. Bab 01: Sabana (Parallax rumput 3 lapis + hembusan kontur angin offscreen-paused)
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

      if (!isCalm) {
        gsap.timeline({ scrollTrigger: { trigger: "#tanpa-dokumentasi", start: "top 75%", end: "center center", scrub: true } })
          .fromTo("#tanpa-dokumentasi", { backgroundColor: "#262522" }, { backgroundColor: "#1A1918" })
          .from(".tanpa-dok-line", { y: 18, stagger: 0.25 }, 0);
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
        document.querySelectorAll<SVGPathElement>("[data-trail]").forEach(path => {
          const length = path.getTotalLength();
          gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: path.closest("section")!, start: "top 85%", end: "center center", scrub: true } });
        });
      }
      // 3. Bab 02: Tanpa Dokumentasi (Jalur SVG terlukis)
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
              delay: 1.1,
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

      // 4. Bab 03: Puncak (Pin panorama + zoom pelan + counter 1.726 mdpl)
      if (!isCalm) {
        const rail = document.getElementById("rel-ketinggian-mobile");
        if (rail) {
          const base = Number(rail.dataset.base), summit = Number(rail.dataset.summit);
          const applyElevation = (progress: number) => {
            const label = `${Math.round(base + (summit - base) * progress).toLocaleString("id-ID")} mdpl`;
            document.querySelectorAll("#live-elevasi-angka, #live-elevasi-mobile").forEach(el => el.textContent = label);
            gsap.set("#meter-progress-bar", { scaleY: progress, transformOrigin: "bottom" });
          };
          applyElevation(0);
          ScrollTrigger.create({
            trigger: "#pembuka",
            start: "top top",
            endTrigger: "#puncak",
            end: "top top",
            onUpdate: self => applyElevation(self.progress),
            onRefresh: self => applyElevation(self.progress),
          });
        }

        const targetPuncak = document.getElementById("puncak-counter-target");
        if (targetPuncak) {
          const counterObj = { val: 1300 };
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
              targetPuncak.textContent = `${Math.round(counterObj.val)} mdpl`;
            },
          });
        }

        // Engraved cloud ribbons & ridge silhouette drift (paused offscreen)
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

      // 5. Bab 04: Langit Cerah (Kompas matahari + cincin derajat berlawanan arah + busur angin)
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
        loop("#langit-cerah [data-gallery-card] img", "#langit-cerah", { y: -5, yoyo: true, repeat: -1, duration: 3.5, ease: "sine.inOut", stagger: 0.3 });
      }
      // 6. Bab 05: Sunrise (Dry-gouache Blush -> Apricot -> Butter + busur matahari terbit ikut scroll)
      const sunriseEl = document.getElementById("sunrise");
      if (sunriseEl) {
        const syncSunriseInk = () => {
          const color = sunriseText(getComputedStyle(sunriseEl).backgroundColor);
          ["--teks", "--teks-muted", "--sunrise-ink"].forEach(key => sunriseEl.style.setProperty(key, color));
        };

        if (!isCalm) {
          gsap.set(sunriseEl, { backgroundColor: "#E7B4B6" });

          const sunriseTl = gsap.timeline({
            onUpdate: syncSunriseInk,
            scrollTrigger: {
              trigger: "#sunrise",
              start: "top bottom",
              end: "bottom top",
              scrub: true,
              onRefresh: syncSunriseInk,
            },
          });

          sunriseTl
            .fromTo("#sunrise", { backgroundColor: "#E7B4B6" }, { backgroundColor: "#F0C69A" })
            .to("#sunrise", { backgroundColor: "#F2D28A" });

          syncSunriseInk();

          gsap.fromTo(
            "#sunrise-arcs",
            { yPercent: 34, scale: 0.9, transformOrigin: "50% 100%" },
            {
              yPercent: -4,
              scale: 1.06,
              ease: "none",
              scrollTrigger: {
                trigger: "#sunrise",
                start: "top bottom",
                end: "bottom 75%",
                scrub: true,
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
                scrub: true,
              },
            }
          );
        } else {
          sunriseEl.style.backgroundColor = "#F2D28A";
          syncSunriseInk();
        }
      }

      // 7. Bab 06: Penutup (V-fold seam reveal sekali + stagger konten tetap terlihat)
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
          ease: "power2.out",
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

      // Cleanup function saat matchMedia berganti atau di-revert
      const refresh = () => {
        lenis?.resize();
        ScrollTrigger.refresh();
      };
      document.addEventListener("galeri-ready", refresh);
      return () => {
        if (tick) gsap.ticker.remove(tick);
        lenis?.destroy();
        document.removeEventListener("visibilitychange", visibility);
        document.removeEventListener("galeri-ready", refresh);
        document.querySelectorAll("#live-elevasi-angka, #live-elevasi-mobile").forEach(el => el.textContent = `${document.getElementById("rel-ketinggian-mobile")?.dataset.summit ?? 1726} mdpl`);
        const title = document.getElementById("hero-title");
        if (title && titleOriginal) { title.textContent = titleOriginal; delete title.dataset.split; }
        if (sunriseEl) { ["background-color", "--teks", "--teks-muted", "--sunrise-ink"].forEach(key => sunriseEl.style.removeProperty(key)); }
      };
    }
  );
  return () => mm.revert();
}
