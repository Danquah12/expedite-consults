export interface ZipCentroid {
  zip: string;
  label: string;
  lat: number;
  lng: number;
}

const EXACT_ZIP_CENTROIDS: Record<string, { label: string; lat: number; lng: number }> = {
  "10019": { label: "New York, NY", lat: 40.7644, lng: -73.9745 },
  "10001": { label: "New York, NY", lat: 40.7506, lng: -73.9971 },
  "10013": { label: "New York, NY", lat: 40.7201, lng: -74.0052 },
  "11201": { label: "Brooklyn, NY", lat: 40.6943, lng: -73.9924 },
  "07030": { label: "Hoboken, NJ", lat: 40.744, lng: -74.0324 },
  "90210": { label: "Beverly Hills, CA", lat: 34.0672, lng: -118.4009 },
  "90001": { label: "Los Angeles, CA", lat: 33.9731, lng: -118.2479 },
  "90401": { label: "Santa Monica, CA", lat: 34.0158, lng: -118.4962 },
  "60603": { label: "Chicago, IL", lat: 41.8806, lng: -87.6275 },
  "60611": { label: "Chicago, IL", lat: 41.8949, lng: -87.6204 },
  "33140": { label: "Miami Beach, FL", lat: 25.8178, lng: -80.1228 },
  "33131": { label: "Miami, FL", lat: 25.7681, lng: -80.189 },
  "32801": { label: "Orlando, FL", lat: 28.5383, lng: -81.3792 },
  "75202": { label: "Dallas, TX", lat: 32.7803, lng: -96.7988 },
  "77002": { label: "Houston, TX", lat: 29.7568, lng: -95.3676 },
  "78701": { label: "Austin, TX", lat: 30.2683, lng: -97.7417 },
  "30305": { label: "Atlanta, GA", lat: 33.8414, lng: -84.3806 },
  "30309": { label: "Atlanta, GA", lat: 33.7901, lng: -84.3853 },
  "02116": { label: "Boston, MA", lat: 42.349, lng: -71.0762 },
  "02108": { label: "Boston, MA", lat: 42.3578, lng: -71.0637 },
  "20004": { label: "Washington, DC", lat: 38.8968, lng: -77.0324 },
  "20850": { label: "Rockville, MD", lat: 39.084, lng: -77.1528 },
  "21201": { label: "Baltimore, MD", lat: 39.2951, lng: -76.6208 },
  "22201": { label: "Arlington, VA", lat: 38.8842, lng: -77.0942 },
  "94108": { label: "San Francisco, CA", lat: 37.7924, lng: -122.4102 },
  "94515": { label: "Calistoga, CA", lat: 38.5788, lng: -122.5797 },
  "92101": { label: "San Diego, CA", lat: 32.7196, lng: -117.1627 },
  "98101": { label: "Seattle, WA", lat: 47.608, lng: -122.3346 },
  "89109": { label: "Las Vegas, NV", lat: 36.1126, lng: -115.1767 },
  "19102": { label: "Philadelphia, PA", lat: 39.9491, lng: -75.1649 },
  "28803": { label: "Asheville, NC", lat: 35.5406, lng: -82.5523 },
  "28202": { label: "Charlotte, NC", lat: 35.2271, lng: -80.8431 },
  "80202": { label: "Denver, CO", lat: 39.744, lng: -104.9876 },
  "37219": { label: "Nashville, TN", lat: 36.1642, lng: -86.7825 },
  "85004": { label: "Phoenix, AZ", lat: 33.4484, lng: -112.074 },
  "48226": { label: "Detroit, MI", lat: 42.3314, lng: -83.0458 },
  "55402": { label: "Minneapolis, MN", lat: 44.9778, lng: -93.265 },
  "70130": { label: "New Orleans, LA", lat: 29.9465, lng: -90.0684 },
};

// 3-digit US ZIP sectional center coordinates covering 005-999
const PREFIX_BANDS: Array<{ min: number; max: number; label: string; lat: number; lng: number }> = [
  { min: 5, max: 27, label: "New England (MA / RI / NH / VT / ME)", lat: 42.36, lng: -71.06 },
  { min: 28, max: 69, label: "Southern New England (RI / CT)", lat: 41.58, lng: -72.68 },
  { min: 70, max: 89, label: "New Jersey Metro", lat: 40.73, lng: -74.17 },
  { min: 100, max: 119, label: "New York City Metro, NY", lat: 40.76, lng: -73.98 },
  { min: 120, max: 149, label: "Upstate New York", lat: 42.88, lng: -76.15 },
  { min: 150, max: 168, label: "Western Pennsylvania", lat: 40.44, lng: -79.99 },
  { min: 169, max: 196, label: "Philadelphia & Eastern PA", lat: 39.95, lng: -75.16 },
  { min: 197, max: 199, label: "Delaware", lat: 39.74, lng: -75.54 },
  { min: 200, max: 205, label: "Washington, DC", lat: 38.9, lng: -77.03 },
  { min: 206, max: 219, label: "Maryland", lat: 39.29, lng: -76.61 },
  { min: 220, max: 246, label: "Virginia", lat: 38.03, lng: -78.48 },
  { min: 247, max: 268, label: "West Virginia", lat: 38.35, lng: -81.63 },
  { min: 270, max: 289, label: "North Carolina", lat: 35.54, lng: -82.55 },
  { min: 290, max: 299, label: "South Carolina", lat: 32.78, lng: -79.93 },
  { min: 300, max: 319, label: "Georgia", lat: 33.75, lng: -84.39 },
  { min: 320, max: 349, label: "Florida", lat: 26.82, lng: -80.4 },
  { min: 350, max: 369, label: "Alabama", lat: 33.52, lng: -86.8 },
  { min: 370, max: 385, label: "Tennessee", lat: 36.16, lng: -86.78 },
  { min: 386, max: 399, label: "Mississippi", lat: 32.3, lng: -90.18 },
  { min: 400, max: 427, label: "Kentucky", lat: 38.25, lng: -85.75 },
  { min: 430, max: 459, label: "Ohio", lat: 39.96, lng: -82.99 },
  { min: 460, max: 479, label: "Indiana", lat: 39.77, lng: -86.15 },
  { min: 480, max: 499, label: "Michigan", lat: 42.33, lng: -83.05 },
  { min: 500, max: 528, label: "Iowa", lat: 41.59, lng: -93.62 },
  { min: 530, max: 549, label: "Wisconsin", lat: 43.04, lng: -87.91 },
  { min: 550, max: 567, label: "Minnesota", lat: 44.98, lng: -93.27 },
  { min: 570, max: 588, label: "Dakotas", lat: 44.08, lng: -99.8 },
  { min: 590, max: 599, label: "Montana", lat: 46.59, lng: -112.03 },
  { min: 600, max: 629, label: "Illinois", lat: 41.88, lng: -87.63 },
  { min: 630, max: 658, label: "Missouri", lat: 38.63, lng: -90.2 },
  { min: 660, max: 679, label: "Kansas", lat: 39.09, lng: -94.58 },
  { min: 680, max: 693, label: "Nebraska", lat: 41.26, lng: -95.93 },
  { min: 700, max: 714, label: "Louisiana", lat: 29.95, lng: -90.07 },
  { min: 716, max: 729, label: "Arkansas", lat: 34.75, lng: -92.29 },
  { min: 730, max: 749, label: "Oklahoma", lat: 35.47, lng: -97.52 },
  { min: 750, max: 769, label: "Dallas / North Texas", lat: 32.78, lng: -96.8 },
  { min: 770, max: 779, label: "Houston / Gulf Texas", lat: 29.76, lng: -95.37 },
  { min: 780, max: 799, label: "Austin & Central/West Texas", lat: 30.27, lng: -97.74 },
  { min: 800, max: 816, label: "Colorado", lat: 39.74, lng: -104.99 },
  { min: 820, max: 838, label: "Wyoming & Idaho", lat: 43.61, lng: -116.2 },
  { min: 840, max: 847, label: "Utah", lat: 40.76, lng: -111.89 },
  { min: 850, max: 865, label: "Arizona", lat: 33.45, lng: -112.07 },
  { min: 870, max: 884, label: "New Mexico", lat: 35.08, lng: -106.65 },
  { min: 889, max: 898, label: "Nevada", lat: 36.11, lng: -115.18 },
  { min: 900, max: 935, label: "Southern California", lat: 34.06, lng: -118.39 },
  { min: 936, max: 961, label: "Northern California", lat: 37.79, lng: -122.41 },
  { min: 967, max: 968, label: "Hawaii", lat: 21.31, lng: -157.86 },
  { min: 970, max: 979, label: "Oregon", lat: 45.52, lng: -122.68 },
  { min: 980, max: 994, label: "Washington", lat: 47.61, lng: -122.33 },
  { min: 995, max: 999, label: "Alaska", lat: 61.22, lng: -149.9 },
];

export function normalizeZipInput(input: string): string {
  return input.replace(/\D/g, "").slice(0, 5);
}

export function resolveZipCode(input: string): ZipCentroid | null {
  const clean = normalizeZipInput(input);
  if (clean.length < 3) return null;

  if (clean.length === 5 && EXACT_ZIP_CENTROIDS[clean]) {
    const exact = EXACT_ZIP_CENTROIDS[clean];
    return { zip: clean, label: exact.label, lat: exact.lat, lng: exact.lng };
  }

  const prefixNum = Number(clean.slice(0, 3));
  if (Number.isNaN(prefixNum) || prefixNum < 5 || prefixNum > 999) return null;

  const band = PREFIX_BANDS.find((b) => prefixNum >= b.min && prefixNum <= b.max);
  if (!band) return null;

  return {
    zip: clean.padEnd(5, "0"),
    label: band.label,
    lat: band.lat,
    lng: band.lng,
  };
}

export function lookupZipCode(input: string): ZipCentroid | null {
  return resolveZipCode(input);
}

export function haversineMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.8; // Earth radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
