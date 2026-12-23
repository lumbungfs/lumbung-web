# Lumbung Web

SvelteKit app for [lumbung-api](https://github.com/lumbungfs/lumbung-api). It runs entirely in the browser; all API calls are in `src/lib/data.ts`.

## Run

```sh
bun install
bun run dev     # http://localhost:5173
bun run check   # typecheck
bun run test    # browser tests
```

In dev, Vite forwards `/api` to `http://localhost:3003`. For an API elsewhere, put `API_URL=https://api.example.com` in `.env.local`. You then see and change the **real files** on that server.

The production build calls the address in `VITE_API_URL` directly. Set it when building, or in `.env.production` (see `.env.example`). The API must have `WEB_ORIGIN` set to the address of the website, and both must be subdomains of the same domain for the login cookie to work.

## Tests

`bun run test` builds the app and clicks through it in Chrome, with the real API behind it: login, uploads, rename and delete, search, paging, and what happens when the server is down, slow or offline. It needs Chrome, Go, and `lumbung-api` in a folder next to this one (or its path in `LUMBUNG_API`).

Every test gets its own API with an empty temporary disk, and the browser cannot reach anything but this machine, so your own files are safe. Useful: `bun run test --headed` to watch, `bun run test --grep upload` for one part.

## Routes

| Path | |
|---|---|
| `/` | redirects to `/folders` |
| `/folders` | all storages; goes straight in when there is only one. `?show=recent`, `image`, `video`, `audio` or `document` lists files from every storage. `?type=` filters |
| `/folders/[storage]/[...path]` | folder contents (`?q=` searches all storages) |
| `/login` | password login; the session lasts 7 days |

Files are uploaded in parts of 20 MB because Cloudflare refuses requests above 100 MB. Sort, grid/list view and theme are saved in localStorage; the theme follows the system until you pick one. Lists load 25 files at a time (`PAGE_SIZE` in `src/lib/data.ts`) while you scroll. The name and logo are in `src/lib/components/Logo.svelte`.

## Vercel or Cloudflare

`vercel.json` and `wrangler.jsonc` are ready. Set `VITE_API_URL` to the address of your API; without it the build stops. The website needs its own subdomain next to the API (`storage.example.com` and `api-storage.example.com`), and `WEB_ORIGIN` on the API must be the address of the website. A `vercel.app` or `workers.dev` address cannot log in. Step by step: https://lumbungfs.rynds.my.id/docs/web

## Docker

Every push to `main` is tested together with the API and published as `ghcr.io/lumbungfs/lumbung-web:latest`. The image serves the app and passes `/api` on to `storage-api`, so it needs no address or `WEB_ORIGIN`. Start both with the `compose.yaml` of [lumbung-api](https://github.com/lumbungfs/lumbung-api).
