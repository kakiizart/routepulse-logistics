import Svg, { Path } from 'react-native-svg';

/** Minimal stroke icon set shared with the web app's visual language. */
const PATHS = {
  truck:
    'M1 8h13v8H1zM14 11h4l3 3v2h-7zM5.5 18.5a1.75 1.75 0 1 0 0 .01M17.5 18.5a1.75 1.75 0 1 0 0 .01',
  route: 'M6 19a3 3 0 1 0 0-.01M18 5a3 3 0 1 0 0-.01M6 16V9a4 4 0 0 1 4-4h2M18 8v7a4 4 0 0 1-4 4h-2',
  mapPin:
    'M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  message: 'M3 4h18v12H8l-5 4V4z',
  user: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20a7 7 0 0 1 14 0',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 19a2 2 0 0 0 4 0',
  check: 'M4 12.5 9.5 18 20 6',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.8 2.8L16.5 9',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  alertTriangle: 'M12 3 1.5 21h21L12 3zM12 10v4M12 17.5v.5',
  chevronLeft: 'M14.5 5 8 12l6.5 7',
  chevronRight: 'M9.5 5 16 12l-6.5 7',
  navigate: 'M12 3 4 20l8-4 8 4-8-17z',
  phone:
    'M5 3h4l1.5 5L8 9.5a12 12 0 0 0 6.5 6.5L16 13.5l5 1.5v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z',
  camera:
    'M4 7h3l2-2.5h6L17 7h3v12H4zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  x: 'M5 5l14 14M19 5 5 19',
  xCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9 9l6 6M15 9l-6 6',
  layers: 'M12 3 2.5 8 12 13l9.5-5L12 3zM4 12.5 12 17l8-4.5M4 17l8 4.5 8-4.5',
  locate: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 2v3M12 19v3M2 12h3M19 12h3',
  traffic:
    'M8 3h8v18H8zM12 7.5v.01M12 12v.01M12 16.5v.01M8 6H5.5M8 11H5.5M8 16H5.5M18.5 6H16M18.5 11H16M18.5 16H16',
  pen: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  building:
    'M4 21V5l8-3v19M12 21h8V9l-8-2M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2M2 21h20',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  size = 18,
  color = '#334155',
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={PATHS[name]}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
