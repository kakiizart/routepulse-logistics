import { useMemo, useState } from 'react';
import { DriverDataProvider } from './src/lib/driver-data';
import { NavigationContext, type ScreenName } from './src/navigation';
import { DriverHomeScreen } from './src/screens/DriverHomeScreen';
import { ProofOfDeliveryScreen } from './src/screens/ProofOfDeliveryScreen';
import { RouteMapScreen } from './src/screens/RouteMapScreen';
import { StopDetailsScreen } from './src/screens/StopDetailsScreen';

const SCREENS: Record<ScreenName, () => React.JSX.Element> = {
  home: DriverHomeScreen,
  stopDetails: StopDetailsScreen,
  proofOfDelivery: ProofOfDeliveryScreen,
  routeMap: RouteMapScreen,
};

export default function App() {
  const [screen, setScreen] = useState<ScreenName>('home');
  const navigation = useMemo(() => ({ screen, navigate: setScreen }), [screen]);
  const Screen = SCREENS[screen];

  return (
    <DriverDataProvider>
      <NavigationContext.Provider value={navigation}>
        <Screen />
      </NavigationContext.Provider>
    </DriverDataProvider>
  );
}
