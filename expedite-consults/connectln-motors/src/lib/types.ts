export type DealRating = "Great Deal" | "Good Deal" | "Fair Price" | "Overpriced";

export type BodyStyle =
  | "SUV"
  | "Sedan"
  | "Truck"
  | "Coupe"
  | "Crossover"
  | "Sports Car";

export type FuelType = "Electric" | "Gasoline" | "Hybrid" | "Diesel";

export type Drivetrain = "AWD" | "4WD" | "RWD" | "FWD";

export interface VehicleHistory {
  oneOwner: boolean;
  cleanTitle: boolean;
  accidents: number;
  serviceRecords: number;
}

export interface Vehicle {
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  price: number;
  marketAvg: number;
  monthlyEst: number;
  mileage: number;
  location: string;
  drivetrain: Drivetrain;
  bodyStyle: BodyStyle;
  fuelType: FuelType;
  transmission: string;
  engine: string;
  exteriorColor: string;
  interiorColor: string;
  paintHex: string;
  vin: string;
  condition: "Used" | "Certified Pre-Owned";
  dealRating: DealRating;
  savings: number;
  savingsPct: number;
  mpgOrRange: string;
  dealerName: string;
  dealerRating: number;
  features: string[];
  history: VehicleHistory;
  photoCount: number;
  imageUrl?: string;
  photoSource?: string;
  msrpNew?: number;
  createdAt: string;
}

export interface Inquiry {
  id: string;
  carId: string;
  carTitle: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  preferredContact: "Email" | "Phone" | "Text";
  createdAt: string;
  status: "Sent" | "Dealer Replied";
}

export interface ConnectLnMotorsStore {
  cars: Vehicle[];
  inquiries: Inquiry[];
}

export interface CarFilters {
  q?: string;
  make?: string;
  bodyStyle?: string;
  maxPrice?: number;
  dealRating?: string;
  fuelType?: string;
  drivetrain?: string;
  sort?: string;
}

export function computeDealRating(
  price: number,
  marketAvg: number
): { dealRating: DealRating; savings: number; savingsPct: number } {
  const safeMarket = Math.max(1, marketAvg);
  const savings = safeMarket - price;
  const savingsPct = Math.round((savings / safeMarket) * 1000) / 10;

  let dealRating: DealRating = "Fair Price";
  if (savingsPct >= 10) {
    dealRating = "Great Deal";
  } else if (savingsPct >= 3) {
    dealRating = "Good Deal";
  } else if (savingsPct >= -3) {
    dealRating = "Fair Price";
  } else {
    dealRating = "Overpriced";
  }

  return { dealRating, savings, savingsPct };
}

export function estimateMonthlyPayment(
  price: number,
  downPayment = Math.round(price * 0.1),
  apr = 6.49,
  termMonths = 60
): number {
  const principal = Math.max(0, price - downPayment);
  if (principal === 0) return 0;
  const monthlyRate = apr / 100 / 12;
  if (monthlyRate === 0) return Math.round(principal / termMonths);
  const factor = Math.pow(1 + monthlyRate, termMonths);
  return Math.round((principal * (monthlyRate * factor)) / (factor - 1));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}
