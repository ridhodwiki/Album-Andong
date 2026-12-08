import { describe, it, expect } from "vitest";
import {
  enkripsi,
  dekripsi,
  buatKunciMedia,
  imporKunciMedia,
  enkripsiBiner,
  dekripsiBiner,
} from "../src/lib/kripto";

describe("kripto", () => {
  it("bisa mengenkripsi dan mendekripsi string dengan sandi yang benar", async () => {
    const pesanRahasia = JSON.stringify({ pesan: "Terima kasih sudah menemani mendaki.", tanggal: "2024-09-14" });
    const sandi = "andong-berdua-2024";

    const terenkripsi = await enkripsi(pesanRahasia, sandi);
    expect(typeof terenkripsi).toBe("string");
    expect(terenkripsi.length).toBeGreaterThan(32);

    const kembali = await dekripsi(terenkripsi, sandi);
    expect(kembali).toBe(pesanRahasia);
    expect(JSON.parse(kembali).pesan).toBe("Terima kasih sudah menemani mendaki.");
  });

  it("gagal mendekripsi jika kata sandi salah", async () => {
    const pesan = "Rahasia kita berdua";
    const terenkripsi = await enkripsi(pesan, "sandi-benar");

    await expect(dekripsi(terenkripsi, "sandi-salah")).rejects.toThrow(/sandi salah/i);
  });

  it("gagal mendekripsi jika format paket rusak", async () => {
    await expect(dekripsi("pendek", "sandi")).rejects.toThrow(/tidak valid/i);
  });

  it("bisa mengenkripsi dan mendekripsi media biner dengan kunci acak 256-bit", async () => {
    const kunciB64 = buatKunciMedia();
    const kunci = await imporKunciMedia(kunciB64);
    const payload = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 255, 0, 128]);

    const enc1 = await enkripsiBiner(payload, kunci);
    const enc2 = await enkripsiBiner(payload, kunci);
    expect(enc1.byteLength).toBe(12 + payload.byteLength + 16);
    // Unique random IV per encryption
    expect(Buffer.from(enc1.subarray(0, 12)).equals(Buffer.from(enc2.subarray(0, 12)))).toBe(false);

    const dec = await dekripsiBiner(enc1, kunci);
    expect(Buffer.from(dec).equals(Buffer.from(payload))).toBe(true);
  });

  it("menolak media biner yang diubah atau kunci salah", async () => {
    const k1 = await imporKunciMedia(buatKunciMedia());
    const k2 = await imporKunciMedia(buatKunciMedia());
    const enc = await enkripsiBiner(new Uint8Array([10, 20, 30, 40]), k1);

    await expect(dekripsiBiner(enc, k2)).rejects.toThrow(/gagal mendekripsi/i);

    const rusak = new Uint8Array(enc);
    rusak[rusak.length - 1] ^= 0xff;
    await expect(dekripsiBiner(rusak, k1)).rejects.toThrow(/gagal mendekripsi/i);
    await expect(dekripsiBiner(new Uint8Array(10), k1)).rejects.toThrow(/tidak valid/i);
  });
});
