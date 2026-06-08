# @routepulse/mobile — Driver app

Expo SDK 52 + React Native 0.76 + TypeScript.

## Dev

```bash
pnpm install
pnpm --filter @routepulse/mobile start
```

Then press `w` for web (fastest sanity check), or scan the QR code with **Expo Go** on a
physical device.

## Scripts

| Command         | What it does                          |
| --------------- | ------------------------------------- |
| `pnpm start`       | `expo start` (dev server + QR)        |
| `pnpm android`     | Start + open Android emulator         |
| `pnpm ios`         | Start + open iOS simulator (macOS)    |
| `pnpm web`         | Start + open web preview              |
| `pnpm lint`        | `expo lint`                           |
| `pnpm typecheck`   | `tsc --noEmit`                        |

## Env

Copy `.env.example` to `.env.local`. Only `EXPO_PUBLIC_*` vars are exposed to the JS bundle.

## Monorepo notes

`metro.config.js` is set up for pnpm workspaces — Metro watches the workspace root and resolves
hoisted modules. If you add a new workspace dep, restart the dev server with `--clear`.

## Structure

```
apps/mobile/
├── App.tsx          # Phase-0 placeholder screen
├── index.ts         # Expo root registration
├── app.json         # Expo config
├── babel.config.js
├── metro.config.js  # pnpm-monorepo aware
├── tsconfig.json
└── .env.example
```
