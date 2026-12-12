import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Info, X } from "lucide-react";
import { useAuth } from "@/app/auth-context";
import { Button } from "@/components/ui/button";
import { useReveal, useScrollMotion, useSmoothScroll } from "@/components/landing/landing-motion";
import { SignInDialog } from "@/components/landing/SignInDialog";
import "@/components/landing/landing.css";
import codingImg from "@/assets/assessments/coding-logic-challenge.jpg";
import logicalImg from "@/assets/assessments/logical-di-quiz.jpg";
import progressImg from "@/assets/assessments/probability-revision-quiz.jpg";
import quantImg from "@/assets/assessments/quantitative-numbers-quiz.jpg";
import speedImg from "@/assets/assessments/speed-work-quiz.jpg";

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/* ------------------------------------------------------------------ content */

const PRACTICE = [
  { img: quantImg, label: "Quantitative aptitude", alt: "Clipboard, calculator and books on a honey-yellow background" },
  { img: codingImg, label: "Coding challenges", alt: "Laptop showing code and flowcharts on an indigo background" },
  { img: logicalImg, label: "Logical reasoning & DI", alt: "Monitor with bar and pie charts on a sky-blue background" },
  { img: speedImg, label: "Timed speed practice", alt: "Stopwatch beside a completed checklist on a coral background" },
];

const BENEFITS = {
  daily: {
    tab: "Every day",
    cards: [
      {
        title: "Know what's next",
        text: "Today's session, its time and room, or the meeting link as soon as it's published.",
      },
      {
        title: "Check in from your phone",
        text: "A quick face check-in at the venue marks your attendance. No paper registers, no proxies.",
      },
      {
        title: "Practise in the right order",
        text: "Your roadmap shows what the programme covers now, so you study what's actually coming up.",
      },
    ],
  },
  weekly: {
    tab: "Every week",
    cards: [
      {
        title: "See where you stand",
        text: "Every published score, as a percentage, shown next to the S04 batch average.",
      },
      {
        title: "Attendance you can trust",
        text: "Present, late and absent, counted honestly. Cancelled sessions never count against you.",
      },
      {
        title: "Climb the Top 10",
        text: "The leaderboard shows only rank, name and score. Your marks and details stay private.",
      },
    ],
  },
} as const;
type BenefitTab = keyof typeof BENEFITS;
const TAB_ORDER: BenefitTab[] = ["daily", "weekly"];

const PATH = [
  {
    img: quantImg,
    alt: "Clipboard, calculator and books on a honey-yellow background",
    when: "Month 1",
    title: "Aptitude",
    text: "Quantitative aptitude, logical reasoning and data interpretation, with timed quizzes to build speed.",
  },
  {
    img: codingImg,
    alt: "Laptop showing code and flowcharts on an indigo background",
    when: "Months 2 to 4",
    title: "Programming Phases 1, 2 and 3",
    text: "Three programming phases follow aptitude. Each phase's topics appear on your roadmap once they're confirmed.",
  },
  {
    img: speedImg,
    alt: "Stopwatch beside a completed checklist on a coral background",
    when: "Through every phase",
    title: "Assessments",
    text: "Quizzes and coding challenges. Results reach your dashboard when they're published, never before.",
  },
];

const STATEMENT =
  "Four months, one clear path: aptitude first, then three phases of programming. Upstride keeps every step in view, so you always know what's next.";

/* ---------------------------------------------------------------- pieces */

function Lines({ lines, delay = 0, step = 90 }: { lines: string[]; delay?: number; step?: number }) {
  return lines.map((line, i) => (
    <span key={line} className="landing-line">
      <span style={vars({ "--d": `${delay + i * step}ms` })}>{line}</span>
    </span>
  ));
}

/** Card whose ink fill grows from where the pointer enters and shrinks towards where it leaves. */
function FillCard({ title, text, tag, index }: { title: string; text: string; tag: string; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(false);

  const place = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = event.clientX - r.left;
    const y = event.clientY - r.top;
    const reach = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
    el.style.setProperty("--x", `${x}px`);
    el.style.setProperty("--y", `${y}px`);
    el.style.setProperty("--size", `${Math.ceil(reach * 2 + 4)}px`);
  };

  return (
    <div
      ref={ref}
      className="landing-fill-card relative flex min-h-[200px] min-w-0 flex-col md:min-h-[248px] justify-between overflow-hidden rounded-[14px] border border-border-strong bg-surface p-6"
      data-hover={hover}
      style={vars({ "--i": index })}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        place(e);
        setHover(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        place(e);
        setHover(false);
      }}
    >
      <span className="landing-fill" aria-hidden="true" />
      <div className="relative flex flex-col gap-3">
        <h3 data-on-fill="title" className="text-[20px] leading-7 font-semibold tracking-[-0.015em] text-ink">
          {title}
        </h3>
        <p data-on-fill="text" className="max-w-[34ch] text-sm leading-[22px] text-text-secondary">
          {text}
        </p>
      </div>
      <span
        data-on-fill="pill"
        className="relative mt-8 w-fit rounded-[999px] border border-border-strong px-3 py-1 text-xs leading-4 font-medium text-text-secondary"
      >
        /{tag}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<BenefitTab>("daily");
  // The sign-in popup opens only when a Login button is clicked.
  const [signInOpen, setSignInOpen] = useState(false);
  const [signInAnchor, setSignInAnchor] = useState<HTMLElement | null>(null);
  // Opens the sign-in panel next to the Login button that was clicked; clicking it again closes it.
  const openSignIn = (event: MouseEvent<HTMLElement>) => {
    const button = event.currentTarget;
    if (signInOpen && signInAnchor === button) {
      setSignInOpen(false);
      return;
    }
    setSignInAnchor(button);
    setSignInOpen(true);
  };
  const tabRefs = useRef<Record<BenefitTab, HTMLButtonElement | null>>({ daily: null, weekly: null });

  useSmoothScroll();
  useReveal(rootRef);
  useScrollMotion(rootRef);

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next = TAB_ORDER[(TAB_ORDER.indexOf(tab) + (event.key === "ArrowRight" ? 1 : -1) + 2) % 2];
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const words = STATEMENT.split(" ");
  const { endedNotice, dismissEndedNotice } = useAuth();

  return (
    <div ref={rootRef} className="landing min-h-screen bg-canvas text-text-primary">
      {/* ---------- Nav: name and Login only ---------- */}
      <header className="landing-nav fixed inset-x-0 top-0 z-50 h-[68px] border-b border-border bg-surface">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-[8px] bg-brand-600 text-[15px] font-bold text-white"
            >
              U
            </span>
            <span className="text-[17px] leading-6 font-semibold tracking-[-0.015em] text-ink">Upstride</span>
          </Link>
          <Button type="button" className="h-10 px-4" onClick={openSignIn} aria-haspopup="dialog">
            Login
          </Button>
        </div>
      </header>

      {/* Why the last session ended on its own (10 min idle, portal closed). */}
      {endedNotice && (
        <div className="fixed inset-x-3 top-[80px] z-50 flex justify-end sm:inset-x-6 lg:inset-x-8">
          <div
            role="status"
            className="flex w-full max-w-[400px] items-start gap-2.5 rounded-[12px] border border-info-border bg-surface px-4 py-3 s04-popover-elevation"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-info" strokeWidth={1.8} aria-hidden="true" />
            <p className="min-w-0 flex-1 text-sm leading-5 text-text-primary">{endedNotice}</p>
            <button
              type="button"
              onClick={dismissEndedNotice}
              aria-label="Dismiss"
              className="-my-1 -mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-[6px] text-icon transition-colors duration-150 hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <X className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main>
        {/* ---------- Hero: brand panel opens into the picture, title tab rises ---------- */}
        <section className="px-3 pt-[80px] pb-3 sm:px-4">
          <div className="relative h-[calc(100svh-92px)] min-h-[560px] overflow-hidden rounded-[14px] bg-brand-600">
            <div className="landing-hero-window absolute inset-0">
              <div className="landing-hero-scale h-full w-full">
                <img
                  src={progressImg}
                  alt="Monitor with a rising progress line on a mint-green background"
                  data-zoom
                  className="landing-hero-image h-full w-full object-cover object-[62%_40%]"
                  fetchPriority="high"
                />
              </div>
            </div>

            <div className="landing-hero-tab absolute bottom-0 left-0 w-full max-w-[680px] rounded-t-[14px] bg-surface sm:rounded-tl-none p-6 sm:w-auto sm:p-8 lg:p-10">
              <h1 className="text-[clamp(36px,5.4vw,76px)] leading-[1.02] font-bold tracking-[-0.04em] text-ink">
                <Lines lines={["Placement prep,", "one stride at a time."]} />
              </h1>
              <p
                className="landing-hero-after mt-5 max-w-[46ch] text-[15px] leading-6 text-text-secondary"
                style={vars({ "--d": "200ms" })}
              >
                Upstride is your Section S04 placement training portal: sessions, attendance, assessments and progress
                for all four months, in one calm place.
              </p>
              <div className="landing-hero-after mt-6" style={vars({ "--d": "300ms" })}>
                <Button type="button" className="h-11 gap-2 px-5" onClick={openSignIn} aria-haspopup="dialog">
                  Login to your portal
                  <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Statement + practice cards drifting at two speeds ---------- */}
        <section className="mt-3 bg-brand-600 text-white">
          <div className="mx-auto max-w-[1440px] px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
            <h2
              data-progress
              style={vars({ "--n": words.length })}
              className="max-w-[24ch] text-[clamp(28px,4.2vw,58px)] leading-[1.12] font-semibold tracking-[-0.025em] md:ml-[8.333%]"
            >
              {words.map((word, i) => (
                <span key={`${word}-${i}`} className="landing-word" style={vars({ "--i": i })}>
                  {word}{" "}
                </span>
              ))}
            </h2>

            <div className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-24 md:grid-cols-12 md:gap-6">
              {[0, 1].map((col) => (
                <div
                  key={col}
                  data-parallax={col === 0 ? "0.06" : "-0.07"}
                  className={`flex min-w-0 flex-col gap-4 md:gap-6 ${
                    col === 0 ? "md:col-span-5 md:col-start-2" : "md:col-span-5 md:col-start-7 md:mt-40"
                  }`}
                >
                  {PRACTICE.filter((_, i) => i % 2 === col).map((item, i) => (
                    <figure
                      key={item.label}
                      data-reveal="frame"
                      style={vars({ "--d": `${i * 120}ms` })}
                      className="relative aspect-[4/3] overflow-hidden rounded-[14px] bg-brand-700"
                    >
                      <img src={item.img} alt={item.alt} loading="lazy" className="h-full w-full object-cover" />
                      <figcaption className="absolute bottom-4 left-4 rounded-[999px] bg-surface px-3 py-1.5 text-[13px] leading-4 font-medium text-ink">
                        {item.label}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Benefits: tabs + cards with the ink fill hover ---------- */}
        <section className="bg-surface-subtle">
          <div className="mx-auto max-w-[1440px] px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
            <div data-reveal className="max-w-[760px]">
              <h2 className="text-[clamp(32px,4.6vw,60px)] leading-[1.05] font-bold tracking-[-0.035em] text-ink">
                <Lines lines={["What Upstride", "does for you"]} />
              </h2>
            </div>
            <p
              data-reveal="rise"
              style={vars({ "--d": "160ms" })}
              className="mt-5 max-w-[52ch] text-[15px] leading-6 text-text-secondary"
            >
              Answers to the questions you ask most: where is today's session, did my attendance count, and how am I
              really doing?
            </p>

            <div
              role="tablist"
              aria-label="When Upstride helps"
              data-reveal="rise"
              style={vars({ "--d": "240ms" })}
              className="mt-12 flex flex-wrap gap-x-8 gap-y-2"
            >
              {TAB_ORDER.map((key) => (
                <button
                  key={key}
                  ref={(el) => {
                    tabRefs.current[key] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`landing-tab-${key}`}
                  aria-selected={tab === key}
                  aria-controls="landing-tab-panel"
                  tabIndex={tab === key ? 0 : -1}
                  onClick={() => setTab(key)}
                  onKeyDown={onTabKey}
                  className={`rounded-[6px] text-[clamp(22px,2.4vw,30px)] leading-9 tracking-[-0.02em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600 ${
                    tab === key ? "font-semibold text-ink" : "text-text-supporting hover:text-text-primary"
                  }`}
                >
                  /{BENEFITS[key].tab}
                </button>
              ))}
            </div>

            <div
              key={tab}
              id="landing-tab-panel"
              role="tabpanel"
              aria-labelledby={`landing-tab-${tab}`}
              className="landing-panel mt-8 grid grid-cols-1 gap-4 md:grid-cols-3"
            >
              {BENEFITS[tab].cards.map((card, i) => (
                <FillCard key={card.title} {...card} tag={BENEFITS[tab].tab} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ---------- The programme: sticky heading, cards scroll past ---------- */}
        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-4 py-24 sm:px-6 sm:py-32 lg:grid-cols-12 lg:gap-8 lg:px-8">
            <div className="min-w-0 lg:col-span-5">
              <div className="lg:sticky lg:top-[120px]">
                <div data-reveal>
                  <h2 className="text-[clamp(32px,4.6vw,60px)] leading-[1.05] font-bold tracking-[-0.035em]">
                    <Lines lines={["One path,", "four months"]} />
                  </h2>
                </div>
                <p
                  data-reveal="rise"
                  style={vars({ "--d": "160ms" })}
                  className="mt-5 max-w-[44ch] text-[15px] leading-6 text-white/75"
                >
                  The programme is laid out from day one. You see each phase before it starts, and nothing is shown as
                  done until it really is.
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-4 sm:gap-6 lg:col-span-7">
              {PATH.map((step, i) => {
                const picture = (
                  <figure
                    data-reveal="frame"
                    className="relative aspect-[4/3] min-w-0 overflow-hidden rounded-[14px] sm:aspect-auto sm:min-h-[300px]"
                  >
                    <div data-parallax="0.05" className="absolute inset-x-0 -inset-y-[8%]">
                      <img src={step.img} alt={step.alt} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                  </figure>
                );
                const copy = (
                  <div
                    data-reveal="rise"
                    style={vars({ "--d": "120ms" })}
                    className="flex min-h-[300px] min-w-0 flex-col justify-between rounded-[14px] border border-white/15 p-6 sm:p-7"
                  >
                    <div className="flex flex-col gap-3">
                      <span className="w-fit rounded-[999px] bg-surface px-3 py-1 text-xs leading-4 font-medium text-ink tabular-nums">
                        {step.when}
                      </span>
                      <h3 className="mt-2 text-[22px] leading-[30px] font-semibold tracking-[-0.015em]">{step.title}</h3>
                      <p className="text-sm leading-[22px] text-white/75">{step.text}</p>
                    </div>
                    {i === PATH.length - 1 && (
                      <button
                        type="button"
                        onClick={openSignIn}
                        aria-haspopup="dialog"
                        className="mt-8 inline-flex w-fit items-center gap-2 rounded-[999px] border border-white/40 px-4 py-2 text-[13px] font-medium transition-colors duration-150 hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                      >
                        See your roadmap
                        <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
                return (
                  <div key={step.title} className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
                    {i % 2 === 0 ? (
                      <>
                        {picture}
                        {copy}
                      </>
                    ) : (
                      <>
                        {copy}
                        {picture}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- Closing call to action ---------- */}
        <section className="bg-canvas">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-8 px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
            <div data-reveal className="max-w-[900px]">
              <h2 className="text-[clamp(32px,5vw,68px)] leading-[1.04] font-bold tracking-[-0.04em] text-ink">
                <Lines lines={["Your placement prep", "starts with one sign-in."]} />
              </h2>
            </div>
            <p
              data-reveal="rise"
              style={vars({ "--d": "160ms" })}
              className="max-w-[50ch] text-[15px] leading-6 text-text-secondary"
            >
              Sign in with your college Google account to see your schedule, attendance and scores.
            </p>
            <div data-reveal="rise" style={vars({ "--d": "240ms" })}>
              <Button type="button" className="h-11 gap-2 px-5" onClick={openSignIn} aria-haspopup="dialog">
                Login
                <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SignInDialog open={signInOpen} onOpenChange={setSignInOpen} anchor={signInAnchor} />

      <footer className="border-t border-border bg-canvas">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-1 px-4 py-6 text-xs leading-[18px] text-text-supporting sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <span className="font-medium text-text-primary">Upstride</span>
          <span>Section S04 · Placement Training</span>
        </div>
      </footer>
    </div>
  );
}
