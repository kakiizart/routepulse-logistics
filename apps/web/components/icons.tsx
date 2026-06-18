/**
 * Minimal stroke icon set (24×24 grid) so the static UI needs no icon
 * dependency. Geometry approximates the icons visible in the Stitch mocks.
 */
const PATHS = {
  truck:
    'M1 8h13v8H1zM14 11h4l3 3v2h-7zM5.5 18.5a1.75 1.75 0 1 0 0 .01M17.5 18.5a1.75 1.75 0 1 0 0 .01',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  route: 'M6 19a3 3 0 1 0 0-.01M18 5a3 3 0 1 0 0-.01M6 16V9a4 4 0 0 1 4-4h2M18 8v7a4 4 0 0 1-4 4h-2',
  mapPin: 'M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  users:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18.5 14a6.5 6.5 0 0 1 3 6',
  chart: 'M4 20V10M10 20V4M16 20v-8M21 20H3',
  settings:
    'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.5 12a7.6 7.6 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7.6 7.6 0 0 0-2-1.2L14.7 3h-4l-.4 2.7a7.6 7.6 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7.6 7.6 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1a7.6 7.6 0 0 0 2 1.2l.4 2.7h4l.4-2.7a7.6 7.6 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.07-.4.1-.8.1-1.2z',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21',
  bell: 'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 19a2 2 0 0 0 4 0',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
  alertTriangle: 'M12 3 1.5 21h21L12 3zM12 10v4M12 17.5v.5',
  check: 'M4 12.5 9.5 18 20 6',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12.5l2.8 2.8L16.5 9',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  download: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  history: 'M3.5 12a8.5 8.5 0 1 1 2.5 6M3.5 12H1M3.5 12 5 9.5M12 7v5l3.5 2',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.5v.5',
  filter: 'M4 5h16l-6 7v6l-4 2v-8L4 5z',
  share: 'M18 8a3 3 0 1 0-2.8-4M18 8a3 3 0 0 1-2.4-1.2M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 7a3 3 0 1 0-2.8-4M8.7 10.7l6.6-3.4M8.7 13.3l6.6 3.4',
  zap: 'M13 2 4 14h6l-1 8 9-12h-6l1-8z',
  x: 'M5 5l14 14M19 5 5 19',
  chevronLeft: 'M14.5 5 8 12l6.5 7',
  chevronRight: 'M9.5 5 16 12l-6.5 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  layers: 'M12 3 2.5 8 12 13l9.5-5L12 3zM4 12.5 12 17l8-4.5M4 17l8 4.5 8-4.5',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z',
  eye: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  trendUp: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  trendDown: 'M3 7l6 6 4-4 8 8M15 17h6v-6',
  lightbulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5c-.8.7-1 1.5-1 2.5h-6c0-1-.2-1.8-1-2.5A6 6 0 0 1 12 3z',
  star: 'M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 5.9L12 16.5 6.6 19.3l1.2-5.9L3.4 9.3l6-.7L12 3z',
  fuel: 'M4 4h9v16H4zM4 20h9M13 9h3l3 3v5a1.7 1.7 0 0 1-3.4 0V12M6.5 7.5h4v4h-4z',
  file: 'M6 2h8l4 4v16H6zM14 2v4h4M9 12h6M9 16h6',
  message: 'M3 4h18v12H8l-5 4V4z',
  navigate: 'M12 3 4 20l8-4 8 4-8-17z',
  phone: 'M5 3h4l1.5 5L8 9.5a12 12 0 0 0 6.5 6.5L16 13.5l5 1.5v4a2 2 0 0 1-2.2 2A17 17 0 0 1 3 5.2 2 2 0 0 1 5 3z',
  building: 'M4 21V5l8-3v19M12 21h8V9l-8-2M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2M2 21h20',
  locate: 'M12 19a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 2v3M12 19v3M2 12h3M19 12h3',
  logOut: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  className = 'h-4 w-4',
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Navy rounded tile with the white RoutePulse truck mark. */
export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-lg bg-navy-900 text-white ${className}`}
    >
      <Icon name="truck" className="h-[55%] w-[55%]" strokeWidth={1.6} />
    </span>
  );
}
