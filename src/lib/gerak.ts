export function isReducedMotionOS(): boolean {
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isLightMode(search = typeof location !== "undefined" ? location.search : ""): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const choice = new URLSearchParams(search).get("ringan");
  return choice === "1"
    || isReducedMotionOS()
    || (choice !== "0" && (!!connection?.saveData
    || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType || "")));
}
