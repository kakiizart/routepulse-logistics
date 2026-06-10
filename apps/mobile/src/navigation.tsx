import { createContext, useContext } from 'react';

/**
 * Minimal state-based navigator for the static UI phase — avoids pulling in
 * react-navigation before there is real app state. Swapped for expo-router /
 * react-navigation when the backend lands.
 */
export type ScreenName = 'home' | 'stopDetails' | 'proofOfDelivery' | 'routeMap';

export const NavigationContext = createContext<{
  screen: ScreenName;
  navigate: (screen: ScreenName) => void;
}>({ screen: 'home', navigate: () => undefined });

export const useNavigation = () => useContext(NavigationContext);
