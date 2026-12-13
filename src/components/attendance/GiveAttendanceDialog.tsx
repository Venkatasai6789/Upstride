import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock3,
  Loader2,
  ScanFace,
  XCircle,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckinCancelledError,
  LocationWatch,
  fetchArgusPass,
  locationAllowed,
  fetchArgusUrl,
  runArgusCheckin,
} from "@/lib/argus-checkin";
import { formatDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { StudentProfile } from "@/types/student";


type Phase =
  | { kind: "idle" }
  | { kind: "starting" }
  | { kind: "locating" }
  | { kind: "camera"; prompt: string }
  | { kind: "queued"; position: number; wait: number }
  | { kind: "checking" }
  | { kind: "present"; name?: string }
  | { kind: "already"; name?: string }
  | { kind: "failed"; reason?: string }
  | { kind: "error"; message: string };

export interface GiveAttendanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentProfile;
}

/** Today's date on the student's device, as YYYY-MM-DD (the day Argus marks). */
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Give Attendance: face + liveness check-in through Argus (face-attendance).
 * Upstride's server signs a short-lived pass for the signed-in student; the browser runs the camera steps
 * and Argus decides. Nothing is shown as marked unless Argus says so.
 */
export function GiveAttendanceDialog({
  open,
  onOpenChange,
  student,
}: GiveAttendanceDialogProps) {
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  // The real date, not the dashboard's sample date; refreshed on close and on each check so it never goes stale.
  const [checkInDate, setCheckInDate] = useState(todayIso);
  // Argus's current address, asked from Upstride when the dialog opens (undefined = still asking).
  const [argusUrl, setArgusUrl] = useState<string | null | undefined>(undefined);
  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const watchRef = useRef<LocationWatch | null>(null);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const stopWatch = useCallback(() => {
    watchRef.current?.stop();
    watchRef.current = null;
  }, []);

  // Unmounting stops the camera, location and any polling.
  useEffect(
    () => () => {
      cancel();
      stopWatch();
    },
    [cancel, stopWatch],
  );

  // If location is already allowed, start reading it as soon as the dialog opens, so a reading is usually
  // ready by the time the student taps Start. Otherwise wait for the tap (no surprise permission prompt).
  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetchArgusUrl()
      .then((url) => alive && setArgusUrl(url))
      .catch(() => alive && setArgusUrl(null));
    locationAllowed().then((allowed) => {
      if (alive && allowed) {
        watchRef.current = watchRef.current ?? new LocationWatch();
        watchRef.current.start();
      }
    });
    return () => {
      alive = false;
    };
  }, [open]);

  // Closing the dialog stops the camera and any polling; reopening starts fresh.
  function handleOpenChange(next: boolean) {
    if (!next) {
      cancel();
      stopWatch();
      setPhase({ kind: "idle" });
      setCheckInDate(todayIso());
    }
    onOpenChange(next);
  }

  async function start() {
    cancel();
    setCheckInDate(todayIso());
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;
    setPhase({ kind: "starting" });
    let onCamera = true; // prompts after the camera steps ("Checking…") belong to the queue phases

    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "This browser can't use the camera here. Open the portal over https and try again.",
        );
      }
      // Read location and fetch the pass at the same time; Argus needs both to start.
      const watch = (watchRef.current = watchRef.current ?? new LocationWatch());
      let located = false;
      const locating = watch.get(signal).then((loc) => {
        located = true;
        return loc;
      });
      locating.catch(() => {}); // handled by the await below
      // Ask for Argus's address again: its tunnel may have restarted since the dialog opened.
      const [pass, currentArgus] = await Promise.all([fetchArgusPass(signal), fetchArgusUrl(signal)]);
      if (!currentArgus) throw new Error("Attendance check-in is not connected right now. Try again in a minute.");
      setArgusUrl(currentArgus);
      if (!located) setPhase({ kind: "locating" });
      const location = await locating;
      const video = videoRef.current;
      if (!video) throw new Error("Camera view is not ready. Try again.");

      const result = await runArgusCheckin({
        argusUrl: currentArgus,
        pass,
        location,
        video,
        signal,
        onPrompt: (prompt) => {
          if (onCamera && prompt) setPhase({ kind: "camera", prompt });
        },
        onQueue: (position, wait) => setPhase({ kind: "queued", position, wait }),
        onChecking: () => {
          onCamera = false;
          setPhase({ kind: "checking" });
        },
      });
      if (signal.aborted) return;

      if (result.status === "present") setPhase({ kind: "present", name: result.name });
      else if (result.status === "already") setPhase({ kind: "already", name: result.name });
      else setPhase({ kind: "failed", reason: result.reason });
    } catch (err) {
      if (err instanceof CheckinCancelledError || signal.aborted) return;
      const message =
        err instanceof TypeError
          ? "Could not reach the attendance service. Check your connection and try again."
          : err instanceof Error
            ? err.message
            : "Something went wrong. Try again.";
      setPhase({ kind: "error", message });
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  }

  const connected = Boolean(argusUrl);
  const running =
    phase.kind === "starting" ||
    phase.kind === "locating" ||
    phase.kind === "camera" ||
    phase.kind === "queued" ||
    phase.kind === "checking";
  // The video stays mounted from the start so the camera can attach to it as soon as Argus answers.
  const showVideo =
    phase.kind === "starting" || phase.kind === "locating" || phase.kind === "camera";
  const registerLabel = student.registerNumber ?? student.id;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Give Attendance</DialogTitle>
          <DialogDescription>
            Face check-in for {formatDate(checkInDate)} · Section {student.section}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3 rounded-[12px] border border-border bg-surface-subtle p-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="size-10 shrink-0 border border-brand-200">
                {student.avatarUrl && (
                  <AvatarImage src={student.avatarUrl} alt={student.fullName} />
                )}
                <AvatarFallback className="bg-brand-100 text-xs font-semibold text-brand-700">
                  {student.initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-semibold break-words text-ink">{student.fullName}</p>
                <p className="truncate text-xs text-text-supporting">{student.batchLabel}</p>
                <p className="truncate text-xs text-text-supporting tabular-nums sm:hidden">
                  Register no. <span className="font-semibold text-ink">{registerLabel}</span>
                </p>
              </div>
            </div>
            <div className="hidden shrink-0 text-right tabular-nums sm:block">
              <p className="text-[11px] font-medium text-text-supporting">Register no.</p>
              <p className="text-xs font-semibold text-ink">{registerLabel}</p>
            </div>
          </div>

          {phase.kind === "present" || phase.kind === "already" ? (
            <ResultPanel
              tone="success"
              icon={<CheckCircle2 className="size-6" strokeWidth={2} aria-hidden="true" />}
              title={
                phase.kind === "present" ? "Face verified · Attendance marked" : "Attendance already marked"
              }
              detail={`${phase.name ?? student.fullName} · ${formatDate(checkInDate)}`}
            />
          ) : phase.kind === "failed" ? (
            <ResultPanel
              tone="danger"
              icon={<XCircle className="size-6" strokeWidth={2} aria-hidden="true" />}
              title="Face check did not pass"
              detail={
                phase.reason ??
                "Your face could not be verified. Face the camera in good light and try again."
              }
            />
          ) : phase.kind === "error" ? (
            <ResultPanel
              tone="danger"
              icon={<AlertCircle className="size-6" strokeWidth={2} aria-hidden="true" />}
              title="Attendance not marked"
              detail={phase.message}
            />
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-border-strong bg-surface-subtle px-5 py-6 text-center">
              {showVideo ? (
                <div className="relative flex size-40 items-center justify-center overflow-hidden rounded-full border-2 border-brand-600 bg-ink/5">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="size-full scale-x-[-1] object-cover"
                  />
                  {(phase.kind === "starting" || phase.kind === "locating") && (
                    <Loader2
                      className="absolute size-6 animate-spin text-brand-600 motion-reduce:animate-none"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  )}
                </div>
              ) : (
                <div
                  className={cn(
                    "flex size-24 items-center justify-center rounded-full",
                    running
                      ? "border-2 border-brand-600 bg-brand-050 text-brand-700"
                      : "border border-border bg-surface text-brand-600",
                  )}
                >
                  {phase.kind === "queued" ? (
                    <Clock3 className="size-10" strokeWidth={1.6} aria-hidden="true" />
                  ) : phase.kind === "checking" ? (
                    <Loader2
                      className="size-10 animate-spin motion-reduce:animate-none"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  ) : (
                    <ScanFace className="size-10" strokeWidth={1.6} aria-hidden="true" />
                  )}
                </div>
              )}

              <div className="max-w-xs" aria-live="polite">
                <p className="text-[13.5px] font-semibold text-ink tabular-nums">
                  {phase.kind === "camera"
                    ? phase.prompt
                    : phase.kind === "starting"
                      ? "Preparing check-in…"
                      : phase.kind === "locating"
                        ? "Checking you're at the venue…"
                      : phase.kind === "queued"
                        ? phase.position > 1
                          ? `You are number ${phase.position} in line`
                          : "You're next"
                        : phase.kind === "checking"
                          ? "Checking your face…"
                          : "Face check-in"}
                </p>
                <p className="mt-1 text-xs leading-[18px] text-text-supporting tabular-nums">
                  {phase.kind === "locating"
                    ? "Reading your location. Allow location access if your browser asks."
                    : phase.kind === "camera" || phase.kind === "starting"
                    ? "Follow the prompts. Keep your face inside the circle."
                    : phase.kind === "queued"
                      ? `About ${phase.wait} s. Keep this window open until your result appears.`
                      : phase.kind === "checking"
                        ? "Matching your photos with your registered face. Keep this window open."
                        : argusUrl === undefined
                          ? "Connecting to the attendance service…"
                          : connected
                          ? "You'll be asked for your location, then to look at the camera, turn your head and close your eyes. Attendance works only at the venue during the session's window."
                          : "Attendance check-in is not connected yet. Your coordinator will announce when it opens."}
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          {phase.kind === "present" || phase.kind === "already" ? (
            <Button type="button" onClick={() => handleOpenChange(false)}>
              Done
            </Button>
          ) : running ? (
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Close
              </Button>
              <Button type="button" onClick={start} disabled={!connected}>
                <Camera className="size-4" strokeWidth={1.8} aria-hidden="true" />
                <span>{phase.kind === "idle" ? "Start Face Check" : "Try Again"}</span>
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ResultPanel({
  tone,
  icon,
  title,
  detail,
}: {
  tone: "success" | "danger";
  icon: ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center gap-2 rounded-[14px] border px-5 py-6 text-center",
        tone === "success" ? "border-success-border bg-success-bg" : "border-border bg-danger-bg",
      )}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-full bg-surface",
          tone === "success" ? "text-success" : "text-danger",
        )}
      >
        {icon}
      </span>
      <p className={cn("text-sm font-semibold", tone === "success" ? "text-success" : "text-danger")}>
        {title}
      </p>
      <p className="text-xs text-text-secondary tabular-nums">{detail}</p>
    </div>
  );
}
