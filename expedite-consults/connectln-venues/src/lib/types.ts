export type VenueCategory =
  | "Grand Crystal Ballroom"
  | "Historic Hotel Ballroom"
  | "Skyline & Penthouse Ballroom"
  | "Waterfront & Resort Ballroom";

export type USRegion =
  | "Northeast"
  | "Mid-Atlantic"
  | "Southeast"
  | "Midwest"
  | "Southwest"
  | "West Coast";

export interface Venue {
  id: string;
  name: string;
  city: string;
  state: string;
  zipCode: string;
  region: USRegion;
  lat: number;
  lng: number;
  address: string;
  category: VenueCategory;
  maxGuests: number;
  rating: number;
  reviewCount: number;
  basePrice: number;
  roomNightRate: number;
  totalRooms: number;
  isResort: boolean;
  tagline: string;
  description: string;
  amenities: string[];
  spaces: { name: string; capacity: number; setting: string }[];
  bookedDates: string[];
}

export interface VenueWithDistance extends Venue {
  distanceMiles?: number;
}

export type ZipLookupSource = "ZIPPOPOTAM_LIVE" | "LOCAL_FALLBACK";

export interface ZipLookupResult {
  zip: string;
  city: string;
  state: string;
  stateAbbr: string;
  label: string;
  lat: number;
  lng: number;
  source: ZipLookupSource;
}

export interface LiveOsmVenue {
  id: string;
  name: string;
  city: string;
  state: string;
  zipCode: string;
  fullAddress: string;
  category: string;
  lat: number;
  lng: number;
  distanceMiles: number;
  osmUrl: string;
  isLiveOsm: true;
}

export interface WeddingPackage {
  id: string;
  name: string;
  tier: "Signature" | "Royal" | "Intimate";
  price: number;
  idealGuests: string;
  summary: string;
  inclusions: string[];
  badge?: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: "Photography" | "Decor & Floral" | "Catering" | "Bridal & Makeup" | "Entertainment";
  city: string;
  rating: number;
  reviewCount: number;
  startingPrice: number;
  experienceYears: number;
  specialty: string;
  portfolioTag: string;
}

export interface Offer {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  discountLabel: string;
  validTill: string;
  applicableOn: string;
  terms: string[];
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  readTime: string;
  publishedAt: string;
  author: string;
  excerpt: string;
  content: string[];
}

export interface Booking {
  id: string;
  redlockToken: string;
  venueId: string;
  venueName: string;
  venueCity: string;
  date: string;
  packageId: string;
  packageName: string;
  packagePrice: number;
  roomsCount: number;
  nightsCount: number;
  roomsCost: number;
  taxAmount: number;
  discountAmount: number;
  totalCost: number;
  paymentOption: "advance25" | "full100";
  amountPaidNow: number;
  remainingBalance: number;
  coupleName: string;
  email: string;
  phone: string;
  eventType: string;
  status: "LOCKED_CONFIRMED";
  createdAt: string;
}

export interface Inquiry {
  id: string;
  type: "contact" | "partner" | "vendor";
  name: string;
  email: string;
  phone: string;
  city?: string;
  propertyOrBrand?: string;
  category?: string;
  message: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: "couple" | "partner";
  createdAt: string;
}

export interface ConnectLnStore {
  venues: Venue[];
  packages: WeddingPackage[];
  vendors: Vendor[];
  offers: Offer[];
  blogPosts: BlogPost[];
  bookings: Booking[];
  inquiries: Inquiry[];
  users: UserAccount[];
}
