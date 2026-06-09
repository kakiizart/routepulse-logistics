/**
 * Stable, readable identifiers used across all demo data so cross-references stay obvious
 * when reading the JSON. Production swaps these for Postgres `uuid` values; the type system
 * treats both as `UUID` (a string alias), so consumers don't care.
 */

export const SEED_DRIVER_IDS = {
  marcus: 'drv-marcus-johnson',
  sarah: 'drv-sarah-chen',
  david: 'drv-david-kim',
  elena: 'drv-elena-rodriguez',
  james: 'drv-james-carter',
} as const;

export const SEED_VEHICLE_IDS = {
  truck04: 'veh-truck-04',
  truck12: 'veh-truck-12',
  truck18: 'veh-truck-18',
  truck21: 'veh-truck-21',
  truck27: 'veh-truck-27',
} as const;

export const SEED_CUSTOMER_IDS = {
  bayfrontMedical: 'cust-bayfront-medical',
  erieDental: 'cust-erie-dental',
  presqueIslePharmacy: 'cust-presque-isle-pharmacy',
  lakeviewClinic: 'cust-lakeview-clinic',
  harborLogistics: 'cust-harbor-logistics',
  millcreekFamily: 'cust-millcreek-family',
  lakeshoreVet: 'cust-lakeshore-vet',
  eastsideAuto: 'cust-eastside-auto',
  edinboroOffice: 'cust-edinboro-office',
  northcoastRestaurant: 'cust-northcoast-restaurant',
} as const;

export const SEED_ROUTE_IDS = {
  erp104: 'rt-erp-104',
  erp112: 'rt-erp-112',
  erp118: 'rt-erp-118',
  erp121: 'rt-erp-121',
  erp127: 'rt-erp-127',
} as const;

/** The simulated operating date used across all demo data. */
export const SEED_OPERATING_DATE = '2026-06-08' as const;
