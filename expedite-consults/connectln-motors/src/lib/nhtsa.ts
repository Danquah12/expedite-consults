export interface NhtsaDecodedVin {
  ModelYear: string;
  Make: string;
  Model: string;
  Trim: string;
  BodyClass: string;
  DriveType: string;
  FuelTypePrimary: string;
  EngineCylinders: string;
  DisplacementL: string;
  TransmissionStyle: string;
  PlantCity: string;
  PlantCountry: string;
  Manufacturer: string;
  VehicleType: string;
}

export interface NhtsaRecallItem {
  NHTSACampaignNumber: string;
  Component: string;
  Summary: string;
  Consequence: string;
  Remedy: string;
  ReportReceivedDate: string;
  Manufacturer: string;
}

export interface NhtsaRecallsResult {
  count: number;
  items: NhtsaRecallItem[];
}

export interface NhtsaVinResponse {
  ok: true;
  source: "NHTSA_LIVE";
  vin: string;
  decoded: NhtsaDecodedVin;
  recalls: NhtsaRecallsResult;
}

export interface NhtsaRecallsResponse {
  ok: true;
  source: "NHTSA_LIVE";
  make: string;
  model: string;
  year: string;
  count: number;
  recalls: NhtsaRecallItem[];
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const NHTSA_TIMEOUT_MS = 5500;
const USER_AGENT = "ConnectLnMotors/1.0";

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const vinCache = new Map<string, CacheEntry<NhtsaDecodedVin>>();
const recallsCache = new Map<string, CacheEntry<NhtsaRecallsResult>>();

function getCached<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const hit = map.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return null;
  }
  return hit.value;
}

function setCached<T>(
  map: Map<string, CacheEntry<T>>,
  key: string,
  value: T
): void {
  if (map.size > 500) {
    const now = Date.now();
    for (const [k, entry] of map.entries()) {
      if (now > entry.expiresAt) map.delete(k);
    }
  }
  map.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function cleanField(val: unknown): string {
  if (typeof val !== "string") return "";
  const trimmed = val.trim();
  if (!trimmed || trimmed.toLowerCase() === "not applicable") return "";
  return trimmed;
}

export function normalizeAndValidateVin(rawVin: string): {
  valid: boolean;
  vin: string;
  error?: string;
} {
  const vin = rawVin.trim().toUpperCase();
  if (!vin) {
    return { valid: false, vin, error: "VIN is required." };
  }
  if (vin.length !== 17) {
    return {
      valid: false,
      vin,
      error: `VIN must be exactly 17 characters (received ${vin.length}).`,
    };
  }
  if (/[IOQ]/.test(vin)) {
    return {
      valid: false,
      vin,
      error: "Standard 17-character VINs cannot contain letters I, O, or Q.",
    };
  }
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
    return {
      valid: false,
      vin,
      error: "VIN must contain only alphanumeric characters (A-Z excluding I/O/Q, and 0-9).",
    };
  }
  return { valid: true, vin };
}

export async function fetchNhtsaVinDecode(
  vin: string
): Promise<NhtsaDecodedVin> {
  const cached = getCached(vinCache, vin);
  if (cached) return cached;

  const url = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(
    vin
  )}?format=json`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(NHTSA_TIMEOUT_MS),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`NHTSA vPIC API returned HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    Results?: Array<Record<string, unknown>>;
  };

  const row = payload.Results?.[0];
  if (!row) {
    throw new Error("NHTSA vPIC API returned no vehicle decode results.");
  }

  const decoded: NhtsaDecodedVin = {
    ModelYear: cleanField(row.ModelYear),
    Make: cleanField(row.Make),
    Model: cleanField(row.Model),
    Trim: cleanField(row.Trim),
    BodyClass: cleanField(row.BodyClass),
    DriveType: cleanField(row.DriveType),
    FuelTypePrimary: cleanField(row.FuelTypePrimary),
    EngineCylinders: cleanField(row.EngineCylinders),
    DisplacementL: cleanField(row.DisplacementL),
    TransmissionStyle: cleanField(row.TransmissionStyle),
    PlantCity: cleanField(row.PlantCity),
    PlantCountry: cleanField(row.PlantCountry),
    Manufacturer: cleanField(row.Manufacturer),
    VehicleType: cleanField(row.VehicleType),
  };

  if (!decoded.Make && !decoded.Model && !decoded.ModelYear) {
    const errorText = cleanField(row.ErrorText);
    throw new Error(
      errorText || "Unable to decode vehicle details from this VIN."
    );
  }

  setCached(vinCache, vin, decoded);
  return decoded;
}

export async function fetchNhtsaRecalls(
  make: string,
  model: string,
  year: string
): Promise<NhtsaRecallsResult> {
  const normMake = make.trim();
  const normModel = model.trim();
  const normYear = year.trim();
  const cacheKey = `${normMake.toLowerCase()}|${normModel.toLowerCase()}|${normYear}`;

  const cached = getCached(recallsCache, cacheKey);
  if (cached) return cached;

  const url = `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(
    normMake
  )}&model=${encodeURIComponent(normModel)}&modelYear=${encodeURIComponent(
    normYear
  )}`;

  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(NHTSA_TIMEOUT_MS),
    cache: "no-store",
  });

  if (res.status === 404) {
    const empty: NhtsaRecallsResult = { count: 0, items: [] };
    setCached(recallsCache, cacheKey, empty);
    return empty;
  }

  if (res.status === 400) {
    const text = await res.text();
    if (text.toLowerCase().includes("no results")) {
      const empty: NhtsaRecallsResult = { count: 0, items: [] };
      setCached(recallsCache, cacheKey, empty);
      return empty;
    }
    throw new Error(`NHTSA Recalls API returned HTTP 400`);
  }

  if (!res.ok) {
    throw new Error(`NHTSA Recalls API returned HTTP ${res.status}`);
  }

  const payload = (await res.json()) as {
    Count?: number;
    results?: Array<Record<string, unknown>>;
    Results?: Array<Record<string, unknown>>;
  };

  const rawList = Array.isArray(payload.results)
    ? payload.results
    : Array.isArray(payload.Results)
    ? payload.Results
    : [];

  const items: NhtsaRecallItem[] = rawList.map((item) => ({
    NHTSACampaignNumber: cleanField(item.NHTSACampaignNumber),
    Component: cleanField(item.Component),
    Summary: cleanField(item.Summary),
    Consequence: cleanField(item.Consequence),
    Remedy: cleanField(item.Remedy),
    ReportReceivedDate: cleanField(item.ReportReceivedDate),
    Manufacturer: cleanField(item.Manufacturer),
  }));

  const result: NhtsaRecallsResult = {
    count: typeof payload.Count === "number" ? payload.Count : items.length,
    items,
  };

  setCached(recallsCache, cacheKey, result);
  return result;
}
