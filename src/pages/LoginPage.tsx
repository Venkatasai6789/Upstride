import { useId, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { useAuth } from "@/app/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Only same-site paths are allowed as the post-sign-in destination. */
function safeDestination(from: unknown) {
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && from !== "/login"
    ? from
    : "/";
}

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = safeDestination((location.state as { from?: unknown } | null)?.from);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userId = useId();
  const passId = useId();
  const errorId = useId();

  if (status === "signedIn") return <Navigate to={destination} replace />;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!username.trim() || !password) {
      setError("Enter your register number and password.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await login(username.trim(), password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed. Try again.");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-text-primary">
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="flex w-full max-w-[400px] flex-col gap-6">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-600 text-[13px] font-semibold tracking-[-0.02em] text-white select-none"
            >
              S04
            </div>
            <div className="min-w-0">
              <p className="text-[15px] leading-5 font-semibold tracking-[-0.01em]">S04 Portal</p>
              <p className="text-xs leading-[18px] text-text-supporting">Placement Training</p>
            </div>
          </div>

          <section className="rounded-[14px] border border-border bg-surface p-6 sm:p-8">
            <h1 className="text-[22px] leading-[30px] font-semibold tracking-[-0.015em]">Sign in</h1>
            <p className="mt-1 text-sm leading-[22px] text-text-secondary">
              Use your register number and portal password.
            </p>

            <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={userId} className="text-xs leading-4 font-semibold">
                  Register number
                </label>
                <Input
                  id={userId}
                  name="username"
                  autoComplete="username"
                  inputMode="numeric"
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  className="h-11 tabular-nums"
                  placeholder="Your register number"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor={passId} className="text-xs leading-4 font-semibold">
                  Password
                </label>
                <div className="relative">
                  <Input
                    id={passId}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="h-11 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-[6px] text-icon transition-colors duration-150 hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" strokeWidth={1.8} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  id={errorId}
                  role="alert"
                  className="flex items-start gap-2 rounded-[8px] border border-border bg-danger-bg px-3 py-2.5 text-[13px] leading-5 text-danger"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" className="mt-1 h-11 w-full" disabled={submitting}>
                {submitting ? (
                  <Loader2
                    className="size-4 animate-spin motion-reduce:animate-none"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                ) : (
                  <LogIn className="size-4" strokeWidth={1.8} aria-hidden="true" />
                )}
                <span>{submitting ? "Signing in…" : "Sign in"}</span>
              </Button>
            </form>
          </section>

          <p className="text-center text-xs leading-[18px] text-text-supporting">
            Forgot your password? Contact your Section S04 coordinator.
          </p>
        </div>
      </main>
    </div>
  );
}
