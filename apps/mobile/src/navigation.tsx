import { createContext, useContext } from 'react';

export type ScreenName =
  // Driver screens
  | 'home' | 'stopDetails' | 'proofOfDelivery' | 'routeMap'
  // Driver auth
  | 'driverLogin'
  // Customer screens
  | 'onboarding' | 'login' | 'customerHome'
  | 'shipmentDetails' | 'newShipment' | 'wallet'
  | 'packages' | 'inbox' | 'notifications' | 'profile';

export const NavigationContext = createContext<{
  screen: ScreenName;
  navigate: (screen: ScreenName) => void;
  goBack: () => void;
  canGoBack: boolean;
}>({ screen: 'onboarding', navigate: () => undefined, goBack: () => undefined, canGoBack: false });

export const useNavigation = () => useContext(NavigationContext);
