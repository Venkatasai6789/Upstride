/**
 * Argus face + liveness check-in, run in the student's browser.
 * Typed port of face-attendance/docs/upstride/argus-checkin.js: same steps, timing and API.
 *
 * Flow: Upstride server signs a pass while the phone reads its location (in parallel) → Argus `/start`
 * checks the venue and picks 2 random steps (look straight / turn left / turn right) → camera steps, with a
 * beep after each →
 * photos sent to `/finish` → poll `/result/<job>` while Argus works through its face-check queue.
 * Errors are thrown as `Error` with a readable message (closed window, expired pass, camera blocked…).
 */

/** Argus asks for 2 different steps from these, in random order (e.g. front + left, right + left). */
export type ArgusStep = "front" | "left" | "right";
/** @deprecated kept for older imports; same as ArgusStep. */
export type ArgusAction = ArgusStep;

const TICK_MS = 1000; // one countdown second
const STEP_SECS = 3; // countdown per step (the first step gets one more)
const LOOK_BACK_MS = 1500; // pause after a step so the student can look back at the screen

export interface ArgusResult {
  status: "present" | "already" | "failed";
  name?: string;
  reason?: string;
}

export interface ArgusLocation {
  lat: number;
  lng: number;
  accuracy: number;
}

export interface ArgusRunOptions {
  argusUrl: string;
  pass: string;
  video: HTMLVideoElement;
  onPrompt?: (text: string) => void;
  onStep?: (step: ArgusStep) => void;
  /** Called while waiting in Argus's face-check line. */
  onQueue?: (position: number, waitSeconds: number) => void;
  /** The phone's position for Argus's venue check (from LocationWatch.get()). */
  location: ArgusLocation;
  /** Called once the photos are sent and Argus is checking. */
  onChecking?: () => void;
  signal?: AbortSignal;
}

interface StartReply {
  status: "challenge" | "already";
  name: string;
  event: { id: number; name: string; session: number };
  token: string;
  order: ArgusStep[];
}

interface PendingReply {
  job: string;
  status: "queued" | "checking" | ArgusResult["status"];
  position?: number;
  wait?: number;
  name?: string;
  reason?: string;
}

export class CheckinCancelledError extends Error {
  constructor() {
    super("Check-in cancelled.");
    this.name = "CheckinCancelledError";
  }
}

function sleep(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(new CheckinCancelledError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new CheckinCancelledError());
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function call<T>(url: string, init: RequestInit = {}, service = "Argus"): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    if (init.signal?.aborted) throw new CheckinCancelledError();
    throw err; // TypeError: connection dropped / offline
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* no body */
  }
  if (!res.ok) {
    const detail = (body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") throw new Error(detail);
    if (service === "Upstride" && res.status >= 500) {
      throw new Error(`The Upstride server is not responding (${res.status}). Try again in a moment.`);
    }
    throw new Error(`${service} error (${res.status})`);
  }
  return body as T;
}

let audio: AudioContext | null = null;
/** beep(): start. beep(true): a step is done (two rising tones), heard even with the head turned away. */
function beep(done = false) {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = (audio = audio ?? new Ctx());
    if (ctx.state === "suspended") void ctx.resume();
    const tone = (freq: number, at: number, len: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.18;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + len);
    };
    if (done) {
      tone(660, 0, 0.12);
      tone(990, 0.15, 0.18);
    } else {
      tone(880, 0, 0.25);
    }
  } catch {
    /* no sound */
  }
}

const LOCATION_WAIT_MS = 8000;
const GOOD_ACCURACY_M = 20;
const FRESH_MS = 30000;

/**
 * Watches the phone's position for Argus's venue check. Start it early (e.g. when the check-in dialog opens and
 * location is already allowed) and the reading is usually ready by the time the student taps Start.
 * `get()` gives the most accurate reading from the last FRESH_MS: at once if one is within GOOD_ACCURACY_M or
 * the watch has run for LOCATION_WAIT_MS, otherwise as soon as either is true. Argus decides if it is inside.
 */
export class LocationWatch {
  private readings: (ArgusLocation & { at: number })[] = [];
  private startedAt = 0;
  private id: number | null = null;
  private error: Error | null = null;
  private listeners = new Set<() => void>();

  start() {
    if (this.id !== null) return;
    if (!navigator.geolocation) {
      this.error = new Error("This browser can't share your location, so attendance can't be confirmed.");
      return;
    }
    this.startedAt = Date.now();
    this.error = null;
    this.id = navigator.geolocation.watchPosition(
      (p) => {
        const now = Date.now();
        this.readings = this.readings.filter((r) => now - r.at < FRESH_MS);
        this.readings.push({
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: Math.max(1, p.coords.accuracy),
          at: now,
        });
        this.notify();
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          this.error = new Error(
            "Location access is blocked. Allow location for this site in your browser settings, then try again. It's needed to confirm you're at the venue.",
          );
          this.stop();
          this.notify();
        }
        // Timeout / unavailable: keep watching; get() gives up after LOCATION_WAIT_MS.
      },
      { enableHighAccuracy: true, maximumAge: 0 },
    );
  }

  stop() {
    if (this.id !== null) navigator.geolocation.clearWatch(this.id);
    this.id = null;
  }

  private best(): ArgusLocation | null {
    const now = Date.now();
    let best: ArgusLocation | null = null;
    for (const r of this.readings) {
      if (now - r.at < FRESH_MS && (!best || r.accuracy < best.accuracy)) {
        best = { lat: r.lat, lng: r.lng, accuracy: r.accuracy };
      }
    }
    return best;
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  get(signal?: AbortSignal): Promise<ArgusLocation> {
    this.start();
    return new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new CheckinCancelledError());
      const done = (fn: () => void) => {
        this.listeners.delete(check);
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        fn();
      };
      const giveUp = () => {
        const best = this.best();
        done(() =>
          best
            ? resolve(best)
            : reject(
                new Error(
                  "Couldn't get your location. Turn on Location / GPS for this browser and try again.",
                ),
              ),
        );
      };
      const check = () => {
        if (this.error) return done(() => reject(this.error));
        const best = this.best();
        if (best && best.accuracy <= GOOD_ACCURACY_M) return done(() => resolve(best));
        if (Date.now() - this.startedAt >= LOCATION_WAIT_MS) giveUp();
      };
      const onAbort = () => done(() => reject(new CheckinCancelledError()));
      const timer = setTimeout(giveUp, Math.max(0, this.startedAt + LOCATION_WAIT_MS - Date.now()));
      this.listeners.add(check);
      signal?.addEventListener("abort", onAbort, { once: true });
      check();
    });
  }
}

/** Whether the browser already allows location for this site (so it can be read without a prompt). */
export async function locationAllowed(): Promise<boolean> {
  try {
    const status = await navigator.permissions.query({ name: "geolocation" });
    return status.state === "granted";
  } catch {
    return false;
  }
}

/** Ask the Upstride server for a pass for the signed-in student. */
export async function fetchArgusPass(signal?: AbortSignal): Promise<string> {
  const { pass } = await call<{ pass: string }>(
    "/api/argus-pass",
    { method: "POST", credentials: "same-origin", signal },
    "Upstride",
  );
  return pass;
}

/** Where Argus is right now (it reports its own tunnel address to Upstride). Null when it hasn't yet. */
export async function fetchArgusUrl(signal?: AbortSignal): Promise<string | null> {
  const { url } = await call<{ url: string | null }>(
    "/api/argus-config",
    { credentials: "same-origin", signal },
    "Upstride",
  );
  return url || null;
}

export async function runArgusCheckin({
  argusUrl,
  pass,
  video,
  onPrompt = () => {},
  onStep = () => {},
  onQueue,
  location,
  onChecking = () => {},
  signal,
}: ArgusRunOptions): Promise<ArgusResult> {
  const base = `${argusUrl.replace(/\/+$/, "")}/api/upstride`;
  const say = (text: string) => onPrompt(text);
  const wait = (ms: number) => sleep(ms, signal);

  // 1. Argus checks the pass and the location, and picks the actions (turn left/right, close eyes).
  const start = await call<StartReply>(`${base}/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pass, location }),
    signal,
  });
  if (start.status === "already") return { status: "already", name: start.name };

  // 2. Camera on, follow the prompts, keep a few frames of each step.
  beep();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    });
  } catch {
    throw new Error(
      "Camera access was blocked. Allow the camera for this site in your browser settings and try again.",
    );
  }

  const canvas = document.createElement("canvas");
  const grab = () =>
    new Promise<Blob>((resolve, reject) => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      const k = Math.min(1, 640 / w);
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Could not read the camera."))),
        "image/jpeg",
        0.85,
      );
    });
  const burst = async (n: number, gap: number) => {
    const out: Blob[] = [];
    for (let i = 0; i < n; i++) {
      out.push(await grab());
      if (i < n - 1) await wait(gap);
    }
    return out;
  };
  const countdown = async (text: string, secs: number) => {
    for (let i = secs; i > 0; i--) {
      say(`${text}  ${i}`);
      await wait(TICK_MS);
    }
    say(text);
  };

  const fd = new FormData();
  fd.append("pass", pass);
  fd.append("token", start.token);
  fd.append("event", String(start.event.id));
  fd.append("session", String(start.event.session));
  const add = (name: string, blobs: Blob[]) =>
    blobs.forEach((b, i) => fd.append(name, b, `${name}${i}.jpg`));

  try {
    video.srcObject = stream;
    await video.play();
    // Exactly the 2 steps Argus asked for, e.g. ["front", "left"] or ["right", "left"].
    const steps = start.order;
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const first = i === 0;
      const last = i === steps.length - 1;
      onStep(step);
      const text =
        step === "front" ? "Look straight at the camera" : `Turn your head ${step.toUpperCase()}`;
      await countdown(first ? `${start.name}: ${text}` : text, first ? STEP_SECS + 1 : STEP_SECS);
      add(step, await burst(3, 250));
      beep(true); // step done: the student may be turned away, so tell them by sound
      if (!last) {
        say("Done. Look at the screen");
        await wait(LOOK_BACK_MS);
      }
    }
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  }

  // 3. Argus checks the photos (same face as registered, really live) and marks attendance.
  //    Argus runs a few checks at once (4 by default), so in a crowd the student waits in line and this asks again every 2 s.
  //    Re-sending the same photos is safe: Argus gives back the same place in line.
  onChecking();
  say("Checking…");
  let res: PendingReply;
  for (let attempt = 1; ; attempt++) {
    try {
      res = await call<PendingReply>(`${base}/finish`, { method: "POST", body: fd, signal });
      break;
    } catch (err) {
      const network = err instanceof TypeError;
      if (!network || attempt >= 3) {
        throw network
          ? new Error("Could not reach Argus. Check your connection and try again.")
          : err;
      }
      await wait(1500 * attempt);
    }
  }

  const job = res.job;
  const until = Date.now() + 10 * 60 * 1000;
  while (res.status === "queued" || res.status === "checking") {
    if (res.status === "queued") {
      const position = res.position ?? 1;
      const seconds = res.wait ?? 0;
      if (onQueue) onQueue(position, seconds);
      else
        say(
          position > 1
            ? `You are number ${position} in line (about ${seconds} s). Keep this page open.`
            : "Checking…",
        );
    } else {
      onChecking();
      say("Checking…");
    }
    if (Date.now() > until) throw new Error("Argus is taking too long. Try again.");
    await wait(2000);
    try {
      res = { ...(await call<PendingReply>(`${base}/result/${job}`, { signal })), job };
    } catch (err) {
      // Retry only network drops and Cloudflare gateway errors.
      const retryable =
        err instanceof TypeError ||
        (err instanceof Error && /Argus error \((502|503|504|52\d)\)/.test(err.message));
      if (!retryable) throw err;
    }
  }
  say("");
  return { status: res.status, name: res.name, reason: res.reason };
}
