/**
 * Skrip pembuatan file terenkripsi `public/rahasia.bin`.
 * Dijalankan dengan Node 22+: `$env:RAHASIA_SANDI="..."; node scripts/enkripsi-rahasia.ts`
 * Jika `private/rahasia-manifest.json` tersedia (hasil `scripts/proses-drive-rahasia.ts`),
 * payload otomatis memuat `mediaKey` + seluruh `items` brankas lengkap.
 */

import { enkripsi } from "../src/lib/kripto.ts";
import fs from "node:fs/promises";
import path from "node:path";

const fallbackFotos = [
  {
    image: "/foto/responsive/foto_sabana1-1200.webp",
    title: "Jeda di Punggungan",
    caption: "Berhenti sebentar di awal punggungan, makan lolipop sebelum tanjakan panjang.",
    alt: "Berpose mengenakan jaket merah muda sambil memegang permen lolipop dengan latar jalur punggungan hijau Gunung Andong",
    fokus: "50% 82%"
  },
  {
    image: "/foto/responsive/front_off_merbabu-1200.webp",
    title: "Menghadap Merbabu",
    caption: "Benerin rambut kena angin sambil lihat Merbabu dan Merapi di seberang lembah.",
    alt: "Tampak belakang berjaket merah muda menatap siluet Gunung Merbabu dan Merapi di atas hamparan lembah hijau",
    fokus: "50% 78%"
  },
  {
    image: "/foto/responsive/foto_sabana2-1200.webp",
    title: "Menoleh di Jalur",
    caption: "Noleh ke belakang sambil senyum, ngecek jarak jalan masih dekat.",
    alt: "Menoleh sambil tersenyum dengan ransel di punggung berlatar jalur pendakian sabana Gunung Andong",
    fokus: "50% 78%"
  },
  {
    image: "/foto/responsive/foto_sabana3-1200.webp",
    title: "Pose Konyol di Tanjakan",
    caption: "Capek menanjak sebentar lupa waktu sempat foto pose aneh di pinggir jalur.",
    alt: "Swafoto berdua berpose lucu menjulurkan lidah sambil memegang lolipop di tepi jalur pendakian",
    fokus: "50% 50%"
  },
  {
    image: "/foto/responsive/foto_sabana5-1200.webp",
    title: "Jalur Punggung Naga",
    caption: "Jalur sempit di punggungan Andong pagi itu sudah mulai ramai pendaki.",
    alt: "Pemandangan jalur sempit punggungan hijau Gunung Andong dengan antrean pendaki dan papan penunjuk arah puncak",
    fokus: "50% 60%"
  },
  {
    image: "/foto/responsive/foto_sabana6-1200.webp",
    title: "Santai di Tanjakan Batu",
    caption: "Berhenti sebentar di undakan tanah dan batu, noleh ke kamera masih pegang lolipop.",
    alt: "Menoleh ke kamera di jalur berbatu sabana Gunung Andong sambil menggigit stik lolipop dengan latar lembah pagi",
    fokus: "50% 68%"
  },
  {
    image: "/foto/responsive/foto_sabana7-1200.webp",
    title: "Merbabu dan Merapi di Seberang",
    caption: "Berdiri di tepi sabana dengan Merbabu dan sedikit asap Merapi di belakang.",
    alt: "Pose tampak samping mengenakan jaket merah muda memegang lolipop dengan latar siluet Gunung Merbabu dan Merapi",
    fokus: "50% 62%"
  },
  {
    image: "/foto/responsive/foto_sabana8-1200.webp",
    title: "Lembah dari Balik Bahu",
    caption: "Petak sawah di bawah kelihatan jelas, dengan Merbabu dan Merapi di belakangnya.",
    alt: "Tampak samping dekat dari balik bahu menatap siluet Gunung Merbabu dan Merapi di atas hamparan sawah lembah",
    fokus: "50% 62%"
  },
  {
    image: "/foto/responsive/foto_puncak1-1200.webp",
    title: "Tugu Puncak Alap-Alap",
    caption: "Sampai di tugu Puncak Alap-Alap. Pegang papan puncak setelah beres semua tanjakan.",
    alt: "Berfoto berdua mengapit tugu hijau Puncak Alap-Alap Gunung Andong sambil memegang papan kayu MT Andong",
    fokus: "50% 72%"
  },
  {
    image: "/foto/responsive/foto_puncak2-1200.webp",
    title: "Sunrise Camp 1.704 Mdpl",
    caption: "Foto berdua di bawah plang Sunrise Camp setelah naik lewat Pendem, dengan Merbabu dan Merapi di belakang.",
    alt: "Berfoto berdua di bawah papan kayu Sunrise Camp 1704 Mdpl Gunung Andong berlatar Gunung Merbabu",
    fokus: "50% 58%"
  },
  {
    image: "/foto/responsive/foto_puncak3-1200.webp",
    title: "Kucing Puncak",
    caption: "Ketemu kucing abu-abu yang jinak di atas puncak, langsung berhenti sebentar buat elus kepalanya.",
    alt: "Berjongkok mengelus kucing gunung abu-abu berbulu lembut di puncak Gunung Andong",
    fokus: "50% 60%"
  },
  {
    image: "/foto/responsive/foto_puncak4-1200.webp",
    title: "Pagi di Area Tenda",
    caption: "Foto pagi kena sinar matahari di dekat tenda pendaki yang mulai pada bangun.",
    alt: "Swafoto pagi terkena sinar matahari di area tenda puncak Gunung Andong",
    fokus: "50% 50%"
  },
  {
    image: "/foto/responsive/foto_puncak5-1200.webp",
    title: "Pose Rawr di 1.726 Mdpl",
    caption: "Kompak pose cakar dan melet di puncak waktu langit lagi cerah.",
    alt: "Swafoto berdua berpose cakar dan melet di bawah langit biru cerah puncak Gunung Andong",
    fokus: "50% 50%"
  },
  {
    image: "/foto/responsive/langit_cerah1-1200.webp",
    title: "Kenalan Baru di Puncak",
    caption: "Ketemu dan foto bareng pendaki dari luar negeri di atas puncak.",
    alt: "Berfoto bersama pendaki mancanegara di puncak Gunung Andong di bawah langit biru berawan tipis",
    fokus: "50% 45%"
  },
  {
    image: "/foto/responsive/langit_cerah2-1200.webp",
    title: "Punggung Naga Pagi Hari",
    caption: "Jalur punggungan hijau Gunung Andong kelihatan jelas di bawah matahari pagi.",
    alt: "Pemandangan jalur punggungan hijau Gunung Andong di bawah sinar matahari cerah dan langit biru",
    fokus: "50% 50%"
  },
  {
    image: "/foto/responsive/langit_cerah3-1200.webp",
    title: "Es Krim di Dekat Bendera",
    caption: "Makan es krim berdua di bawah tiang bendera Merah Putih, dengan Merbabu di belakang.",
    alt: "Berpose berdua memegang es krim cone di bawah tiang bendera Merah Putih dengan latar Gunung Merbabu",
    fokus: "50% 62%"
  },
  {
    image: "/foto/responsive/antrean_eskrim-1200.webp",
    title: "Antre Es Krim di Puncak",
    caption: "Ikut antre panjang di punggungan gunung demi beli es krim puncak Andong.",
    alt: "Antrean pendaki di punggungan Gunung Andong menunggu giliran membeli es krim puncak",
    fokus: "50% 68%"
  },
  {
    image: "/foto/responsive/foto_sunrise1-1200.webp",
    title: "Matahari Baru Naik",
    caption: "Matahari pagi mulai naik pelan dari balik kabut tipis di timur.",
    alt: "Matahari terbit di Gunung Andong di atas lembah berkabut",
    fokus: "50% 62%"
  },
  {
    image: "/foto/responsive/foto_sunrise2-1200.webp",
    title: "Lampu Desa Sebelum Terang",
    caption: "Langit masih biru gelap menjelang pagi, lampu rumah di kaki Merbabu masih menyala.",
    alt: "Pemandangan subuh biru gelap dengan siluet Gunung Merbabu dan lampu pemukiman di lembah bawah",
    fokus: "50% 60%"
  }
];

const kontenSurat = {
  surat: `Mungkin orang lain cuma melihat foto-foto puncak, jalur yang terjal, atau kabut yang dingin. Tapi buat aku, setiap langkah 1.726 meter ini adalah tentang caramu menoleh ke belakang untuk memastikan aku masih ada di sana.

Terima kasih sudah melangkah bersama, menepis lelah dengan tawa, dan berbagi secangkir teh di puncak dingin.`,
  penulis: "diki",
  tanggal: "23 Mei 2026",
  pesanAkhir: "Dan kalau suatu saat nanti kita lupa bagaimana cara bertahan, ingat malam ini: kita pernah sampai di puncak tertinggi bersama-sama.",
};

async function main() {
  const SANDI = process.env.RAHASIA_SANDI;
  if (!SANDI?.trim()) throw new Error("RAHASIA_SANDI wajib diisi sebelum mengenkripsi.");

  const manifestPath = path.resolve(process.cwd(), "private", "rahasia-manifest.json");
  let payload: Record<string, unknown> = { ...kontenSurat, fotos: fallbackFotos };
  let summary = `fallback (${fallbackFotos.length} foto)`;

  try {
    const raw = await fs.readFile(manifestPath, "utf-8");
    const manifest = JSON.parse(raw);
    if (manifest?.mediaKey && Array.isArray(manifest?.items) && manifest.items.length > 0) {
      payload = {
        ...kontenSurat,
        mediaKey: manifest.mediaKey,
        items: manifest.items,
      };
      summary = `brankas lengkap (${manifest.items.length} media)`;
    }
  } catch {
    // Fallback to embedded public photo list if private manifest has not been generated
  }

  const jsonStr = JSON.stringify(payload);
  const hasilTerenkripsi = await enkripsi(jsonStr, SANDI);

  const outPath = path.resolve(process.cwd(), "public", "rahasia.bin");
  await fs.writeFile(outPath, hasilTerenkripsi, "utf-8");
  console.log(`[SUKSES] Berhasil membuat public/rahasia.bin terenkripsi — ${summary}.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
