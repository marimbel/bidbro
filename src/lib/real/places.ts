// Bay Area coverage for local search (starting region). Coordinates are city centers.
export const BAY_AREA_CITIES: { name: string; lat: number; lng: number }[] = [
  { name: "San Francisco", lat: 37.7749, lng: -122.4194 }, { name: "Oakland", lat: 37.8044, lng: -122.2712 },
  { name: "San Jose", lat: 37.3382, lng: -121.8863 }, { name: "Berkeley", lat: 37.8715, lng: -122.273 },
  { name: "Hayward", lat: 37.6688, lng: -122.0808 }, { name: "Fremont", lat: 37.5485, lng: -121.9886 },
  { name: "San Leandro", lat: 37.7249, lng: -122.1561 }, { name: "Castro Valley", lat: 37.6941, lng: -122.0864 },
  { name: "Union City", lat: 37.5934, lng: -122.0439 }, { name: "Walnut Creek", lat: 37.9101, lng: -122.0652 },
  { name: "Concord", lat: 37.978, lng: -122.0311 }, { name: "Pleasanton", lat: 37.6624, lng: -121.8747 },
  { name: "Livermore", lat: 37.6819, lng: -121.768 }, { name: "Dublin", lat: 37.7022, lng: -121.9358 },
  { name: "San Mateo", lat: 37.563, lng: -122.3255 }, { name: "Redwood City", lat: 37.4852, lng: -122.2364 },
  { name: "Palo Alto", lat: 37.4419, lng: -122.143 }, { name: "Mountain View", lat: 37.3861, lng: -122.0839 },
  { name: "Sunnyvale", lat: 37.3688, lng: -122.0363 }, { name: "Santa Clara", lat: 37.3541, lng: -121.9552 },
  { name: "Daly City", lat: 37.6879, lng: -122.4702 }, { name: "San Rafael", lat: 37.9735, lng: -122.5311 },
  { name: "Richmond", lat: 37.9358, lng: -122.3477 }, { name: "Alameda", lat: 37.7652, lng: -122.2416 },
];
export const DEFAULT_CITY = BAY_AREA_CITIES.find((c) => c.name === "Hayward")!;
export const cityByName = (n?: string) => BAY_AREA_CITIES.find((c) => c.name.toLowerCase() === n?.trim().toLowerCase());

export const TRADES = [
  "General contractor", "Interior designer", "Kitchen remodeler", "Bathroom remodeler", "Roofer", "Carpenter", "Cabinet maker",
  "Electrician", "Plumber", "Painter", "Flooring installer", "Tile setter", "Countertop fabricator", "Landscape designer",
  "Architect", "Home stager", "Furniture maker / artisan", "Window and door installer", "HVAC contractor", "Concrete contractor",
];

export const VENDOR_TYPES = ["Tile showroom", "Lighting store", "Cabinet showroom", "Stone and countertop yard", "Furniture store", "Lumber yard", "Plumbing fixtures showroom", "Paint store", "Salvage and reclaimed materials"];
