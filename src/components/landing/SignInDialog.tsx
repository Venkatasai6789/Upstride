import { useId, useState } from "react";
import { Info, X } from "lucide-react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";

/** The Google account the browser is signed in to (filled in once Google sign-in is connected). */
export interface BrowserGoogleAccount {
  name: string;
  email: string;
  picture?: string;
}

interface SignInDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The Login button that was clicked: the panel opens next to it. */
  anchor: HTMLElement | null;
  /** The browser's current Google account. Unknown until Google sign-in is connected: then a plain button shows. */
  account?: BrowserGoogleAccount | null;
  /** Starts Google sign-in. Not connected yet: without it the popup says so instead of pretending. */
  onContinue?: () => void;
}

/** Google's "G" mark (brand colours, required on Google sign-in buttons). */
function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/**
 * Small sign-in panel that opens next to the Login button that was clicked. Upstride only signs in with college
 * Google accounts, so there is no form, just "Continue with Google" (or "Continue as <name>" with the account the
 * browser is already signed in to).
 */
export function SignInDialog({ open, onOpenChange, anchor, account, onContinue }: SignInDialogProps) {
  const [notice, setNotice] = useState(false);
  const titleId = useId();
  const descId = useId();
  // Buttons on the right half of the screen (the nav Login) line the panel up with their right edge.
  const align =
    anchor && anchor.getBoundingClientRect().left + anchor.offsetWidth / 2 > window.innerWidth / 2 ? "end" : "start";

  const handleOpenChange = (next: boolean) => {
    if (!next) setNotice(false);
    onOpenChange(next);
  };

  const handleContinue = () => {
    if (onContinue) onContinue();
    else setNotice(true);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverAnchor virtualRef={{ current: anchor ?? document.body }} />
      <PopoverContent
        role="dialog"
        aria-labelledby={titleId}
        aria-describedby={descId}
        side="bottom"
        align={align}
        sideOffset={10}
        collisionPadding={12}
        // Clicking the same Login button again closes it (instead of closing and reopening).
        onInteractOutside={(event) => {
          if (anchor && event.target instanceof Node && anchor.contains(event.target)) event.preventDefault();
        }}
        className="w-[min(360px,calc(100vw-24px))] gap-0 rounded-[14px] p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-[10px] bg-brand-600 text-[15px] font-bold text-white select-none"
          >
            U
          </div>
          <button
            type="button"
            onClick={() => handleOpenChange(false)}
            aria-label="Close"
            className="-mt-1 -mr-1 flex size-8 items-center justify-center rounded-[8px] text-icon transition-colors duration-150 hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <h2 id={titleId} className="text-[18px] leading-[26px] font-semibold tracking-[-0.015em] text-ink">
            Sign in to Upstride
          </h2>
          <p id={descId} className="text-sm leading-[22px] text-text-secondary">
            Continue with your college Google account,{" "}
            <span className="font-medium whitespace-nowrap text-text-primary">registernumber@klu.ac.in</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={handleContinue}
          className="mt-5 flex w-full min-w-0 items-center gap-3 rounded-[10px] border border-border-strong bg-surface px-4 py-3 text-left transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-text-muted hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 active:scale-[0.98] motion-reduce:active:scale-100"
        >
          {account ? (
            <>
              {account.picture ? (
                <img
                  src={account.picture}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="size-9 shrink-0 rounded-[999px] object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-[999px] bg-brand-100 text-[13px] font-semibold text-brand-700"
                >
                  {initials(account.name)}
                </span>
              )}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm leading-5 font-semibold text-ink">
                  Continue as {account.name.split(/\s+/)[0]}
                </span>
                <span className="truncate text-xs leading-[18px] text-text-supporting">{account.email}</span>
              </span>
              <GoogleMark className="size-5 shrink-0" />
            </>
          ) : (
            <>
              <GoogleMark className="size-5 shrink-0" />
              <span className="flex-1 text-center text-sm leading-5 font-semibold text-ink">
                Continue with Google
              </span>
              <span className="size-5 shrink-0" aria-hidden="true" />
            </>
          )}
        </button>

        {notice && (
          <p
            role="status"
            className="mt-3 flex items-start gap-2 rounded-[8px] border border-border bg-info-bg px-3 py-2.5 text-[13px] leading-5 text-info"
          >
            <Info className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
            <span>Google sign-in isn't connected yet. It will work here once the portal is linked to Google.</span>
          </p>
        )}

        <p className="mt-4 text-xs leading-[18px] text-text-supporting">
          Only @klu.ac.in accounts can sign in. Upstride uses your register number from the email to show your
          attendance and scores.
        </p>
      </PopoverContent>
    </Popover>
  );
}
