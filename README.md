# Tomingle

Tomingle is a React 19 + TypeScript video-chat frontend with a small Node.js
WebSocket matchmaking and signaling service. The browser uses WebRTC for
peer-to-peer audio/video. The signaling service forwards connection setup and
relays chat text and camera/microphone state flags; it does not record media or
persist chat. Chat messages receive a server acknowledgement and show a
not-sent status if delivery is rejected.

## Requirements

- Node.js 22.12 or newer
- npm
- Camera and microphone permissions in a modern browser

## Run locally

```powershell
npm install
Copy-Item .env.example .env
npm run dev:all
```

The app listens on `https://localhost:5174`; the signaling server listens on
port `3001`, and the frontend proxies `/signal`, `/health`, and `/presence` to it.
`npm run dev` is an alias for `npm run dev:all`. Vite generates a local
self-signed certificate, so browsers show a certificate warning. Only bypass
it when you recognize the local development server.

## Test on Wi-Fi

1. Make sure the computer hosting the app is reachable at `192.168.1.11`.
2. Allow Node.js/Vite through Windows Firewall for private networks.
3. Keep `npm run dev:all` running.
4. On both devices on the same Wi-Fi, open
   `https://192.168.1.11:5174/chat`, accept the development certificate warning,
   and click **Find a stranger**.
5. Grant camera and microphone access on both devices. The app will match
   waiting users and then establish a WebRTC call.

`192.168.1.11` is a private LAN address. It is not reachable from the public
internet. Guest Wi-Fi or router client isolation may prevent devices from
connecting to each other.

## Deploy the frontend to Vercel

The project is a Vite + React app. Its build prerenders the landing page,
privacy policy, terms, chat entry, and a custom 404 into `dist`, then serves
route-specific metadata and client bundles. Configure the Vercel project with
the repository root as the Root Directory, the Vite framework preset, `npm ci`
as the install command, `npm run build` as the build command, and `dist` as
the output directory. The explicit route rewrites in `vercel.json` point to
the generated chat and policy pages; unknown URLs use the generated 404 page.

The canonical host, Open Graph URLs, robots file, and sitemap currently use
`https://tomingle.vercel.app`. If you deploy on a custom domain, update those
URLs in `src/seo-data.ts`, `scripts/prerender.mjs`, `index.html`,
`public/robots.txt`, and `public/sitemap.xml`, then redeploy. After deployment,
verify the preferred HTTPS domain and submit `/sitemap.xml` in Google Search
Console and Bing Webmaster Tools.

The frontend needs a separately running WebSocket signaling service. In
Vercel, open **Project → Settings → Environment Variables** and add:

| Variable | Value |
| --- | --- |
| `VITE_SIGNAL_URL` | `wss://<your-signaling-host>/signal` |
| `VITE_TURN_URL` | Optional TURN URL(s), comma-separated |
| `VITE_TURN_USERNAME` | Optional TURN username |
| `VITE_TURN_CREDENTIAL` | Optional TURN credential |

Set these for Production and any Preview environment you use, then redeploy.
The landing page's read-only online indicator derives its HTTPS `/presence`
endpoint from `VITE_SIGNAL_URL`; no additional Vercel variable is required.
Vite embeds `VITE_*` values into the public JavaScript bundle; they are not
secrets. Do not put long-lived TURN credentials there. Use short-lived TURN
credentials from a backend for a public deployment.

## Social sign-in integration

The landing page's Google, Facebook, and Apple buttons are UI-only. The
`src/auth` module exposes a provider interface and a stub that returns
`not configured`; it does not create users or send credentials anywhere.
To enable sign-in later, replace the stub with a real adapter (for example,
Firebase Auth, Supabase Auth, Clerk, or Auth.js), add the provider SDK and
server-side session/token validation as appropriate, and connect its result to
the app without weakening the existing 18+ check before matchmaking.

For production, configure `https://tomingle.vercel.app` as the allowed web
origin and `https://tomingle.vercel.app/auth/callback` as the app return URL
when the chosen SDK supports that route. Register the provider-specific
callback URL shown by the selected service too; some providers (including
Firebase) use a provider-hosted callback endpoint instead of the app URL.
Use the corresponding localhost callback only for local development, and
register each production or preview origin explicitly rather than using a
wildcard. Apple and Facebook sign-in require developer accounts and their
provider review/configuration before release.

The landing-page handwritten accents use the locally bundled Caveat font
(`@fontsource/caveat`, SIL Open Font License 1.1); the font is decorative and
has a system cursive fallback.

## Deploy the signaling service

Deploy `server/index.js` as a persistent Node.js WebSocket web service (for
example, a Render Web Service from this repository):

- Runtime: Node.js 22.12 or newer
- Build command: `npm ci --omit=dev`
- Start command: `npm run start:signal`
- Health check path: `/health`

The service accepts the platform-provided `PORT` environment variable. In the
signaling host's environment settings, configure:

| Variable | Value |
| --- | --- |
| `ALLOWED_ORIGINS` | `https://tomingle.vercel.app` plus any exact custom/preview origins |
| `MAX_PER_IP` | `5` (raise this if legitimate users share a public IP) |
| `TRUST_PROXY` | `true` only if the host overwrites forwarding headers |
| `LOG_LEVEL` | `info` |
| `LOCATION_MATCH_TIMEOUT_MS` | `10000` |
| `PRESENCE_THROTTLE_MS` | `3000` |

Copy the signaling service's HTTPS hostname into Vercel as
`VITE_SIGNAL_URL`, using `wss://` and the `/signal` path. Confirm its
`https://<signaling-host>/health` responds before testing matchmaking. Vercel
environment-variable changes apply only to new deployments.
The same allowed origin must be listed for the public `/presence` endpoint.
The server returns aggregate connection counts there with a short cache and
CORS limited to `ALLOWED_ORIGINS`.

The current matchmaking queue is in memory. Keep this backend to one instance:
if you scale it horizontally, clients can land on different queues and fail
to match. Cross-instance matchmaking requires shared state/pub-sub (for
example, Redis), which is not included. Vercel Functions currently support
WebSockets in beta, but their instances are independent; using this in-memory
queue there would not guarantee that users meet on the same instance. See
[Vercel's WebSocket guidance](https://vercel.com/kb/guide/do-vercel-serverless-functions-support-websocket-connections).
For a service that sleeps when idle, expect a cold start; use an always-on
service plan if first-connection latency matters.

## Signaling configuration

Copy `.env.example` to `.env` and set values for the local environment:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SIGNAL_PORT` | `3001` | HTTP and WebSocket signaling server port |
| `PORT` | platform-provided | Used when `SIGNAL_PORT` is unset on hosts such as Render |
| `ALLOWED_ORIGINS` | localhost and `192.168.1.11:5174` | Comma-separated browser origins allowed to open `/signal` |
| `TRUST_PROXY` | `false` | Read `X-Forwarded-For` only when behind a trusted reverse proxy |
| `MAX_PER_IP` | `5` | Maximum simultaneous signaling connections per client IP |
| `LOG_LEVEL` | `info` | Structured log verbosity: `error`, `warn`, `info`, or `debug` |
| `LOCATION_MATCH_TIMEOUT_MS` | `10000` | Time before a nearby search falls back to anywhere |
| `PRESENCE_THROTTLE_MS` | `3000` | Minimum interval between presence broadcasts |
| `VITE_SIGNAL_URL` | empty | Production WebSocket endpoint; local dev uses the Vite proxy |
| `VITE_TURN_URL` | empty | Optional comma-separated TURN server URLs |
| `VITE_TURN_USERNAME` | empty | Optional TURN username; public if set in a Vite build |
| `VITE_TURN_CREDENTIAL` | empty | Optional TURN credential; public if set in a Vite build |

The server exposes `GET /health` with uptime, connected-client, and waiting
queue counts, plus online and active-call counts. `GET /presence` exposes the
same live counts for the landing page and is cached for three seconds.
`LOCATION_MATCH_TIMEOUT_MS` controls how long a nearby search waits before
falling back; `PRESENCE_THROTTLE_MS` limits broadcast frequency. Its
matchmaking queue, blocked IDs, rate counters, temporary IP bans, and any
manually selected country code are held in memory. Reports are appended to
`server/data/reports.jsonl`; they contain a timestamp, reason, optional note,
and anonymous participant IDs, never location, video, or chat content.

## Presence and optional country matching

The online pill counts currently connected signaling sockets (typically
browser tabs, not unique people). The waiting and active-call numbers are
available from `/health` and `/presence`. The landing page reads `/presence`
without opening a signaling socket and hides the pill if the endpoint cannot
be reached.

Nearby matching is optional, off by default, and uses a country selected
manually from the ISO country list. Tomingle does not perform IP geolocation,
use a third-party location provider, or request browser coordinates; therefore
there is no `GEO_PROVIDER` setting. Manual selection avoids geolocation service
cost, database licensing/size, and raw-IP location processing, but can be
incorrect and does not provide region-level matching. The country code stays
in server memory during matchmaking and the conversation only. The peer sees
the country only if both participants enable sharing; no exact location or
distance is sent. Users can clear the country in settings. Nearby searches
prefer another waiting user who selected the same country, then fall back to
anyone after `LOCATION_MATCH_TIMEOUT_MS`; users can always leave the option off
to match with anyone.

## Tests and checks

```powershell
npm test
npm run build
npm run lint
```

The server tests use Node's built-in test runner and `ws`.

## TURN and cross-network calls

The default ICE setup uses a public STUN server. STUN helps peers discover
network routes but does not relay media; some firewalls and NATs will prevent a
direct connection. For reliable calls across different networks, configure a
TURN service (for example, coturn or a hosted TURN provider) using the
`VITE_TURN_*` variables. Keep credentials private and prefer short-lived
credentials from a backend in production.

## WebRTC debug mode

For a real-device call, append `?debug=1` to `/chat` on both devices and open
each browser's developer console. `[Tomingle WebRTC]` entries report local
tracks before offer/answer creation, received remote tracks, video attachment
and playback results, ICE/peer states, selected candidate types, and inbound
and outbound audio/video stats every two seconds. `[Tomingle signaling]`
entries report outgoing/incoming message types, socket readiness, and close
events without logging chat contents. Increasing `bytesReceived` and
`framesDecoded` indicates remote media is arriving; `relay` candidates indicate
TURN is being used. Remove `?debug=1` to disable browser diagnostic logs.

## Production checklist

- Serve the app and signaling endpoint behind trusted HTTPS/WSS certificates.
- Configure Vercel's `VITE_SIGNAL_URL` to a reachable, persistent signaling
  service and allow the deployed site's exact origin on that service.
- Configure a trusted reverse proxy and set `TRUST_PROXY=true` only when it
  overwrites client-supplied forwarding headers.
- Configure TURN and verify calls through restrictive networks.
- Add active moderation, report review, user blocking controls, rate-limit
  monitoring, and an abuse-response process.
- Set an explicit report-retention policy and protect access to report files.
- Review legal, privacy, age assurance, accessibility, and data-retention
  requirements before serving the public.
- Do not expose the current Vite development server directly to the internet.
