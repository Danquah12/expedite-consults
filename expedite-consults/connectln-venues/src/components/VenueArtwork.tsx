import React from "react";

export const VENUE_MEDIA: Record<string, { src: string; alt: string }> = {
  v1: {
    src: "/venues/v1.jpg",
    alt: "The Plaza Grand Crystal Ballroom in New York City with gilded ceilings and chandeliers",
  },
  v2: {
    src: "/venues/v2.jpg",
    alt: "Beverly Wilshire Grand Ballroom in Beverly Hills with two-story mezzanine balcony",
  },
  v3: {
    src: "/venues/v3.jpg",
    alt: "The Palmer House Empire Ballroom in downtown Chicago with gilded vaulted ceiling",
  },
  v4: {
    src: "/venues/v4.jpg",
    alt: "Fontainebleau Miami Beach oceanfront resort lawn and illuminated seaside terrace",
  },
  v5: {
    src: "/venues/v5.jpg",
    alt: "The Adolphus Century Ballroom in Dallas with carved walnut paneling and chandeliers",
  },
  v6: {
    src: "/venues/v6.jpg",
    alt: "The St. Regis Buckhead Atlanta luxury resort pool piazza and ballroom facade",
  },
  v7: {
    src: "/venues/v7.jpg",
    alt: "Fairmont Copley Plaza Grand Ballroom in Back Bay Boston with Corinthian marble columns",
  },
  v8: {
    src: "/venues/v8.jpg",
    alt: "The Willard Crystal Ballroom in Washington DC with neoclassical fluted columns and roses",
  },
  v9: {
    src: "/venues/v9.jpg",
    alt: "The Fairmont Nob Hill Venetian Penthouse Ballroom overlooking San Francisco Bay skyline",
  },
  v10: {
    src: "/venues/v10.jpg",
    alt: "The Driskill Maximilian Ballroom in Austin with stained-glass dome and marble columns",
  },
  v11: {
    src: "/venues/v11.jpg",
    alt: "The Olympic Spanish Ballroom in Seattle with Palladian windows and conservatory",
  },
  v12: {
    src: "/venues/v12.jpg",
    alt: "Bellagio luxury Las Vegas resort terrace overlooking illuminated dancing fountains",
  },
  v13: {
    src: "/venues/v13.jpg",
    alt: "The Bellevue Rose Garden oval tiered ballroom above Philadelphia twilight skyline",
  },
  v14: {
    src: "/venues/v14.jpg",
    alt: "The Biltmore chateau estate and conservatory in the Blue Ridge Mountains of Asheville",
  },
  v15: {
    src: "/venues/v15.jpg",
    alt: "The Brown Palace eight-story Florentine onyx hotel atrium in Denver Colorado",
  },
  v16: {
    src: "/venues/v16.jpg",
    alt: "The Hermitage Beaux-Arts Grand Ballroom and colonnade in Nashville Tennessee",
  },
};

export function getVenueImagePath(venueId: string): string {
  return VENUE_MEDIA[venueId]?.src ?? VENUE_MEDIA.v1.src;
}

const OSM_RESORT_IMAGES = ["/venues/v4.jpg", "/venues/v14.jpg", "/venues/v12.jpg", "/venues/v6.jpg"];
const OSM_BALLROOM_IMAGES = ["/venues/v1.jpg", "/venues/v2.jpg", "/venues/v7.jpg"];
const OSM_EVENT_HALL_IMAGES = ["/venues/v9.jpg", "/venues/v13.jpg", "/venues/v15.jpg"];
const OSM_HOTEL_IMAGES = ["/venues/v3.jpg", "/venues/v5.jpg", "/venues/v8.jpg", "/venues/v10.jpg", "/venues/v11.jpg", "/venues/v16.jpg"];

export function getOsmCategoryImagePath(category: string, index = 0): string {
  const lower = category.toLowerCase();
  if (lower.includes("resort")) {
    return OSM_RESORT_IMAGES[index % OSM_RESORT_IMAGES.length];
  }
  if (lower.includes("ballroom")) {
    return OSM_BALLROOM_IMAGES[index % OSM_BALLROOM_IMAGES.length];
  }
  if (lower.includes("conference") || lower.includes("event") || lower.includes("hall")) {
    return OSM_EVENT_HALL_IMAGES[index % OSM_EVENT_HALL_IMAGES.length];
  }
  return OSM_HOTEL_IMAGES[index % OSM_HOTEL_IMAGES.length];
}

interface VenueArtworkProps {
  venueId: string;
  className?: string;
  priority?: boolean;
}

export function VenueArtwork({
  venueId,
  className = "w-full h-full",
  priority = false,
}: VenueArtworkProps) {
  const media = VENUE_MEDIA[venueId] ?? VENUE_MEDIA.v1;

  return (
    <img
      src={media.src}
      alt={media.alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={`object-cover object-center ${className}`}
    />
  );
}
