export type SavedMusicState = {
  playing: boolean;
  time: number;
  ts: number;
};

export const MUSIC_STATE_KEY = "andong-musik-state";
export const MUSIC_STATE_TTL_MS = 5 * 60 * 1000;

export function serializeMusicState(playing: boolean, time: number, now = Date.now()): string {
  const safeTime = Number.isFinite(time) && time >= 0 ? Math.round(time * 100) / 100 : 0;
  return JSON.stringify({ playing: Boolean(playing), time: safeTime, ts: now });
}

export function parseMusicState(raw: string | null, now = Date.now()): SavedMusicState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SavedMusicState>;
    if (
      typeof parsed.playing !== "boolean" ||
      typeof parsed.time !== "number" ||
      typeof parsed.ts !== "number" ||
      !Number.isFinite(parsed.time) ||
      parsed.time < 0 ||
      !Number.isFinite(parsed.ts)
    ) {
      return null;
    }
    if (now - parsed.ts > MUSIC_STATE_TTL_MS || now - parsed.ts < -60_000) {
      return null;
    }
    return { playing: parsed.playing, time: parsed.time, ts: parsed.ts };
  } catch {
    return null;
  }
}
