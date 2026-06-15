/**
 * Route line for the driver map. The path is built from ordered stop
 * coordinates only — no Directions API yet — and split at the last delivered
 * stop so the completed leg draws green and the remaining leg navy.
 */
import { Polyline } from 'react-native-maps';
import { splitRouteByProgress, type LatLng, type StopMarkerState } from '../../lib/coordinates';
import { ROUTE_LINE_COLOR, ROUTE_LINE_DONE_COLOR } from './marker-style';

export function RoutePolyline({
  depot,
  stops,
}: {
  depot: LatLng;
  stops: readonly { coordinate: LatLng; state: StopMarkerState }[];
}) {
  const { completed, remaining } = splitRouteByProgress(depot, stops);
  return (
    <>
      {completed.length > 1 ? (
        <Polyline coordinates={completed} strokeColor={ROUTE_LINE_DONE_COLOR} strokeWidth={4} />
      ) : null}
      {remaining.length > 1 ? (
        <Polyline coordinates={remaining} strokeColor={ROUTE_LINE_COLOR} strokeWidth={4} />
      ) : null}
    </>
  );
}
