/**
 * Native Driver Route Map (react-native-maps). On iOS the provider is left
 * unset, so it renders Apple Maps — no Google Maps API key required. Shows the
 * Erie depot, ordered delivery stops, the live driver, and the route line; the
 * screen drives recenter/fit through the imperative handle.
 *
 * The camera is fit once on first layout and never auto-reset afterwards, so a
 * GPS update moves only the driver marker — the MapView is not recreated.
 */
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView from 'react-native-maps';
import { buildOrderedRouteCoordinates, calculateMapRegion } from '../../lib/coordinates';
import { MapStatusLegend } from './MapStatusLegend';
import { DeliveryStopMarker, DepotMarker, DriverMarker } from './markers';
import { RoutePolyline } from './RoutePolyline';
import type { DriverRouteMapHandle, DriverRouteMapProps } from './types';

// Edge padding so fitted markers clear the floating next-stop card (top) and
// the progress sheet (bottom).
const EDGE_PADDING = { top: 170, right: 56, bottom: 240, left: 56 };

export const DriverRouteMap = forwardRef<DriverRouteMapHandle, DriverRouteMapProps>(
  function DriverRouteMap(
    { data, driverCoordinate, driverLocation, usingDemoLocation, routeVisible, mapType },
    ref,
  ) {
    const mapRef = useRef<MapView>(null);
    const didInitialFit = useRef(false);

    const allPoints = [
      data.depot,
      driverCoordinate,
      ...buildOrderedRouteCoordinates(null, data.stops),
    ];

    const fitRoute = () => {
      if (mapRef.current && allPoints.length > 0) {
        mapRef.current.fitToCoordinates(allPoints, { edgePadding: EDGE_PADDING, animated: true });
      }
    };

    const recenterOnDriver = () => {
      mapRef.current?.animateCamera({ center: driverCoordinate }, { duration: 450 });
    };

    useImperativeHandle(ref, () => ({ recenterOnDriver, fitRoute }));

    return (
      <View style={StyleSheet.absoluteFill}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={calculateMapRegion(allPoints)}
          mapType={mapType}
          showsUserLocation={false}
          showsCompass={false}
          toolbarEnabled={false}
          onMapReady={() => {
            if (!didInitialFit.current) {
              didInitialFit.current = true;
              fitRoute();
            }
          }}
        >
          <DepotMarker coordinate={data.depot} />
          {data.stops.map((stop) => (
            <DeliveryStopMarker key={`${stop.sequence}-${stop.customerName}`} stop={stop} />
          ))}
          <DriverMarker
            coordinate={driverCoordinate}
            driverName={data.driverName}
            truckNumber={data.truckNumber}
            routeCode={data.routeCode}
            location={driverLocation}
            usingDemoLocation={usingDemoLocation}
          />
          {routeVisible ? <RoutePolyline depot={data.depot} stops={data.stops} /> : null}
        </MapView>
        <View style={styles.legend} pointerEvents="none">
          <MapStatusLegend />
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  legend: { position: 'absolute', left: 12, bottom: 168 },
});
