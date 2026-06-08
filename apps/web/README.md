# @routepulse/web — Dispatcher web app

Next.js 15 (App Router) + TypeScript + Tailwind v4.

## Dev

```bash
# from repo root
pnpm install
pnpm --filter @routepulse/web dev
# -> http://localhost:3000
```

## Scripts

| Command       | What it does                |
| ------------- | --------------------------- |
| `pnpm dev`       | `next dev` on port 3000     |
| `pnpm build`     | Production build            |
| `pnpm start`     | Serve the production build  |
| `pnpm lint`      | `next lint`                 |
| `pnpm typecheck` | `tsc --noEmit`              |

## Env

Copy `.env.example` to `.env.local`. `NEXT_PUBLIC_*` vars are exposed to the browser.

## Structure

```
apps/web/
├── app/
│   ├── layout.tsx
│   ├── page.tsx           # Phase-0 landing placeholder
│   └── globals.css        # Tailwind v4 entry
├── next.config.mjs
├── postcss.config.mjs
├── eslint.config.mjs
├── tsconfig.json
└── .env.example
```
