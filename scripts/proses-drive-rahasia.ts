/**
 * Unduh, konversi (WebP / WebM tanpa EXIF/GPS), deduplikasi ketat, dan enkripsi per-file AES-256-GCM
 * semua media dari folder publik Google Drive `album andong` ke `public/album_pribadi/*.enc`.
 *
 * Menjalankan: node scripts/proses-drive-rahasia.ts
 * Output:
 *   - public/album_pribadi/*.enc (terenkripsi AES-256-GCM, aman masuk Git)
 *   - private/rahasia-manifest.json (gitignored; dibaca scripts/enkripsi-rahasia.ts)
 */

import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import { buatKunciMedia, imporKunciMedia, enkripsiBiner } from "../src/lib/kripto.ts";

const execFileAsync = promisify(execFile);

const DRIVE_FOLDER_ID = (process.env.DRIVE_FOLDER_ID || "").trim();
const ROOT = process.cwd();
const RAW_DIR = path.resolve(ROOT, "private", "drive-raw");
const STAGE_DIR = path.resolve(ROOT, "private", "rahasia-staging");
const OUT_ENC_DIR = path.resolve(ROOT, "public", "album_pribadi");
const MANIFEST_PATH = path.resolve(ROOT, "private", "rahasia-manifest.json");

type DriveEntry = { id: string; name: string };
type ImageSig = {
  dhash: bigint;
  vec: Float32Array;
  raw16: Uint8Array;
  width: number;
  height: number;
};
type VideoSig = {
  duration: number;
  frames: ImageSig[];
};

export type VaultItem = {
  id: string;
  plate: number;
  jenis: "foto" | "video";
  encrypted: boolean;
  src: string;
  poster?: string;
  posterEncrypted?: boolean;
  mime: string;
  downloadName: string;
  title?: string;
  caption?: string;
  alt: string;
  fokus?: string;
  width: number;
  height: number;
  durationSec?: number;
  durationLabel?: string;
  takenAt?: number;
  timeLabel?: string;
};

function formatDuration(sec: number): string {
  const total = Math.max(1, Math.round(sec));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatWibTime(ms: number): string {
  // Convert UTC epoch ms to WIB (UTC+7)
  const d = new Date(ms + 7 * 3600 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} WIB`;
}

function parseExifDateWib(rawBuf: Buffer): number | undefined {
  // iPhone EXIF DateTimeOriginal is local camera time (WIB = UTC+7 on Gunung Andong)
  const sample = rawBuf.subarray(0, Math.min(rawBuf.length, 262144)).toString("latin1");
  const matches = sample.match(/20\d{2}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}/g);
  if (!matches || matches.length === 0) return undefined;
  const iso = matches[0].replace(/^(\d{4}):(\d{2}):(\d{2}) /, "$1-$2-$3T") + "+07:00";
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseImgSequence(name: string): number {
  const m = name.match(/(\d+)/);
  return m ? Number(m[1]) : 999999;
}

function isValidMediaMagic(buf: Buffer, ext: string): boolean {
  if (buf.length < 16) return false;
  if (ext === "JPG" || ext === "JPEG") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === "HEIC" || ext === "MOV" || ext === "MP4") {
    const box = buf.subarray(4, 8).toString("ascii");
    return ["ftyp", "moov", "wide", "mdat", "free"].includes(box);
  }
  return true;
}

async function listDriveFiles(): Promise<DriveEntry[]> {
  if (!DRIVE_FOLDER_ID) {
    throw new Error("Environment variable DRIVE_FOLDER_ID wajib disetel (contoh: $env:DRIVE_FOLDER_ID=\"...\").");
  }
  const url = `https://drive.google.com/embeddedfolderview?id=${DRIVE_FOLDER_ID}#list`;
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`Gagal membuka folder Drive: HTTP ${res.status}`);
  const html = await res.text();
  const entries = [
    ...html.matchAll(
      /class="flip-entry"[^>]*id="entry-([^"]+)"[\s\S]*?class="flip-entry-title">([^<]+)<\/div>/g
    ),
  ].map((m) => ({ id: m[1].trim(), name: m[2].trim() }));
  if (entries.length === 0) throw new Error("Daftar file Drive kosong.");
  return entries;
}

async function downloadDriveFile(entry: DriveEntry): Promise<string> {
  const ext = (entry.name.split(".").pop() || "").toUpperCase();
  const dest = path.join(RAW_DIR, entry.name);

  try {
    const st = await fs.stat(dest);
    if (st.size > 1024) {
      const fd = await fs.open(dest, "r");
      const head = Buffer.alloc(16);
      await fd.read(head, 0, 16, 0);
      await fd.close();
      if (isValidMediaMagic(head, ext)) return dest;
    }
  } catch {
    // Not cached yet
  }

  const urls = [
    `https://drive.usercontent.google.com/download?id=${entry.id}&export=download&confirm=t`,
    `https://drive.google.com/uc?export=download&confirm=t&id=${entry.id}`,
  ];

  let lastErr = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const url = urls[attempt % urls.length];
    try {
      const res = await fetch(url, { redirect: "follow" });
      if (!res.ok) {
        lastErr = `HTTP ${res.status}`;
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (!isValidMediaMagic(buf, ext)) {
        const snippet = buf.subarray(0, 160).toString("utf8").replace(/\s+/g, " ");
        lastErr = `Magic bytes tidak cocok (${snippet})`;
        continue;
      }
      await fs.writeFile(dest, buf);
      return dest;
    } catch (e) {
      lastErr = e instanceof Error ? e.message : String(e);
    }
  }
  throw new Error(`Gagal unduh ${entry.name}: ${lastErr}`);
}

async function mapConcurrent<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, idx: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function computeImageSigFromBuffer(input: Buffer | string): Promise<ImageSig> {
  const base = sharp(input).rotate();
  const meta = await base.metadata();
  const width = meta.width || 0;
  const height = meta.height || 0;

  // 9x8 greyscale -> 64-bit dHash
  const dBuf = await sharp(input)
    .rotate()
    .resize(9, 8, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();
  let dhash = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      dhash <<= 1n;
      if (dBuf[y * 9 + x] > dBuf[y * 9 + x + 1]) dhash |= 1n;
    }
  }

  // 16x16 greyscale -> zero-mean L2 normalized vector + raw luma
  const raw16 = await sharp(input)
    .rotate()
    .resize(16, 16, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();
  let mean = 0;
  for (let i = 0; i < raw16.length; i++) mean += raw16[i];
  mean /= raw16.length;

  const vec = new Float32Array(raw16.length);
  let normSq = 0;
  for (let i = 0; i < raw16.length; i++) {
    const v = raw16[i] - mean;
    vec[i] = v;
    normSq += v * v;
  }
  const norm = Math.sqrt(normSq) || 1;
  for (let i = 0; i < vec.length; i++) vec[i] /= norm;

  return { dhash, vec, raw16: new Uint8Array(raw16), width, height };
}

function hamming64(a: bigint, b: bigint): number {
  let x = a ^ b;
  let c = 0;
  while (x > 0n) {
    x &= x - 1n;
    c++;
  }
  return c;
}

function compareImages(a: ImageSig, b: ImageSig): { hamming: number; cos: number; mad: number; aspectDiff: number } {
  const hamming = hamming64(a.dhash, b.dhash);
  let cos = 0;
  let madSum = 0;
  for (let i = 0; i < a.vec.length; i++) {
    cos += a.vec[i] * b.vec[i];
    madSum += Math.abs(a.raw16[i] - b.raw16[i]);
  }
  const mad = madSum / a.raw16.length;
  const arA = a.height ? a.width / a.height : 1;
  const arB = b.height ? b.width / b.height : 1;
  const aspectDiff = Math.abs(arA - arB);
  return { hamming, cos, mad, aspectDiff };
}

function isStrictDuplicateImage(a: ImageSig, b: ImageSig): { match: boolean; score: ReturnType<typeof compareImages> } {
  const score = compareImages(a, b);
  // Strict visual identity: same photo re-encoded/resized (ignores burst shots with slight pose changes)
  const match =
    score.aspectDiff < 0.25 &&
    ((score.hamming <= 5 && score.cos >= 0.985 && score.mad <= 11) ||
      (score.hamming <= 2 && score.cos >= 0.975 && score.mad <= 14));
  return { match, score };
}

async function ffprobeJson(filePath: string): Promise<any> {
  const { stdout } = await execFileAsync(
    "ffprobe",
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", filePath],
    { maxBuffer: 16 * 1024 * 1024 }
  );
  return JSON.parse(stdout);
}

async function extractVideoFramePng(filePath: string, seconds: number): Promise<Buffer> {
  const { stdout } = await execFileAsync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-ss",
      seconds.toFixed(3),
      "-i",
      filePath,
      "-frames:v",
      "1",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "-",
    ],
    { encoding: "buffer", maxBuffer: 32 * 1024 * 1024 }
  );
  return stdout as unknown as Buffer;
}

async function computeVideoSig(filePath: string, duration: number): Promise<VideoSig> {
  const marks = [0.2, 0.5, 0.8].map((r) => Math.max(0.05, Math.min(duration - 0.1, duration * r)));
  const frames: ImageSig[] = [];
  for (const t of marks) {
    try {
      const png = await extractVideoFramePng(filePath, t);
      if (png.length > 64) frames.push(await computeImageSigFromBuffer(png));
    } catch {
      // Skip unreadable edge frame
    }
  }
  return { duration, frames };
}

function isStrictDuplicateVideo(a: VideoSig, b: VideoSig): { match: boolean; avgHam: number; avgCos: number; durDiff: number } {
  const durDiff = Math.abs(a.duration - b.duration);
  if (durDiff > 1.8 || a.frames.length === 0 || b.frames.length === 0) {
    return { match: false, avgHam: 64, avgCos: 0, durDiff };
  }
  const n = Math.min(a.frames.length, b.frames.length);
  let sumHam = 0;
  let sumCos = 0;
  for (let i = 0; i < n; i++) {
    const cmp = compareImages(a.frames[i], b.frames[i]);
    sumHam += cmp.hamming;
    sumCos += cmp.cos;
  }
  const avgHam = sumHam / n;
  const avgCos = sumCos / n;
  const match = avgHam <= 8 && avgCos >= 0.965;
  return { match, avgHam, avgCos, durDiff };
}

async function decodeHeicToPng(filePath: string): Promise<Buffer> {
  const { stdout } = await execFileAsync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-i",
      filePath,
      "-frames:v",
      "1",
      "-f",
      "image2pipe",
      "-vcodec",
      "png",
      "-",
    ],
    { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 }
  );
  return stdout as unknown as Buffer;
}

async function transcodeMovToWebm(
  inputPath: string,
  outputPath: string,
  duration: number
): Promise<{ sizeBytes: number; width: number; height: number }> {
  const runEncode = async (targetMb: number, crf: number) => {
    const targetTotalKbps = Math.floor((targetMb * 8 * 1024) / Math.max(duration, 1));
    const videoKbps = Math.min(2200, Math.max(550, targetTotalKbps - 96));
    const maxrateKbps = Math.round(videoKbps * 1.3);
    const bufsizeKbps = Math.round(videoKbps * 2);

    // Orientation-aware 720p cap: short edge <= 720px, even dimensions, no upscaling
    const vf = "scale='if(gte(iw,ih),-2,min(720,iw))':'if(gte(iw,ih),min(720,ih),-2)'";

    await execFileAsync(
      "ffmpeg",
      [
        "-y",
        "-v",
        "error",
        "-i",
        inputPath,
        "-map",
        "0:v:0",
        "-map",
        "0:a:0?",
        "-map_metadata",
        "-1",
        "-map_chapters",
        "-1",
        "-vf",
        vf,
        "-c:v",
        "libvpx-vp9",
        "-crf",
        String(crf),
        "-b:v",
        `${videoKbps}k`,
        "-maxrate",
        `${maxrateKbps}k`,
        "-bufsize",
        `${bufsizeKbps}k`,
        "-deadline",
        "good",
        "-cpu-used",
        "4",
        "-row-mt",
        "1",
        "-threads",
        "0",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "libopus",
        "-b:a",
        "96k",
        "-ac",
        "2",
        outputPath,
      ],
      { maxBuffer: 16 * 1024 * 1024 }
    );
  };

  await runEncode(13.5, 33);
  let st = await fs.stat(outputPath);
  if (st.size > 15 * 1024 * 1024) {
    console.log(`  [re-encode] ${path.basename(inputPath)} terlalu besar (${(st.size / 1048576).toFixed(2)} MB), kompres ulang...`);
    await runEncode(11, 37);
    st = await fs.stat(outputPath);
  }

  const probe = await ffprobeJson(outputPath);
  const vStream = (probe.streams || []).find((s: any) => s.codec_type === "video") || {};
  return { sizeBytes: st.size, width: vStream.width || 720, height: vStream.height || 1280 };
}

function sha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const downloadOnly = args.has("--download-only");
  const processOnly = args.has("--process-only");

  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir(STAGE_DIR, { recursive: true });
  await fs.mkdir(OUT_ENC_DIR, { recursive: true });

  const entriesPath = path.join(RAW_DIR, "_entries.json");
  let entries: DriveEntry[];

  if (processOnly) {
    entries = JSON.parse(await fs.readFile(entriesPath, "utf8"));
    console.log(`[1/5] Memuat daftar ${entries.length} file lokal dari private/drive-raw/_entries.json...`);
  } else {
    console.log("[1/5] Mengambil daftar file dari Google Drive...");
    entries = await listDriveFiles();
    await fs.writeFile(entriesPath, JSON.stringify(entries, null, 2), "utf8");
    console.log(`      Ditemukan ${entries.length} file di folder Drive.`);

    console.log("[2/5] Mengunduh semua file mentah ke private/drive-raw/ (4 paralel)...");
    let dlDone = 0;
    await mapConcurrent(entries, 4, async (entry) => {
      await downloadDriveFile(entry);
      dlDone++;
      if (dlDone % 12 === 0 || dlDone === entries.length) {
        console.log(`      Unduh: ${dlDone}/${entries.length}`);
      }
    });
    if (downloadOnly) {
      console.log("[SUKSES] Semua 96 file mentah selesai diunduh.");
      return;
    }
  }

  console.log("[3/5] Mengindeks 25 media publik (19 foto + 6 video) untuk deduplikasi...");
  const mediaChapters = JSON.parse(await fs.readFile(path.resolve(ROOT, "src/data/media.json"), "utf8"));
  const seenPublicSrc = new Set<string>();
  const publicPhotos: Array<{
    item: any;
    filePath: string;
    responsiveSrc: string;
    sig: ImageSig;
    matchedTakenAt?: number;
    matchedSeq?: number;
  }> = [];
  const publicVideos: Array<{
    item: any;
    filePath: string;
    posterSrc: string;
    sig: VideoSig;
    width: number;
    height: number;
    matchedTakenAt?: number;
    matchedSeq?: number;
  }> = [];

  for (const ch of mediaChapters) {
    for (const it of ch.items || []) {
      if (!it.publik || !it.berkas || seenPublicSrc.has(it.berkas)) continue;
      seenPublicSrc.add(it.berkas);
      const localPath = path.resolve(ROOT, "public", it.berkas.replace(/^\//, ""));
      if (it.jenis === "foto") {
        const stem = path.basename(it.berkas, path.extname(it.berkas));
        const sig = await computeImageSigFromBuffer(localPath);
        publicPhotos.push({
          item: it,
          filePath: localPath,
          responsiveSrc: `/foto/responsive/${stem}-1200.webp`,
          sig,
        });
      } else if (it.jenis === "video") {
        const probe = await ffprobeJson(localPath);
        const dur = Number(probe.format?.duration || 0);
        const vs = (probe.streams || []).find((s: any) => s.codec_type === "video") || {};
        const sig = await computeVideoSig(localPath, dur);
        const stem = path.basename(it.berkas, path.extname(it.berkas));
        const posterDir = path.resolve(ROOT, "public", "video", "posters");
        await fs.mkdir(posterDir, { recursive: true });
        const posterFile = path.join(posterDir, `${stem}.webp`);
        const posterPng = await extractVideoFramePng(localPath, Math.min(0.8, Math.max(0.1, dur * 0.2)));
        await sharp(posterPng)
          .rotate()
          .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 80 })
          .toFile(posterFile);
        publicVideos.push({
          item: it,
          filePath: localPath,
          posterSrc: `/video/posters/${stem}.webp`,
          sig,
          width: vs.width || 720,
          height: vs.height || 1280,
        });
      }
    }
  }
  console.log(`      Terindeks ${publicPhotos.length} foto publik & ${publicVideos.length} video publik.`);

  console.log("[4/5] Konversi ke WebP/WebM tanpa EXIF/GPS & deduplikasi ketat...");
  const seenHashes = new Set<string>();
  const keptDrivePhotos: Array<{
    name: string;
    seq: number;
    takenAt?: number;
    webpBuf: Buffer;
    sig: ImageSig;
  }> = [];
  const keptDriveVideos: Array<{
    name: string;
    seq: number;
    takenAt?: number;
    duration: number;
    webmBuf: Buffer;
    posterBuf: Buffer;
    width: number;
    height: number;
    sig: VideoSig;
  }> = [];

  const dedupReport: {
    exactHashSkipped: string[];
    matchedPublicPhotos: Array<{ drive: string; pub: string; ham: number; cos: number }>;
    matchedPublicVideos: Array<{ drive: string; pub: string; ham: number; cos: number }>;
    internalPhotoDupes: Array<{ dropped: string; kept: string; ham: number; cos: number }>;
    internalVideoDupes: Array<{ dropped: string; kept: string; ham: number; cos: number }>;
  } = {
    exactHashSkipped: [],
    matchedPublicPhotos: [],
    matchedPublicVideos: [],
    internalPhotoDupes: [],
    internalVideoDupes: [],
  };

  // Sort entries by IMG sequence first so earlier shot is kept deterministically on internal dupe
  const sortedEntries = [...entries].sort((a, b) => parseImgSequence(a.name) - parseImgSequence(b.name));

  let processedCount = 0;
  for (const entry of sortedEntries) {
    processedCount++;
    const rawPath = path.join(RAW_DIR, entry.name);
    const ext = (entry.name.split(".").pop() || "").toUpperCase();
    const seq = parseImgSequence(entry.name);
    const rawBuf = await fs.readFile(rawPath);
    const hash = sha256(rawBuf);

    if (seenHashes.has(hash)) {
      dedupReport.exactHashSkipped.push(entry.name);
      console.log(`  [${processedCount}/${sortedEntries.length}] SKIP hash eksak: ${entry.name}`);
      continue;
    }
    seenHashes.add(hash);

    if (ext === "HEIC" || ext === "JPG" || ext === "JPEG") {
      const takenAt = parseExifDateWib(rawBuf);
      const sourceForSharp = ext === "HEIC" ? await decodeHeicToPng(rawPath) : rawBuf;

      // Strip ALL EXIF/GPS & resize max 1400px WebP q80
      const webpBuf = await sharp(sourceForSharp)
        .rotate()
        .resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      const sig = await computeImageSigFromBuffer(webpBuf);

      // 1. Check against 19 public photos
      let matchedPub: (typeof publicPhotos)[number] | undefined;
      let bestPubScore: ReturnType<typeof compareImages> | undefined;
      for (const pub of publicPhotos) {
        const res = isStrictDuplicateImage(sig, pub.sig);
        if (res.match && (!bestPubScore || res.score.hamming < bestPubScore.hamming)) {
          matchedPub = pub;
          bestPubScore = res.score;
        }
      }
      if (matchedPub && bestPubScore) {
        if (!matchedPub.matchedTakenAt && takenAt) matchedPub.matchedTakenAt = takenAt;
        if (!matchedPub.matchedSeq) matchedPub.matchedSeq = seq;
        dedupReport.matchedPublicPhotos.push({
          drive: entry.name,
          pub: path.basename(matchedPub.filePath),
          ham: bestPubScore.hamming,
          cos: Number(bestPubScore.cos.toFixed(4)),
        });
        console.log(
          `  [${processedCount}/${sortedEntries.length}] COCOK PUBLIK: ${entry.name} == ${path.basename(matchedPub.filePath)} (ham=${bestPubScore.hamming}, cos=${bestPubScore.cos.toFixed(3)})`
        );
        continue;
      }

      // 2. Check against already kept Drive photos
      let dupOf: (typeof keptDrivePhotos)[number] | undefined;
      let dupScore: ReturnType<typeof compareImages> | undefined;
      for (const prev of keptDrivePhotos) {
        const res = isStrictDuplicateImage(sig, prev.sig);
        if (res.match) {
          dupOf = prev;
          dupScore = res.score;
          break;
        }
      }
      if (dupOf && dupScore) {
        dedupReport.internalPhotoDupes.push({
          dropped: entry.name,
          kept: dupOf.name,
          ham: dupScore.hamming,
          cos: Number(dupScore.cos.toFixed(4)),
        });
        console.log(
          `  [${processedCount}/${sortedEntries.length}] DUPLIKAT INTERNAL: ${entry.name} == ${dupOf.name} (ham=${dupScore.hamming}, cos=${dupScore.cos.toFixed(3)})`
        );
        continue;
      }

      keptDrivePhotos.push({ name: entry.name, seq, takenAt, webpBuf, sig });
      if (processedCount % 10 === 0 || processedCount === sortedEntries.length) {
        console.log(`  [${processedCount}/${sortedEntries.length}] Foto unik tersimpan: ${keptDrivePhotos.length}`);
      }
    } else if (ext === "MOV" || ext === "MP4") {
      const probe = await ffprobeJson(rawPath);
      const duration = Number(probe.format?.duration || 0);
      const dateStr =
        probe.format?.tags?.["com.apple.quicktime.creationdate"] ||
        probe.format?.tags?.creation_time;
      const takenAt = dateStr && Number.isFinite(Date.parse(dateStr)) ? Date.parse(dateStr) : undefined;
      const vSig = await computeVideoSig(rawPath, duration);

      // 1. Check against 6 public videos BEFORE transcoding
      let matchedPubVid: (typeof publicVideos)[number] | undefined;
      let bestVidScore: ReturnType<typeof isStrictDuplicateVideo> | undefined;
      for (const pub of publicVideos) {
        const res = isStrictDuplicateVideo(vSig, pub.sig);
        if (res.match && (!bestVidScore || res.avgHam < bestVidScore.avgHam)) {
          matchedPubVid = pub;
          bestVidScore = res;
        }
      }
      if (matchedPubVid && bestVidScore) {
        if (!matchedPubVid.matchedTakenAt && takenAt) matchedPubVid.matchedTakenAt = takenAt;
        if (!matchedPubVid.matchedSeq) matchedPubVid.matchedSeq = seq;
        dedupReport.matchedPublicVideos.push({
          drive: entry.name,
          pub: path.basename(matchedPubVid.filePath),
          ham: Number(bestVidScore.avgHam.toFixed(1)),
          cos: Number(bestVidScore.avgCos.toFixed(4)),
        });
        console.log(
          `  [${processedCount}/${sortedEntries.length}] COCOK VIDEO PUBLIK: ${entry.name} == ${path.basename(matchedPubVid.filePath)} (ham=${bestVidScore.avgHam.toFixed(1)}, cos=${bestVidScore.avgCos.toFixed(3)})`
        );
        continue;
      }

      // 2. Check against already kept Drive videos
      let dupVid: (typeof keptDriveVideos)[number] | undefined;
      let dupVidScore: ReturnType<typeof isStrictDuplicateVideo> | undefined;
      for (const prev of keptDriveVideos) {
        const res = isStrictDuplicateVideo(vSig, prev.sig);
        if (res.match) {
          dupVid = prev;
          dupVidScore = res;
          break;
        }
      }
      if (dupVid && dupVidScore) {
        dedupReport.internalVideoDupes.push({
          dropped: entry.name,
          kept: dupVid.name,
          ham: Number(dupVidScore.avgHam.toFixed(1)),
          cos: Number(dupVidScore.avgCos.toFixed(4)),
        });
        console.log(
          `  [${processedCount}/${sortedEntries.length}] DUPLIKAT VIDEO INTERNAL: ${entry.name} == ${dupVid.name}`
        );
        continue;
      }

      // 3. Transcode unique .MOV -> 720p WebM VP9 + Opus (EXIF/GPS stripped)
      const outWebmPath = path.join(STAGE_DIR, `${path.basename(entry.name, path.extname(entry.name))}.webm`);
      console.log(`  [${processedCount}/${sortedEntries.length}] Konversi WebM: ${entry.name} (${duration.toFixed(1)}s)...`);
      const encoded = await transcodeMovToWebm(rawPath, outWebmPath, duration);
      const webmBuf = await fs.readFile(outWebmPath);

      // Extract clean WebP poster (no EXIF)
      const posterPng = await extractVideoFramePng(rawPath, Math.min(0.8, Math.max(0.1, duration * 0.2)));
      const posterBuf = await sharp(posterPng)
        .rotate()
        .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();

      console.log(
        `      Selesai: ${(encoded.sizeBytes / 1048576).toFixed(2)} MB (${encoded.width}x${encoded.height}), poster ${(posterBuf.length / 1024).toFixed(0)} KB`
      );
      keptDriveVideos.push({
        name: entry.name,
        seq,
        takenAt,
        duration,
        webmBuf,
        posterBuf,
        width: encoded.width,
        height: encoded.height,
        sig: vSig,
      });
    }
  }

  console.log("[5/5] Enkripsi per-file AES-256-GCM ke public/album_pribadi/*.enc...");
  // Clean old .enc files inside allowlisted OUT_ENC_DIR
  const oldFiles = await fs.readdir(OUT_ENC_DIR);
  for (const f of oldFiles) {
    if (f.endsWith(".enc")) await fs.unlink(path.join(OUT_ENC_DIR, f));
  }

  const mediaKey = buatKunciMedia();
  const cryptoKey = await imporKunciMedia(mediaKey);

  // Assemble unified chronological timeline (public 25 + new encrypted Drive items)
  type DraftItem = Omit<VaultItem, "plate" | "downloadName"> & {
    sortTime: number;
    sortSeq: number;
    ext: "webp" | "webm";
  };

  const drafts: DraftItem[] = [];

  // Fallback chronological anchors for any public photo/video not matched in Drive
  const FALLBACK_BASE_MS = Date.parse("2026-05-23T06:00:00+07:00");
  let fallbackIdx = 0;

  for (const pub of publicPhotos) {
    fallbackIdx++;
    const takenAt = pub.matchedTakenAt;
    drafts.push({
      id: `pub-${pub.item.id}`,
      jenis: "foto",
      encrypted: false,
      src: pub.responsiveSrc,
      mime: "image/webp",
      title: pub.item.judul,
      caption: pub.item.caption,
      alt: pub.item.alt || pub.item.judul,
      fokus: pub.item.fokus || "50% 50%",
      width: pub.sig.width,
      height: pub.sig.height,
      takenAt,
      timeLabel: takenAt ? formatWibTime(takenAt) : undefined,
      sortTime: takenAt ?? FALLBACK_BASE_MS + fallbackIdx * 1000,
      sortSeq: pub.matchedSeq ?? 50000 + fallbackIdx,
      ext: "webp",
    });
  }

  for (const pub of publicVideos) {
    fallbackIdx++;
    const takenAt = pub.matchedTakenAt;
    drafts.push({
      id: `pub-${pub.item.id}`,
      jenis: "video",
      encrypted: false,
      src: pub.item.berkas,
      poster: pub.posterSrc,
      posterEncrypted: false,
      mime: "video/webm",
      title: pub.item.judul,
      caption: pub.item.caption,
      alt: pub.item.alt || pub.item.judul,
      width: pub.width,
      height: pub.height,
      durationSec: Math.round(pub.sig.duration),
      durationLabel: formatDuration(pub.sig.duration),
      takenAt,
      timeLabel: takenAt ? formatWibTime(takenAt) : undefined,
      sortTime: takenAt ?? FALLBACK_BASE_MS + fallbackIdx * 1000,
      sortSeq: pub.matchedSeq ?? 50000 + fallbackIdx,
      ext: "webm",
    });
  }

  let encCounter = 0;
  let totalEncBytes = 0;

  for (const ph of keptDrivePhotos) {
    encCounter++;
    const encId = `m-${String(encCounter).padStart(3, "0")}`;
    const encBytes = await enkripsiBiner(ph.webpBuf, cryptoKey);
    await fs.writeFile(path.join(OUT_ENC_DIR, `${encId}.enc`), encBytes);
    totalEncBytes += encBytes.byteLength;

    drafts.push({
      id: encId,
      jenis: "foto",
      encrypted: true,
      src: `/album_pribadi/${encId}.enc`,
      mime: "image/webp",
      alt: ph.takenAt
        ? `Foto perjalanan Gunung Andong pukul ${formatWibTime(ph.takenAt)}`
        : "Foto perjalanan pribadi Gunung Andong",
      fokus: "50% 50%",
      width: ph.sig.width,
      height: ph.sig.height,
      takenAt: ph.takenAt,
      timeLabel: ph.takenAt ? formatWibTime(ph.takenAt) : undefined,
      sortTime: ph.takenAt ?? FALLBACK_BASE_MS + ph.seq * 1000,
      sortSeq: ph.seq,
      ext: "webp",
    });
  }

  for (const vd of keptDriveVideos) {
    encCounter++;
    const encId = `m-${String(encCounter).padStart(3, "0")}`;
    const encVid = await enkripsiBiner(vd.webmBuf, cryptoKey);
    const encPoster = await enkripsiBiner(vd.posterBuf, cryptoKey);
    await fs.writeFile(path.join(OUT_ENC_DIR, `${encId}.enc`), encVid);
    await fs.writeFile(path.join(OUT_ENC_DIR, `${encId}-p.enc`), encPoster);
    totalEncBytes += encVid.byteLength + encPoster.byteLength;

    drafts.push({
      id: encId,
      jenis: "video",
      encrypted: true,
      src: `/album_pribadi/${encId}.enc`,
      poster: `/album_pribadi/${encId}-p.enc`,
      posterEncrypted: true,
      mime: "video/webm",
      alt: vd.takenAt
        ? `Video perjalanan Gunung Andong pukul ${formatWibTime(vd.takenAt)} (${formatDuration(vd.duration)})`
        : `Video perjalanan pribadi Gunung Andong (${formatDuration(vd.duration)})`,
      width: vd.width,
      height: vd.height,
      durationSec: Math.round(vd.duration),
      durationLabel: formatDuration(vd.duration),
      takenAt: vd.takenAt,
      timeLabel: vd.takenAt ? formatWibTime(vd.takenAt) : undefined,
      sortTime: vd.takenAt ?? FALLBACK_BASE_MS + vd.seq * 1000,
      sortSeq: vd.seq,
      ext: "webm",
    });
  }

  // Chronological sort (capture timestamp -> IMG sequence)
  drafts.sort((a, b) => a.sortTime - b.sortTime || a.sortSeq - b.sortSeq);

  const items: VaultItem[] = drafts.map((d, idx) => {
    const plate = idx + 1;
    const { sortTime: _st, sortSeq: _sq, ext, ...rest } = d;
    return {
      ...rest,
      plate,
      downloadName: `andong-${String(plate).padStart(3, "0")}.${ext}`,
    };
  });

  const manifest = {
    generatedAt: new Date().toISOString(),
    mediaKey,
    stats: {
      driveTotal: entries.length,
      publicReusedPhotos: publicPhotos.length,
      publicReusedVideos: publicVideos.length,
      matchedDriveToPublicPhotos: dedupReport.matchedPublicPhotos.length,
      matchedDriveToPublicVideos: dedupReport.matchedPublicVideos.length,
      exactHashSkipped: dedupReport.exactHashSkipped.length,
      internalPhotoDupes: dedupReport.internalPhotoDupes.length,
      internalVideoDupes: dedupReport.internalVideoDupes.length,
      newEncryptedPhotos: keptDrivePhotos.length,
      newEncryptedVideos: keptDriveVideos.length,
      totalVaultItems: items.length,
      totalVaultPhotos: items.filter((i) => i.jenis === "foto").length,
      totalVaultVideos: items.filter((i) => i.jenis === "video").length,
      totalEncMB: Number((totalEncBytes / 1048576).toFixed(2)),
    },
    dedupReport,
    items,
  };

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), "utf8");

  console.log("\n=== RINGKASAN BRANKAS /rahasia ===");
  console.log(JSON.stringify(manifest.stats, null, 2));
  console.log("Matched public photos:", JSON.stringify(dedupReport.matchedPublicPhotos));
  console.log("Matched public videos:", JSON.stringify(dedupReport.matchedPublicVideos));
  console.log("Internal photo dupes:", JSON.stringify(dedupReport.internalPhotoDupes));
  console.log("Internal video dupes:", JSON.stringify(dedupReport.internalVideoDupes));
  console.log(`Manifest ditulis ke: ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
