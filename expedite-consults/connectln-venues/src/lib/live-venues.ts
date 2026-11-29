import type { LiveOsmVenue, ZipLookupResult } from "./types";
import { haversineMiles, lookupZipCode, normalizeZipInput } from "./zip-geo";

const USER_AGENT = "ConnectLnVenues/1.0 (https://connectln.app)";
const REQUEST_TIMEOUT_MS = 5500;
const ZIP_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const OSM_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const zipCache = new Map<string, CacheEntry<ZipLookupResult>>();
const osmCache = new Map<string, CacheEntry<LiveOsmVenue[]>>();

const US_STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "District of Columbia",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

const US_STATE_ABBR_BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(US_STATE_NAMES).map(([abbr, name]) => [name.toLowerCase(), abbr])
);

function parseLocalLabel(label: string): { city: string; state: string; stateAbbr: string } {
  const parts = label.split(",").map((s) => s.trim());
  if (parts.length >= 2) {
    const city = parts[0];
    const code = parts[1].toUpperCase();
    const fullState = US_STATE_NAMES[code] || parts[1];
    return { city, state: fullState, stateAbbr: code.length === 2 ? code : "" };
  }
  return { city: label, state: label, stateAbbr: "" };
}

function buildLocalFallback(zipInput: string): ZipLookupResult | null {
  const local = lookupZipCode(zipInput);
  if (!local) return null;
  const parsed = parseLocalLabel(local.label);
  return {
    zip: local.zip,
    city: parsed.city,
    state: parsed.state,
    stateAbbr: parsed.stateAbbr,
    label: local.label,
    lat: local.lat,
    lng: local.lng,
    source: "LOCAL_FALLBACK",
  };
}

interface ZippopotamPlace {
  "place name"?: string;
  longitude?: string;
  state?: string;
  "state abbreviation"?: string;
  latitude?: string;
}

interface ZippopotamResponse {
  "post code"?: string;
  places?: ZippopotamPlace[];
}

export async function lookupZipLive(zip: string): Promise<ZipLookupResult | null> {
  const cleanZip = normalizeZipInput(zip);
  if (cleanZip.length < 3) return null;
  if (cleanZip.length < 5) {
    return buildLocalFallback(cleanZip);
  }

  const now = Date.now();
  const cached = zipCache.get(cleanZip);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  try {
    const res = await fetch(`https://api.zippopotam.us/us/${cleanZip}`, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (res.ok) {
      const data = (await res.json()) as ZippopotamResponse;
      const place = data.places?.[0];
      const city = place?.["place name"]?.trim();
      const state = place?.state?.trim() || "";
      const stateAbbr = place?.["state abbreviation"]?.trim() || "";
      const lat = Number(place?.latitude);
      const lng = Number(place?.longitude);

      if (city && Number.isFinite(lat) && Number.isFinite(lng)) {
        const result: ZipLookupResult = {
          zip: cleanZip,
          city,
          state: state || US_STATE_NAMES[stateAbbr] || stateAbbr,
          stateAbbr,
          label: stateAbbr ? `${city}, ${stateAbbr}` : city,
          lat,
          lng,
          source: "ZIPPOPOTAM_LIVE",
        };
        zipCache.set(cleanZip, {
          value: result,
          expiresAt: now + ZIP_CACHE_TTL_MS,
        });
        return result;
      }
    }
  } catch {
    // Offline, timeout, or upstream failure: fall back cleanly to local ZIP table
  }

  return buildLocalFallback(cleanZip);
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  suburb?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country_code?: string;
}

interface NominatimItem {
  place_id?: number;
  osm_type?: string;
  osm_id?: number;
  lat?: string;
  lon?: string;
  name?: string;
  display_name?: string;
  class?: string;
  type?: string;
  address?: NominatimAddress;
}

function formatOsmCategory(item: NominatimItem): string {
  const rawType = (item.type || item.class || "").toLowerCase();
  const nameLower = (item.name || item.display_name || "").toLowerCase();

  if (nameLower.includes("ballroom") || rawType.includes("ballroom")) {
    return "Grand Ballroom & Venue";
  }
  if (rawType === "conference_centre" || rawType === "events_venue" || rawType === "community_centre") {
    return "Event Hall & Conference Venue";
  }
  if (rawType === "resort" || nameLower.includes("resort")) {
    return "Luxury Resort & Ballroom";
  }
  if (rawType === "hotel" || item.class === "tourism") {
    return "Hotel & Ballroom";
  }
  if (rawType) {
    return rawType
      .split("_")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
  return "Event Hotel & Venue";
}

function buildOsmUrl(item: NominatimItem, lat: number, lng: number): string {
  if (item.osm_type && item.osm_id) {
    return `https://www.openstreetmap.org/${encodeURIComponent(item.osm_type)}/${encodeURIComponent(String(item.osm_id))}`;
  }
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}

export interface SearchOsmVenuesParams {
  zip: string;
  city: string;
  stateAbbr: string;
  state?: string;
  lat: number;
  lng: number;
}

export async function searchOsmVenuesNearZip(
  params: SearchOsmVenuesParams
): Promise<LiveOsmVenue[]> {
  const cleanZip = normalizeZipInput(params.zip);
  const city = params.city.trim();
  const stateAbbr = params.stateAbbr.trim();
  const stateFallback = params.state?.trim() || "";
  const stateQuery = stateAbbr || stateFallback;

  if (!city && !stateQuery) return [];

  const cacheKey = `${cleanZip}|${city.toLowerCase()}|${stateQuery.toLowerCase()}`;
  const now = Date.now();
  const cached = osmCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const candidateQueries = [
    cleanZip.length === 5 ? `ballroom ${cleanZip} USA` : "",
    `ballroom ${city} ${stateQuery}`.replace(/\s+/g, " ").trim(),
    `hotel ${city} ${stateQuery} USA`.replace(/\s+/g, " ").trim(),
  ].filter(Boolean);

  try {
    const items: NominatimItem[] = [];
    for (const query of candidateQueries) {
      if (items.length >= 8) break;
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=8`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/json",
        },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const batch = (await res.json()) as NominatimItem[];
      if (Array.isArray(batch)) {
        items.push(...batch);
      }
      if (items.length >= 4) break;
    }

    const seenIds = new Set<string>();
    const results: LiveOsmVenue[] = [];

    for (const item of items) {
      const addr = item.address;
      if (addr?.country_code && addr.country_code.toLowerCase() !== "us") {
        continue;
      }

      const itemLat = Number(item.lat);
      const itemLng = Number(item.lon);
      if (!Number.isFinite(itemLat) || !Number.isFinite(itemLng)) {
        continue;
      }

      const id =
        item.place_id !== undefined
          ? `osm-${item.place_id}`
          : `osm-${item.osm_type || "node"}-${item.osm_id || results.length}`;

      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const fallbackTitle = item.display_name?.split(",")[0]?.trim() || "Hotel & Ballroom";
      const name = item.name?.trim() || fallbackTitle;
      const itemCity =
        addr?.city ||
        addr?.town ||
        addr?.village ||
        addr?.municipality ||
        addr?.suburb ||
        city;
      const rawState = addr?.state || stateFallback || stateAbbr;
      const itemStateAbbr =
        (rawState && US_STATE_ABBR_BY_NAME[rawState.toLowerCase()]) ||
        stateAbbr ||
        rawState;
      const itemZip = addr?.postcode?.replace(/\D/g, "").slice(0, 5) || cleanZip;

      const streetPart = [addr?.house_number, addr?.road].filter(Boolean).join(" ").trim();
      const fullAddress = streetPart
        ? `${streetPart}, ${itemCity}, ${itemStateAbbr} ${itemZip}`.trim()
        : item.display_name || `${itemCity}, ${itemStateAbbr} ${itemZip}`.trim();

      results.push({
        id,
        name,
        city: itemCity,
        state: itemStateAbbr,
        zipCode: itemZip,
        fullAddress,
        category: formatOsmCategory(item),
        lat: itemLat,
        lng: itemLng,
        distanceMiles: haversineMiles(params.lat, params.lng, itemLat, itemLng),
        osmUrl: buildOsmUrl(item, itemLat, itemLng),
        isLiveOsm: true,
      });
    }

    const sorted = results
      .sort((a, b) => a.distanceMiles - b.distanceMiles)
      .slice(0, 8);

    osmCache.set(cacheKey, {
      value: sorted,
      expiresAt: now + OSM_CACHE_TTL_MS,
    });

    return sorted;
  } catch {
    return [];
  }
}
