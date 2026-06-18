import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { AUTH_ENABLED, AuthProvider, useAuth } from './src/lib/auth';
import { DriverDataProvider } from './src/lib/driver-data';
import { NavigationContext, type ScreenName } from './src/navigation';
// Driver screens
import { DriverHomeScreen } from './src/screens/DriverHomeScreen';
import { DriverLoginScreen } from './src/screens/DriverLoginScreen';
import { ProofOfDeliveryScreen } from './src/screens/ProofOfDeliveryScreen';
import { RouteMapScreen } from './src/screens/RouteMapScreen';
import { StopDetailsScreen } from './src/screens/StopDetailsScreen';
// Customer screens
import { CustomerHomeScreen } from './src/screens/CustomerHomeScreen';
import { InboxScreen } from './src/screens/InboxScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { NewShipmentScreen } from './src/screens/NewShipmentScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { PackagesScreen } from './src/screens/PackagesScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { ShipmentDetailsScreen } from './src/screens/ShipmentDetailsScreen';
import { WalletScreen } from './src/screens/WalletScreen';

const DRIVER_SCREENS: Partial<Record<ScreenName, () => React.JSX.Element>> = {
  home: DriverHomeScreen,
  stopDetails: StopDetailsScreen,
  proofOfDelivery: ProofOfDeliveryScreen,
  routeMap: RouteMapScreen,
};

const CUSTOMER_SCREENS: Partial<Record<ScreenName, () => React.JSX.Element>> = {
  onboarding: OnboardingScreen,
  login: LoginScreen,
  customerHome: CustomerHomeScreen,
  shipmentDetails: ShipmentDetailsScreen,
  newShipment: NewShipmentScreen,
  wallet: WalletScreen,
  packages: PackagesScreen,
  inbox: InboxScreen,
  notifications: NotificationsScreen,
  profile: ProfileScreen,
};

// ---------------------------------------------------------------------------
// Inner component — rendered inside AuthProvider so it can read auth state.
// ---------------------------------------------------------------------------

function AppContent({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { user, role, loading: authLoading } = useAuth();

  // Separate history stacks so back-navigation stays within the right stack.
  const [driverHistory, setDriverHistory] = useState<ScreenName[]>(['home']);
  const [customerHistory, setCustomerHistory] = useState<ScreenName[]>(['onboarding']);

  // Determine which stack to render.
  // AUTH_ENABLED=false → dev bypass, always show driver stack (no login gate).
  const isDriver = !AUTH_ENABLED || role === 'driver';
  const isAuthenticated = !AUTH_ENABLED || user !== null;

  const history = isDriver ? driverHistory : customerHistory;
  const setHistory = isDriver ? setDriverHistory : setCustomerHistory;

  const navigation = useMemo(() => {
    const screen = history[history.length - 1];
    return {
      screen,
      navigate: (s: ScreenName) => setHistory((prev) => [...prev, s]),
      goBack: () => setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev)),
      canGoBack: history.length > 1,
    };
  }, [history, setHistory]);

  // Show a blank screen while fonts load or auth session is being restored.
  if (!fontsLoaded || authLoading) return <View style={{ flex: 1 }} />;

  // Not authenticated → show the driver login gate.
  // (Customer onboarding has its own login flow inside the customer stack.)
  if (AUTH_ENABLED && !isAuthenticated) {
    return <DriverLoginScreen />;
  }

  const screens = isDriver ? DRIVER_SCREENS : CUSTOMER_SCREENS;
  const Screen = screens[navigation.screen];

  // Guard: if somehow the current screen is not in the active stack, reset.
  if (!Screen) {
    const fallback = isDriver ? DriverHomeScreen : OnboardingScreen;
    const Fallback = fallback;
    return (
      <DriverDataProvider>
        <NavigationContext.Provider value={navigation}>
          <Fallback />
        </NavigationContext.Provider>
      </DriverDataProvider>
    );
  }

  return (
    <DriverDataProvider>
      <NavigationContext.Provider value={navigation}>
        <Screen />
      </NavigationContext.Provider>
    </DriverDataProvider>
  );
}

// ---------------------------------------------------------------------------
// Root — mounts fonts + AuthProvider.
// ---------------------------------------------------------------------------

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  return (
    <AuthProvider>
      <AppContent fontsLoaded={fontsLoaded} />
    </AuthProvider>
  );
}
