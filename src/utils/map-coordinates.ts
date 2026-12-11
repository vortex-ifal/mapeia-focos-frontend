/** A location is mapped only when both coordinates are finite and geographically valid. */
export function hasValidCoordinates<T extends { latitude: number | null; longitude: number | null }>(
  item: T,
): item is T & { latitude: number; longitude: number } {
  const { latitude, longitude } = item;
  return (
    typeof latitude === "number" && Number.isFinite(latitude) &&
    latitude >= -90 && latitude <= 90 &&
    typeof longitude === "number" && Number.isFinite(longitude) &&
    longitude >= -180 && longitude <= 180 &&
    !(latitude === 0 && longitude === 0)
  );
}
