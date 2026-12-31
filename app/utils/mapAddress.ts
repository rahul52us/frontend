export type MapPoint = { lat: number; lng: number };

export type MapPlace = {
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

const EMPTY_PLACE: MapPlace = { line1: "", city: "", state: "", postalCode: "", country: "" };
const NOMINATIM = "https://nominatim.openstreetmap.org";
const LOOKUP_TIMEOUT_MS = 8000;

const joinUnique = (parts: any[]) =>
  Array.from(new Set(parts.map((part) => String(part || "").trim()).filter(Boolean))).join(", ");

/** The whole address in one line. */
export const formatPlace = (place: MapPlace) =>
  joinUnique([
    ...place.line1.split(","),
    place.city,
    [place.state, place.postalCode].filter(Boolean).join(" "),
    place.country,
  ]);

/** The location saved with an address, if it has one. */
export const getAddressPoint = (address: any): MapPoint | null => {
  const pair = address?.location?.coordinates || address?.coordinates;
  if (!Array.isArray(pair) || pair.length !== 2) return null;
  const [lng, lat] = pair.map(Number);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || (lng === 0 && lat === 0)) return null;
  return { lat, lng };
};

/** Why a picked place cannot be used for delivery, or "" when it is fine. */
export const getPlaceProblem = (place: MapPlace): string => {
  if (place.country && place.country.trim().toLowerCase() !== "india") return "Only places in India are supported. Please pick a place in India.";
  if (!place.line1 || !place.city || !place.state || !/^[1-9]\d{5}$/.test(place.postalCode)) {
    return "The map could not find the full address with PIN code here. Please move the pin a little, to a nearby road or building.";
  }
  return "";
};

const placeFromGoogle = (results: any[] = []): MapPlace => {
  const find = (type: string, list = results) => {
    for (const result of list) {
      const match = (result?.address_components || []).find((c: any) => c.types?.includes(type));
      if (match) return match;
    }
    return null;
  };
  // A bare plus code (like "HR7X+2F") is not a readable street address
  const main = results.filter((r) => !r?.types?.includes("plus_code")).slice(0, 1);
  const own = (type: string) => find(type, main)?.long_name || "";
  const city =
    (find("locality") || find("administrative_area_level_3") || find("administrative_area_level_2"))
      ?.long_name || "";
  const country = find("country");
  const street = joinUnique([
    own("point_of_interest") || own("premise"),
    [own("street_number"), own("route")].filter(Boolean).join(" "),
    own("neighborhood"),
    own("sublocality_level_2"),
    own("sublocality_level_1"),
  ]);
  return {
    line1: (street || find("sublocality")?.long_name || city).slice(0, 300),
    city,
    state: find("administrative_area_level_1")?.long_name || "",
    postalCode: String(find("postal_code")?.long_name || "").replace(/\s/g, ""),
    country: country?.short_name === "IN" ? "India" : country?.long_name || "",
  };
};

const placeFromNominatim = (data: any): MapPlace => {
  const a = data?.address || {};
  const city = a.city || a.town || a.village || a.municipality || a.county || a.state_district || "";
  const street = joinUnique([
    [a.house_number, a.road].filter(Boolean).join(" "),
    a.neighbourhood,
    a.suburb,
  ]);
  return {
    line1: (street || a.city_district || city).slice(0, 300),
    city,
    state: a.state || "",
    postalCode: String(a.postcode || "").replace(/\s/g, ""),
    country: a.country_code === "in" ? "India" : a.country || "",
  };
};

const fillMissing = (base: MapPlace, extra: MapPlace): MapPlace => ({
  line1: base.line1 || extra.line1,
  city: base.city || extra.city,
  state: base.state || extra.state,
  postalCode: base.postalCode || extra.postalCode,
  country: base.country || extra.country,
});

const googleGeocode = (request: any): Promise<any[]> =>
  new Promise((resolve) => {
    const Geocoder = (window as any).google?.maps?.Geocoder;
    if (!Geocoder) return resolve([]);
    const timer = setTimeout(() => resolve([]), LOOKUP_TIMEOUT_MS);
    const done = (results: any[]) => {
      clearTimeout(timer);
      resolve(results);
    };
    try {
      const pending = new Geocoder().geocode({ language: "en", ...request }, (results: any, status: any) =>
        done(status === "OK" && Array.isArray(results) ? results : [])
      );
      pending?.catch?.(() => done([]));
    } catch {
      done([]);
    }
  });

const nominatim = async (path: string, params: Record<string, string>): Promise<any> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const query = new URLSearchParams({
      format: "json",
      addressdetails: "1",
      "accept-language": "en",
      ...params,
    });
    const res = await fetch(`${NOMINATIM}/${path}?${query}`, { signal: controller.signal });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

/** Full address of a map point. Google first; OpenStreetMap fills in whatever is still missing. */
export const lookupPoint = async (
  { lat, lng }: MapPoint,
  known: MapPlace = EMPTY_PLACE
): Promise<MapPlace> => {
  let place = fillMissing(known, placeFromGoogle(await googleGeocode({ location: { lat, lng } })));
  if (getPlaceProblem(place) && (!place.country || place.country === "India")) {
    const data = await nominatim("reverse", { lat: String(lat), lon: String(lng), zoom: "18" });
    place = fillMissing(place, placeFromNominatim(data));
  }
  return place;
};

export type PlaceSuggestion = {
  id: string;
  title: string;
  subtitle: string;
  placeId?: string;
  point?: MapPoint;
};

/** Live suggestions while typing. Works only with Google; resolves to null when it cannot answer. */
export const suggestPlaces = (query: string): Promise<PlaceSuggestion[] | null> =>
  new Promise((resolve) => {
    const places = (window as any).google?.maps?.places;
    if (!places?.AutocompleteService) return resolve(null);
    const timer = setTimeout(() => resolve(null), LOOKUP_TIMEOUT_MS);
    try {
      const pending = new places.AutocompleteService().getPlacePredictions(
        { input: query, componentRestrictions: { country: "in" } },
        (predictions: any, status: any) => {
          clearTimeout(timer);
          if (status === "ZERO_RESULTS") return resolve([]);
          if (status !== "OK" || !Array.isArray(predictions)) return resolve(null);
          resolve(
            predictions.map((p: any) => ({
              id: p.place_id,
              placeId: p.place_id,
              title: p.structured_formatting?.main_text || p.description,
              subtitle: p.structured_formatting?.secondary_text || "",
            }))
          );
        }
      );
      pending?.catch?.(() => resolve(null));
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });

/** One search on request, for when Google suggestions are not available. */
export const searchPlaces = async (query: string): Promise<PlaceSuggestion[]> => {
  const rows = await nominatim("search", { q: query, countrycodes: "in", limit: "5" });
  return (Array.isArray(rows) ? rows : []).map((row: any) => {
    const [title, ...rest] = String(row.display_name || "").split(", ");
    return {
      id: String(row.place_id),
      title,
      subtitle: rest.join(", "),
      point: { lat: Number(row.lat), lng: Number(row.lon) },
    };
  });
};

/** Map point (and the address Google already knows) for a chosen suggestion. */
export const openSuggestion = async (
  suggestion: PlaceSuggestion
): Promise<{ point: MapPoint; known?: MapPlace } | null> => {
  if (suggestion.point) return { point: suggestion.point };
  const results = await googleGeocode({ placeId: suggestion.placeId });
  const spot = results[0]?.geometry?.location;
  if (!spot) return null;
  return { point: { lat: spot.lat(), lng: spot.lng() }, known: placeFromGoogle(results.slice(0, 1)) };
};
