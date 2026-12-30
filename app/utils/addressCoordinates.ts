/** Reads the "lng,lat" value the address form fills in when the buyer used GPS. */
export const parseFormCoordinates = (value: unknown): [number, number] | undefined => {
  if (typeof value !== "string" || !value.trim()) return undefined;
  const [lng, lat] = value.split(",").map(Number);
  return Number.isFinite(lng) && Number.isFinite(lat) ? [lng, lat] : undefined;
};
