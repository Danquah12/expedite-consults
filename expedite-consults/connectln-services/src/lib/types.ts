export type CityCode = "NYC" | "ATX" | "SFO" | "LDN";

export interface CityInfo {
  code: CityCode;
  name: string;
  label: string;
  neighborhoods: string[];
  avgEtaMins: number;
}

export const CITIES: CityInfo[] = [
  {
    code: "NYC",
    name: "New York",
    label: "New York (NYC)",
    neighborhoods: ["Manhattan", "Brooklyn", "Queens", "Hoboken", "Upper West Side"],
    avgEtaMins: 38,
  },
  {
    code: "ATX",
    name: "Austin",
    label: "Austin (ATX)",
    neighborhoods: ["Downtown Austin", "Zilker", "South Congress", "The Domain", "East Austin"],
    avgEtaMins: 35,
  },
  {
    code: "SFO",
    name: "San Francisco",
    label: "San Francisco (SFO)",
    neighborhoods: ["SoMa", "Mission District", "Pacific Heights", "Palo Alto", "Marina"],
    avgEtaMins: 42,
  },
  {
    code: "LDN",
    name: "London",
    label: "London (LDN)",
    neighborhoods: ["Shoreditch", "Kensington", "Canary Wharf", "Camden", "Wimbledon"],
    avgEtaMins: 44,
  },
];

export const SERVICE_CATEGORIES = [
  "Home Maintenance",
  "Appliance Services",
  "Deep Cleaning",
  "Salon & Beauty",
  "Home Healthcare",
  "Device & IT Setup",
] as const;

export type ServiceCategory = (typeof SERVICE_CATEGORIES)[number];

export type ServiceIconKey =
  | "plumbing"
  | "electrical"
  | "carpentry"
  | "ac"
  | "washer"
  | "fridge"
  | "home-clean"
  | "bathroom"
  | "sofa"
  | "haircut"
  | "manicure"
  | "massage"
  | "blood-test"
  | "physio"
  | "nursing"
  | "wifi"
  | "laptop"
  | "smart-tv";

export interface CityAvailability {
  prosOnline: number;
  nextSlot: string;
  etaMins: number;
}

export interface LocalService {
  id: string;
  slug: string;
  title: string;
  category: ServiceCategory;
  description: string;
  highlights: string[];
  basePrice: number;
  cityPricing: Record<CityCode, number>;
  cityAvailability: Record<CityCode, CityAvailability>;
  rating: number;
  reviewCount: number;
  durationMins: number;
  warrantyDays: number;
  mostBooked: boolean;
  iconKey: ServiceIconKey;
  timeSlots: string[];
}

export type BookingStatus =
  | "Confirmed"
  | "Partner Assigned"
  | "In Progress"
  | "Completed"
  | "Delayed"
  | "Cancelled";

export type PaymentMode = "Apple Pay" | "Card" | "ConnectLn Wallet" | "Pay After Service";

export interface BookingRecord {
  id: string;
  bookingCode: string;
  serviceId: string;
  serviceTitle: string;
  category: ServiceCategory;
  city: CityCode;
  customerName: string;
  customerPhone: string;
  address: string;
  date: string;
  timeSlot: string;
  paymentMode: PaymentMode;
  amount: number;
  connectlnPlus: boolean;
  status: BookingStatus;
  proName: string;
  proPhone: string;
  proRating: number;
  isLate: boolean;
  arrivalCreditClaimed: boolean;
  creditAmountUsd: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type PartnerStatus = "Pending Review" | "Background Check" | "Verified" | "Active Pro" | "Rejected";

export interface PartnerApplication {
  id: string;
  partnerCode: string;
  fullName: string;
  phone: string;
  email: string;
  city: CityCode;
  category: ServiceCategory;
  experienceYears: number;
  idVerified: boolean;
  backgroundCheckStatus: "Cleared" | "In Progress" | "Pending";
  status: PartnerStatus;
  completedJobs: number;
  rating: number;
  onTimeRate: number;
  bio: string;
  appliedAt: string;
}

export interface ConnectLnStoreData {
  services: LocalService[];
  bookings: BookingRecord[];
  partners: PartnerApplication[];
  walletCredits: number;
}

export interface AuthUser {
  name: string;
  email: string;
  phone: string;
  role: "customer" | "partner" | "enterprise";
  connectlnPlus: boolean;
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function isValidCityCode(value: string | null | undefined): value is CityCode {
  return value === "NYC" || value === "ATX" || value === "SFO" || value === "LDN";
}
