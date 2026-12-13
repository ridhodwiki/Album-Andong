import { describe, it, expect } from "vitest";
import {
  DESKTOP_CHART,
  DESKTOP_PATHS,
  ELEVATION_STATIONS,
  MOBILE_PATHS,
  MOBILE_SPARK,
  sampleElevationProfile,
} from "../src/lib/elevasi";

describe("elevasi Via Pendem profile", () => {
  it("starts at Basecamp Pendem 1300 mdpl and ends at Puncak Andong 1726 mdpl", () => {
    const start = sampleElevationProfile(0);
    expect(start.mdpl).toBe(1300);
    expect(start.distanceKm).toBe(0);
    expect(start.activeStation).toBe("Basecamp Pendem");
    expect(start.passedStationCount).toBe(1);

    const end = sampleElevationProfile(1);
    expect(end.mdpl).toBe(1726);
    expect(end.distanceKm).toBe(2.5);
    expect(end.activeStation).toBe("Puncak Andong");
    expect(end.passedStationCount).toBe(ELEVATION_STATIONS.length);
  });

  it("clamps out-of-range and non-finite progress safely", () => {
    expect(sampleElevationProfile(-0.5).mdpl).toBe(1300);
    expect(sampleElevationProfile(2.4).mdpl).toBe(1726);
    expect(sampleElevationProfile(Number.NaN).mdpl).toBe(1300);
  });

  it("reaches every named station with exact trail elevation and monotonic distance", () => {
    let prevKm = -1;
    for (const st of ELEVATION_STATIONS) {
      const s = sampleElevationProfile(st.t);
      expect(s.mdpl).toBe(st.mdpl);
      expect(s.activeStation).toBe(st.station);
      expect(s.distanceKm).toBeGreaterThanOrEqual(prevKm);
      expect(s.x).toBeGreaterThanOrEqual(DESKTOP_CHART.padX);
      expect(s.x).toBeLessThanOrEqual(DESKTOP_CHART.width - DESKTOP_CHART.padX);
      expect(s.y).toBeGreaterThanOrEqual(DESKTOP_CHART.padTop);
      expect(s.y).toBeLessThanOrEqual(DESKTOP_CHART.height - DESKTOP_CHART.padBottom);
      expect(s.mx).toBeGreaterThanOrEqual(MOBILE_SPARK.padX);
      expect(s.mx).toBeLessThanOrEqual(MOBILE_SPARK.width - MOBILE_SPARK.padX);
      prevKm = s.distanceKm;
    }
  });

  it("generates closed SVG area paths and open stroke paths", () => {
    expect(DESKTOP_PATHS.linePath.startsWith("M")).toBe(true);
    expect(DESKTOP_PATHS.areaPath.endsWith("Z")).toBe(true);
    expect(MOBILE_PATHS.linePath.startsWith("M")).toBe(true);
    expect(MOBILE_PATHS.areaPath.endsWith("Z")).toBe(true);
  });
});
