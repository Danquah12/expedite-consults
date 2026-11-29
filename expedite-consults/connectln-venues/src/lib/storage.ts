import { promises as fs } from "fs";
import path from "path";
import os from "os";
import crypto from "crypto";
import type { ConnectLnStore } from "./types";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

function createSeedData(): ConnectLnStore {
  return {
    venues: [
      {
        id: "v1",
        name: "The Plaza - Grand Ballroom",
        city: "New York",
        state: "NY",
        zipCode: "10019",
        region: "Northeast",
        lat: 40.7644,
        lng: -73.9745,
        address: "768 Fifth Avenue, New York, NY 10019",
        category: "Grand Crystal Ballroom",
        maxGuests: 800,
        rating: 4.9,
        reviewCount: 168,
        basePrice: 18500,
        roomNightRate: 360,
        totalRooms: 80,
        isResort: true,
        tagline: "Iconic Fifth Avenue Crystal Ballroom & Beaux-Arts Foyer",
        description:
          "Overlooking Central Park and Pulitzer Fountain, The Plaza - Grand Ballroom pairs timeless Beaux-Arts gilded ceilings, Baccarat crystal chandeliers, and white-glove culinary artistry for black-tie New York celebrations.",
        amenities: [
          "Private Fifth Avenue Red-Carpet Entrance",
          "Pillarless Gilded Chandelier Ballroom",
          "Terrace Room Cocktail Gallery",
          "80 Luxury Plaza Guest Suites",
          "Michelin-Trained Banquet Brigade",
          "24/7 Valet & VIP Security Concierge",
        ],
        spaces: [
          { name: "Grand Ballroom", capacity: 800, setting: "Indoor Black-Tie" },
          { name: "Terrace Room", capacity: 450, setting: "Ceremony & Cocktails" },
          { name: "Palm Court Atrium", capacity: 220, setting: "Glass-Domed Brunch" },
        ],
        bookedDates: [
          "2026-11-12",
          "2026-11-15",
          "2026-11-20",
          "2026-11-25",
          "2026-12-04",
          "2026-12-11",
          "2026-12-19",
          "2027-01-09",
          "2027-01-22",
        ],
      },
      {
        id: "v2",
        name: "Beverly Wilshire - Grand Ballroom",
        city: "Beverly Hills",
        state: "CA",
        zipCode: "90210",
        region: "West Coast",
        lat: 34.0672,
        lng: -118.4009,
        address: "9500 Wilshire Blvd, Beverly Hills, CA 90210",
        category: "Grand Crystal Ballroom",
        maxGuests: 1200,
        rating: 5,
        reviewCount: 214,
        basePrice: 24000,
        roomNightRate: 440,
        totalRooms: 78,
        isResort: true,
        tagline: "Two-Story Rodeo Drive Ballroom & Mezzanine Balcony",
        description:
          "Steps from Rodeo Drive in ZIP 90210, the Beverly Wilshire Grand Ballroom hosts up to 1,200 guests beneath custom Murano chandeliers, gold-leaf balconies, and concert-grade lighting rigging.",
        amenities: [
          "Two-Story Mezzanine Balcony Overlook",
          "Private Wilshire Motorcourt Valet",
          "Bridal Penthouse Dressing Suite",
          "78 Luxury Suites & Cabanas",
          "Concert-Grade Acoustic Sound Rigging",
          "Private Pastry & Sommelier Kitchen",
        ],
        spaces: [
          { name: "The Grand Ballroom", capacity: 1200, setting: "Two-Tier Crystal Hall" },
          { name: "Le Grand Trianon", capacity: 420, setting: "Cocktail Gallery" },
          { name: "Poolside Palm Terrace", capacity: 300, setting: "Open-Air Reception" },
        ],
        bookedDates: [
          "2026-11-08",
          "2026-11-14",
          "2026-11-22",
          "2026-11-28",
          "2026-12-06",
          "2026-12-18",
          "2027-01-15",
        ],
      },
      {
        id: "v3",
        name: "The Palmer House - Empire Ballroom",
        city: "Chicago",
        state: "IL",
        zipCode: "60603",
        region: "Midwest",
        lat: 41.8806,
        lng: -87.6275,
        address: "17 E Monroe St, Chicago, IL 60603",
        category: "Historic Hotel Ballroom",
        maxGuests: 900,
        rating: 4.8,
        reviewCount: 184,
        basePrice: 16500,
        roomNightRate: 310,
        totalRooms: 120,
        isResort: false,
        tagline: "24-Karat Gold-Leaf Ceiling Frescoes in Downtown Chicago",
        description:
          "A National Historic Landmark in the Chicago Loop (60603), The Palmer House Empire Ballroom dazzles with Louis Tiffany bronze sconces, frescoed barrel-vault ceilings, and grand dual staircases.",
        amenities: [
          "Tiffany Bronze Peacock Doors",
          "24K Gold-Leaf Frescoed Lobby",
          "120 Contiguous Guest Room Block",
          "Grand Mezzanine Champagne Foyer",
          "Custom Rigging & Uplighting",
          "Dedicated Chicago Banquet Director",
        ],
        spaces: [
          { name: "Grand & State Ballroom", capacity: 900, setting: "Historic Gilded Hall" },
          { name: "Empire Room", capacity: 480, setting: "Gold-Leaf Dinner" },
          { name: "Red Lacquer Room", capacity: 350, setting: "Ceremony Salon" },
        ],
        bookedDates: ["2026-11-10", "2026-11-16", "2026-11-24", "2026-12-05", "2026-12-12"],
      },
      {
        id: "v4",
        name: "Fontainebleau - Sparkle Ballroom",
        city: "Miami Beach",
        state: "FL",
        zipCode: "33140",
        region: "Southeast",
        lat: 25.8178,
        lng: -80.1228,
        address: "4441 Collins Ave, Miami Beach, FL 33140",
        category: "Waterfront & Resort Ballroom",
        maxGuests: 1100,
        rating: 4.9,
        reviewCount: 163,
        basePrice: 21000,
        roomNightRate: 390,
        totalRooms: 140,
        isResort: true,
        tagline: "Oceanfront Collins Avenue Ballroom & Bowtie Marble Foyer",
        description:
          "Iconic Miami Beach resort grandeur in ZIP 33140 pairing Atlantic Ocean ceremony lawns with a pillarless 1,100-guest ballroom, programmable LED crystal fixtures, and beachfront cabanas.",
        amenities: [
          "Private Atlantic Oceanfront Lawn",
          "30,000 Sq Ft Pillarless Ballroom",
          "140 Ocean-View Guest Suites",
          "Lapis Spa Bridal Suite Access",
          "Late-Night Soundproof After-Party Club",
        ],
        spaces: [
          { name: "Sparkle Grand Ballroom", capacity: 1100, setting: "Resort Gala Hall" },
          { name: "Ocean Lawn Terrace", capacity: 550, setting: "Coastal Ceremony" },
        ],
        bookedDates: ["2026-11-11", "2026-11-19", "2026-11-27", "2026-12-14"],
      },
      {
        id: "v5",
        name: "The Adolphus - Century Ballroom",
        city: "Dallas",
        state: "TX",
        zipCode: "75202",
        region: "Southwest",
        lat: 32.7803,
        lng: -96.7988,
        address: "1321 Commerce St, Dallas, TX 75202",
        category: "Historic Hotel Ballroom",
        maxGuests: 750,
        rating: 4.8,
        reviewCount: 138,
        basePrice: 14200,
        roomNightRate: 280,
        totalRooms: 95,
        isResort: false,
        tagline: "Beaux-Arts Texas Landmark with 19th-Floor Ballroom Views",
        description:
          "Built in 1912 in Downtown Dallas (75202), The Adolphus Century Ballroom showcases hand-carved walnut wainscoting, massive arched windows, and white-glove Southern hospitality.",
        amenities: [
          "19th-Floor Skyline Pre-Function Gallery",
          "Rooftop Pool & Terrace Welcome Event",
          "95 Historic Boutique Suites",
          "In-House French Bakery & Sommelier",
        ],
        spaces: [
          { name: "Century Ballroom", capacity: 750, setting: "Beaux-Arts Grand Hall" },
          { name: "Governor's Salon", capacity: 280, setting: "Intimate Vows" },
        ],
        bookedDates: ["2026-11-09", "2026-11-21", "2026-12-08", "2026-12-23"],
      },
      {
        id: "v6",
        name: "The St. Regis - Astor Ballroom",
        city: "Atlanta",
        state: "GA",
        zipCode: "30305",
        region: "Southeast",
        lat: 33.8414,
        lng: -84.3806,
        address: "88 West Paces Ferry Rd NW, Atlanta, GA 30305",
        category: "Grand Crystal Ballroom",
        maxGuests: 650,
        rating: 4.9,
        reviewCount: 149,
        basePrice: 15800,
        roomNightRate: 340,
        totalRooms: 85,
        isResort: true,
        tagline: "Buckhead Classical Elegance, Pool Piazza & Astor Ballroom",
        description:
          "Located in Atlanta's prestigious Buckhead neighborhood (30305), The St. Regis Astor Ballroom pairs Waterford crystal chandeliers, a grand sweeping staircase, and a Mediterranean pool piazza.",
        amenities: [
          "Grand Sweeping Marble Staircase",
          "Poolside Piazza Ceremony Terrace",
          "St. Regis Butler Service",
          "85 Buckhead Luxury Guest Rooms",
        ],
        spaces: [
          { name: "Astor Grand Ballroom", capacity: 650, setting: "Crystal Ballroom" },
          { name: "Grand Terrace", capacity: 320, setting: "Garden Piazza" },
        ],
        bookedDates: ["2026-11-13", "2026-11-26", "2026-12-10"],
      },
      {
        id: "v7",
        name: "Fairmont Copley - Grand Ballroom",
        city: "Boston",
        state: "MA",
        zipCode: "02116",
        region: "Northeast",
        lat: 42.349,
        lng: -71.0762,
        address: "138 St James Ave, Boston, MA 02116",
        category: "Historic Hotel Ballroom",
        maxGuests: 850,
        rating: 4.9,
        reviewCount: 161,
        basePrice: 17400,
        roomNightRate: 335,
        totalRooms: 110,
        isResort: false,
        tagline: "Back Bay Copley Square Landmark with 30-Foot Gold Ceilings",
        description:
          "Presiding over Copley Square in Boston (02116), the Fairmont Grand Ballroom features gilded Corinthian columns, Empire mirrors, and Peacocks Alley reception promenades.",
        amenities: [
          "Peacock Alley Cocktail Promenade",
          "30-Foot Coffered Gilded Ceilings",
          "110 Back Bay Guest Suites",
          "Private Copley Plaza Valet",
        ],
        spaces: [
          { name: "Grand Ballroom", capacity: 850, setting: "Gilded Back Bay Hall" },
          { name: "Oval Room", capacity: 360, setting: "Ceiling-Fresco Reception" },
        ],
        bookedDates: ["2026-11-07", "2026-11-21", "2026-12-12"],
      },
      {
        id: "v8",
        name: "The Willard - Crystal Ballroom",
        city: "Washington",
        state: "DC",
        zipCode: "20004",
        region: "Mid-Atlantic",
        lat: 38.8968,
        lng: -77.0324,
        address: "1401 Pennsylvania Ave NW, Washington, DC 20004",
        category: "Historic Hotel Ballroom",
        maxGuests: 700,
        rating: 4.9,
        reviewCount: 172,
        basePrice: 16900,
        roomNightRate: 350,
        totalRooms: 105,
        isResort: false,
        tagline: "Pennsylvania Avenue Presidential Grandeur Steps from the White House",
        description:
          "Hosting presidents and global galas for over two centuries in DC (20004), The Willard Crystal Ballroom offers mosaic-tiled foyers, European crystal chandeliers, and diplomatic-level service.",
        amenities: [
          "Presidential Pennsylvania Ave Entrance",
          "Courtyard Tentable Garden",
          "105 Capital Heritage Suites",
          "Protocol & VIP Valet Coordination",
        ],
        spaces: [
          { name: "Grand Crystal Ballroom", capacity: 700, setting: "Diplomatic Ballroom" },
          { name: "Peacock Alley & Courtyard", capacity: 300, setting: "Cocktail Reception" },
        ],
        bookedDates: ["2026-11-14", "2026-11-28", "2026-12-05"],
      },
      {
        id: "v9",
        name: "The Fairmont - Venetian Ballroom",
        city: "San Francisco",
        state: "CA",
        zipCode: "94108",
        region: "West Coast",
        lat: 37.7924,
        lng: -122.4102,
        address: "950 Mason St, Nob Hill, San Francisco, CA 94108",
        category: "Skyline & Penthouse Ballroom",
        maxGuests: 680,
        rating: 4.8,
        reviewCount: 141,
        basePrice: 19200,
        roomNightRate: 380,
        totalRooms: 90,
        isResort: true,
        tagline: "Nob Hill Crown Room Skyline & Gold Ballroom Murals",
        description:
          "Perched atop Nob Hill (94108) with panoramic San Francisco Bay & Golden Gate views, The Fairmont blends historic gold-leaf ceiling murals with iconic rooftop glass pavilions.",
        amenities: [
          "Panoramic Bay & Skyline Pavilion",
          "Nob Hill Cable Car Photo Backdrop",
          "90 Penthouse & Tower Rooms",
          "Sonoma & Napa Sommelier Cellar",
        ],
        spaces: [
          { name: "Venetian Grand Ballroom", capacity: 680, setting: "Historic Nob Hill Hall" },
          { name: "Crown Room Skyline", capacity: 320, setting: "Penthouse View" },
        ],
        bookedDates: ["2026-11-15", "2026-11-22", "2026-12-19"],
      },
      {
        id: "v10",
        name: "The Driskill - Maximilian Ballroom",
        city: "Austin",
        state: "TX",
        zipCode: "78701",
        region: "Southwest",
        lat: 30.2683,
        lng: -97.7417,
        address: "604 Brazos St, Austin, TX 78701",
        category: "Historic Hotel Ballroom",
        maxGuests: 550,
        rating: 4.8,
        reviewCount: 118,
        basePrice: 12800,
        roomNightRate: 270,
        totalRooms: 75,
        isResort: false,
        tagline: "1886 Romanesque Revival Ballroom in Downtown Austin",
        description:
          "An Austin architectural crown jewel in ZIP 78701 featuring stained-glass ceiling domes, marble columns, and the famous 1886 Mezzanine overlooking Brazos Street.",
        amenities: [
          "Stained-Glass Domed Ceiling",
          "Mezzanine Bridal Balcony",
          "75 Historic Austin Guest Rooms",
          "Live Texas Hill Country Jazz Setup",
        ],
        spaces: [
          { name: "Maximilian Ballroom", capacity: 550, setting: "Romanesque Ballroom" },
          { name: "The Driskill Mezzanine", capacity: 250, setting: "Cocktail Rotunda" },
        ],
        bookedDates: ["2026-11-10", "2026-11-29", "2026-12-11"],
      },
      {
        id: "v11",
        name: "The Olympic - Spanish Ballroom",
        city: "Seattle",
        state: "WA",
        zipCode: "98101",
        region: "West Coast",
        lat: 47.608,
        lng: -122.3346,
        address: "411 University St, Seattle, WA 98101",
        category: "Grand Crystal Ballroom",
        maxGuests: 620,
        rating: 4.9,
        reviewCount: 127,
        basePrice: 14900,
        roomNightRate: 300,
        totalRooms: 85,
        isResort: false,
        tagline: "Pacific Northwest Renaissance Ballroom & Glass Conservatory",
        description:
          "In the heart of Downtown Seattle (98101), the Spanish Ballroom features soaring arched Palladian windows, bespoke crystal sconces, and an adjacent glass-enclosed Garden Lounge.",
        amenities: [
          "Arched 25-Foot Palladian Windows",
          "Glass Conservatory Cocktail Lounge",
          "85 Downtown Seattle Guest Suites",
          "Pacific Northwest Wild-Caught Catering",
        ],
        spaces: [
          { name: "Spanish Grand Ballroom", capacity: 620, setting: "Renaissance Ballroom" },
          { name: "Olympic Garden Lounge", capacity: 240, setting: "Glass Conservatory" },
        ],
        bookedDates: ["2026-11-12", "2026-11-26", "2026-12-18"],
      },
      {
        id: "v12",
        name: "Bellagio - Grand Ballroom",
        city: "Las Vegas",
        state: "NV",
        zipCode: "89109",
        region: "West Coast",
        lat: 36.1126,
        lng: -115.1767,
        address: "3600 S Las Vegas Blvd, Las Vegas, NV 89109",
        category: "Waterfront & Resort Ballroom",
        maxGuests: 1500,
        rating: 4.9,
        reviewCount: 242,
        basePrice: 26500,
        roomNightRate: 360,
        totalRooms: 200,
        isResort: true,
        tagline: "Fountain-View Grand Ballroom & Conservatory Gala Suites",
        description:
          "Overlooking the iconic choreographed fountains in Las Vegas (89109), Bellagio's 45,000 sq ft Grand Ballroom supports mega-scale floral pavilions, pyrotechnics, and 200+ guest suites.",
        amenities: [
          "Private Fountain-View Reception Terrace",
          "45,000 Sq Ft Truss & Rigging Ballroom",
          "200 Resort Tower Guest Suites",
          "World-Class Strip Entertainment Concierge",
        ],
        spaces: [
          { name: "Bellagio Grand Ballroom", capacity: 1500, setting: "Mega Resort Ballroom" },
          { name: "Terrazza di Sogno", capacity: 350, setting: "Fountain Overlook" },
        ],
        bookedDates: ["2026-11-14", "2026-11-21", "2026-12-31"],
      },
      {
        id: "v13",
        name: "The Bellevue - Rose Garden Ballroom",
        city: "Philadelphia",
        state: "PA",
        zipCode: "19102",
        region: "Mid-Atlantic",
        lat: 39.9491,
        lng: -75.1649,
        address: "200 S Broad St, Philadelphia, PA 19102",
        category: "Skyline & Penthouse Ballroom",
        maxGuests: 820,
        rating: 4.8,
        reviewCount: 135,
        basePrice: 15200,
        roomNightRate: 295,
        totalRooms: 90,
        isResort: false,
        tagline: "19th-Floor Avenue of the Arts Ballroom & Wrap-Around Balconies",
        description:
          "A Philadelphia icon on South Broad Street (19102) boasting a dramatic oval tiered ballroom, ornate gilded balconies, and sweeping Center City skyline vistas.",
        amenities: [
          "19th-Floor Oval Tiered Ballroom",
          "Skyline Conservatory Pre-Function Lounge",
          "90 Center City Luxury Rooms",
          "Broad Street Historic Marquee Entry",
        ],
        spaces: [
          { name: "The Grand Ballroom", capacity: 820, setting: "Oval Balcony Ballroom" },
          { name: "XIX Penthouse Lounge", capacity: 280, setting: "Skyline Cocktails" },
        ],
        bookedDates: ["2026-11-08", "2026-11-20", "2026-12-06"],
      },
      {
        id: "v14",
        name: "The Biltmore - Royal Ballroom",
        city: "Asheville",
        state: "NC",
        zipCode: "28803",
        region: "Southeast",
        lat: 35.5406,
        lng: -82.5523,
        address: "1 Lodge Street, Asheville, NC 28803",
        category: "Waterfront & Resort Ballroom",
        maxGuests: 600,
        rating: 4.8,
        reviewCount: 152,
        basePrice: 14500,
        roomNightRate: 310,
        totalRooms: 120,
        isResort: true,
        tagline: "Gilded-Age Glass Conservatory & Blue Ridge Ballroom",
        description:
          "Set across 8,000 acres in Asheville (28803), The Biltmore Royal Ballroom pairs Blue Ridge Mountain vistas, soaring stone fireplaces, and estate winery vintages.",
        amenities: [
          "40-Ft Arched Glass Conservatory",
          "Private Estate Winery Cellar",
          "120 Historic Inn Guest Rooms",
          "Italian Terrace Candlelight Ceremony",
        ],
        spaces: [
          { name: "Royal Estate Ballroom", capacity: 600, setting: "Estate Grand Hall" },
          { name: "Italian Rose Terrace", capacity: 280, setting: "Mountain Overlook" },
        ],
        bookedDates: ["2026-11-10", "2026-11-16", "2026-11-24"],
      },
      {
        id: "v15",
        name: "The Brown Palace - Grand Ballroom",
        city: "Denver",
        state: "CO",
        zipCode: "80202",
        region: "Southwest",
        lat: 39.744,
        lng: -104.9876,
        address: "321 17th St, Denver, CO 80202",
        category: "Historic Hotel Ballroom",
        maxGuests: 580,
        rating: 4.8,
        reviewCount: 124,
        basePrice: 13400,
        roomNightRate: 285,
        totalRooms: 85,
        isResort: false,
        tagline: "Eight-Story Stained-Glass Atrium & Rocky Mountain Grandeur",
        description:
          "Operating continuously since 1892 in Downtown Denver (80202), The Brown Palace offers a dramatic eight-story onyx atrium and gilded neoclassical ballroom.",
        amenities: [
          "8-Story Florentine Atrium Rotunda",
          "Private Champagne Sabering Ceremony",
          "85 Downtown Denver Suites",
          "High-Altitude Floral Climate Control",
        ],
        spaces: [
          { name: "Grand Ballroom", capacity: 580, setting: "Neoclassical Ballroom" },
          { name: "Atrium Lobby Balcony", capacity: 300, setting: "Stained-Glass Cocktails" },
        ],
        bookedDates: ["2026-11-13", "2026-11-27", "2026-12-12"],
      },
      {
        id: "v16",
        name: "The Hermitage - Veranda Ballroom",
        city: "Nashville",
        state: "TN",
        zipCode: "37219",
        region: "Southeast",
        lat: 36.1642,
        lng: -86.7825,
        address: "231 6th Ave N, Nashville, TN 37219",
        category: "Historic Hotel Ballroom",
        maxGuests: 500,
        rating: 4.9,
        reviewCount: 131,
        basePrice: 12500,
        roomNightRate: 275,
        totalRooms: 70,
        isResort: false,
        tagline: "Beaux-Arts Beaux Veranda & Grand Stained-Glass Ballroom",
        description:
          "Nashville's original five-star landmark in ZIP 37219 features hand-painted coffered ceilings, Tennessee marble columns, and acoustic perfection for live band celebrations.",
        amenities: [
          "Hand-Painted Beaux-Arts Ceiling",
          "Acoustic Live-Music Stage Rigging",
          "70 Capitol District Guest Suites",
          "Farm-to-Table Tennessee Estate Menu",
        ],
        spaces: [
          { name: "Grand Ballroom", capacity: 500, setting: "Beaux-Arts Ballroom" },
          { name: "The Veranda Loggia", capacity: 220, setting: "Arched Colonnade" },
        ],
        bookedDates: ["2026-11-11", "2026-11-20", "2026-12-04"],
      },
    ],
    packages: [
      {
        id: "pkg-gold",
        name: "Royal Heritage Gold",
        tier: "Signature",
        price: 28000,
        idealGuests: "250 – 600 Guests",
        badge: "Most Popular",
        summary:
          "Complete 2-day US ballroom buyout access with bespoke floral architecture, welcome cocktail hour, black-tie dinner, and dedicated ConnectLn concierge.",
        inclusions: [
          "Full Ballroom Rental for Welcome Soiree, Ceremony & Gala Reception",
          "Bespoke Chandelier & Head-Table Floral Styling",
          "5-Course Plated Gourmet Dinner + Late-Night Tasting Stations",
          "Concert-Grade Acoustic Sound, Lighting & Truss Setup",
          "Dedicated Hospitality Desk & Airport Chauffeur Transfers",
        ],
      },
      {
        id: "pkg-platinum",
        name: "Grand Gala Platinum",
        tier: "Royal",
        price: 42000,
        idealGuests: "600 – 1,500 Guests",
        badge: "All-Inclusive Luxury",
        summary:
          "Our pinnacle weekend ballroom production featuring suspended floral installations, live symphony & DJ production, and Michelin-trained culinary curation.",
        inclusions: [
          "Exclusive 3-Day Ballroom & Foyer Takeover",
          "Custom Suspended Floral Canopy & Cold-Spark Grand Entrance",
          "7-Course Tasting Banquet + Sommelier Champagne & Craft Bars",
          "Live String Quartet, 10-Piece Band & Lighting Design",
          "Personal Wedding Butler Brigade & VIP Security Detail",
        ],
      },
      {
        id: "pkg-intimate",
        name: "Intimate Luxury",
        tier: "Intimate",
        price: 18500,
        idealGuests: "80 – 250 Guests",
        badge: "Curated Boutique",
        summary:
          "Designed for close-knit US ballroom celebrations with candlelit salon dining, editorial florals, and elevated boutique hospitality.",
        inclusions: [
          "1-Day Boutique Salon + Grand Ballroom Celebration",
          "Editorial Candlelit Floral Tablescape Styling",
          "4-Course Curated Tasting Menu & Signature Cocktail Hour",
          "Ambient Acoustic Audio & Warm Architectural Uplighting",
          "On-Site Event Director & Guest Welcome Gift Suites",
        ],
      },
    ],
    vendors: [
      {
        id: "vnd-1",
        name: "Vance & Mercer Cinematography",
        category: "Photography",
        city: "New York, NY",
        rating: 4.9,
        reviewCount: 94,
        startingPrice: 8500,
        experienceYears: 12,
        specialty: "35mm Film & 4K Editorial Wedding Cinema and Ballroom Portraits",
        portfolioTag: "Featured in Vogue Weddings",
      },
      {
        id: "vnd-2",
        name: "Atelier Botanica Design",
        category: "Beverly Hills, CA".includes("CA") ? "Decor & Floral" : "Decor & Floral",
        city: "Beverly Hills, CA",
        rating: 5.0,
        reviewCount: 126,
        startingPrice: 12500,
        experienceYears: 14,
        specialty: "Suspended Ballroom Floral Canopies, Orchids & Candle Scapes",
        portfolioTag: "200+ Luxury Ballroom Weddings",
      },
      {
        id: "vnd-3",
        name: "Maison Lumiere Culinary",
        category: "Catering",
        city: "Chicago, IL",
        rating: 4.9,
        reviewCount: 158,
        startingPrice: 14000,
        experienceYears: 19,
        specialty: "Michelin-Caliber Plated Tasting Menus & Sommelier Pairings",
        portfolioTag: "James Beard Honoree Team",
      },
      {
        id: "vnd-4",
        name: "Celeste Laurent Bridal Atelier",
        category: "Bridal & Makeup",
        city: "Miami Beach, FL",
        rating: 4.8,
        reviewCount: 89,
        startingPrice: 4200,
        experienceYears: 9,
        specialty: "Red-Carpet Airbrush Bridal Glow & Couture Styling",
        portfolioTag: "Celebrity Editorial Artist",
      },
      {
        id: "vnd-5",
        name: "Astor Chamber & DJ Collective",
        category: "Entertainment",
        city: "Boston, MA",
        rating: 4.9,
        reviewCount: 76,
        startingPrice: 9500,
        experienceYears: 11,
        specialty: "Live String Quartet, Jazz Ensemble & Ballroom After-Party",
        portfolioTag: "Nationwide Touring Collective",
      },
      {
        id: "vnd-6",
        name: "Sterling Fine Art Studio",
        category: "Photography",
        city: "Washington, DC",
        rating: 4.8,
        reviewCount: 72,
        startingPrice: 7800,
        experienceYears: 10,
        specialty: "Fine-Art Documentary & Historic Landmark Ballroom Coverage",
        portfolioTag: "Award-Winning Storytellers",
      },
    ],
    offers: [
      {
        id: "off-1",
        code: "FULLPAY5",
        title: "5% Instant Savings on 100% Slot Lock",
        subtitle:
          "Complete full payment at slot confirmation and unlock an instant 5% reduction on total ballroom package & room block costs.",
        discountLabel: "SAVE 5% EXTRA",
        validTill: "March 31, 2027",
        applicableOn: "All 16 US Verified Ballrooms",
        terms: [
          "Automatically applied when selecting 100% Full Pay at checkout.",
          "Includes full ConnectLn Redlock guarantee & complimentary priority tasting.",
        ],
      },
      {
        id: "off-2",
        code: "PENTHOUSESUITE26",
        title: "Complimentary Bridal Penthouse Suite (2 Nights)",
        subtitle:
          "Book 35+ guest rooms in New York (10019), Beverly Hills (90210), or Chicago (60603) and enjoy an upgraded penthouse suite.",
        discountLabel: "WORTH $4,500",
        validTill: "January 31, 2027",
        applicableOn: "Flagship US Crystal Ballrooms",
        terms: [
          "Valid on bookings made with Royal Heritage Gold or Grand Gala Platinum packages.",
          "Includes 4 PM late checkout and private black-car airport pickup.",
        ],
      },
      {
        id: "off-3",
        code: "MIDWEEK20",
        title: "20% Off Sunday–Wednesday US Ballroom Buyouts",
        subtitle:
          "Exclusive seasonal privileges across Dallas (75202), Austin (78701), Nashville (37219), and Asheville (28803).",
        discountLabel: "20% OFF VENUE",
        validTill: "September 30, 2027",
        applicableOn: "All Historic & Resort US Ballrooms",
        terms: [
          "Applicable for Sunday–Wednesday celebration dates.",
          "Includes complimentary architectural uplighting package.",
        ],
      },
    ],
    blogPosts: [
      {
        id: "blog-1",
        slug: "how-redlock-prevents-double-booked-wedding-dates",
        title: "How Distributed Slot Locking Protects Peak US Ballroom Dates",
        category: "Technology & Trust",
        readTime: "4 min read",
        publishedAt: "November 12, 2026",
        author: "Marcus Vance, Head of Venue Operations",
        excerpt:
          "During peak US wedding weekends, two couples often pursue the same flagship ballroom simultaneously. Here is how ConnectLn Venues eliminates double-booking anxiety forever.",
        content: [
          "Every peak wedding season brings extraordinary demand for iconic US ballrooms across New York (10019), Beverly Hills (90210), Chicago (60603), and Miami Beach (33140).",
          "The ConnectLn Redlock Slot Engine solves date conflicts with atomic, cryptographically verifiable date locking the instant your 25% deposit or full payment is confirmed.",
          "If two couples click Pay for the exact same date within milliseconds of each other, only the first atomic transaction succeeds while the second receives an instant conflict alert.",
        ],
      },
      {
        id: "blog-2",
        slug: "searching-us-ballrooms-by-zip-code",
        title: "Why Searching Ballrooms by US ZIP Code Saves Weeks of Venue Tours",
        category: "Planning Guides",
        readTime: "5 min read",
        publishedAt: "November 04, 2026",
        author: "Claire Sterling, Senior Ballroom Curator",
        excerpt:
          "How radius-based ZIP code filtering helps couples compare guest capacities, hotel room blocks, and airport proximity across the United States.",
        content: [
          "Whether your guests are flying into JFK (10019), LAX (90210), O'Hare (60603), or DFW (75202), searching by your ceremony or airport ZIP code immediately reveals ballrooms ranked by true mileage.",
          "With ConnectLn Venues, you can set a 50-mile, 100-mile, or 250-mile radius—or compare all 16 flagship US ballrooms nationwide sorted by distance from any 5-digit ZIP.",
        ],
      },
      {
        id: "blog-3",
        slug: "mastering-wedding-room-blocks-and-venue-tax",
        title: "Mastering Room Blocks, Venue Taxes & 25% Deposit Milestones",
        category: "Budget & Planning",
        readTime: "5 min read",
        publishedAt: "October 22, 2026",
        author: "Elena Bennett, Financial Concierge",
        excerpt:
          "A transparent breakdown of how luxury ballroom packages, contiguous room blocks, 8.875% Local & Venue Tax, and 25% advance deposits work.",
        content: [
          "Luxury ballroom budgeting shouldn't hide behind opaque service surprises. On ConnectLn Venues, every package combines your ballroom fee and room block into a clear USD subtotal with exact 8.875% Local & Venue Tax itemized upfront.",
          "Most couples lock their dream date using our 25% Advance option—securing the ballroom 6 to 12 months ahead while keeping 75% of capital liquid until 15 days before the celebration.",
        ],
      },
    ],
    bookings: [
      {
        id: "CLN-2026-8841",
        redlockToken: "redlock:v1:2026-11-12:9f4a21c8",
        venueId: "v1",
        venueName: "The Plaza - Grand Ballroom",
        venueCity: "New York, NY 10019",
        date: "2026-11-12",
        packageId: "pkg-gold",
        packageName: "Royal Heritage Gold",
        packagePrice: 28000,
        roomsCount: 25,
        nightsCount: 2,
        roomsCost: 18000,
        taxAmount: 4083,
        discountAmount: 0,
        totalCost: 50083,
        paymentOption: "advance25",
        amountPaidNow: 12521,
        remainingBalance: 37562,
        coupleName: "Julian & Clara Bennett",
        email: "julian.bennett@example.com",
        phone: "+1 (212) 555-0194",
        eventType: "Black-Tie Wedding & Reception",
        status: "LOCKED_CONFIRMED",
        createdAt: "2026-10-14T11:20:00.000Z",
      },
    ],
    inquiries: [],
    users: [
      {
        id: "usr-demo",
        name: "Hannah & Liam Parker",
        email: "couple@connectln.app",
        phone: "+1 (310) 555-0188",
        passwordHash: hashPassword("ConnectLn@2026"),
        role: "couple",
        createdAt: "2026-10-01T10:00:00.000Z",
      },
    ],
  };
}

let writeQueue: Promise<unknown> = Promise.resolve();
let activeDataFilePath: string | null = null;

async function resolveDataPath(): Promise<string> {
  if (activeDataFilePath) return activeDataFilePath;

  const primaryDir = path.join(process.cwd(), ".data");
  const primaryFile = path.join(primaryDir, "connectln-venues.json");
  try {
    await fs.mkdir(primaryDir, { recursive: true });
    await fs.access(primaryDir, fs.constants.W_OK);
    activeDataFilePath = primaryFile;
    return primaryFile;
  } catch {
    const fallbackFile = path.join(os.tmpdir(), "connectln-venues.json");
    activeDataFilePath = fallbackFile;
    return fallbackFile;
  }
}

export async function readStore(): Promise<ConnectLnStore> {
  const filePath = await resolveDataPath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as ConnectLnStore;
    if (!parsed || !Array.isArray(parsed.venues)) {
      throw new Error("Invalid store shape");
    }
    return parsed;
  } catch {
    const seeded = createSeedData();
    await fs.writeFile(filePath, JSON.stringify(seeded, null, 2), "utf-8");
    return seeded;
  }
}

export async function withStoreLock<T>(
  mutator: (store: ConnectLnStore) => Promise<{ store: ConnectLnStore; result: T }> | { store: ConnectLnStore; result: T }
): Promise<T> {
  const operation = writeQueue.then(async () => {
    const current = await readStore();
    const { store: updated, result } = await mutator(current);
    const filePath = await resolveDataPath();
    await fs.writeFile(filePath, JSON.stringify(updated, null, 2), "utf-8");
    return result;
  });

  writeQueue = operation.catch(() => undefined);
  return operation;
}

export function hashUserPassword(password: string): string {
  return hashPassword(password);
}
