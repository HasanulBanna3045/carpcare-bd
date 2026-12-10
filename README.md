# CarpCare BD — বাংলাদেশের মাছ চাষিদের স্মার্ট সহকারী

Bangla-first web app (PWA) for Bangladeshi carp farmers: farm & pond management,
disease identification, water quality, biosecurity, economics, learning,
weather, helpline and an AI fish-photo scanner.

## Run

```bash
npm install
npx drizzle-kit push      # create tables
npm run build && npm start
```

### Environment (`.env`)

| Variable         | Required | Purpose                                            |
| ---------------- | -------- | -------------------------------------------------- |
| `DATABASE_URL`   | yes      | PostgreSQL connection                               |
| `JWT_SECRET`     | prod     | Signs session cookies. Set a long random value.     |
| `GEMINI_API_KEY` | optional | Enables the photo scanner. Without it the scanner   |
|                  |          | degrades to generic offline guidance.               |
| `VISION_MODEL`   | optional | Override the default vision model id.               |

Demo account: mobile `01700000000`, password `demo1234`.

## Language (Bangla / English)

`src/components/LanguageProvider.tsx` holds the active language and exposes
`t(key)` plus `pick(bn, en)` through `useLang()`. The dictionary lives in
`src/lib/i18n.ts`.

Earlier the dictionary existed but **no component ever called it**, so choosing
English saved a preference and changed nothing on screen. Components now read
from the provider, so a switch applies instantly.

Resolution order: `localStorage` (instant, works offline) → the account's saved
`language` → Bangla. Changing it writes to `localStorage` first and persists via
`POST /api/farmer-profile/language` in the background, so a slow network never
blocks the UI.

Server-generated text (farm-health reasons, task lists, parameter names) is
bilingual too: `computeHealth`/`buildTasks` take a `lang` argument and the
dashboard requests `/api/overview?lang=…`, refetching when the language changes.

## Navigation

Phones get a fixed bottom bar (`src/components/BottomNav.tsx`) with the four
daily screens plus **More**, which opens the full drawer. Desktop keeps the
sidebar.

Overlay order, defined once so nothing becomes unclickable:

| Layer | z-index |
| --- | --- |
| Mobile header | 30 |
| Sync banner | 40 |
| Bottom navigation | 45 |
| Menu drawer | 55 |
| Dialogs / modals | 60 |

Two bugs worth remembering: `.bottom-nav { display: grid }` out-specified
Tailwind's `md:hidden`, leaving the bar visible on desktop where it covered the
sidebar's logout; and the sync banner used to set `body.paddingBottom`
directly, wiping the space the nav reserved. Both now share the
`--sync-banner-space` variable.

## Offline login

A farmer with intermittent signal can also sign back in with no internet
(`src/lib/offline-auth.ts`).

After an **online** login once on a device, a PBKDF2 verifier (salt + derived
hash, never the password) is stored locally by user id. When offline, the login
screen recomputes the hash and compares it to let the farmer back into their own
cached data. Wrong passwords are rejected; five consecutive failures trigger a
one-minute lockout. Logout clears the verifier, so handing the phone to someone
else reveals nothing.

Offline login only ever works for the account that previously signed in **on
this device**. A new account or a new phone still needs connectivity for the
first sign-in.

## AI fish scanner

`POST /api/scan-fish` identifies the **species** and then looks for disease,
returning both: `fish_name` / `fish_english` / `fish_confidence` alongside
`disease_name`, symptoms, treatment and urgency.

Key resolution (`src/lib/server/vision-key.ts`): `GEMINI_API_KEY` →
`VISION_API_KEY` → `vision-key.json` at the project root. The file fallback
exists because this preview platform regenerates `.env` on every build, which
silently wiped the key and left the scanner serving generic advice. **Use the
environment variable in production.**

Model order is defined in the route. The `-lite` tiers come first because the
larger flash tiers frequently answer `503 high demand`, which would make the
scanner look broken; the route falls through to the next model on 503/429.

When analysis genuinely cannot run, the response carries `source: "offline"`
plus a `reason` (`not_configured`, `unavailable`, `unreadable`) and the UI says
so, instead of passing generic advice off as a real reading. A photo with no
recognisable fish returns `422 unclear_image`.

## Authentication notes

Sessions are a signed JWT in an **HttpOnly** cookie (`carpcare_session`).

Cookie attributes adapt to how the browser reached the app:

* HTTPS → `Secure; SameSite=None`, so login also works when the app is embedded
  in a cross-site iframe (preview tools, portals).
* plain HTTP (local dev) → `SameSite=Lax`.

The browser reports its own protocol via `httpsHint`, because reverse proxies
report `x-forwarded-proto` inconsistently. State-changing auth routes verify the
`Origin` header against the host (CSRF defence, needed because the cookie may be
`SameSite=None`).

## Service worker — important

`public/sw.js` deliberately **never** caches:

* any `/api/*` response, and
* any authenticated HTML page.

Both are per-user. An earlier version cached them, which could serve one
farmer's session to another and make a correct login look like it failed.
Only static assets (`/_next/static/*`, icons, `offline.html`) are cached.
Bump `CACHE` in `sw.js` whenever that policy changes — the client purges
every older `carpcare*` cache on activation.

## Input handling

Browsers submit `""` for empty number fields, which PostgreSQL rejects for
`numeric`/`integer` columns. `src/lib/normalize.ts` maps blanks to `NULL`;
API routes use it so optional fields can simply be left empty.

## Dashboard overview

`/api/overview` aggregates the last 30 days into one payload: a farm health
score, the "what to do now" task list, a water-quality trend, disease
breakdown, biosecurity completion and per-pond status.

Scoring and task generation live in `src/lib/farm-health.ts` so the server and
the client agree. The client recomputes tasks after loading so the weather
reminder stays accurate even when the overview came from cache.

Reminders repeat every 24 hours. The in-app list always works; a real OS
notification is only raised if the farmer grants permission.

## Offline-first

Farmers often have no signal, so the app is built to work without one.

**Reading** — `src/lib/offline-api.ts` (`apiGet`) tries the network, then falls
back to the last response stored in IndexedDB (`src/lib/offline-db.ts`),
namespaced by user id. Screens show a "saved data" notice instead of an error.

**Writing** — `apiWrite` posts to the server; if that fails (offline, or a 5xx)
the write is queued in the `outbox` store and reported as saved. Queued rows are
merged into list views flagged `_pending`, so the farmer sees their own entry
immediately. `SyncProvider` drains the queue when the connection returns, on an
interval, and on demand, then fires `ccbd:synced` so open screens refresh.
4xx responses are *not* queued — the data itself is wrong, so retrying forever
would jam the queue.

**Navigation** — the service worker caches the page shells *and the JS/CSS each
one needs* (a cached page without its chunks shows "this page couldn't load").
This is safe because the pages are statically prerendered and contain no farmer
data; `/api/*` is never cached. Shells are warmed after login via a
`WARM_SHELLS` message, since before login those routes redirect to `/login`.

The worker never force-reloads the page when it updates. Reloading mid-session
wipes a half-filled form, and it previously interrupted the login screen so
sign-in appeared to do nothing. The new worker takes over on the next
navigation instead.

**Prefetching** — `src/lib/prefetch.ts` pulls every endpoint the app needs
offline (profile, farms, ponds, species, overview, weather, learning, and the
record list for each pond) right after login, and tops it up in the background
whenever the dashboard is opened online. Without this a farmer who only saw the
dashboard before losing signal would find "আমার খামার" empty, because those
endpoints had never been requested.

**Needs internet:** AI scanner, weather refresh, login for a new device,
registration, and the DoF/BSMIS links. Everything else — recording water
quality, disease, biosecurity, economics, and browsing learning material —
works offline.

Logout clears the whole IndexedDB so the next farmer on a shared phone sees
nothing of the previous one.

## Tests

With the app running (set `BASE` to the deployed URL):

```bash
node tests/auth-flow.mjs   <BASE>   # login, logout, guards, iframe, mobile
node tests/signup-flow.mjs <BASE>   # register → profile → dashboard → re-login
node tests/sw-safety.mjs   <BASE>   # service worker must not cache sessions
node tests/scanner.mjs     <BASE>   # photo scanner end-to-end
```
