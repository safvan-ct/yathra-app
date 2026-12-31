# Yathra App (frontend)

Yathra is a mobile-first PWA for Kerala bus timings: users search buses between stations, view stop timings, track a trip along its route, and contribute data (stations, stops, routes, buses, trips). Contributions are approved by admins.

- Backend: `../yathra-backend` (Laravel), REST API under `/api/v1`. Check `../yathra-backend/routes/api.php`, `app/Http/Controllers/Api/V1/*` and `app/Http/Requests/*` for endpoint shapes and validation rules.
- This app has no TypeScript and no test framework.

## Commands

```
npm run dev       # Vite dev server
npm run build     # production build -> dist/
npm run build:demo   # demo build -> dist-demo/ (see Demo mode)
npm run preview:demo # serve dist-demo/ on the local network
npm run lint      # ESLint (flat config, eslint.config.js)
npm run preview   # serve dist/
```

Verify changes with `npm run lint` and `npm run build`. There are no tests.

## Stack

React 19, Vite 8, react-router-dom 7, axios, Bootstrap 5 + bootstrap-icons, choices.js (searchable selects on Home and Stops only; the contribution forms use their own `SearchSelect`).

Env (`.env`, see `.env.example`):
- `VITE_API_BASE_URL`: falls back to `http://127.0.0.1:8000/api/v1`
- `VITE_WHATSAPP_NUMBER`: contact link in ContributeSection
- A **CORS error** in dev means the backend does not allow the page origin: `../yathra-backend/.env` needs `CORS_ALLOWED_ORIGINS` with the exact dev origin (e.g. `http://localhost:5173`; add `5174` etc. if Vite picks another port). The backend sends no CORS headers when the list is empty.
- **Random "Something went wrong on our side" (500) in dev**: the local backend (Laragon, Apache + php-cgi) sometimes fails to read `.env` under concurrent requests and falls back to defaults (production + missing sqlite). Fix: `php artisan config:cache` in `../yathra-backend` (done 2026-12-27). **Re-run it after every backend `.env` change** (or `config:clear` to undo).
- **"Too many requests" (429) in dev**: public endpoints allow 60/min per IP, and in dev every request runs twice (StrictMode). The local backend `.env` sets `RATE_LIMIT_PUBLIC=600` (added 2026-12-27; production keeps 60). The config is cached, so a missing `bootstrap/cache/config.php` brings back the 60 limit and the random 500s: re-run `php artisan config:cache`.
- `VITE_API_APP_KEY`: optional, sent as `X-App-Key`; must match a backend `API_APP_KEYS` entry once the backend sets `API_APP_KEY_REQUIRED=true`. It is public in the bundle (bot filter, not a secret).

## Architecture

### Routing: one Dashboard, many sections
- `src/App.jsx`: `AuthProvider` > `Router` > `AdsProvider`. Every main route (`/`, `/home`, `/search`, `/find/bus`, `/find/stop`, `/buses`, `/buses/:busId/trips`, `/stops`, `/stops/:stopId/timings`, `/tickets`, `/tracking`, `/contribute`, `/history`, `/profile`) renders `<Dashboard>`. Auth routes (`/login`, `/register`, `/forgot-pin`, `/reset-pin`) redirect when a token exists to `location.state.from` (checked by `safeFrom`: in-app path, not an auth page) or `/`. That redirect is how login returns the user: `navigateTo("login", "/contribute")` opens Login with `from`, moving between auth pages keeps it, and a logged-out visit to a protected section goes to `/login` with `from` = that path (Dashboard effect). Login itself does not navigate after success. Unknown paths redirect to `/`.
- `src/pages/Dashboard.jsx`: `getActiveSection()` maps the pathname to a section key and renders exactly one section component. It also:
  - gates sections behind login with one allowlist, `PUBLIC_SECTIONS` (top of the file), used by both the redirect `useEffect` and `handleSectionChange` (both send guests to Login with the section as `from`).
  - keeps the tracked bus (`trackedBus`) and the section to return to (`previousSection`) for `TrackingSection`.
  - does **not** restore the last section: `/` always opens Home (decided 2026-12-27).
- Navigation is passed down as callbacks (`navigateTo(screen)`, `setActiveSection`, `onBusClick`, `onBack`). Detail pages get their object through `navigate(path, { state: { bus } })` and fall back to `{ id }` from the URL params.

### Folder layout
```
src/
  pages/Dashboard.jsx         section switcher
  features/<feature>/
    api/                      services (object literals calling shared api)
    hooks/                    useX hooks: loading/error state, caching
    components/               section + UI components (.jsx)
    pages/                    full pages (auth only)
    styles/                   per-feature CSS
  shared/
    api/api.js                axios instance (the only one)
    api/authService.js, userService.js
    components/               AppHeader, DesktopNav, BottomNav
    context/                  AuthContextObject/AuthContext(AuthProvider)/useAuth, AdsContext/AdsProvider/useAds
    styles/                   theme.css, Navigation.css, AppHeader.css
```
The features are auth, buses (search, trips, tracking), contributions, home, profile (history), stops and tickets.

### API contract (`src/shared/api/api.js`)
- The request interceptor adds `Authorization: Bearer <localStorage.token>`.
- The response interceptor **returns `response.data`**, so callers get `{ status, message, data }` directly, not an axios response.
- `status === false` is rejected as `{ message }`. HTTP errors are rejected as `new Error(message)`, so always read `err.message`.
- A 401 on a request that carried a token (expired: user tokens last 30 days, or revoked) removes `token` and fires `window` event `auth:expired`; `AuthProvider` listens and clears `user`/`token`. A 401 without a token (wrong PIN) is a normal error.
- 429 (rate limited) becomes "Too many requests. Please try again in N seconds." from `Retry-After`. Backend limits: public 60/min per IP, signed-in reads 120/min, writes 30/min, suggestions 10/hour, `per_page` max 100.
- Hooks normalise list results with `Array.isArray(res) ? res : res.data || []`.

### Pattern: service, then hook, then component
```js
// features/x/api/xService.js
export const xService = { list: async (params = {}) => await api.get("/x", { params }) };
// features/x/hooks/useX.js: useState for data/loading/error, useCallback fetchers, try/catch/finally
```
See `features/buses/api/busService.js` and `features/buses/hooks/useBuses.js` as the reference implementation. Components never import `shared/api/api` directly. Existing services: `busService`, `tripService`, `routeService` (buses); `stopService` (stops); `contributionService`, `stationService`, `locationService` (states/districts/cities, `getX(params, signal)`) (contributions). Search calls accept an abort `signal` (`stationService.getStations` and `routeService.*` take `{ params, signal }`; `busService.getAllBuses(params, signal)`) so searchable selects can cancel requests.

### Auth
`AuthProvider` in `AuthContext.jsx`; import the hook from `shared/context/useAuth` (`useAuth()`). Context files export only components (Vite fast refresh), so the context object and hooks live in their own files. Values: `token`, `user`, `loading`, `login(phone, pin)`, `register`, `sendOtp`, `verifyOtp`, `resetPin`, `logout`, `refreshUser`, `otpData`. Login uses a phone number and PIN. A forgotten PIN is reset by support: `ForgotPin.jsx` links to WhatsApp. The OTP reset (`ResetPin.jsx`, `sendOtp`, `verifyOtp`, `resetPin`) is kept but unused until the backend can send SMS (its API returns 503). The profile comes from `GET /user/me`. Auth pages (Login, Register, Forgot PIN) share `components/AuthLayout.jsx` (clean white, full screen on phones, centred card from 576px; back arrow, brand, title/subtitle, WhatsApp help footer) and `components/AuthFields.jsx` (`PhoneField` +91 with 10 digits, `PinField` 4–8 digits with show/hide to match backend `UserLoginRequest`, `TextField`, `AuthError`, `SubmitButton`, disabled until the fields are valid). The support WhatsApp number/link comes from `features/auth/support.js`. ResetPin (unused) still uses the old `.login-card`/`.btn-otp` styles.

### Storage keys
- localStorage: `token`, `yathra_tracked_bus`, `yathra_previous_section`, `yathra_recent_stops`, `yathra_ads_enabled`
- localStorage also: `yathra_recent_searches` (routes; each station `{ value, label, name, area }`, where label is the full Choices label with `<small>` area: keep it, because same-named stops in different places differ only by area; older entries without area still load), `yathra_recent_buses` (find page; stops share `yathra_recent_stops` with the Stops page, via `features/home/utils/recentItems.js`)
- sessionStorage: `yathra_bus_results_session`, `yathra_results_return`, plus `yathra_selected_stations_session` (HomeSection `SESSION_STATIONS_KEY`)
- New keys use the `yathra_` prefix. Wrap JSON.parse and storage access in try/catch.

### Bus search (Home → results page → tracking)
- Home (`HomeSection.jsx`), top to bottom: route card (From/To Choices.js selects with dots + dotted connector, × per row, swap on the divider, full-width **Find buses**; no date picker), "Bus name or number" and "Stop name" tap boxes (open `/find/bus` / `/find/stop`; the stop box is hidden in demo), `SponsoredAdCard`, then Search history (`features/home/utils/recentSearches.js`, localStorage `yathra_recent_searches`, last 5; tap reopens results; empty shows "Your recent searches will show here"). From 768px the find boxes read "Search by bus name or number" / "Search by stop name" with a hover and a light search square (only **Find buses** is solid blue); from 1024px the "Find your bus" heading spans both columns and history areas sit next to the stop name when there is room and wrap under it when not, and the two find boxes sit side by side (one box alone, as in the demo, spans the row). From 1024px the cards share one grid in two rows that line up: left: route card, then bus box | stop box, then the promo across both; right: the history card spanning all three rows (`home-main`/`home-aside` become `display: contents`). `contain: size` keeps it from stretching the rows; its rows share the card's height (up to 56px each, shrinking when short), so it never scrolls. A muted hint ("Your last 5 routes stay here", `.home-history-hint`) sits under the list, at the bottom of the card on desktop. History rows are 46px on phones (tighter than other ListCards, user asked 2026-12-31). The side column is 400px from 1280px (340px `--aside-w` below that). Between 1024 and 1279px the find boxes use the short phone labels. **Find buses** validates, saves the route to history, saves the stations to `yathra_selected_stations_session`, and navigates to `/search?from=<id>&to=<id>`. Swap only swaps; it does not search.
- `/search` renders `SearchResultsSection.jsx` (section `search-results`, public): a sticky top bar (back, From → To, "N buses · Today"; no title or sort, always departure order), then compact rows (`BusResultRow.jsx`) in one continuous list; only when ads are on is it split for a `SponsoredAdCard` after every 4 buses. Rows: dep ── duration ── arr, name + bus colour chip (`bus_color`; DB default is "Blue", so a wrong colour usually means missing data) + registration, status + days · km · fare. Order: upcoming buses first (the first gets a "Next bus" tag), then a "Departed earlier today" section (collapsed by default; open when returning from tracking or when no bus is upcoming, until the user taps the toggle), then "Not running today"; each in departure order. Buses within 2 h show "In 25 min"; with no upcoming buses a "No more buses today" note shows. It fetches from the URL params, so refresh and shared links work. Its station names show the area too (`splitStationLabel`). They come from the stations Home saved for this route; opened from a link, a refresh or a new tab (nothing saved) it loads them with `stationService.getStation(id)` (public `GET /stations/{id}`; `display_name` is the area).
- Back goes to `/` (stations stay filled from session). A row opens tracking with `previousSection = search?from=..&to=..`, so tracking Back returns to the results; `yathra_results_return` scrolls to the tapped row.
- `/find/bus` and `/find/stop` render `FindSection.jsx` (sections `find-bus` / `find-stop`, public, full-screen like `/search`): sticky bar with back + autofocused input; empty input shows Recent (last 5) + the first 12 items (`PAGE_SIZE`; `useStationSearch({ perPage })`, default 5 for dropdowns), typing shows live Results (buses: `busService.getAllBuses({search, per_page: 12}, signal)`, 300 ms debounce; stops: `useStationSearch`, 2+ letters). A bus row opens its trips (tracking in demo), a stop row opens its timings. `find-stop` is in the demo hidden list.
- Lists in the Search-history style (white card, grey uppercase title, divided rows, chevron) use the shared `features/home/styles/ListCard.css` (`.list-card*`); the bus colour chip is `components/BusColor.jsx`, the name formatter `utils/format.js`.
- `/buses/:busId/trips` renders `BusTripsSection.jsx` (full-screen, real data from `tripService.getTripsByBus(busId, { per_page: 100 }, signal)` = `GET /trips?bus_id=`; no mock data or booking): sticky bar (back, bus name + colour chip, reg · N trips), `TripRow.jsx` rows in the results look (dep ── duration ── arr, origin → destination, status, days · km; no fare, the API has none). Order: upcoming today (first = "Next trip"), departed today, not running today. Header falls back to `trips[0].bus` after a refresh. A row opens tracking with that `trip_id`. Back goes to `location.state.from` (`/find/bus` or `/buses`), default `/find/bus`.
- `/stops/:stopId/timings` renders `StopTimingsSection.jsx` (full-screen, real data from `stopService.getTripsAtStop(id, signal)` = `GET /stations/{id}/trips` → `{ station, trips }`; no mock data). Each trip has `time_at_stop` (estimated: trip departure + distance ÷ average speed, the same method as `/trips/buses`), bus fields, `origin_name`/`destination_name`, `starts_here`/`ends_here`, `days_of_week`, `stop_id`/`stop_name` (the stop the time is for). Rows (`StopTimeRow.jsx`): time + "Starts here"/"Ends here" tag, bus + colour + reg, origin → destination, status + days. Order: upcoming (first = "Next bus"), departed (collapsed, open when nothing is upcoming), not running today. A row opens tracking with that `trip_id`. Back goes to `location.state.from` (`/find/stop` or `/stops`), default `/find/stop`. The endpoint includes child stops (`stations.parent_id`), so a trip passing several of them has one row per stop: key rows by trip + stop, and each row shows its stop name when the page covers more than one stop.
- `/tracking` (`TrackingSection.jsx`) is full-screen (no AppHeader; DesktopNav or BottomNav shows, and the status footer sits above it on phones) with the shared sticky bar (`sr-topbar trk-topbar`): name + colour chip, origin → destination, reg · operator. It is real data only, in every build: the trip (`tripService.getTrip(trip_id)`, or without a `trip_id` the bus's current/next trip today via `getTripsByBus`) plus its stops (`routeService.getRouteNodes(route_id)`). Position and stop times are **estimated from the schedule** (departure + distance share × duration; no GPS, no delay, no speed), and the UI says so ("Estimated location", "Scheduled", footer "Estimated from schedule, not live GPS"). A trip not running today shows its timeline without a position. Passed stops show a grey "Passed" pill (others "Scheduled"/"Expected"), the last stop shows "Arr" instead of "Dep", and Origin/Destination labels are neutral grey. No mock fallback: a missing trip shows "Trip Not Available". (Tickets is sample data and has no Track button.)
- Row pieces shared by result and trip rows: `features/home/components/RowParts.jsx` (`Time`, `RunningDays`) and `utils/format.js` (`parseRunningDays`, `formatMinutes`, `formatIn`, `formatDistance`, `formatClock` for API "17:15:00").
- **Changes for today** (from Yathra Fleet): the API adds `today` to each trip (`null` or `{ status: Cancelled|Late, delay_minutes, replacement_bus }`). `features/home/utils/dayChange.js` reads it; results, stop timings, bus trips and tracking show "Cancelled today", "Late by N min" or "Replacement bus today". A cancelled trip is never the "Next bus", and a late one departs `delay_minutes` later.
- **When a trip runs**: `features/home/utils/tripPlan.js` (`runsToday`, `planDays`, `planNote`). Use the API's `is_running_today`, never the weekday alone: KSRTC trips can be seasonal ("Sabarimala special, until 20 Jan") or on picked dates ("Only on 14 Jan"). KSRTC depot trips have `bus_id` null and `bus_name` "KSRTC Fast Passenger", so open them by `trip_id`.
- Time and sort helpers: `features/home/utils/busTime.js` (`parseTimeToMinutes`, `isPastTime`, `sortBuses`; Fastest sorts by `time_taken_raw`).
- `GET /trips/buses` returns `days_of_week` as a JSON string, Sun..Sat (`[1,1,1,1,1,1,1]`); rows hide the days if it is missing.

- `SponsoredAdCard` (ad slot, all pages, only when ads are on) shows **Yathra's own promos** ("From Yathra": add a missing bus → /contribute, search by bus → /find/bus, stop timings → /find/stop; `index` picks one). While the browser can install the PWA, slot `index` 0 shows "Install" instead (`shared/utils/installPrompt.js` keeps the one-time `beforeinstallprompt` event; imported in `main.jsx` so it is caught before render; Chrome/Edge/Android only, iOS has no such event). From 768px the card drops the title's "· Add it" part (the button already names the action) and its thick blue left edge (plain 1px border). The icon tile is 34px (the logo slot size; `.sponsored-ad-logo > *` scales brand logos to 0.75, so the tile sets `transform: none`). Never put real brands or their logos in it: an unsigned ad for a real company reads as an endorsement. A real ad network replaces this one component.

### Contributions
`POST /suggestions` with `{ suggestable_type, proposed_data }` (`contributionService.submitContribution`). There is one form component per type in `features/contributions/components/forms/`. The menu (`ContributeSection.jsx`, list from `CONTRIBUTION_TYPES`) uses the ListCard style, then a WhatsApp card (`whatsappLink` from `features/auth/support.js`), `SponsoredAdCard`, and a "How it works" box; its CSS classes are `contrib-*`. It is full-screen with the shared `sr-topbar` ("Contribute" + subtitle, back to Home; inside a form the bar shows the form title from `CONTRIBUTION_TYPES.formTitle/formHelp` and back returns to the list). A "My contributions" card on top (count + points from `useProfile` = `GET /user/me`) opens `/history`.
- Forms (Bus, Stop = station, Route, Stop on a route, Trip) are built from `components/fields/`: `FormShell` (title, help, error box, sticky "Send suggestion" button above the BottomNav, disabled until the form is valid), `TextField` (label above, hint, error, unit suffix), `ChipGroup` (radio pills for fixed choices, optional colour swatch) and `SearchSelect` (inline combobox: tap opens a search box with **at most 5 API results**, 300 ms debounce, abort on new query, ↑/↓/Enter/Esc, disabled with a hint until the field it depends on is picked). Open, the search box takes the closed select's place at the same 48px height and the results float below it (absolute, max 280px, z-index 20, above the sticky submit bar), so the form never changes height.
- `fields/options.js` holds `PICKER_LIMIT = 5`, the loaders (`loadStations`, `loadRoutes`, `loadBuses`, `loadStates`, `loadDistricts(stateId)`, `loadCities(districtId)`, all `(query, signal)` with `per_page: 5`), `getRouteStops(routeId)` (cached per route, filtered in the browser), and option builders `{ id, label, sub }` (stop sub = area; route sub = "Via Koomanchira" from `path_signature`, or "Direct").
- Payload keys match `../yathra-backend/app/Http/Requests/StoreSuggestionRequest.php` (trip times `H:i`, `days_of_week` 7 flags Sun..Sat). Styles: `styles/Forms.css` (`cf-*`; `sp-*` = `SuccessPopup`).

### Tickets
- `/tickets` (`TicketsSection.jsx`, `tk-*` classes) shows **sample data** (`initialTickets`, 4 tickets; booking is not live) with a "Sample tickets. Booking is coming soon." note, and is hidden in the demo build. Full-screen: `sr-topbar` "My tickets · N upcoming" with a search toggle (PNR, stop or bus), Upcoming / Past tabs, boarding-pass cards (date + status pill, `Time` ── duration ── `Time`, stations with the hub as a second line, bus · seat · fare, "Show pass"), one `SponsoredAdCard` after the first ticket. A card opens a sheet (bottom sheet on phones, dialog from 576px): QR-style pass drawn from the PNR (not scannable), PNR with Copy, detail rows, Download PDF (toast only). There is no Track button (sample tickets have no real trip). From 768px the bar is a plain page heading; from 1024px the cards are a 2-column grid.

### Account (profile + history)
- `/profile` (`ProfileSection.jsx`, tab "Account"): initials avatar, name, phone `+91 98765 43210`, trust pill (icon + word), 3 stat tiles (contributions, points, trust score) from `GET /user/me`, then ListCard rows: My contributions, Show ads switch (not in demo), Help on WhatsApp, Log out.
- `/history` (`HistorySection.jsx`, full-screen, `GET /suggestions` 10 per page, next page loads when the end scrolls into view): the shared `sr-topbar` ("My contributions", "N sent · M points"), one ListCard of rows (type icon tile, title, "Bus · 5m ago", status pill icon + word: In review / Approved / Not approved / Flagged, "+10 points" when approved), then `SponsoredAdCard`. A row opens a bottom sheet (`hist-*` classes, z-index above BottomNav, Esc closes) with the status message, the admin review note, and the proposed fields in plain words per type. Opened with `navigate("/history", { state: { from } })`; Back returns to `contribute` or `profile` (default).

## Conventions
- Tabs for indentation, double quotes, semicolons.
- Components are `.jsx` arrow functions with a default export. Services and hooks are `.js` with named exports.
- Prefer Bootstrap utility classes and `bi bi-*` icons. Put custom CSS in the feature's `styles/` file. Shared animations and theme live in `shared/styles/theme.css`.
- Design mobile-first: `BottomNav` is the primary nav on phones (Home, Contribute, Tickets, Account; Buses and Stops are reached from Home's find boxes; Contribute and Account send guests to login). From 768px `DesktopNav` (`.dnav` top bar, 64px: logo, the same four tabs, "Log in" for guests that returns to the current page) replaces it. **Both show on every page.** Home is highlighted on the search-flow pages and Account on profile and history: `HOME_FLOW` / `ACCOUNT_FLOW` / `isTabActive` in `shared/config/navFlows.js`, used by both menus. The full-screen pages (search-results, find-bus, find-stop, bus-trips, stop-timings, tracking, history, contribute, tickets; `fullScreen` in Dashboard) hide AppHeader and keep 88px of bottom padding on phones so the floating menu covers nothing.
- **Phones (<768px) are frozen** (the user is happy with them, 2026-12-27): put tablet/desktop styles only inside `@media (min-width: 768px)` / `(min-width: 1024px)` and never edit base (mobile) rules for a wide-screen change. Check by comparing 360px screenshots before and after.
- Breakpoints: <768 phone · 768–1023 tablet (top bar + one centred column) · ≥1024 desktop (two columns on Home, Tracking, Contribute menu). Account from 768px is one 720–840px column: `profile-main` becomes one card (profile left, numbers right, split by thin lines) above the settings list ("Your account" head shown from 768px), under an "Account" page heading (`.profile-head`, 768px+, like the other main tabs). Tokens (theme.css, ≥768): `--nav-h` 64px, `--page-max` 1120px, `--col-main` 720px, `--aside-w` 340px.
- Page heights from 768px: full-screen pages sit under DesktopNav, so they use `min-height: calc(100dvh - var(--nav-h))`, not `100vh` (that always scrolls by 64px). The Contribute menu (a main tab) shows a plain page heading there instead of the sticky back bar; its forms keep the bar.
- Full-screen headers from 768px (`.sr-topbar` in SearchResults.css, `.find-topbar` in FindSection.css) stick under the nav, use the page background with no bottom rule (they read as the page title, not a second white header), and line up with the page column through `--content-w` (default `--col-main`; a page widens it, e.g. `.contrib-page.is-menu` and Tracking use `--page-max` at ≥1024, forms 640px).
- Two-column pattern: where the side items are next to each other in the DOM, wrap them (`home-main`/`home-aside`; `profile-main`/`profile-aside` use the same trick for the Account card) and give the wrappers `display: contents` below 1024px so phones are unchanged; the aside is sticky under the nav. Where they are not (Contribute menu, Tracking), place the existing children with CSS grid (`grid-column`/`grid-row`) so the phone DOM order stays as is.
- Show user-facing errors from `err.message`.

## Security
- Stop, city and bus names are user-supplied (suggestions). Choices runs with `allowHTML: true`, so build station labels only with `stationLabel(name, area)` (escapes both parts) and pass stored labels through `safeStationLabel` (`features/home/utils/recentSearches.js`; `escapeHtml` in `utils/format.js`). Never put API or stored strings into `innerHTML`; parse with `DOMParser` (inert) or render text with React.
- Security headers (CSP, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy) are in `public/.htaccess` and `public/_headers`. The CSP allows scripts only from the site, styles/fonts also from Google Fonts (burger ad cards), images from the site/data/blob, and API calls to `__API_ORIGIN__`, which the `apiOriginHeaders` plugin in `vite.config.js` replaces with the origin of this mode's `VITE_API_BASE_URL` after the build. **Adding a new external origin (script, image, font, API) means adding it to both files**, or it is blocked in production. The dev server sends no CSP, so check a build (serve `dist/` with these headers) after such a change.
- The service worker never caches API or cross-origin responses (`public/sw.js`).

## Checklist: adding a new section
1. Add the `<Route path="/x" element={<Dashboard navigateTo={navigateTo} />} />` in `App.jsx`.
2. Add a branch to `getActiveSection()` in `Dashboard.jsx`. Put specific paths (`/x/:id/...`) before the generic `startsWith("/x")`.
3. Render it: `{activeSection === "x" && <XSection ... />}`.
4. If it is public, add it to `PUBLIC_SECTIONS` in Dashboard.
5. Add a nav entry in `BottomNav.jsx` and/or `DesktopNav.jsx` if needed.
6. Create `features/x/{api,hooks,components,styles}`.

## Deploy and PWA
- Run `npm run build` locally, then upload `dist/` to the host (shared hosting, `public_html` or a subfolder). `public/.htaccess` does the SPA rewrite to `index.html`. `vercel.json`, `_redirects` and `_headers` cover other hosts.
- `public/sw.js` is registered in production as `/sw.js?v=<package.json version>`. `vite.config.js` reads the version and injects only it as `import.meta.env.VITE_APP_VERSION`; do not import `package.json` in app code (it would ship the whole file). **Bump `version` in package.json** on release so clients pick up the new app shell.
- Bundle splitting: `vite.config.js` puts libraries in `vendor-react` and `vendor` chunks (keeps every chunk under 500 kB). `sw.js` precaches only the JS/CSS that `index.html` links, so do not lazy-load sections (`React.lazy`/`import()`) without also precaching those chunks, or unvisited screens break offline.
- Never commit `.env`. `.env.production` holds the production API URL.
- Icons (2026-12-27): one mark (white bus front on a blue gradient rounded square), shared with the admin panel. `public/pwa-icon.svg` (full), `public/favicon.svg` (simplified for 16–48px), `favicon.ico` (16/32/48), `icons/apple-touch-icon.png` (180, square), `icons/yathra-192|512.png` (purpose any), `icons/yathra-maskable-512.png` (glyph inside the safe zone). PNGs are rendered from the SVGs. If an icon changes, update the `sw.js` precache list and bump its cache name.

## Demo mode
- For showing the app to outside parties. `npm run build:demo` uses `.env.demo` (`VITE_DEMO_MODE=true`, production API) and writes `dist-demo/`. The normal build is unchanged.
- `src/shared/config/demoMode.js` exports `DEMO_MODE` and `isSectionHidden(section)`. Hidden sections (tickets, stops, stop-timings, bus-trips, find-stop) leave the nav and redirect to `/`.
- It also turns off ads and the default ₹25 fare. (Tracking is real-data-only in every build now.)
- Sample data is hidden, never deleted. New screens with sample data must be added to the hidden list.

## Known gotchas (recorded, not yet fixed)
- None currently.

## Project memory
This file is the project's shared memory for Claude. When a convention, endpoint, storage key or architectural decision changes, or a gotcha is fixed, update the matching section here in the same change.
