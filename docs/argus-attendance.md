# Sign-in and Give Attendance (Argus face check-in)

Students sign in to Upstride, then use **Give Attendance** (profile menu) to check in through **Argus**, the
face-attendance app on the organiser's laptop. Upstride never decides attendance itself: it shows "marked" only
when Argus says so. Full Argus protocol: `face-attendance/docs/upstride/README.md`.

```
Sign in (/login) → session cookie → Give Attendance → POST /api/argus-pass (pass for the signed-in student)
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
| `server/auth.mjs` | Sign-in: checks the password against an scrypt hash, signed HttpOnly session cookie (12 h), 5 wrong tries → 5-minute lockout. |
| `server/api.mjs` | `/api/login`, `/api/logout`, `/api/me`, `/api/argus-pass`; refuses POSTs from other websites. |
| `server/argus-pass.mjs` | Signs the Argus pass for the signed-in student and sets the `upstride_phone` cookie. |
| `server/make-login.mjs` | `npm run make-login`: creates or changes the account in `.env` (hash only). |
| `server/index.mjs` | Production server: serves `dist/` and the API. |
| `vite.config.ts` | Mounts the same API in `npm run dev` and `npm run preview`. |
| `src/pages/LoginPage.tsx`, `src/app/AuthProvider.tsx` | Login page, session state, route guard (signed-out visitors go to `/login`). |
| `src/lib/argus-checkin.ts`, `src/components/attendance/GiveAttendanceDialog.tsx` | Camera, liveness prompts, upload, queue, result. |

## Settings (`.env`, git-ignored; template in `.env.example`)

| Key | Where it comes from |
| --- | --- |
| `UPSTRIDE_LOGIN_USER`, `UPSTRIDE_LOGIN_PASSWORD_HASH`, `UPSTRIDE_SESSION_SECRET` | `npm run make-login` (one account for now). Never type the hash by hand. |
| `UPSTRIDE_SECRET` | Same value as `UPSTRIDE_SECRET` in Argus's `.env` (`python upstride_pass.py new-secret` there). |
| `VITE_ARGUS_URL` | Argus's tunnel address (below). Baked into the page at build time: rebuild/restart after changing it. |

Restart the portal after changing `.env`.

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
Put it in Upstride's `.env` as `VITE_ARGUS_URL=https://<argus-address>.trycloudflare.com`.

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

Quick tunnels get a **new address every start**: update `VITE_ARGUS_URL` (then rebuild) and `UPSTRIDE_ORIGIN`
each time. For a fixed address, use a named tunnel (needs a free Cloudflare account and a domain on Cloudflare):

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
- `VITE_ARGUS_URL` empty: the dialog says check-in is not connected and the button is disabled.
- Signed out: every page redirects to `/login`; `/api/argus-pass` answers 401.
