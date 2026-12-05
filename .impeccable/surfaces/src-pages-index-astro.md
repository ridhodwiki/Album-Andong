---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/rahasia.astro","src/styles/global.css"]
---

# Surface Brief: Andong, Berdua (`/`, `/rahasia`)

- **Scope:** Full-site redesign of `src/pages/index.astro` (7-chapter scrollytelling hiking album) and `src/pages/rahasia.astro` (encrypted private envelope).
- **Mode:** `Experience` (visitor enters the work itself from viewport one; interface recedes into the committed material world).
- **Audience & Job:** Ridho's partner revisiting their climb together with "Mazzy Star — Fade Into You" playing softly, plus friends and portfolio reviewers experiencing the craft.
- **Constraints:** Preserve all 19 `.webp` photos, 6 `.webm` videos, Indonesian captions, polaroid clothesline + expandable asymmetric grid (portrait-safe `aspect-[3/4]` / `aspect-[4/3]`), GSAP ScrollTrigger chapter motion, `prefers-reduced-motion` / `?ringan=1` calm mode, WebCrypto AES-GCM `/rahasia`, WCAG AA >= 4.5:1 contrast, and existing tests.

## Direction contract

- **THESIS:** Andong, Berdua is a folded home sewing pattern envelope and its manila tissue sheet — refusing generic pastel travel-blog hero banners and glassmorphism cards in favor of drafted cutting lines, three lettered views (`A`, `B`, `C`), circled piece numbers, dry-gouache elevation washes, and real pinned photo plates accompanied by *Mazzy Star — Fade Into You*.
- **OWN-WORLD:** Warm manila tissue (`#F4EBD6`) and crisp drafting ink (`#1F1F1F`) ruled with hairline borders, dashed dressmaker-red (`#C83732`) cutting seams, grain arrows, and notch marks (`▲ △ ◆`); chapter surfaces carry dry-gouache washes — Sage (`#B9C7B0`) for Sabana, Carbon Tracing Ink (`#1A1918`) for Tanpa Dokumentasi, Periwinkle (`#9DB7D6`) for Puncak & Langit Cerah, Butter (`#F2D28A`) & Blush (`#E7B4B6`) for Sunrise, and Dark Envelope Ink (`#1F1F1F`) for Penutup & `/rahasia`; typography pairs condensed `Oswald` display headings with `EB Garamond` view letters/captions, `Source Sans 3` drafting prose, and `JetBrains Mono` elevation telemetry.
- **STORY:** Visitors open the envelope front, press play on *Mazzy Star — Fade Into You*, compare three lettered views (`A` Sabana, `B` Puncak, `C` Sunrise), trace the elevation yardage table from Pendem (`1.300m`) to Puncak (`1.726m`), slide hanging polaroids and hover-play `.webm` videos along dressmaker threads, open spring-animated fullscreen views, and unlock the sealed private envelope at `/rahasia`.
- **FIRST VIEWPORT:** Edge-to-edge manila tissue envelope sheet framed by a top red dashed cutting line with grain-line arrow (`1.726M`) and place-on-fold bracket (`VIA PENDEM`); left column sets massive condensed `Andong, Berdua` display type (zero kicker/eyebrow above), italic subtitle, and two working actions (Dressmaker Red stitched button to play *Mazzy Star — Fade Into You* and outlined tissue button to enter Chapter 01 Sabana); center-right leads with three lettered photographic views (`A`, `B` highlighted in dashed red cutting border, `C`) clicking straight to their chapters; lower/right margin holds the ruled Pendem→Puncak elevation yardage table and a pinking-sheared pinned quote swatch.
- **FORM:** Adopted dealt catalog challenger `fashion-folded-worlds-sewing-pattern-envelope` (Home Sewing Pattern Envelope and Its Tissue); `seed:898bf9dac2968ce2`. Code-led build path.
- **FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
