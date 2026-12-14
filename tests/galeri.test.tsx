import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import Galeri from "../src/components/Galeri";
import { openLightboxDialog } from "../src/components/Lightbox";
import PolaroidLineCarousel from "../src/components/ui/polaroid-line-carousel";

afterEach(() => vi.unstubAllGlobals());

it("renders every carousel photo in the static fallback before hydration", () => {
  const html = renderToStaticMarkup(createElement(Galeri, { tampil: "carousel", slides: [
    { image: "/one.jpg", title: "Sabana" },
    { image: "/two.jpg", alt: "Puncak" },
  ] }));
  expect(html.match(/<button /g)).toHaveLength(2);
  expect(html).toContain('Sabana');
  expect(html).toContain('alt="Puncak"');
  expect(html).not.toContain('<dialog');
});

it("renders video items in both the clothesline carousel and the gallery grid", () => {
  const carouselHtml = renderToStaticMarkup(createElement(PolaroidLineCarousel, { slides: [
    { jenis: "foto", image: "/one.webp", title: "Foto Sabana" },
    { jenis: "video", videoSrc: "/video/video_sabana1.webm", title: "Video Sabana", tampil: "keduanya" },
  ] }));
  expect(carouselHtml).toContain('src="/video/video_sabana1.webm"');
  expect(carouselHtml).toContain('class="pl-badge"');

  const html = renderToStaticMarkup(createElement(Galeri, { tampil: "keduanya", slides: [
    { jenis: "foto", image: "/one.webp", title: "Foto Sabana" },
    { jenis: "video", videoSrc: "/video/video_sabana1.webm", title: "Video Sabana", tampil: "keduanya" },
  ] }));
  expect(html).toContain('<video src="/video/video_sabana1.webm"');
  expect(html).toContain('Video');
});

it("restores focus without scrolling when closing the lightbox and skips double-close", () => {
  const focus = vi.fn();
  const dialog = { open: false, showModal: vi.fn(() => { dialog.open = true; }), close: vi.fn(() => { dialog.open = false; }) };
  vi.stubGlobal("document", { activeElement: { focus } });

  const cleanup = openLightboxDialog(dialog);
  expect(dialog.showModal).toHaveBeenCalledOnce();

  cleanup();
  expect(dialog.close).toHaveBeenCalledOnce();
  expect(focus).toHaveBeenCalledWith({ preventScroll: true });

  // Calling cleanup when native CloseWatcher already closed the dialog must not throw/double-close
  const dialogClosed = { open: false, showModal: vi.fn(), close: vi.fn() };
  const cleanupClosed = openLightboxDialog(dialogClosed);
  cleanupClosed();
  expect(dialogClosed.close).not.toHaveBeenCalled();
});

it("computes accurate 3-column wrapper indices when the first card spans two columns", () => {
  const html = renderToStaticMarkup(createElement(Galeri, { tampil: "keduanya", slides: [
    { image: "/1.webp", title: "Satu" },
    { image: "/2.webp", title: "Dua" },
    { image: "/3.webp", title: "Tiga" },
    { image: "/4.webp", title: "Empat" },
  ] }));
  const cols = [...html.matchAll(/data-gallery-wrap="true" data-col="(\d)"/g)].map((m) => Number(m[1]));
  expect(cols).toEqual([0, 2, 0, 1]);
});

it("avoids duplicate inline style tags and preloads nearby carousel slides to prevent arrow-click blink", () => {
  const slides = Array.from({ length: 6 }, (_, i) => ({
    jenis: "foto" as const,
    image: `/foto-${i + 1}.webp`,
    title: `Foto ${i + 1}`,
  }));
  const html = renderToStaticMarkup(createElement(PolaroidLineCarousel, { slides }));
  expect(html).not.toContain("<style>");
  expect(html.match(/loading="eager"/g)).toHaveLength(4);
  expect(html.match(/loading="lazy"/g)).toHaveLength(2);
  expect(html).toContain('aria-label="Foto sebelumnya" disabled=""');
});
