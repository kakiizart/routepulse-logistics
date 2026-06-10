export const APP_NAME = 'RoutePulse Logistics' as const;

/**
 * Erie, Pennsylvania — the simulated operating region for all sample data.
 * Coordinates point at the warehouse/HQ used as the depot for route optimization.
 */
export const FLEET_HQ = {
  name: 'RoutePulse Erie Distribution Center',
  city: 'Erie',
  state: 'PA',
  country: 'US',
  // Approximate location of a warehouse district near the Erie waterfront.
  latitude: 42.1292,
  longitude: -80.0851,
  timezone: 'America/New_York',
} as const;

export const DEFAULT_SERVICE_TIME_MINUTES = 5;
export const DEFAULT_VEHICLE_CAPACITY_PARCELS = 80;
export const DEFAULT_SHIFT_LENGTH_HOURS = 8;

/**
 * Blended operating cost per mile used when computing the "fuel cost saved" KPI.
 * USD per mile: ~$0.50 fuel (≈$4/gal diesel at ~8 mpg for a class-4 box truck)
 * plus ~$1.10 maintenance, tires, and depreciation.
 */
export const FUEL_COST_USD_PER_MILE = 1.6;
