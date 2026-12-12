# Sign-in and Give Attendance (Argus face check-in)

Students sign in to Upstride with their college Google account (`registernumber@klu.ac.in`, through Firebase),
then use **Give Attendance** (profile menu) to check in through **Argus**, the
face-attendance app on the organiser's laptop. Upstride never decides attendance itself: it shows "marked" only
when Argus says so. Full Argus protocol: `face-attendance/docs/upstride/README.md`.

```
Login (landing page) → Google popup (Firebase) → POST /api/session (server checks the Google ID token,
  @klu.ac.in only) → session cookie → Give Attendance → POST /api/argus-pass (pass for the signed-in student)
  → phone location → Argus /api/upstride/start (venue check) → camera steps → /finish (photos) → /result/<job>
```

## Venue location check

Argus refuses check-ins from phones outside the event's venue (set by the admin in Argus: **Venue location →
Set venue here**, radius 50 m by default). Upstride's part is only to read the phone's location
(`LocationWatch` in `src/lib/argus-checkin.ts`: most accurate reading from the last 30 s, at most ~8 s of
waiting, high accuracy) and send it to Argus; Argus decides. The reading overlaps the rest of check-in: it starts
when the dialog opens if location is already allowed (otherwise on the Start tap, so there's no surprise prompt)
and runs while the pass is fetched, so most students don't wait for it. It runs on each phone, so a crowd adds
no load for it on Upstride or Argus. Students see "Checking you're at the venue…", then either the camera steps or a reason
("You are about 340 m from the venue", "Location access is blocked", "Your location is too imprecise").

Argus can also require the **venue Wi-Fi**: it compares the public internet address of the check-in with the
venue router's (set in Argus with **Add this network**). Nothing changes in Upstride for this; students must
just be on that Wi-Fi, with mobile data, VPNs and iCloud Private Relay off ("Connect to the venue Wi-Fi…").

Location comes from the student's device: fake-GPS apps and developer tools can report any position, and a web
page can't detect that. It stops casual check-ins from outside the venue.

## Files

| File | What it does |
| --- | --- |
| `server/firebase-admin.mjs` | One Firebase Admin app: Auth (token checks) and Firestore (needs `FIREBASE_SERVICE_ACCOUNT`). |
| `server/firebase-auth.mjs` | Checks the Firebase ID token: signature, project, Google account, verified `@klu.ac.in` email → register number. |
| `server/sessions.mjs` | One live session per student (Firestore `activeSessions`), idle/closed limits, login log (`loginLogs`). |
| `server/auth.mjs` | Signed HttpOnly session cookie (register number + session id). |
| `server/api.mjs` | `/api/session`, `/api/heartbeat`, `/api/logout`, `/api/me`, `/api/argus-pass`, `/api/argus-config`, `/api/argus-url`, `/api/cron/cleanup`; refuses POSTs from other websites. |
| `server/argus-address.mjs` | Argus's current address: Argus reports it (HMAC-signed with `UPSTRIDE_SECRET`), stored in Firestore `config/argus`. |
| `api/index.mjs`, `vercel.json` | Vercel: one function answers every `/api/*` request with the same code; daily clean-up cron; region Mumbai. |
| Argus `argus_address.py` | Every 30 s finds this laptop's quick-tunnel address (cloudflared metrics) and reports it to `UPSTRIDE_URL`. |
| `server/argus-pass.mjs` | Signs the Argus pass for the signed-in student and sets the `upstride_phone` cookie. |
| `server/index.mjs` | Production server: serves `dist/` and the API. |
| `vite.config.ts` | Mounts the same API in `npm run dev` and `npm run preview`. |
| `src/lib/firebase.ts` | Firebase in the page (loaded on demand): Google popup limited to `@klu.ac.in`, emulator in development. |
| `src/components/landing/SignInDialog.tsx`, `src/app/AuthProvider.tsx` | Sign-in panel on the landing page, session state, route guard (signed-out visitors see the landing page). |
| `src/lib/argus-checkin.ts`, `src/components/attendance/GiveAttendanceDialog.tsx` | Camera, liveness prompts, upload, queue, result. |

## Settings (`.env`, git-ignored; template in `.env.example`)

| Key | Where it comes from |
| --- | --- |
| `UPSTRIDE_SESSION_SECRET` | Random value that signs the session cookie (command in `.env.example`). |
| `FIREBASE_SERVICE_ACCOUNT` | Path to the service-account key file (Firebase console → Project settings → Service accounts). Secret: outside the repo. |
| `VITE_FIREBASE_*` | Firebase web config of `upstride-154bc` (`firebase apps:sdkconfig WEB`). `VITE_FIREBASE_EMULATORS=true` uses the local emulators. |
| `UPSTRIDE_SECRET` | Same value as `UPSTRIDE_SECRET` in Argus's `.env` (`python upstride_pass.py new-secret` there). |
| `ARGUS_URL` | Optional fallback for Argus's address until Argus reports one. The page asks `/api/argus-config` at check-in time. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Vercel: the key file's contents (base64) instead of a path. Secret. |
| `CRON_SECRET` | Vercel: protects the daily clean-up job. Secret. |

Restart the portal after changing `.env`.

## Google sign-in (Firebase)

Session rules (server, `server/sessions.mjs`):
1. Only verified Google accounts `@klu.ac.in`.
2. One live session per student. It ends after **10 minutes without activity**, or **5 minutes after the
   portal is closed** (the page sends a heartbeat every 60 s; phones stop it when the browser goes to the
   background). Meanwhile the same account is refused on any other device.
3. Firestore `loginLogs`: one document per session (start, end, duration, end reason, IP, country, browser,
   OS, device type, device id) and per refused sign-in (reason). Deleted after 122 days by the server (daily
   clean-up on `expireAt`; Firestore's own TTL would need the paid Blaze plan).

Firestore rules (`firestore.rules`) deny all browser access; only the server (Admin SDK) reads and writes.

- **Development (emulators):** `VITE_FIREBASE_EMULATORS=true`, then `firebase emulators:start` in one terminal and
  the portal in another. The Google popup is the emulator's: add a fake account such as `9924051005@klu.ac.in`.
  Nothing reaches the real Firebase project. Works only on this Mac (the emulator is at `127.0.0.1`).
- **Real Google accounts:** turn sign-in on once with `firebase deploy --only auth`, set `VITE_FIREBASE_EMULATORS=false`,
  rebuild, and add every address students open (e.g. the Cloudflare tunnel's) under Firebase console →
  Authentication → Settings → **Authorized domains**.

## Cloudflare Tunnel (quick tunnels, no account needed)

Phones only allow the camera on `https://` pages, so both Argus and Upstride go through a tunnel.

```bash
brew install cloudflared                       # once
```

Terminal 1, Argus (HTTP locally; Cloudflare adds the https):
```bash
cd ~/Downloads/face-attendance && HTTPS=false .venv/bin/python app.py
```
Terminal 2, Argus tunnel → copy the `https://….trycloudflare.com` address:
```bash
cloudflared tunnel --url http://localhost:8000
```
Nothing to copy: Argus finds this address itself and reports it to Upstride (`UPSTRIDE_URL` in Argus's `.env`).

Terminal 3, Upstride:
```bash
cd ~/Downloads/Upstride && npm run build && npm start      # port 3000
```
Terminal 4, Upstride tunnel → copy its address (this is the link students open):
```bash
cloudflared tunnel --url http://localhost:3000
```
Then in Argus's `.env`: `UPSTRIDE_ORIGIN=https://<upstride-address>.trycloudflare.com,http://localhost:5173`
and restart Argus (Terminal 1).

Quick tunnels get a **new address every start**. Argus's own address needs nothing: it reports it within 30 s.
With Upstride on Vercel its address is fixed, so `UPSTRIDE_ORIGIN` and `UPSTRIDE_URL` never change. For a fixed address, use a named tunnel (needs a free Cloudflare account and a domain on Cloudflare):

```bash
cloudflared tunnel login
cloudflared tunnel create upstride
cloudflared tunnel route dns upstride portal.<your-domain>
cloudflared tunnel route dns upstride argus.<your-domain>
```
`~/.cloudflared/config.yml`:
```yaml
tunnel: upstride
credentials-file: /Users/<you>/.cloudflared/<tunnel-id>.json
ingress:
  - hostname: portal.<your-domain>
    service: http://localhost:3000
  - hostname: argus.<your-domain>
    service: http://localhost:8000
  - service: http_status:404
```
```bash
cloudflared tunnel run upstride
```

## Test

In the Argus dashboard: event **live**, attendance window **open**, the signed-in student on the roster with a
photo. Open the Upstride address → sign in → Give Attendance → Start Face Check. Expected outcomes:

- Marked: Argus shows the student as **Upstride+Face**.
- Second student on the same browser: "This phone has already checked in another student…".
- Window closed: "Attendance closed at …".
- Venue set and phone far away: "You are about N m from the venue…". Location blocked: "Location access is blocked…".
- Argus not running or not reported yet: the dialog says check-in is not connected and the button is disabled.
- Signed out: every page goes to the landing page; `/api/argus-pass` answers 401.
- A Google account outside `@klu.ac.in`: "Only college accounts (registernumber@klu.ac.in) can sign in to Upstride."

## Upstride on Vercel

- `vercel.json`: Vite build to `dist/`, every `/api/*` request to `api/index.mjs` (region `bom1`, next to Firestore
  in asia-south1), a daily clean-up cron at 03:00 IST.
- All session state is in Firestore (no server memory), so any number of function copies agree. Heartbeat times
  are saved at most every 2 minutes, so a session ends 10–12 min after the last activity, or 5–7 min after the
  page closed.
- Vercel environment variables: `UPSTRIDE_SECRET`, `UPSTRIDE_SESSION_SECRET`, `FIREBASE_SERVICE_ACCOUNT_JSON`,
  `CRON_SECRET`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
  `VITE_FIREBASE_APP_ID`.
- Firebase: add the Vercel domain to Authentication → authorized domains.
- Argus `.env`: `UPSTRIDE_ORIGIN=https://<project>.vercel.app` and `UPSTRIDE_URL=https://<project>.vercel.app`,
  then restart Argus. It prints "Told Upstride … that Argus is at …".
