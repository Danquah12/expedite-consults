import fs from "fs/promises";
import path from "path";
import os from "os";
import {
  CarFilters,
  ConnectLnMotorsStore,
  Inquiry,
  Vehicle,
  computeDealRating,
  estimateMonthlyPayment,
} from "./types";

const PRIMARY_DATA_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DATA_DIR, "connectln-motors.json");
const FALLBACK_FILE = path.join(os.tmpdir(), "connectln-motors.json");

function buildSeedVehicle(
  partial: Omit<Vehicle, "dealRating" | "savings" | "savingsPct" | "monthlyEst"> & {
    monthlyEst?: number;
  }
): Vehicle {
  const { dealRating, savings, savingsPct } = computeDealRating(
    partial.price,
    partial.marketAvg
  );
  return {
    ...partial,
    dealRating,
    savings,
    savingsPct,
    monthlyEst: partial.monthlyEst ?? estimateMonthlyPayment(partial.price),
  };
}

const SEED_CARS: Vehicle[] = [
  buildSeedVehicle({
    id: "2023-kia-ev6-wind-awd",
    year: 2023,
    make: "Kia",
    model: "EV6",
    trim: "Wind AWD Electric",
    price: 33900,
    marketAvg: 38500,
    monthlyEst: 614,
    mileage: 15200,
    location: "Chicago, IL",
    drivetrain: "AWD",
    bodyStyle: "Crossover",
    fuelType: "Electric",
    transmission: "1-Speed Direct Drive",
    engine: "77.4 kWh Dual Motor Electric (320 hp)",
    exteriorColor: "Glacier Steel Blue",
    interiorColor: "Charcoal Vegan Leather",
    paintHex: "#2B547E",
    vin: "KNDC3DLC8P5119402",
    condition: "Used",
    mpgOrRange: "282 mi EPA Range",
    dealerName: "Lakeshore EV & Imports",
    dealerRating: 4.9,
    features: [
      "800V Ultra-Fast Charging",
      "Meridian 14-Speaker Audio",
      "Dual 12.3\" Panoramic Displays",
      "Heated & Ventilated Front Seats",
      "Highway Driving Assist 2",
      "Vehicle-to-Load (V2L) Power",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 4,
    },
    photoCount: 1,
    imageUrl: "/vehicles/kia-ev6.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 52600,
    createdAt: "2026-11-20T14:30:00Z",
  }),
  buildSeedVehicle({
    id: "2021-chevrolet-silverado-1500-rst",
    year: 2021,
    make: "Chevrolet",
    model: "Silverado",
    trim: "1500 RST 3.0L Duramax 4WD",
    price: 38900,
    marketAvg: 44200,
    monthlyEst: 712,
    mileage: 28500,
    location: "Chicago, IL",
    drivetrain: "4WD",
    bodyStyle: "Truck",
    fuelType: "Diesel",
    transmission: "10-Speed Automatic",
    engine: "3.0L Duramax Turbo-Diesel I6",
    exteriorColor: "Shadow Gray Metallic",
    interiorColor: "Jet Black Cloth",
    paintHex: "#36454F",
    vin: "1GCUYEET6MZ294810",
    condition: "Used",
    mpgOrRange: "23 City / 29 Hwy MPG",
    dealerName: "Midwest Truck & Fleet Center",
    dealerRating: 4.8,
    features: [
      "Z71 Off-Road Suspension",
      "Multi-Flex Tailgate",
      "9,300 lb Max Towing Package",
      "Bose Premium Sound System",
      "Heated Seats & Steering Wheel",
      "Apple CarPlay & Android Auto",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 7,
    },
    photoCount: 1,
    imageUrl: "/vehicles/chevrolet-silverado.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 50300,
    createdAt: "2026-11-19T11:15:00Z",
  }),
  buildSeedVehicle({
    id: "2022-toyota-camry-xse",
    year: 2022,
    make: "Toyota",
    model: "Camry",
    trim: "XSE V6 Sport Sedan",
    price: 27400,
    marketAvg: 31200,
    mileage: 22400,
    location: "Miami, FL",
    drivetrain: "FWD",
    bodyStyle: "Sedan",
    fuelType: "Gasoline",
    transmission: "8-Speed Direct-Shift Auto",
    engine: "3.5L V6 DOHC (301 hp)",
    exteriorColor: "Supersonic Red",
    interiorColor: "Cockpit Red Leather",
    paintHex: "#B91C1C",
    vin: "4T1KZ1AK9NU074219",
    condition: "Certified Pre-Owned",
    mpgOrRange: "22 City / 33 Hwy MPG",
    dealerName: "Biscayne Toyota Verified",
    dealerRating: 4.9,
    features: [
      "Panoramic Glass Roof",
      "JBL 9-Speaker Clari-Fi Audio",
      "Head-Up Display",
      "Blind Spot Monitor & Rear Cross-Traffic",
      "19\" Gloss-Black Alloy Wheels",
      "Toyota Safety Sense 2.5+",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 6,
    },
    photoCount: 1,
    imageUrl: "/vehicles/toyota-camry.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 36370,
    createdAt: "2026-11-18T16:45:00Z",
  }),
  buildSeedVehicle({
    id: "2022-ford-f150-lariat",
    year: 2022,
    make: "Ford",
    model: "F-150",
    trim: "Lariat 3.5L EcoBoost SuperCrew",
    price: 44800,
    marketAvg: 50600,
    mileage: 31100,
    location: "New York, NY",
    drivetrain: "4WD",
    bodyStyle: "Truck",
    fuelType: "Gasoline",
    transmission: "10-Speed SelectShift Auto",
    engine: "3.5L EcoBoost Twin-Turbo V6",
    exteriorColor: "Atlas Blue Metallic",
    interiorColor: "Black Leather Bucket",
    paintHex: "#1D4ED8",
    vin: "1FTFW1E84NFA82104",
    condition: "Used",
    mpgOrRange: "18 City / 23 Hwy MPG",
    dealerName: "Tri-State Ford Direct",
    dealerRating: 4.7,
    features: [
      "12\" SYNC 4 Touchscreen",
      "Pro Power Onboard 2.0kW",
      "FX4 Off-Road Package",
      "360-Degree Camera Package",
      "Ford Co-Pilot360 Assist 2.0",
      "Ventilated Leather Front Seats",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 8,
    },
    photoCount: 1,
    imageUrl: "/vehicles/ford-f150.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 56400,
    createdAt: "2026-11-17T09:20:00Z",
  }),
  buildSeedVehicle({
    id: "2023-tesla-model-3-long-range",
    year: 2023,
    make: "Tesla",
    model: "Model 3",
    trim: "Long Range Dual Motor AWD",
    price: 31500,
    marketAvg: 35900,
    mileage: 18900,
    location: "Austin, TX",
    drivetrain: "AWD",
    bodyStyle: "Sedan",
    fuelType: "Electric",
    transmission: "1-Speed Direct Drive",
    engine: "Dual Motor AWD Electric",
    exteriorColor: "Pearl White Multi-Coat",
    interiorColor: "All-Black Premium",
    paintHex: "#CBD5E1",
    vin: "5YJ3E1EB7PF491028",
    condition: "Used",
    mpgOrRange: "333 mi EPA Range",
    dealerName: "Capitol EV Collective",
    dealerRating: 4.8,
    features: [
      "Enhanced Autopilot Included",
      "15\" Central Touchscreen",
      "Heat Pump Cold-Weather Package",
      "All-Glass Tinted Roof",
      "Wireless Dual Phone Charging",
      "Over-the-Air Software Updates",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 3,
    },
    photoCount: 1,
    imageUrl: "/vehicles/tesla-model-3.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 47240,
    createdAt: "2026-11-16T15:00:00Z",
  }),
  buildSeedVehicle({
    id: "2022-honda-crv-touring",
    year: 2022,
    make: "Honda",
    model: "CR-V",
    trim: "Touring AWD Turbo",
    price: 28950,
    marketAvg: 31100,
    mileage: 24600,
    location: "Toronto, ON",
    drivetrain: "AWD",
    bodyStyle: "SUV",
    fuelType: "Gasoline",
    transmission: "CVT with Sport Mode",
    engine: "1.5L Turbocharged I4 (190 hp)",
    exteriorColor: "Sonic Gray Pearl",
    interiorColor: "Perforated Black Leather",
    paintHex: "#64748B",
    vin: "2HKRW2H98NH623180",
    condition: "Certified Pre-Owned",
    mpgOrRange: "27 City / 32 Hwy MPG",
    dealerName: "Harbourfront Honda Certified",
    dealerRating: 4.8,
    features: [
      "Hands-Free Access Power Tailgate",
      "Honda Sensing Safety Suite",
      "9-Speaker Premium Audio",
      "Heated Steering Wheel",
      "One-Touch Power Moonroof",
      "Wireless Phone Charger",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 5,
    },
    photoCount: 1,
    imageUrl: "/vehicles/honda-crv.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 36600,
    createdAt: "2026-11-15T12:10:00Z",
  }),
  buildSeedVehicle({
    id: "2021-bmw-m340i-xdrive",
    year: 2021,
    make: "BMW",
    model: "M340i",
    trim: "xDrive 3.0L TwinPower Turbo",
    price: 41900,
    marketAvg: 45200,
    mileage: 26300,
    location: "Boston, MA",
    drivetrain: "AWD",
    bodyStyle: "Sports Car",
    fuelType: "Gasoline",
    transmission: "8-Speed Sport Steptronic",
    engine: "3.0L Mild-Hybrid Inline-6 (382 hp)",
    exteriorColor: "Tanzanite Blue II",
    interiorColor: "Cognac Vernasca Leather",
    paintHex: "#1E293B",
    vin: "3MW5U9J07M8B84921",
    condition: "Used",
    mpgOrRange: "22 City / 31 Hwy MPG",
    dealerName: "Back Bay Motorsport",
    dealerRating: 4.9,
    features: [
      "M Sport Differential & Adaptive Suspension",
      "Harman Kardon Surround Sound",
      "Live Cockpit Pro Navigation",
      "M Sport Blue Brake Calipers",
      "Head-Up Display & Gesture Control",
      "Shadowline Exterior Trim",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 6,
    },
    photoCount: 1,
    imageUrl: "/vehicles/bmw-m340i.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 56700,
    createdAt: "2026-11-14T18:30:00Z",
  }),
  buildSeedVehicle({
    id: "2023-hyundai-ioniq-5-sel",
    year: 2023,
    make: "Hyundai",
    model: "Ioniq 5",
    trim: "SEL AWD Long Range",
    price: 32600,
    marketAvg: 37100,
    mileage: 14100,
    location: "Seattle, WA",
    drivetrain: "AWD",
    bodyStyle: "Crossover",
    fuelType: "Electric",
    transmission: "1-Speed Direct Drive",
    engine: "77.4 kWh Dual Motor Electric",
    exteriorColor: "Cyber Gray Metallic",
    interiorColor: "Two-Tone Gray H-Tex",
    paintHex: "#475569",
    vin: "KM8KNDAF9PU164302",
    condition: "Used",
    mpgOrRange: "266 mi EPA Range",
    dealerName: "Pacific Northwest EV",
    dealerRating: 4.9,
    features: [
      "18-Min 10-80% DC Fast Charge",
      "Parametric Pixel LED Lighting",
      "Sliding Center Console",
      "Highway Driving Assist II",
      "Heated Front Seats & Wheel",
      "Smart Power Liftgate",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 3,
    },
    photoCount: 1,
    imageUrl: "/vehicles/hyundai-ioniq-5.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 51100,
    createdAt: "2026-11-13T10:05:00Z",
  }),
  buildSeedVehicle({
    id: "2022-audi-q5-premium-plus",
    year: 2022,
    make: "Audi",
    model: "Q5",
    trim: "45 TFSI Premium Plus Quattro",
    price: 35400,
    marketAvg: 36100,
    mileage: 27800,
    location: "Denver, CO",
    drivetrain: "AWD",
    bodyStyle: "SUV",
    fuelType: "Gasoline",
    transmission: "7-Speed S tronic Dual-Clutch",
    engine: "2.0L Turbocharged Mild-Hybrid",
    exteriorColor: "Navarra Blue Metallic",
    interiorColor: "Okapi Brown Leather",
    paintHex: "#1E40AF",
    vin: "WA1BAAFY6N2087143",
    condition: "Used",
    mpgOrRange: "23 City / 28 Hwy MPG",
    dealerName: "Front Range Luxury Auto",
    dealerRating: 4.6,
    features: [
      "Audi Virtual Cockpit Plus",
      "Bang & Olufsen 3D Sound",
      "Panoramic Sunroof",
      "Adaptive Cruise w/ Active Lane Assist",
      "Top View 360 Camera System",
      "Matrix-Design LED Headlights",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 5,
    },
    photoCount: 1,
    imageUrl: "/vehicles/audi-q5.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 50100,
    createdAt: "2026-11-12T13:45:00Z",
  }),
  buildSeedVehicle({
    id: "2021-mazda-cx5-signature",
    year: 2021,
    make: "Mazda",
    model: "CX-5",
    trim: "Signature 2.5T AWD",
    price: 26200,
    marketAvg: 28100,
    mileage: 33400,
    location: "Miami, FL",
    drivetrain: "AWD",
    bodyStyle: "SUV",
    fuelType: "Gasoline",
    transmission: "6-Speed Skyactiv-Drive Auto",
    engine: "2.5L Turbo Skyactiv-G (250 hp)",
    exteriorColor: "Soul Red Crystal Metallic",
    interiorColor: "Caturra Brown Nappa Leather",
    paintHex: "#991B1B",
    vin: "JM3KFBDY6M0419822",
    condition: "Used",
    mpgOrRange: "22 City / 27 Hwy MPG",
    dealerName: "Coral Gables Mazda Select",
    dealerRating: 4.8,
    features: [
      "Nappa Leather & Genuine Abachi Wood",
      "Bose 10-Speaker Surround Audio",
      "360° View Monitor",
      "Active Driving Head-Up Display",
      "Ventilated Front & Heated Rear Seats",
      "Apple CarPlay & Android Auto",
    ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 7,
    },
    photoCount: 1,
    imageUrl: "/vehicles/mazda-cx5.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 37505,
    createdAt: "2026-11-11T08:50:00Z",
  }),
  buildSeedVehicle({
    id: "2024-toyota-rav4-prime-xse",
    year: 2024,
    make: "Toyota",
    model: "RAV4",
    trim: "Prime XSE Plug-In Hybrid AWD",
    price: 43800,
    marketAvg: 48400,
    mileage: 9800,
    location: "San Diego, CA",
    drivetrain: "AWD",
    bodyStyle: "SUV",
    fuelType: "Hybrid",
    transmission: "eCVT Electronically Controlled",
    engine: "2.5L Plug-In Hybrid (302 hp)",
    exteriorColor: "Silver Sky Metallic",
    interiorColor: "SofTex Red Stitching",
    paintHex: "#94A3B8",
    vin: "JTMFB3FV2RD192841",
    condition: "Certified Pre-Owned",
    mpgOrRange: "42 mi EV / 94 MPGe",
    dealerName: "Pacific Coast Toyota Select",
    dealerRating: 4.9,
    features: [
      "42-Mile Pure EV Commute Range",
      "6.6 kW Enhanced Onboard Charger",
      "JBL 11-Speaker Premium Audio",
      "Panoramic Glass Roof & Head-Up Display",
      "Toyota Safety Sense 2.5+",
      "Heated & Ventilated Front Seats",
    ],
    history: { oneOwner: true, cleanTitle: true, accidents: 0, serviceRecords: 3 },
    photoCount: 1,
    imageUrl: "/vehicles/toyota-rav4.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 47560,
    createdAt: "2026-11-22T09:15:00Z",
  }),
  buildSeedVehicle({
    id: "2024-tesla-model-y-long-range",
    year: 2024,
    make: "Tesla",
    model: "Model Y",
    trim: "Long Range Dual Motor AWD",
    price: 38400,
    marketAvg: 43900,
    mileage: 11200,
    location: "San Jose, CA",
    drivetrain: "AWD",
    bodyStyle: "Crossover",
    fuelType: "Electric",
    transmission: "1-Speed Direct Drive",
    engine: "Dual Motor AWD Electric (384 hp)",
    exteriorColor: "Stealth Grey",
    interiorColor: "All-Black Vegan Leather",
    paintHex: "#334155",
    vin: "7SAYGDEE5RF284910",
    condition: "Used",
    mpgOrRange: "310 mi EPA Range",
    dealerName: "Silicon Valley EV Collective",
    dealerRating: 4.8,
    features: [
      "Hardware 4 (HW4) Autopilot Suite",
      "Heat Pump Thermal System",
      "Panoramic Acoustic Glass Roof",
      "250 kW Supercharger V3 Capable",
      "Heated Front & Rear Seats",
      "Power Liftgate & Frunk Storage",
    ],
    history: { oneOwner: true, cleanTitle: true, accidents: 0, serviceRecords: 2 },
    photoCount: 1,
    imageUrl: "/vehicles/tesla-model-y.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 47990,
    createdAt: "2026-11-21T14:20:00Z",
  }),
  buildSeedVehicle({
    id: "2023-rivian-r1s-adventure",
    year: 2023,
    make: "Rivian",
    model: "R1S",
    trim: "Adventure Quad-Motor AWD",
    price: 68900,
    marketAvg: 76500,
    mileage: 13400,
    location: "Denver, CO",
    drivetrain: "AWD",
    bodyStyle: "SUV",
    fuelType: "Electric",
    transmission: "Single-Speed Quad Torque Vectoring",
    engine: "Quad-Motor Electric (835 hp)",
    exteriorColor: "Forest Green",
    interiorColor: "Ocean Coast Ash Wood",
    paintHex: "#1E3A2F",
    vin: "7PDSGABA8PN021849",
    condition: "Used",
    mpgOrRange: "321 mi EPA Range",
    dealerName: "Rockies Adventure EV Motors",
    dealerRating: 4.9,
    features: [
      "835 hp Quad-Motor Torque Vectoring",
      "Adjustable Air Suspension (14.9\" Clearance)",
      "Three-Row 7-Passenger Seating",
      "Meridian Elevation Surround Audio",
      "Built-In Air Compressor & Camp Mode",
      "Gear Guard 360 Security Cameras",
    ],
    history: { oneOwner: true, cleanTitle: true, accidents: 0, serviceRecords: 4 },
    photoCount: 1,
    imageUrl: "/vehicles/rivian-r1s.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 92000,
    createdAt: "2026-11-20T11:45:00Z",
  }),
  buildSeedVehicle({
    id: "2023-mercedes-gle-450",
    year: 2023,
    make: "Mercedes-Benz",
    model: "GLE",
    trim: "GLE 450 4MATIC AMG Line",
    price: 58400,
    marketAvg: 63900,
    mileage: 19600,
    location: "Dallas, TX",
    drivetrain: "AWD",
    bodyStyle: "SUV",
    fuelType: "Hybrid",
    transmission: "9G-TRONIC 9-Speed Auto",
    engine: "3.0L Inline-6 Turbo + EQ Boost (362 hp)",
    exteriorColor: "Selenite Grey Metallic",
    interiorColor: "Macchiato Beige Nappa Leather",
    paintHex: "#475569",
    vin: "4JGFB5KB3PA941205",
    condition: "Certified Pre-Owned",
    mpgOrRange: "20 City / 25 Hwy MPG",
    dealerName: "Park Cities Star Imports",
    dealerRating: 4.9,
    features: [
      "AMG Line Exterior & Night Package",
      "Dual 12.3\" MBUX Widescreen Displays",
      "Burmester 13-Speaker Surround Audio",
      "AIRMATIC Active Air Suspension",
      "Head-Up Display & Active Steering Assist",
      "Panoramic Power Moonroof",
    ],
    history: { oneOwner: true, cleanTitle: true, accidents: 0, serviceRecords: 5 },
    photoCount: 1,
    imageUrl: "/vehicles/mercedes-gle.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 69950,
    createdAt: "2026-11-19T16:10:00Z",
  }),
  buildSeedVehicle({
    id: "2023-jeep-wrangler-sahara",
    year: 2023,
    make: "Jeep",
    model: "Wrangler",
    trim: "Unlimited Sahara 4xe Plug-In",
    price: 39800,
    marketAvg: 44600,
    mileage: 17300,
    location: "Austin, TX",
    drivetrain: "4WD",
    bodyStyle: "SUV",
    fuelType: "Hybrid",
    transmission: "8-Speed Automatic",
    engine: "2.0L Turbo PHEV (375 hp / 470 lb-ft)",
    exteriorColor: "Sting-Gray Clearcoat",
    interiorColor: "Black McKinley Leather",
    paintHex: "#52525B",
    vin: "1C4JJXP60PW618492",
    condition: "Used",
    mpgOrRange: "49 MPGe Combined",
    dealerName: "Hill Country 4x4 Collective",
    dealerRating: 4.8,
    features: [
      "Sky One-Touch Power Top",
      "Selec-Trac Full-Time 4WD System",
      "Alpine 9-Speaker Premium Audio",
      "Uconnect 8.4\" Navigation & CarPlay",
      "Adaptive Cruise & Forward Collision Warn",
      "Removable Half-Door Trail Package",
    ],
    history: { oneOwner: true, cleanTitle: true, accidents: 0, serviceRecords: 4 },
    photoCount: 1,
    imageUrl: "/vehicles/jeep-wrangler.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 56495,
    createdAt: "2026-11-18T10:30:00Z",
  }),
  buildSeedVehicle({
    id: "2023-porsche-911-carrera",
    year: 2023,
    make: "Porsche",
    model: "911",
    trim: "Carrera Coupe 8-Speed PDK",
    price: 114900,
    marketAvg: 123500,
    mileage: 7400,
    location: "Los Angeles, CA",
    drivetrain: "RWD",
    bodyStyle: "Sports Car",
    fuelType: "Gasoline",
    transmission: "8-Speed Porsche Doppelkupplung (PDK)",
    engine: "3.0L Twin-Turbo Flat-6 (379 hp)",
    exteriorColor: "GT Silver Metallic",
    interiorColor: "Bordeaux Red Full Leather",
    paintHex: "#9CA3AF",
    vin: "WP0AA2A92PS204918",
    condition: "Certified Pre-Owned",
    mpgOrRange: "18 City / 25 Hwy MPG",
    dealerName: "Beverly Hills Stuttgart Motors",
    dealerRating: 5.0,
    features: [
      "Sport Chrono Package w/ Mode Switch",
      "PASM Adaptive Sport Suspension",
      "Bose Surround Sound System",
      "14-Way Power Sport Seats w/ Memory",
      "Matrix Design LED Headlights (PDLS+)",
      "Sport Exhaust System in Silver",
    ],
    history: { oneOwner: true, cleanTitle: true, accidents: 0, serviceRecords: 3 },
    photoCount: 1,
    imageUrl: "/vehicles/porsche-911.jpg",
    photoSource: "Wikimedia Commons (Real Vehicle Photo)",
    msrpNew: 114400,
    createdAt: "2026-11-23T12:00:00Z",
  }),
];

const SEED_INQUIRIES: Inquiry[] = [
  {
    id: "inq-seed-1",
    carId: "2023-kia-ev6-wind-awd",
    carTitle: "2023 Kia EV6 Wind AWD Electric",
    name: "Marcus Bennett",
    email: "marcus.b@example.com",
    phone: "(312) 555-0194",
    message:
      "Is the EV6 still available for a test drive this Saturday? Also wondering if the 800V DC charger adapter is included.",
    preferredContact: "Email",
    createdAt: "2026-11-24T17:20:00Z",
    status: "Dealer Replied",
  },
  {
    id: "inq-seed-2",
    carId: "2021-chevrolet-silverado-1500-rst",
    carTitle: "2021 Chevrolet Silverado 1500 RST 3.0L Duramax 4WD",
    name: "Elena Rostova",
    email: "elena.r@example.com",
    phone: "(773) 555-0148",
    message:
      "Interested in the Duramax Silverado. Can you share the out-the-door quote with IL tax & doc fees?",
    preferredContact: "Phone",
    createdAt: "2026-11-25T10:05:00Z",
    status: "Sent",
  },
];

let resolvedFilePath: string | null = null;

async function ensureStoreFile(): Promise<string> {
  if (resolvedFilePath) {
    return resolvedFilePath;
  }

  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    try {
      await fs.access(PRIMARY_FILE);
    } catch {
      const initial: ConnectLnMotorsStore = {
        cars: SEED_CARS,
        inquiries: SEED_INQUIRIES,
      };
      await fs.writeFile(PRIMARY_FILE, JSON.stringify(initial, null, 2), "utf8");
    }
    resolvedFilePath = PRIMARY_FILE;
    return PRIMARY_FILE;
  } catch {
    try {
      await fs.access(FALLBACK_FILE);
    } catch {
      const initial: ConnectLnMotorsStore = {
        cars: SEED_CARS,
        inquiries: SEED_INQUIRIES,
      };
      await fs.writeFile(FALLBACK_FILE, JSON.stringify(initial, null, 2), "utf8");
    }
    resolvedFilePath = FALLBACK_FILE;
    return FALLBACK_FILE;
  }
}

export async function readStore(): Promise<ConnectLnMotorsStore> {
  const filePath = await ensureStoreFile();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnMotorsStore>;
    const seedById = new Map(SEED_CARS.map((c) => [c.id, c]));
    let cars: Vehicle[] =
      Array.isArray(parsed.cars) && parsed.cars.length > 0
        ? parsed.cars
        : [...SEED_CARS];

    let changed = false;
    const seenIds = new Set<string>();
    cars = cars.map((car) => {
      seenIds.add(car.id);
      const seedMatch = seedById.get(car.id);
      if (
        seedMatch &&
        (!car.imageUrl || !car.photoSource || !car.msrpNew)
      ) {
        changed = true;
        return {
          ...car,
          imageUrl: car.imageUrl || seedMatch.imageUrl,
          photoSource: car.photoSource || seedMatch.photoSource,
          msrpNew: car.msrpNew || seedMatch.msrpNew,
        };
      }
      return car;
    });

    for (const seedCar of SEED_CARS) {
      if (!seenIds.has(seedCar.id)) {
        cars.push(seedCar);
        changed = true;
      }
    }

    const result: ConnectLnMotorsStore = {
      cars,
      inquiries: Array.isArray(parsed.inquiries)
        ? parsed.inquiries
        : SEED_INQUIRIES,
    };

    if (changed) {
      await fs.writeFile(filePath, JSON.stringify(result, null, 2), "utf8").catch(() => {});
    }
    return result;
  } catch {
    return { cars: SEED_CARS, inquiries: SEED_INQUIRIES };
  }
}

async function writeStore(store: ConnectLnMotorsStore): Promise<void> {
  const filePath = await ensureStoreFile();
  await fs.writeFile(filePath, JSON.stringify(store, null, 2), "utf8");
}

export async function getCars(filters: CarFilters = {}): Promise<Vehicle[]> {
  const { cars } = await readStore();
  let result = [...cars];

  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    result = result.filter(
      (c) =>
        `${c.year} ${c.make} ${c.model} ${c.trim}`.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.bodyStyle.toLowerCase().includes(q) ||
        c.fuelType.toLowerCase().includes(q)
    );
  }

  if (filters.make && filters.make !== "All") {
    result = result.filter(
      (c) => c.make.toLowerCase() === filters.make!.toLowerCase()
    );
  }

  if (filters.bodyStyle && filters.bodyStyle !== "All") {
    result = result.filter(
      (c) => c.bodyStyle.toLowerCase() === filters.bodyStyle!.toLowerCase()
    );
  }

  if (filters.maxPrice && Number.isFinite(filters.maxPrice) && filters.maxPrice > 0) {
    result = result.filter((c) => c.price <= filters.maxPrice!);
  }

  if (filters.dealRating && filters.dealRating !== "All") {
    result = result.filter(
      (c) => c.dealRating.toLowerCase() === filters.dealRating!.toLowerCase()
    );
  }

  if (filters.fuelType && filters.fuelType !== "All") {
    result = result.filter(
      (c) => c.fuelType.toLowerCase() === filters.fuelType!.toLowerCase()
    );
  }

  if (filters.drivetrain && filters.drivetrain !== "All") {
    result = result.filter(
      (c) => c.drivetrain.toLowerCase() === filters.drivetrain!.toLowerCase()
    );
  }

  switch (filters.sort) {
    case "price_asc":
      result.sort((a, b) => a.price - b.price);
      break;
    case "price_desc":
      result.sort((a, b) => b.price - a.price);
      break;
    case "mileage_asc":
      result.sort((a, b) => a.mileage - b.mileage);
      break;
    case "year_desc":
      result.sort((a, b) => b.year - a.year);
      break;
    case "savings_desc":
    default:
      result.sort((a, b) => b.savings - a.savings);
      break;
  }

  return result;
}

export async function getCarById(id: string): Promise<Vehicle | null> {
  const { cars } = await readStore();
  return cars.find((c) => c.id === id) ?? null;
}

export interface NewCarListingInput {
  year: number;
  make: string;
  model: string;
  trim: string;
  price: number;
  marketAvg: number;
  mileage: number;
  location: string;
  drivetrain: Vehicle["drivetrain"];
  bodyStyle: Vehicle["bodyStyle"];
  fuelType: Vehicle["fuelType"];
  transmission?: string;
  engine?: string;
  exteriorColor?: string;
  interiorColor?: string;
  paintHex?: string;
  dealerName?: string;
  features?: string[];
}

export async function addCarListing(input: NewCarListingInput): Promise<Vehicle> {
  const store = await readStore();
  const slugBase = `${input.year}-${input.make}-${input.model}-${input.trim}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const id = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

  const { dealRating, savings, savingsPct } = computeDealRating(
    input.price,
    input.marketAvg
  );

  const newVehicle: Vehicle = {
    id,
    year: input.year,
    make: input.make,
    model: input.model,
    trim: input.trim || "Base",
    price: input.price,
    marketAvg: input.marketAvg,
    monthlyEst: estimateMonthlyPayment(input.price),
    mileage: input.mileage,
    location: input.location || "Chicago, IL",
    drivetrain: input.drivetrain,
    bodyStyle: input.bodyStyle,
    fuelType: input.fuelType,
    transmission:
      input.transmission ||
      (input.fuelType === "Electric" ? "1-Speed Direct Drive" : "Automatic"),
    engine:
      input.engine ||
      (input.fuelType === "Electric"
        ? "Dual Motor Electric"
        : "2.5L Fuel-Injected I4"),
    exteriorColor: input.exteriorColor || "Midnight Slate",
    interiorColor: input.interiorColor || "Charcoal Leather",
    paintHex: input.paintHex || "#1E3A8A",
    vin: `1CL${Math.random().toString(36).substring(2, 14).toUpperCase()}`,
    condition: "Used",
    dealRating,
    savings,
    savingsPct,
    mpgOrRange:
      input.fuelType === "Electric" ? "290 mi EPA Range" : "25 City / 32 Hwy MPG",
    dealerName: input.dealerName || "Private Seller · ConnectLn Verified",
    dealerRating: 4.8,
    features:
      input.features && input.features.length > 0
        ? input.features
        : [
            "ConnectLn Verified Inspection",
            "Clean Title Confirmed",
            "Apple CarPlay & Android Auto",
            "Backup Camera & Blind Spot Alert",
          ],
    history: {
      oneOwner: true,
      cleanTitle: true,
      accidents: 0,
      serviceRecords: 4,
    },
    photoCount: 1,
    createdAt: new Date().toISOString(),
  };

  store.cars.unshift(newVehicle);
  await writeStore(store);
  return newVehicle;
}

export async function getInquiries(): Promise<Inquiry[]> {
  const { inquiries } = await readStore();
  return [...inquiries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function addInquiry(
  input: Omit<Inquiry, "id" | "createdAt" | "status">
): Promise<Inquiry> {
  const store = await readStore();
  const inquiry: Inquiry = {
    ...input,
    id: `inq-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    createdAt: new Date().toISOString(),
    status: "Sent",
  };
  store.inquiries.unshift(inquiry);
  await writeStore(store);
  return inquiry;
}
