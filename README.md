# Tomingle

Tomingle is a React 19 + TypeScript video-chat frontend with a small Node.js
WebSocket matchmaking and signaling service. The browser uses WebRTC for
peer-to-peer audio/video. The signaling service forwards connection setup and
relays chat text; it does not record media or persist chat.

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
port `3001`, and the frontend proxies `/signal` and `/health` to it.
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

## Signaling configuration

Copy `.env.example` to `.env` and set values for the local environment:

| Variable | Default | Purpose |
| --- | --- | --- |
| `SIGNAL_PORT` | `3001` | HTTP and WebSocket signaling server port |
| `ALLOWED_ORIGINS` | localhost and `192.168.1.11:5174` | Comma-separated browser origins allowed to open `/signal` |
| `TRUST_PROXY` | `false` | Read `X-Forwarded-For` only when behind a trusted reverse proxy |
| `MAX_PER_IP` | `5` | Maximum simultaneous signaling connections per client IP |
| `LOG_LEVEL` | `info` | Structured log verbosity: `error`, `warn`, `info`, or `debug` |
| `VITE_TURN_URL` | empty | Optional comma-separated TURN server URLs |
| `VITE_TURN_USERNAME` | empty | TURN username; do not commit real credentials |
| `VITE_TURN_CREDENTIAL` | empty | TURN credential; do not commit real credentials |

The server exposes `GET /health` with uptime, connected-client, and waiting
queue counts. Its matchmaking queue, blocked IDs, rate counters, and temporary
IP bans are in memory. Reports are appended to
`server/data/reports.jsonl`; they contain a timestamp, reason, optional note,
and anonymous participant IDs, never video or chat content.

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

## Production checklist

- Serve the app and signaling endpoint behind trusted HTTPS/WSS certificates.
- Configure a trusted reverse proxy and set `TRUST_PROXY=true` only when it
  overwrites client-supplied forwarding headers.
- Configure TURN and verify calls through restrictive networks.
- Add active moderation, report review, user blocking controls, rate-limit
  monitoring, and an abuse-response process.
- Set an explicit report-retention policy and protect access to report files.
- Review legal, privacy, age assurance, accessibility, and data-retention
  requirements before serving the public.
- Do not expose the current Vite development server directly to the internet.
