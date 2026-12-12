/**
 * Argus face + liveness check-in, run in the student's browser.
 * Typed port of face-attendance/docs/upstride/argus-checkin.js: same steps, timing and API.
 *
 * Flow: Upstride server signs a pass → phone location → Argus `/start` checks the venue and picks
 * random actions → camera steps →
 * photos sent to `/finish` → poll `/result/<job>` while Argus works through its face-check queue.
 * Errors are thrown as `Error` with a readable message (closed window, expired pass, camera blocked…).
 */

export type ArgusAction = "left" | "right" | "blink";
export type ArgusStep = "front" | ArgusAction;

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
  /** Called while the phone's location is being read (before the camera starts). */
  onLocating?: () => void;
  /** Called once the photos are sent and Argus is checking. */
  onChecking?: () => void;
  signal?: AbortSignal;
}

interface StartReply {
  status: "challenge" | "already";
  name: string;
  event: { id: number; name: string; session: number };
  token: string;
  order: ArgusAction[];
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
function beep() {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audio = audio ?? new Ctx();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.25);
  } catch {
    /* no sound */
  }
}

const LOCATION_WAIT_MS = 8000;
const GOOD_ACCURACY_M = 20;

/**
 * The phone's position for Argus's venue check: the most accurate reading within a few seconds
 * (stops early once a reading is within GOOD_ACCURACY_M). Argus decides whether it is inside the venue.
 */
export function readLocation(signal?: AbortSignal): Promise<ArgusLocation> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("This browser can't share your location, so attendance can't be confirmed."));
      return;
    }
    let best: ArgusLocation | null = null;
    let done = false;
    const finish = (err?: Error) => {
      if (done) return;
      done = true;
      navigator.geolocation.clearWatch(id);
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
      if (err) reject(err);
      else if (best) resolve(best);
      else
        reject(
          new Error(
            "Couldn't get your location. Turn on Location / GPS for this browser and try again.",
          ),
        );
    };
    const onAbort = () => finish(new CheckinCancelledError());
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const reading = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: Math.max(1, p.coords.accuracy),
        };
        if (!best || reading.accuracy < best.accuracy) best = reading;
        if (best.accuracy <= GOOD_ACCURACY_M) finish();
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          finish(
            new Error(
              "Location access is blocked. Allow location for this site in your browser settings, then try again. It's needed to confirm you're at the venue.",
            ),
          );
        }
        // Other errors (timeout, unavailable): keep waiting for a reading until the time is up.
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: LOCATION_WAIT_MS },
    );
    const timer = setTimeout(() => finish(), LOCATION_WAIT_MS);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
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

export async function runArgusCheckin({
  argusUrl,
  pass,
  video,
  onPrompt = () => {},
  onStep = () => {},
  onQueue,
  onLocating = () => {},
  onChecking = () => {},
  signal,
}: ArgusRunOptions): Promise<ArgusResult> {
  const base = `${argusUrl.replace(/\/+$/, "")}/api/upstride`;
  const say = (text: string) => onPrompt(text);
  const wait = (ms: number) => sleep(ms, signal);

  // 1. Where is the phone? Argus refuses check-ins from outside the event's venue.
  onLocating();
  const location = await readLocation(signal);

  // 2. Argus checks the pass and the location, and picks the actions (turn left/right, close eyes).
  const start = await call<StartReply>(`${base}/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pass, location }),
    signal,
  });
  if (start.status === "already") return { status: "already", name: start.name };

  // 3. Camera on, follow the prompts, keep a few frames of each step.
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
      await wait(700);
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
    onStep("front");
    await countdown(`${start.name}: look straight at the camera`, 3);
    add("front", await burst(2, 200));
    for (const act of start.order) {
      onStep(act);
      if (act === "left" || act === "right") {
        await countdown(act === "left" ? "Turn your head LEFT" : "Turn your head RIGHT", 2);
        add(act, await burst(3, 200));
        say("Look straight again");
        await wait(900);
      } else {
        // "blink": close eyes twice
        for (const n of ["blink1", "blink2"] as const) {
          await countdown(n === "blink1" ? "Close your eyes now" : "Close your eyes again", 2);
          await wait(400);
          add(n, await burst(3, 180));
          beep();
          say("Open your eyes");
          await wait(1100);
        }
      }
    }
  } finally {
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  }

  // 4. Argus checks the photos (same face as registered, really live) and marks attendance.
  //    Checks run one at a time, so in a crowd the student waits in line and this asks again every 2 s.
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
