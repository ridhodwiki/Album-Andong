export interface ElevationPoint {
  /** Normalized scroll progress along the story [0..1] */
  t: number;
  /** Altitude in meters above sea level (mdpl) */
  mdpl: number;
  /** Cumulative trail distance in kilometers (Via Pendem) */
  km: number;
  /** Named trail checkpoint (if this point is a key station) */
  station?: string;
  /** Compact axis label */
  short?: string;
}

export interface ElevationSample {
  progress: number;
  mdpl: number;
  distanceKm: number;
  gradePct: number;
  /** Desktop SVG coordinate (212x62) */
  x: number;
  y: number;
  /** Mobile sparkline SVG coordinate (46x20) */
  mx: number;
  my: number;
  activeStation: string;
  passedStationCount: number;
}

export const ELEVATION_MIN = 1280;
export const ELEVATION_MAX = 1745;
export const ELEVATION_GAIN_M = 426;
export const ELEVATION_TOTAL_KM = 2.5;

export const DESKTOP_CHART = { width: 212, height: 62, padX: 5, padTop: 8, padBottom: 5 } as const;
export const MOBILE_SPARK = { width: 46, height: 20, padX: 2, padTop: 3, padBottom: 2 } as const;

/**
 * Realistic Gunung Andong Via Pendem elevation profile mapped across `/` scroll [0..1].
 * Station heights match the real trail markers (Pendem 1.300m -> Alap-Alap 1.726m -> Sunrise Camp 1.704m -> Puncak 1.726m).
 */
export const ELEVATION_POINTS: readonly ElevationPoint[] = [
  { t: 0.0, mdpl: 1300, km: 0.0, station: "Basecamp Pendem", short: "Pendem" },
  { t: 0.06, mdpl: 1345, km: 0.22 },
  { t: 0.14, mdpl: 1420, km: 0.5, station: "Pos 1 Kemuning", short: "Pos 1" },
  { t: 0.21, mdpl: 1468, km: 0.72 },
  { t: 0.3, mdpl: 1540, km: 1.0, station: "Pos 2 Dewandaru", short: "Pos 2" },
  { t: 0.37, mdpl: 1582, km: 1.25 },
  { t: 0.43, mdpl: 1645, km: 1.46 },
  { t: 0.49, mdpl: 1680, km: 1.6, station: "Watu Belah", short: "Watu Belah" },
  { t: 0.56, mdpl: 1702, km: 1.82 },
  { t: 0.65, mdpl: 1726, km: 2.1, station: "Puncak Alap-Alap", short: "1.726m" },
  { t: 0.74, mdpl: 1712, km: 2.22 },
  { t: 0.83, mdpl: 1704, km: 2.32, station: "Sunrise Camp", short: "1.704m" },
  { t: 0.92, mdpl: 1718, km: 2.42 },
  { t: 1.0, mdpl: 1726, km: 2.5, station: "Puncak Andong", short: "Puncak" },
];

export const ELEVATION_STATIONS = ELEVATION_POINTS.filter(
  (p): p is ElevationPoint & { station: string; short: string } => Boolean(p.station)
);

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function projectPoint(
  t: number,
  mdpl: number,
  box: { width: number; height: number; padX: number; padTop: number; padBottom: number }
): { x: number; y: number } {
  const usableW = box.width - box.padX * 2;
  const usableH = box.height - box.padTop - box.padBottom;
  const normY = (mdpl - ELEVATION_MIN) / (ELEVATION_MAX - ELEVATION_MIN);
  const x = box.padX + clamp01(t) * usableW;
  const y = box.padTop + (1 - Math.min(1, Math.max(0, normY))) * usableH;
  return {
    x: Math.round(x * 100) / 100,
    y: Math.round(y * 100) / 100,
  };
}

export function buildProfilePaths(
  box: { width: number; height: number; padX: number; padTop: number; padBottom: number }
): { linePath: string; areaPath: string } {
  const coords = ELEVATION_POINTS.map((p) => projectPoint(p.t, p.mdpl, box));
  const linePath = coords
    .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x} ${pt.y}`)
    .join(" ");
  const baselineY = box.height - box.padBottom;
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPath = `${linePath} L${last.x} ${baselineY} L${first.x} ${baselineY} Z`;
  return { linePath, areaPath };
}

export const DESKTOP_PATHS = buildProfilePaths(DESKTOP_CHART);
export const MOBILE_PATHS = buildProfilePaths(MOBILE_SPARK);

export const DESKTOP_STATION_COORDS = ELEVATION_STATIONS.map((st, idx) => ({
  ...st,
  index: idx,
  ...projectPoint(st.t, st.mdpl, DESKTOP_CHART),
}));

export function sampleElevationProfile(rawProgress: number): ElevationSample {
  const progress = clamp01(rawProgress);

  let segIdx = 0;
  for (let i = 0; i < ELEVATION_POINTS.length - 1; i++) {
    if (progress >= ELEVATION_POINTS[i].t) segIdx = i;
  }

  const a = ELEVATION_POINTS[segIdx];
  const b = ELEVATION_POINTS[Math.min(segIdx + 1, ELEVATION_POINTS.length - 1)];
  const span = b.t - a.t;
  const localT = span > 0 ? clamp01((progress - a.t) / span) : 0;

  const mdplFloat = a.mdpl + (b.mdpl - a.mdpl) * localT;
  const mdpl = Math.round(mdplFloat);
  const distanceKm = Math.round((a.km + (b.km - a.km) * localT) * 10) / 10;

  const deltaM = b.mdpl - a.mdpl;
  const deltaDistM = Math.max(1, (b.km - a.km) * 1000);
  const gradePct = Math.round((deltaM / deltaDistM) * 100);

  const { x, y } = projectPoint(progress, mdplFloat, DESKTOP_CHART);
  const { x: mx, y: my } = projectPoint(progress, mdplFloat, MOBILE_SPARK);

  let activeStation = ELEVATION_STATIONS[0].station;
  let passedStationCount = 1;
  for (let i = 0; i < ELEVATION_STATIONS.length; i++) {
    if (progress + 0.001 >= ELEVATION_STATIONS[i].t) {
      activeStation = ELEVATION_STATIONS[i].station;
      passedStationCount = i + 1;
    }
  }

  return {
    progress,
    mdpl,
    distanceKm,
    gradePct,
    x,
    y,
    mx,
    my,
    activeStation,
    passedStationCount,
  };
}
