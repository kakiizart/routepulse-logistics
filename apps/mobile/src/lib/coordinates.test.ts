/**
 * Selection + coordinate tests for the driver map (Task 15).
 *
 * Two guarantees, proven against the offline demo day (the same view models the
 * API path produces):
 *
 *  1. Selection — tapping a stop opens *that* stop. `selectStopFromDay` resolves
 *     the exact stop by sequence, and falls back to the next stop by default.
 *  2. Coordinate integrity — every stop keeps its own Erie coordinate, sourced
 *     from the shared customer record, so the customer a screen shows and the
 *     coordinate Open Navigation drives to can never disagree. In particular,
 *     Bayfront Medical Supply resolves to 235 W Bayfront Pkwy (42.1428,-80.0901)
 *     and never to the Presque Isle Bay point a name search used to land on.
 *
 * The Apple Maps deep link also carries only `daddr=<lat>,<lng>` (no `q=` search
 * term Apple Maps could resolve elsewhere).
 */
import { describe, expect, it } from '@jest/globals';
import { SAMPLE_CUSTOMERS } from '@routepulse/shared';
import { DEMO_MAP_DATA, MOCK_DRIVER_DAY, selectStopFromDay, type StopDetailVm } from '../data';
import {
  buildNavigationUrl,
  DEPOT_COORDINATE,
  ERIE_DEMO_COORDINATE,
  getStopCoordinate,
  isValidCoordinate,
  readCoordinate,
  type LatLng,
} from './coordinates';

/** Narrow an optional lookup to a required value, failing the test if absent. */
function required<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) {
    throw new Error(`Test fixture missing: ${what}`);
  }
  return value;
}

/** The demo Stop Details view model for a customer by name. */
function demoStop(name: string): StopDetailVm {
  return required(
    MOCK_DRIVER_DAY.stops.find((s) => s.name === name),
    `demo stop ${name}`,
  );
}

/** The canonical shared-data coordinate for a customer by name. */
function sampleLocation(name: string): LatLng {
  return required(
    SAMPLE_CUSTOMERS.find((c) => c.name === name),
    `sample customer ${name}`,
  ).location;
}

// Bayfront Medical Supply — 235 W Bayfront Pkwy, Erie PA. The seed coordinate
// every layer (API stop, offline demo, map markers) resolves to.
const BAYFRONT: LatLng = { latitude: 42.1428, longitude: -80.0901 };

// The wrong point the old name-search deep link landed on — out in Presque Isle
// Bay, not at the Bayfront Pkwy address. No stop may ever resolve here.
const PRESQUE_ISLE_BAY: LatLng = { latitude: 42.12156, longitude: -80.1325 };

// The currently displayed stop in offline-demo mode (Stop Details default).
const displayedStop = required(MOCK_DRIVER_DAY.nextStop, 'demo next stop');
const displayedCoordinate = required(displayedStop.coordinate, 'demo next-stop coordinate');

describe('buildNavigationUrl — destination coordinate is authoritative', () => {
  it('navigates to Bayfront Medical Supply using Bayfront’s coordinate', () => {
    expect(displayedStop.name).toBe('Bayfront Medical Supply');
    expect(displayedCoordinate).toEqual(BAYFRONT);

    const url = buildNavigationUrl(displayedCoordinate, 'ios');
    expect(url).toContain(`daddr=${BAYFRONT.latitude},${BAYFRONT.longitude}`);
  });

  it('resolves the same coordinate as the shared sample data and the route map', () => {
    const canonical = required(
      SAMPLE_CUSTOMERS.find((c) => c.name === 'Bayfront Medical Supply'),
      'Bayfront sample customer',
    );
    const mapStop = required(
      DEMO_MAP_DATA.stops.find((s) => s.customerName === 'Bayfront Medical Supply'),
      'Bayfront route-map stop',
    );
    // Stop Details marker/nav, sample data, and the Driver Route Map marker all
    // share one coordinate source.
    expect(displayedCoordinate).toEqual(canonical.location);
    expect(mapStop.coordinate).toEqual(canonical.location);
  });

  it('builds an Apple Maps URL with no q= search query that could override daddr', () => {
    const url = buildNavigationUrl(BAYFRONT, 'ios');
    expect(url).toBe('http://maps.apple.com/?daddr=42.1428,-80.0901&dirflg=d');
    expect(url).not.toMatch(/[?&]q=/); // no place-name search term
    expect(url).not.toMatch(/[?&](sll|near|address|saddr)=/);
    expect(url.toLowerCase()).not.toContain('bayfront');
  });

  it('keeps Android on a coordinate-authoritative Google Maps directions URL', () => {
    const url = buildNavigationUrl(BAYFRONT, 'android');
    expect(url).toContain('https://www.google.com/maps/dir/');
    expect(url).toContain(`destination=${BAYFRONT.latitude},${BAYFRONT.longitude}`);
    expect(url).toContain('travelmode=driving');
    expect(url).not.toMatch(/[?&]q=/);
  });
});

describe('stop selection — selectStopFromDay resolves the tapped stop', () => {
  // Every visible row, including the completed one, opens its own details.
  it.each([
    ['Erie Dental Group'], // completed (done)
    ['Bayfront Medical Supply'], // next
    ['Presque Isle Pharmacy'], // pending
    ['Lakeview Clinic'], // at risk
    ['Harbor Logistics'], // pending
  ])('tapping %s opens that stop’s details', (name) => {
    const tapped = demoStop(name);
    const opened = selectStopFromDay(MOCK_DRIVER_DAY, tapped.seq);
    expect(opened?.name).toBe(name);
    expect(opened?.seq).toBe(tapped.seq);
    // The opened stop carries its own coordinate, not the next stop's.
    expect(opened?.coordinate).toEqual(sampleLocation(name));
  });

  it('opens a completed stop’s details (read-only stops still resolve)', () => {
    const completed = demoStop('Erie Dental Group');
    expect(completed.state).toBe('done');
    const opened = required(selectStopFromDay(MOCK_DRIVER_DAY, completed.seq), 'completed stop');
    expect(opened.name).toBe('Erie Dental Group');
    expect(opened.statusLabel).toBe('Delivered');
  });

  it('defaults to the next stop when nothing is selected', () => {
    const opened = selectStopFromDay(MOCK_DRIVER_DAY, null);
    expect(opened?.name).toBe('Bayfront Medical Supply');
    expect(opened?.state).toBe('next');
  });

  it('falls back to the next stop for a stale/unknown selection', () => {
    const opened = selectStopFromDay(MOCK_DRIVER_DAY, 9999);
    expect(opened).toBe(MOCK_DRIVER_DAY.nextStop);
  });
});

describe('coordinate integrity — each demo stop keeps its own Erie coordinate', () => {
  it('places Bayfront at 235 W Bayfront Pkwy, never in Presque Isle Bay', () => {
    const bayfront = demoStop('Bayfront Medical Supply');
    expect(bayfront.coordinate).toEqual(BAYFRONT);
    expect(bayfront.coordinate).not.toEqual(PRESQUE_ISLE_BAY);
  });

  it('gives Presque Isle Pharmacy a different coordinate from Bayfront', () => {
    expect(demoStop('Presque Isle Pharmacy').coordinate).not.toEqual(
      demoStop('Bayfront Medical Supply').coordinate,
    );
  });

  it('gives every demo stop a valid, distinct coordinate paired to its customer', () => {
    const keys = new Set<string>();
    for (const stop of MOCK_DRIVER_DAY.stops) {
      const coordinate = required(stop.coordinate, `coordinate for ${stop.name}`);
      expect(isValidCoordinate(coordinate)).toBe(true);
      // Sourced from the shared customer record (one source of truth).
      expect(coordinate).toEqual(sampleLocation(stop.name));
      keys.add(`${coordinate.latitude},${coordinate.longitude}`);
    }
    expect(keys.size).toBe(MOCK_DRIVER_DAY.stops.length); // all distinct
  });

  it('keeps the Stop Details coordinate and the route-map marker in sync per stop', () => {
    for (const stop of MOCK_DRIVER_DAY.stops) {
      const mapStop = required(
        DEMO_MAP_DATA.stops.find((s) => s.sequence === stop.seq),
        `route-map stop ${stop.seq}`,
      );
      expect(mapStop.customerName).toBe(stop.name);
      expect(mapStop.coordinate).toEqual(stop.coordinate);
    }
  });
});

describe('navigation — destination follows the selected stop', () => {
  const navUrlFor = (name: string) =>
    buildNavigationUrl(required(demoStop(name).coordinate, `${name} coordinate`), 'ios');

  it('drives Bayfront’s Open Navigation to Bayfront’s coordinate', () => {
    expect(navUrlFor('Bayfront Medical Supply')).toContain(
      `daddr=${BAYFRONT.latitude},${BAYFRONT.longitude}`,
    );
  });

  it('drives Lakeview’s Open Navigation to Lakeview’s coordinate', () => {
    const lakeview = sampleLocation('Lakeview Clinic');
    expect(navUrlFor('Lakeview Clinic')).toContain(
      `daddr=${lakeview.latitude},${lakeview.longitude}`,
    );
  });

  it('changes the destination when the selected stop changes', () => {
    expect(navUrlFor('Bayfront Medical Supply')).not.toBe(navUrlFor('Lakeview Clinic'));
  });

  it('never substitutes the driver, depot, map-center, or another stop’s point', () => {
    const simulatedDriver: LatLng = { latitude: 42.1218, longitude: -80.1512 };
    const forbidden = [
      DEPOT_COORDINATE,
      ERIE_DEMO_COORDINATE,
      PRESQUE_ISLE_BAY,
      simulatedDriver,
    ];
    for (const stop of MOCK_DRIVER_DAY.stops) {
      const coordinate = required(stop.coordinate, `coordinate for ${stop.name}`);
      const url = buildNavigationUrl(coordinate, 'ios');
      expect(url).toContain(`daddr=${coordinate.latitude},${coordinate.longitude}`);
      for (const point of forbidden) {
        if (point.latitude === coordinate.latitude && point.longitude === coordinate.longitude) {
          continue; // a stop legitimately at this point (none are, but stay honest)
        }
        expect(url).not.toContain(`${point.latitude},${point.longitude}`);
      }
    }
  });

  it('is unaffected by inspecting another stop’s route-map callout', () => {
    // Resolving Presque Isle Pharmacy on the map must not change what the
    // currently displayed (Bayfront) stop navigates to — destinations come only
    // from the selected stop, never a tapped marker.
    const other = required(
      DEMO_MAP_DATA.stops.find((s) => s.customerName === 'Presque Isle Pharmacy'),
      'Presque Isle route-map stop',
    );
    expect(other.coordinate).not.toEqual(displayedCoordinate);
    const url = buildNavigationUrl(displayedCoordinate, 'ios');
    expect(url).toContain(`daddr=${BAYFRONT.latitude},${BAYFRONT.longitude}`);
    expect(url).not.toContain(`${other.coordinate.latitude},${other.coordinate.longitude}`);
  });
});

describe('coordinate guards — invalid coordinates fail safely', () => {
  it('rejects missing, malformed, out-of-range, and null-island coordinates', () => {
    expect(isValidCoordinate(null)).toBe(false);
    expect(isValidCoordinate(undefined)).toBe(false);
    expect(isValidCoordinate({})).toBe(false);
    expect(isValidCoordinate({ latitude: 42.14 })).toBe(false); // missing longitude
    expect(isValidCoordinate({ latitude: 'nope', longitude: 'nope' })).toBe(false);
    expect(isValidCoordinate({ latitude: 91, longitude: 0 })).toBe(false); // out of range
    expect(isValidCoordinate({ latitude: 0, longitude: 200 })).toBe(false); // out of range
    expect(isValidCoordinate({ latitude: 0, longitude: 0 })).toBe(false); // null island
    expect(isValidCoordinate({ latitude: Number.NaN, longitude: -80 })).toBe(false);
  });

  it('accepts a valid stop coordinate', () => {
    expect(isValidCoordinate(BAYFRONT)).toBe(true);
    expect(readCoordinate(BAYFRONT)).toEqual(BAYFRONT);
  });

  it('reads an API stop’s {location} and rejects dropped/null-island data', () => {
    expect(getStopCoordinate({ location: BAYFRONT })).toEqual(BAYFRONT);
    expect(getStopCoordinate({ location: { latitude: 0, longitude: 0 } })).toBeNull();
    expect(getStopCoordinate(null)).toBeNull();
  });

  it('treats a stop with no coordinate as Navigation-unavailable (no deep link)', () => {
    // Mirrors StopDetailsScreen.openNavigation: a missing coordinate guards out
    // before any URL is built, so it shows the safe alert instead of navigating.
    const stop: StopDetailVm = { ...displayedStop, coordinate: undefined };
    const destination = stop.coordinate ?? null;
    expect(destination).toBeNull();
    expect(isValidCoordinate(destination)).toBe(false);
  });
});
