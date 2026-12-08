import { describe, expect, it } from "vitest";
import { MUSIC_STATE_TTL_MS, parseMusicState, serializeMusicState } from "../src/lib/musik-state";

describe("musik-state", () => {
  it("serializes and restores valid recent playback state", () => {
    const now = 1_700_000_000_000;
    const raw = serializeMusicState(true, 42.345, now);
    expect(parseMusicState(raw, now + 15_000)).toEqual({
      playing: true,
      time: 42.35,
      ts: now,
    });
  });

  it("drops stale, negative, or corrupt playback snapshots", () => {
    const now = 1_700_000_000_000;
    const stale = serializeMusicState(true, 18, now - MUSIC_STATE_TTL_MS - 1);
    expect(parseMusicState(stale, now)).toBeNull();
    expect(parseMusicState("{bad-json", now)).toBeNull();
    expect(parseMusicState(JSON.stringify({ playing: true, time: -5, ts: now }), now)).toBeNull();
  });
});
