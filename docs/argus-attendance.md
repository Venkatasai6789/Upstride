# Give Attendance: Argus face check-in

**Give Attendance** (profile menu) marks attendance through **Argus**, the face-attendance app on the
organiser's laptop. Upstride never decides attendance itself: it shows "marked" only when Argus says so.
Full protocol: `face-attendance/docs/upstride/README.md`.

```
Profile menu → Give Attendance → POST /api/argus-pass (Upstride server signs a 5-min pass)
  → Argus /api/upstride/start (random actions) → camera steps → /finish (photos) → /result/<job> (queue)
```

## Files

| File | What it does |
| --- | --- |
| `server/argus-pass.mjs` | Signs the pass (HMAC-SHA256 with `UPSTRIDE_SECRET`) and sets the `upstride_phone` cookie (one student per phone per session). |
| `server/index.mjs` | Production server: serves `dist/` and `POST /api/argus-pass`. |
| `vite.config.ts` | Mounts the same route in `npm run dev` and `npm run preview`. |
| `src/lib/argus-checkin.ts` | Browser side: camera, liveness prompts, upload, queue polling (port of `argus-checkin.js`). |
| `src/components/attendance/GiveAttendanceDialog.tsx` | The dialog: prompts, place in line, result or readable error. |

## Set up

1. **Shared secret.** On the Argus laptop: `python upstride_pass.py new-secret`. Put the same
   `UPSTRIDE_SECRET=...` in Upstride's `.env` (copy `.env.example`). Server only: never `VITE_`, never git.
2. **Student.** Upstride has no sign-in yet, so `UPSTRIDE_STUDENT_REG` in `.env` says which student the portal
   is signed in as. When sign-in exists, change `studentRegister()` in `server/argus-pass.mjs` to read the
   register number from the login session. Never take it from the request.
3. **Argus address.** Run Argus and its tunnel (`python app.py`, `cloudflared tunnel --url http://localhost:8000`)
   and set `VITE_ARGUS_URL=https://….trycloudflare.com`. Restart `npm run dev` after changing `.env`.
4. **Tell Argus about Upstride.** In Argus's `.env`, `UPSTRIDE_ORIGIN` must list Upstride's address
   (comma-separated, no trailing slash), e.g. `UPSTRIDE_ORIGIN=https://upstride.example.com,http://localhost:5173`.
   Restart Argus.

Phones only allow the camera on `https://` pages. `http://localhost` works on the laptop itself.

## Run

```bash
npm run dev                  # http://localhost:5173, pass route included
npm run build && npm start   # production server on PORT (default 3000), reads .env
```

## Test

In the Argus dashboard: event **live**, attendance window **open**, the student on the roster with a photo.
Then open Give Attendance → Start Face Check. Expected outcomes:

- Marked: Argus shows the student as **Upstride+Face**.
- Second student on the same browser: "This phone has already checked in another student…".
- Window closed: "Attendance closed at …".
- `VITE_ARGUS_URL` empty: the dialog says check-in is not connected and the button is disabled.
- `UPSTRIDE_SECRET` empty: "Attendance check-in is not set up on Upstride yet".
