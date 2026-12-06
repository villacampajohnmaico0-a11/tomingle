# Tomingle Website Report

**Reviewed:** December 6, 2026  
**Project:** `tomingle`  
**Configured LAN address:** `https://192.168.1.11:5174`

## Summary

Tomingle is a React single-page app with a Node.js WebSocket matchmaking and
signaling service. It pairs real connected clients; it does not generate
matches, users, online counts, or chat messages. The landing-page illustration
is labelled **PREVIEW**. A real two-device camera-and-microphone conversation
has not been verified, so end-to-end WebRTC reliability is not claimed.

## Frontend

- **Stack:** React 19, TypeScript, Vite, React Router, CSS, and Lucide icons.
- **Routes:** `/` (landing), `/chat`, `/privacy`, `/terms`, and not-found.
- **Structure:** reusable components, separate route pages, and dedicated
  media, signaling, and peer-connection hooks.
- **Chat:** requests camera/microphone access after the user starts; shows the
  local preview; supports mute/camera toggles, device switching, supported
  speaker-output selection, text chat, next/leave, fullscreen, report, and
  block-and-skip.
- **Safety and status:** first-search 18+ confirmation, readable connection
  status, inline error banners, waiting-too-long hint, signaling reconnect
  attempts, and a 20-second WebRTC connection timeout.
- **Responsive/accessibility:** desktop video plus chat panel; mobile slide-up
  chat sheet and unread badge; keyboard-accessible shared buttons/dialogs,
  reduced-motion support, safe-area padding, and layouts checked at the
  requested viewport widths.
- **Privacy and terms:** disclosures describe peer-to-peer WebRTC/STUN address
  exposure, relayed non-persistent chat, report storage, and the local
  development service's limitations.

## Backend and protocol

- `server/index.js` serves HTTP health checks and WebSocket signaling on port
  `3001`. Vite serves HTTPS on port `5174`, with `/signal` and `/health`
  proxied to the service.
- Existing message types remain intact: client `join`, `next`, `leave`,
  `signal`, and `chat`; server `matched`, `signal`, `chat`, `peer-left`, and
  `error`. Reporting, blocking, and report acknowledgement are additional
  types.
- The in-memory random queue pairs connected clients only. Closed clients are
  removed, queue size is capped, and a recently skipped or blocked partner is
  not immediately paired again.
- Incoming JSON is type-checked and size-limited. Chat text is capped at 1000
  characters and stripped of control characters. Signaling payloads are
  restricted to offer/answer descriptions or ICE candidates.
- Per-socket limits cover chat, signaling, join/next, and reports. The service
  also applies a configurable per-IP connection limit, checks allowed origins,
  pings clients every 25 seconds, and closes sockets after repeated protocol
  violations.
- Reports append JSONL records with timestamp, reason, optional note, and
  anonymous participant IDs; they do not contain media or chat transcripts.
  Several reports against a distinct target IP trigger a temporary in-memory
  IP ban. The report file is local plaintext and needs an operator-defined
  retention/access policy.
- `GET /health` reports service uptime, connected clients, and queue size.
  Logs are structured JSON; SIGINT/SIGTERM initiate graceful shutdown.

## Configuration and running

Copy `.env.example` to `.env`, then run:

```powershell
npm install
Copy-Item .env.example .env
npm run dev:all
```

`npm run dev` is an alias. The app is available at
`https://localhost:5174` and, on the configured LAN, at
`https://192.168.1.11:5174`. The development certificate is self-signed, so
browsers warn that the connection is not publicly trusted. Only bypass that
warning for the local server you intended to open. Allow Node.js/Vite through
Windows Firewall on private networks; guest Wi-Fi or client isolation can
prevent device-to-device access.

`SIGNAL_PORT`, `ALLOWED_ORIGINS`, `TRUST_PROXY`, `MAX_PER_IP`, and `LOG_LEVEL`
configure the server. `TRUST_PROXY` defaults to false and should be enabled
only behind a proxy that overwrites forwarded-address headers. Optional
`VITE_TURN_URL`, `VITE_TURN_USERNAME`, and `VITE_TURN_CREDENTIAL` configure a
TURN service; do not commit real credentials.

## Vercel deployment check

The deployed root page loaded, but the live `/chat` route returned Vercel
`404 NOT_FOUND`, and a no-join WebSocket probe to the same-origin `/signal`
returned 404. The source now includes a Vercel SPA rewrite and configurable
`VITE_SIGNAL_URL`; these changes still need to be deployed. A separate
persistent signaling service must be deployed and allowed to accept the
production Vercel origin before matchmaking will work on the public site.

## Validation and limitations

- `npm test` — passed; covers two-client pairing, signal/chat relay,
  disconnect notification, malformed and oversized messages, chat rate
  limiting, report storage, health response, and origin rejection.
- `npm run build` — passed (TypeScript and Vite production build).
- `npm run lint` — passed.
- The HTTPS frontend and proxied `/health` endpoint were checked locally.
- Automated browser viewport checks at 320, 375, 414, 768, 1024, 1280, 1536
  pixels and landscape phone sizes showed no horizontal overflow; the search
  action did not overlap the control bar.
- Physical two-device camera/microphone permission and WebRTC call testing
  remains unverified. The current default ICE configuration uses STUN only;
  TURN is needed for reliable calls across restrictive or different networks.
- This is a local development setup, not a production-ready public service.
  Production requires trusted HTTPS/WSS, configured TURN, active moderation
  and abuse response, report retention/access controls, and a reviewed
  privacy/age-assurance process.
