# Lumbung Web

SvelteKit app for [lumbung-api](https://github.com/lumbungfs/lumbung-api). It runs entirely in the browser; all API calls are in `src/lib/data.ts`.

## Run

```sh
bun install
bun run dev     # http://localhost:5173
bun run check   # typecheck
```

In dev, Vite forwards `/api` to `http://localhost:3003`. For an API elsewhere, put `API_URL=https://api.example.com` in `.env.local`. You then see and change the **real files** on that server.

The production build calls the address in `VITE_API_URL` directly. Set it when building, or in `.env.production` (see `.env.example`). The API must have `WEB_ORIGIN` set to the address of the website, and both must be subdomains of the same domain for the login cookie to work.

## Routes

| Path | |
|---|---|
| `/` | redirects to `/folders` |
| `/folders` | all storages; goes straight in when there is only one. `?show=recent`, `image`, `video`, `audio` or `document` lists files from every storage. `?type=` filters |
| `/folders/[storage]/[...path]` | folder contents (`?q=` searches all storages) |
| `/login` | password login; the session lasts 7 days |

Files are uploaded in parts of 20 MB because Cloudflare refuses requests above 100 MB. Sort, grid/list view and theme are saved in localStorage; the theme follows the system until you pick one. Lists load 25 files at a time (`PAGE_SIZE` in `src/lib/data.ts`) while you scroll. The name and logo are in `src/lib/components/Logo.svelte`.

## Docker

Every push to `main` is tested together with the API and published as `ghcr.io/lumbungfs/lumbung-web:latest`. The image serves the app and passes `/api` on to `storage-api`, so it needs no address or `WEB_ORIGIN`. Start both with the `compose.yaml` of [lumbung-api](https://github.com/lumbungfs/lumbung-api).
