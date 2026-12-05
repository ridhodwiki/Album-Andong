---
name: Andong, Berdua
description: Folded home sewing pattern envelope and dry-gouache tissue scrollytelling album for Gunung Andong (1.726 mdpl).
colors:
  dressmaker-red: "#B9312C"
  dressmaker-deep: "#9E2521"
  dressmaker-bright: "#D23F3A"
  manila-tissue: "#F4EBD6"
  tissue-bright: "#FAF5E8"
  swatch-linen: "#ECE0C4"
  drafting-ink: "#1F1F1F"
  ink-soft: "#433D35"
  carbon-paper: "#1A1918"
  sage-wash: "#C5D2BC"
  sage-ink: "#2D4429"
  periwinkle-wash: "#AFC4DD"
  periwinkle-light: "#C4D5E8"
  periwinkle-ink: "#1E3E61"
  blush-wash: "#E7B4B6"
  apricot-wash: "#F0C69A"
  butter-wash: "#F2D28A"
typography:
  display:
    fontFamily: "Oswald, Arial Narrow, system-ui, sans-serif"
    fontSize: "5rem"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Oswald, Arial Narrow, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.015em"
  title:
    fontFamily: "EB Garamond, Georgia, Cambria, serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0em"
  body:
    fontFamily: "Source Sans 3, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.12em"
rounded:
  plate: "2px"
  stitch: "3px"
  button: "5px"
  tag: "6px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  section: "96px"
components:
  button-primary:
    backgroundColor: "{colors.dressmaker-red}"
    textColor: "{colors.tissue-bright}"
    rounded: "{rounded.button}"
    padding: "10px 22px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.dressmaker-deep}"
    textColor: "{colors.tissue-bright}"
  button-secondary:
    backgroundColor: "{colors.tissue-bright}"
    textColor: "{colors.drafting-ink}"
    rounded: "{rounded.button}"
    padding: "10px 21px"
    height: "44px"
  tag-audio:
    backgroundColor: "{colors.tissue-bright}"
    textColor: "{colors.drafting-ink}"
    rounded: "{rounded.tag}"
    padding: "8px 16px"
    height: "44px"
  tag-audio-active:
    backgroundColor: "{colors.dressmaker-red}"
    textColor: "{colors.tissue-bright}"
  card-plate:
    backgroundColor: "{colors.tissue-bright}"
    textColor: "{colors.drafting-ink}"
    rounded: "{rounded.plate}"
    padding: "12px 12px 16px"
  input-envelope:
    backgroundColor: "{colors.tissue-bright}"
    textColor: "{colors.drafting-ink}"
    rounded: "{rounded.plate}"
    padding: "10px 16px"
    height: "44px"
  nav-pieces:
    backgroundColor: "{colors.tissue-bright}"
    textColor: "{colors.drafting-ink}"
    rounded: "{rounded.pill}"
    size: "28px"
---

# Design System: Andong, Berdua

## Overview

**Creative North Star: "The Folded Pattern Envelope"**

Andong, Berdua treats a digital mountain-climbing album like a vintage home sewing pattern envelope and its folded manila tissue inserts. Instead of generic travel-blog banners, translucent frosted glass, or glowing ambient orbs, every chapter unfolds as a ruled drafting sheet carrying dry-gouache elevation washes, dashed cutting seams with dressmaker scissors and notch marks, circled piece numbers, and real mountain photographs mounted on warm tissue plates.

The aesthetic balances nostalgic paper tactility with disciplined technical drafting. Condensed uppercase headings command the envelope front and chapter boundaries, italic serif voice carries intimate climbing quotes and photo titles, clean humanist sans handles reading prose, and tabular monospace delivers honest Pendem-to-Puncak elevation telemetry (`1.300–1.726 mdpl`) without invented fitness metrics.

**Key Characteristics:**
- Warm manila pattern tissue (`#F4EBD6`) and crisp charcoal drafting ink (`#1F1F1F`) anchored by tactile SVG paper grain and hairline column rules.
- Dry-gouache chapter color progression (Sage, Carbon Tracing Paper, Periwinkle, Blush-to-Butter Dawn, and Dark Sealed Envelope) with every surface verified above WCAG AA `4.5:1`.
- Dressmaker Red (`#B9312C`) reserved strictly for cutting lines, stitched primary actions, active audio playback, and the highlighted focal view (`View B`).
- Physical sewing-pattern marks—scissors, diamond/triangle notches, grain arrows, `PLACE ON FOLD` brackets, pinking-sheared serrated cloth swatches, and wooden-pegged polaroid threads.

## Colors

The palette is built from uncoated manila paper, drafting carbon, dry-gouache elevation washes, and a single Dressmaker Red sewing thread accent.

### Primary
- **Dressmaker Red** (`#B9312C`): Primary action fills (`.btn-stitch-red`), active audio pill, hero top cutting seam, and the focal `View B` dashed cutting frame.
- **Dressmaker Deep** (`#9E2521`): Hover fill for primary stitched buttons and high-contrast crimson text on bright manila tissue (`#FAF5E8` / `#F4EBD6`).
- **Dressmaker Bright** (`#D23F3A`): High-visibility accent dots and focus cues on dark carbon surfaces (`#1A1918`).

### Secondary
- **Dry-Gouache Sage** (`#C5D2BC`) with **Sage Ink** (`#2D4429`): Ground wash and circled piece-number accent for Chapter 01 (Sabana).
- **Periwinkle Wash** (`#AFC4DD`) & **Light Periwinkle** (`#C4D5E8`) with **Alpine Navy Ink** (`#1E3E61`): Ground washes and piece accents for Chapter 03 (Puncak) and Chapter 04 (Langit Cerah).

### Tertiary
- **Dawn Blush** (`#E7B4B6`), **Warm Apricot** (`#F0C69A`), and **Butter Gouache** (`#F2D28A`): Flat dry-gouache scroll progression for Chapter 05 (Sunrise), plus highlight row fills in the elevation yardage table and gold accents on dark carbon chapters.

### Neutral
- **Manila Tissue** (`#F4EBD6`): Envelope front ground, sealed password card surface, and light text on dark tracing-paper sections.
- **Bright Tissue** (`#FAF5E8`): Mounted polaroid/pattern plate paper, floating pattern tags, form inputs, and reverse-video text on black ink stamps.
- **Swatch Linen** (`#ECE0C4`): Pinking-sheared pinned quote swatch on the hero envelope.
- **Drafting Ink** (`#1F1F1F`): Primary display lettering, ruled hairlines, reverse-video section stamps (`POLA 1726`, `LEMBAR 01`–`06`), and floating instrument borders.
- **Soft Ink** (`#433D35`): Secondary captions, metadata labels, and solid high-contrast input placeholders (`≥9.8:1` on Bright Tissue).
- **Carbon Paper** (`#1A1918`): Ground for Chapter 02 (Tanpa Dokumentasi), Chapter 06 (Penutup), and the sealed `/rahasia` envelope.

### Named Rules
- **The Dressmaker Thread Rule.** Dressmaker Red (`#B9312C`) marks only primary actions, active states, cutting lines, and focal emphasis; never wash entire sections in red.
- **The Dry-Gouache Floor Rule.** Chapter backgrounds stay flat matte paper washes with ≥4.5:1 ink contrast (`≥7:1` for circled piece marks and headlines). Never overlay CSS `blur-2xl`/`blur-3xl` radial light orbs onto paper.

## Typography

**Display Font:** `Oswald` (self-hosted variable `.woff2`, fallback `"Arial Narrow", system-ui, sans-serif`)
**Editorial Serif Font:** `EB Garamond` (self-hosted upright + italic `.woff2`, fallback `Georgia, Cambria, serif`)
**Body Font:** `Source Sans 3` (self-hosted variable `.woff2`, fallback `system-ui, -apple-system, sans-serif`)
**Label / Telemetry Font:** `JetBrains Mono` (self-hosted variable `.woff2`, fallback `ui-monospace, monospace`)

**Character:** Condensed poster-weight `Oswald` stamps chapter titles with pattern-envelope authority, while italic `EB Garamond` softens the voice for personal memories and captions, and tabular `JetBrains Mono` pins down trail elevations like yardage measurements.

### Hierarchy
- **Display** (`700`, `3.35rem` mobile / `5rem` desktop, `0.95` line-height, `-0.02em` tracking, uppercase): Envelope title (`Andong, Berdua`) on viewport one with zero eyebrow above it.
- **Headline** (`600`, `2.25rem–3.75rem`, `1.0` line-height, uppercase): Chapter headings (`SABANA`, `PUNCAK`, `SUNRISE`, `HALAMAN KHUSUS`) paired inline with a circled piece numeral.
- **Title** (`400–600`, italic `1.125rem–1.5rem`, `1.25–1.35` line-height): Hero subtitle, lettered view indices (`A`, `B`, `C`), chapter quotes, and pattern-plate photo titles.
- **Body** (`400–600`, `0.875rem–1rem`, `1.5–1.6` line-height): Card captions, private letter helper text, button labels, and trail narrative prose.
- **Label** (`600`, `0.6875rem–0.75rem`, `0.08em–0.14em` tracking, uppercase, `tabular-nums`): Pattern codes (`POLA 1726`), reverse-video seam stamps (`LEMBAR 01`), elevation tables, and floating instrument readouts.

### Named Rules
- **The Zero-Eyebrow Rule.** Never stack a small uppercase kicker or eyebrow above an `<h1>` or `<h2>`. Pattern stamps (`LEMBAR 01`) live inside the top cutting seam divider; elevation metadata sits inline on the header baseline.
- **The Honest Layering Rule.** Never declare unlayered element font-size overrides (`main p { ... }`) outside `@layer base`; let Tailwind v4 utility scales govern every typographic step cleanly.

## Layout

- **Envelope Front (`/`):** Edge-to-edge full-viewport manila sheet (`min-h-svh`, `max-w-6xl` centered content, `pt-[4.5rem]` top clearance below the fixed audio tag). Desktop (`lg:grid-cols-12`) splits 5 columns (display title, actions, difficulty dots, pinking-sheared swatch) separated by a `1px` vertical drafting hairline from 7 columns (three clickable lettered views `A / B / C` above the ruled Pendem→Puncak yardage table).
- **Chapter Sheets (`Bab.astro`):** Full-bleed color-coded sections (`py-14 md:py-24`) separated by dashed cutting seams carrying dressmaker scissors, diamond/triangle notches, and reverse-video `LEMBAR` stamps.
- **Pattern-Plate Galleries (`Galeri.tsx`):** Clothesline carousel above an asymmetric plate grid showing 5 items initially (`INITIAL_GRID_COUNT = 5`) so every multi-item chapter fills complete rows with zero orphans (`2+1` + `1+1+1` on 3-column desktop, `2` + `1+1` + `1+1` on 2-column mobile; 3-item Sunrise adapts to `1+1+1` on desktop and `2` + `1+1` on mobile).
- **Responsive Breakpoints:** Mobile-first `390px` base, `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`.

## Elevation & Depth

Surfaces sit mostly flat like layered drafting tissue and cardstock; depth comes from ruled borders (`1.5px solid` or `dashed`), color blocking, and crisp directional paper shadows on physical objects (pinned swatches, hanging polaroids, mounted plates, and floating instrument tags). Never use translucent backdrop-blur glassmorphism.

### Shadow Vocabulary
- **Mounted Plate Rest** (`0 4px 14px rgba(31,31,31,0.10)`): Grounded paper thickness on grid pattern plates.
- **Mounted Plate Hover** (`0 14px 28px rgba(31,31,31,0.18)`): Tactile lift paired with `-5px` translate and dashed Dressmaker Red border swap.
- **Floating Instrument Tag** (`0 6px 18px rgba(31,31,31,0.16)`): Crisp separation for the audio player, mobile elevation readout, and light-mode toggle.
- **Hanging Polaroid Print** (`0 2px 6px rgba(31,31,31,0.12), 0 16px 28px -12px rgba(31,31,31,0.35)`): Suspended paper depth below wooden clothespins.
- **Sealed Envelope Modal / Box** (`0 24px 60px rgba(0,0,0,0.45)`): Deep separation for the manila card on dark carbon grounds (`TanpaDokumentasi`, `Penutup`, `/rahasia`).

### Named Rules
- **The Paper-Not-Glass Rule.** Floating chrome uses opaque Bright Tissue (`#FAF5E8`) with `1.5px solid #1F1F1F` borders and sharp paper drop shadows—never `backdrop-blur` glass pills.

## Shapes

- **Sharp Paper Geometry:** Pattern plates, elevation tables, and envelope cards use `2px` (`rounded-sm`) corners so every piece reads as cut cardstock rather than soft SaaS widgets.
- **Functional Controls:** Primary/secondary buttons use `5px` radius (`rounded-[5px]`) with an inner `3px`-inset dashed stitch frame (`::after` at `3px` radius); floating pattern tags use `6px` (`rounded-md`).
- **Circular Pattern Marks:** Piece numbers (`0`–`6`, card indices `1`–`N`, elevation checkpoints `1`–`5`, and `/rahasia` seal `7`) use crisp `9999px` circles (`1.5px` stroke).
- **Serrated Pinking Edges:** The hero quote swatch uses authored repeating SVG sawtooth top and bottom strips (`12×7px` teeth) paired with an angled red-headed SVG dressmaker pin.

## Components

### Buttons
- **Shape:** Tactile cut-tag rectangle (`5px` radius, `min-height: 44px`).
- **Primary (`.btn-stitch-red`):** Dressmaker Red (`#B9312C`) fill, Bright Tissue (`#FAF5E8`) text, `10px 22px` padding, and an inset `1px dashed rgba(250,245,232,0.72)` stitch frame.
- **Hover / Focus:** Shifts to Dressmaker Deep (`#9E2521`), lifts `-1px` with red paper shadow; keyboard focus shows a `2px dashed #B9312C` outline offset by `3px`.
- **Secondary (`.btn-tissue-outline`):** Bright Tissue (`#FAF5E8`) fill, `1.5px solid #1F1F1F` border; hover switches border to `dashed #B9312C` and text to `#9E2521`.

### Chips / Floating Pattern Tags
- **Style:** Opaque Bright Tissue (`#FAF5E8`), `1.5px solid #1F1F1F`, `6px` radius, `44px` touch height, tabular `JetBrains Mono` text.
- **State:** `MusikToggle` flips to Dressmaker Red (`#B9312C`) with cream text, pulsing equalizer bars, and a bottom `#F2D28A` stitch progress hairline when playing *Mazzy Star — Fade Into You*. Mobile `#rel-ketinggian-mobile` (bottom-left) and `#mode-link` (bottom-right) align symmetrically at `bottom: 16px` (`44px` height).

### Cards / Pattern Plates
- **Corner Style:** Crisp cut paper (`2px` radius).
- **Background:** Bright Tissue (`#FAF5E8`) frame around `#E7DEC9` photo wells (`aspect-[4/3]` for landscape photos, `aspect-[4/5]` / `aspect-[3/4]` for portrait hiking photos with explicit focal points).
- **Border & Hover:** `1.5px solid rgba(31,31,31,0.30)` at rest; flips to `dashed #B9312C` with spring hover lift and circled piece number turning crimson.
- **Internal Padding:** `8px` (`12px` on `sm:+`) top/sides, `12px` (`16px` on `sm:+`) bottom caption margin.

### Inputs / Sealed Envelope Gate (`/rahasia`)
- **Style:** Bright Tissue (`#FAF5E8`) field, `1.5px solid #1F1F1F`, `2px` radius, `44px` height, solid `#433D35` placeholder (`9.85:1` contrast).
- **Focus:** Border shifts cleanly to `#B9312C` with `2px dashed` focus-visible ring.
- **Error:** Live-region (`aria-live="polite"`) Dressmaker Deep (`#9E2521`) validation message below the stitched unlock button.

### Navigation
- **Chapter Index (`TitikBab.astro`):** Fixed right-edge vertical column of circled piece numbers (`0`–`6`, `28px`) on `md:+`, revealing reverse-video `#1F1F1F` label tooltips on hover/focus and highlighting the active chapter in Dressmaker Red (`#B9312C`).
- **Elevation Rail (`RelKetinggian.astro`):** Desktop left-edge measuring-tape gauge starting truthfully at `1.300 mdpl` (`0%` fill) at `y=0` and climbing smoothly to `1.726 mdpl` (`100%` fill) at `#puncak`; mobile collapses to a `44px` bottom-left pattern tag aligned with `Versi ringan`.

### Signature Component: Polaroid Clothesline Carousel
- Physics-driven sagging dressmaker thread (`#B9312C` / chapter ink) suspending wooden-pegged tissue polaroids with circled piece indices, hover-playing `.webm` video badges, exponential ease-out hover lifts (`cubic-bezier(0.22, 1, 0.36, 1)`), keyboard arrow support, and a ruled caption/counter bar (`--pl-ink` underlined active index). Automatically disabled under `prefers-reduced-motion` or `?ringan=1`, leaving the complete accessible plate grid intact.

## Do's and Don'ts

### Do:
- **Do** keep all four typography roles self-hosted (`Oswald`, `EB Garamond`, `Source Sans 3`, `JetBrains Mono`) via `@font-face` in `public/fonts/`.
- **Do** use flat dry-gouache paper washes, dashed seams, scissors/notch drafting marks, and ruled tables for spatial structure.
- **Do** preserve portrait-safe aspect ratios (`aspect-[3/4]` / `aspect-[4/5]`) with focal points (`object-position`) and zero-orphan initial counts (`INITIAL_GRID_COUNT = 5`, with 3-item chapters spanning `1+1+1` on desktop).
- **Do** duck background audio (`andong:music-duck`) whenever a `.webm` video plays inside the fullscreen Lightbox, and honor `prefers-reduced-motion` / `?ringan=1`.
- **Do** verify ≥4.5:1 WCAG AA contrast across every ground, circled piece mark, counter numeral, and input placeholder.

### Don't:
- **Don't** add eyebrows/kickers above `<h1>`/`<h2>`, decorative emoji glyphs standing in for SVG icons, or generic SaaS glassmorphism (`backdrop-blur`).
- **Don't** inject synthetic `blur-2xl`/`blur-3xl` radial light orbs or unlayered `main p` font-size overrides that collapse Tailwind v4 utility typography.
- **Don't** use bounce easing (`cubic-bezier` overshoots > 1) or hide below-the-fold content at `opacity: 0` before scroll triggers fire.
- **Don't** fabricate fitness metrics, sensor readouts, or English `lang="en"` attributes on Indonesian copy.
