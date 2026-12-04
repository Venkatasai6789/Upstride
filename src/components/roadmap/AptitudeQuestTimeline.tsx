import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { EnrichedRoadmapTopic, WeekDayFlowGroup } from "@/lib/roadmap";
import type { ProgrammePhase } from "@/types/dashboard";

export interface AptitudeQuestTimelineProps {
  phase: ProgrammePhase;
  weekGroups: readonly WeekDayFlowGroup[];
  selectedTopicId?: string | null;
  onSelectTopic?: (topicId: string) => void;
}

type QuestStopStatus = "covered" | "today" | "next";

interface QuestStop {
  index: number;
  weekNumber: number;
  weekRange: string;
  dateLabel: string;
  dayNum: string;
  monthLabel: string;
  weekdayLabel: string;
  area: string;
  title: string;
  status: QuestStopStatus;
  score: number | null;
  item: EnrichedRoadmapTopic;
}

const STEP = 304;
const PAD = 148;
const CANVAS_H = 456;
const ROAD_Y = 160;
const PIN_Y = ROAD_Y - 44;
const xFor = (i: number) => PAD + i * STEP;
const CARD_Y_OFFSETS = [72, 118, 80, 126, 74, 120, 84, 110, 74, 124] as const;
const CARD_ROTATIONS = [-1.1, 1.0, -0.8, 0.9, -1.2, 0.8, -0.6, 0, -0.9, 1.1] as const;

function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="qr-ring"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden="true"
    >
      <circle cx={size / 2} cy={size / 2} r={r} className="qr-ring-bg" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="qr-ring-fg"
        strokeDasharray={c}
        style={
          {
            "--c": c,
            "--to": c * (1 - Math.max(0, Math.min(100, score)) / 100),
          } as CSSProperties
        }
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

/**
 * 3D-road quest timeline for the confirmed Aptitude · Day-by-day concept flow
 * section, driven directly by `CourseWeekGroup[]` data.
 */
export function AptitudeQuestTimeline({
  phase,
  weekGroups,
  selectedTopicId = null,
}: AptitudeQuestTimelineProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [burst, setBurst] = useState(0);
  const [burstAt, setBurstAt] = useState<number | null>(null);
  const [kidJump, setKidJump] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const stops = useMemo<QuestStop[]>(() => {
    const result: QuestStop[] = [];
    for (const week of weekGroups) {
      for (const day of week.days) {
        for (const item of day.items) {
          const { topic, publishedResult } = item;
          const status: QuestStopStatus =
            topic.status === "completed"
              ? "covered"
              : day.isToday || topic.status === "in_progress"
                ? "today"
                : "next";

          const score =
            publishedResult && publishedResult.maxScore > 0
              ? Math.round(
                  (publishedResult.scoreObtained / publishedResult.maxScore) *
                    100
                )
              : null;

          const [wd = "", dayNum = "", mon = ""] =
            day.dayDateLabel.split(/[, ]+/);

          result.push({
            index: result.length,
            weekNumber: week.weekNumber,
            weekRange: week.dateRangeLabel,
            dateLabel: day.dayDateLabel,
            dayNum,
            monthLabel: mon,
            weekdayLabel: wd,
            area: topic.moduleTitle,
            title: topic.title,
            status,
            score,
            item,
          });
        }
      }
    }
    return result;
  }, [weekGroups]);

  const n = stops.length;
  const todayIdx = useMemo(() => {
    const idx = stops.findIndex((s) => s.status === "today");
    return idx >= 0 ? idx : Math.max(0, stops.length - 1);
  }, [stops]);

  const width = PAD * 2 + Math.max(0, n - 1) * STEP;
  const roadLeft = xFor(0) - 90;
  const roadW = Math.max(0, n - 1) * STEP + 180;
  const litW = Math.max(0, xFor(todayIdx) - roadLeft + 20);

  const coveredStops = stops.filter((s) => s.status === "covered");
  const scoredStops = coveredStops.filter((s) => s.score !== null);
  const avgScore =
    scoredStops.length > 0
      ? Math.round(
          scoredStops.reduce((sum, s) => sum + (s.score ?? 0), 0) /
            scoredStops.length
        )
      : null;
  const progress = n > 0 ? coveredStops.length / n : 0;

  const weekBanners = useMemo(() => {
    const map = new Map<
      number,
      { week: number; range: string; from: number; items: QuestStop[] }
    >();
    for (const s of stops) {
      let entry = map.get(s.weekNumber);
      if (!entry) {
        entry = {
          week: s.weekNumber,
          range: s.weekRange,
          from: s.index,
          items: [],
        };
        map.set(s.weekNumber, entry);
      }
      entry.items.push(s);
    }
    return [...map.values()];
  }, [stops]);

  function scrollToIdx(i: number, smooth = true) {
    const el = scrollerRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollTo({
      left: Math.max(0, xFor(i) - el.clientWidth / 2),
      behavior: smooth && !prefersReduced ? "smooth" : "auto",
    });
  }

  useEffect(() => {
    if (n === 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({
      left: Math.max(0, xFor(todayIdx) - el.clientWidth / 2),
      behavior: "auto",
    });
  }, [phase.id, todayIdx, n]);

  function scrollByDir(dir: -1 | 1) {
    const el = scrollerRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollBy({
      left: dir * STEP * 2,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  function handlePick(i: number) {
    setSelectedIdx((cur) => (cur === i ? null : i));
    if (stops[i]?.status === "covered") {
      setBurstAt(i);
      setBurst((b) => b + 1);
    }
    scrollToIdx(i);
  }

  const activeSelectedIdx =
    selectedIdx !== null && selectedIdx < stops.length
      ? selectedIdx
      : selectedTopicId
        ? stops.findIndex((s) => s.item.topic.id === selectedTopicId)
        : -1;

  return (
    <section
      id="course-roadmap-canvas"
      aria-labelledby="course-roadmap-heading"
      className="qr"
    >
      <style>{css}</style>

      <header className="qr-head">
        <div className="qr-head-left">
          <button
            type="button"
            className="qr-icon"
            onClick={() => scrollByDir(-1)}
            aria-label="Scroll earlier"
          >
            ‹
          </button>
          <button
            type="button"
            className="qr-icon"
            onClick={() => scrollByDir(1)}
            aria-label="Scroll later"
          >
            ›
          </button>
          <button
            type="button"
            className="qr-today"
            onClick={() => {
              scrollToIdx(todayIdx);
              setSelectedIdx(todayIdx);
            }}
          >
            <span className="qr-dot" aria-hidden="true" /> Today
          </button>
          <h2 id="course-roadmap-heading">
            {`${phase.title} · Day-by-day concept flow`}
          </h2>
        </div>

        <div className="qr-head-right">
          <div
            className="qr-xp"
            title={`${coveredStops.length} of ${n} concepts covered`}
          >
            <div className="qr-xp-top">
              <span>
                {coveredStops.length}/{n} concepts
              </span>
              {avgScore !== null && <span>Avg {avgScore}%</span>}
            </div>
            <div className="qr-xp-bar">
              <i style={{ "--p": `${progress * 100}%` } as CSSProperties} />
            </div>
          </div>
          <span className="qr-overview">Overview</span>
        </div>
      </header>

      <div className="qr-scroll" ref={scrollerRef}>
        <div className="qr-canvas" style={{ width, height: CANVAS_H }}>
          {weekBanners.map((w) => {
            const done = w.items.filter((s) => s.status === "covered").length;
            const left = xFor(w.from) - STEP / 2 + 10;
            return (
              <div
                key={w.week}
                className="qr-week"
                style={{ left, width: w.items.length * STEP - 20 }}
              >
                <b>Week {w.week}</b>
                <span>{w.range}</span>
                <em className={done === w.items.length ? "full" : ""}>
                  {done}/{w.items.length} covered
                </em>
              </div>
            );
          })}

          {/* 3D road, seen on a horizontal plane */}
          <div
            className="qr-stage"
            style={{ left: roadLeft, width: roadW, top: ROAD_Y - 13 }}
            aria-hidden="true"
          >
            <div className="qr-road">
              <i className="qr-lane" />
              <i className="qr-lit" style={{ "--w": `${litW}px` } as CSSProperties}>
                <b />
              </i>
            </div>
            <div className="qr-curb" />
          </div>

          {/* Character sitting on the road edge with dangling legs — click for a cute jump */}
          <button
            type="button"
            className="qr-boy"
            style={{ left: xFor(todayIdx) + 52, top: ROAD_Y - 46 }}
            onClick={() => setKidJump((j) => j + 1)}
            aria-label="Make character jump"
          >
            <span
              key={`shadow-${kidJump}`}
              className={`qr-boy-shadow ${kidJump > 0 ? "jumping" : ""}`}
            />
            <svg viewBox="0 0 64 86" width="64" height="86">
              <g
                key={`jump-${kidJump}`}
                className={kidJump > 0 ? "qr-boy-jump" : ""}
              >
                <g className="qr-boy-body">
                  {/* backpack */}
                  <rect x="14" y="38" width="10" height="15" rx="4" fill="#3b2f9e" />
                  {/* dangling left leg + shoe */}
                  <g className="qr-leg-l">
                    <rect x="22" y="56" width="7" height="19" rx="3.5" fill="#f6cfae" />
                    <path
                      d="M19 73h11a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H19a3 3 0 0 1-3-3 3 3 0 0 1 3-3z"
                      fill="#fff"
                      stroke="#d8d8de"
                      strokeWidth="1"
                    />
                    <rect x="18" y="77" width="13" height="2" rx="1" fill="#5b4bdb" />
                  </g>
                  {/* dangling right leg + shoe */}
                  <g className="qr-leg-r">
                    <rect x="35" y="56" width="7" height="19" rx="3.5" fill="#f6cfae" />
                    <path
                      d="M34 73h11a3 3 0 0 1 3 3 3 3 0 0 1-3 3H34a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2z"
                      fill="#fff"
                      stroke="#d8d8de"
                      strokeWidth="1"
                    />
                    <rect x="33" y="77" width="13" height="2" rx="1" fill="#5b4bdb" />
                  </g>
                  {/* seated shorts */}
                  <rect x="19" y="48" width="26" height="12" rx="5" fill="#2f3a4f" />
                  {/* shirt with star */}
                  <rect x="19" y="34" width="26" height="19" rx="8.5" fill="#5b4bdb" />
                  <path
                    d="M32 39l1.7 3.4 3.7.5-2.7 2.6.7 3.7-3.4-1.8-3.4 1.8.7-3.7-2.7-2.6 3.7-.5z"
                    fill="#ffd95a"
                  />
                  {/* resting hand on road edge */}
                  <rect x="13" y="37" width="7" height="14" rx="3.5" fill="#5b4bdb" />
                  <circle cx="16.5" cy="53" r="3.6" fill="#f6cfae" />
                  {/* waving arm */}
                  <g className="qr-boy-arm">
                    <rect x="48.5" y="22" width="7" height="18" rx="3.5" fill="#5b4bdb" />
                    <rect x="43" y="34" width="12" height="7" rx="3.5" fill="#5b4bdb" />
                    <circle cx="52" cy="19" r="4.6" fill="#f6cfae" />
                  </g>
                  <ellipse cx="17" cy="22" rx="2.6" ry="3.4" fill="#f1bf99" />
                  <ellipse cx="47" cy="22" rx="2.6" ry="3.4" fill="#f1bf99" />
                  <circle cx="32" cy="21" r="16" fill="#f6cfae" />
                  <path
                    d="M16.5 18c-1-10 6-16 15.5-16s16.5 6 15.5 16c-3-4-7-6.5-11-7-4 2-10 4-15 3-2 1.5-4 3-5 4z"
                    fill="#3a2a22"
                  />
                  <path
                    d="M30 3.5c-1-4 2-6 4-5-1.5 1-1.5 3 0 4.5z"
                    fill="#3a2a22"
                  />
                  <ellipse cx="26" cy="23" rx="3.2" ry="3.8" fill="#2a2c31" />
                  <ellipse cx="38" cy="23" rx="3.2" ry="3.8" fill="#2a2c31" />
                  <circle cx="27.2" cy="21.6" r="1.3" fill="#fff" />
                  <circle cx="39.2" cy="21.6" r="1.3" fill="#fff" />
                  <circle cx="25" cy="24.4" r=".7" fill="#fff" opacity=".8" />
                  <circle cx="37" cy="24.4" r=".7" fill="#fff" opacity=".8" />
                  <ellipse cx="21" cy="28.5" rx="3.2" ry="2.2" fill="#ff9d9d" opacity=".55" />
                  <ellipse cx="43" cy="28.5" rx="3.2" ry="2.2" fill="#ff9d9d" opacity=".55" />
                  <path d="M28 29q4 4.5 8 0z" fill="#8a3b3b" />
                  <path
                    d="M29.5 30.8q2.5 1.6 5 0"
                    stroke="#ff8f8f"
                    strokeWidth="1.2"
                    fill="none"
                    strokeLinecap="round"
                  />
                </g>
              </g>
            </svg>
          </button>

          {stops.map((s) => {
            const isSel = activeSelectedIdx === s.index;
            const cardTop = CARD_Y_OFFSETS[s.index % CARD_Y_OFFSETS.length];
            const cardTilt =
              s.status === "today"
                ? 0
                : CARD_ROTATIONS[s.index % CARD_ROTATIONS.length];

            return (
              <div
                key={s.item.topic.id}
                className="qr-node-wrap"
                style={{ left: xFor(s.index), top: PIN_Y, "--i": s.index } as CSSProperties}
              >
                <span
                  aria-hidden="true"
                  className={`qr-stem ${s.status}`}
                  style={{ height: Math.max(12, cardTop - 46) }}
                />
                <button
                  type="button"
                  className={`qr-node ${s.status} ${isSel ? "sel" : ""}`}
                  onClick={() => handlePick(s.index)}
                  aria-label={`${s.dateLabel}: ${s.title}`}
                  aria-expanded={isSel}
                >
                  <span className="qr-ground" />
                  {s.status === "covered" && s.score !== null && (
                    <ScoreRing score={s.score} />
                  )}
                  <span className="qr-node-core">
                    {s.status === "covered"
                      ? "✓"
                      : s.status === "today"
                        ? "★"
                        : s.index + 1}
                  </span>
                  {s.status === "today" && <span className="qr-pulse" />}
                  {burstAt === s.index && burst > 0 && (
                    <span className="qr-burst" key={burst}>
                      {Array.from({ length: 8 }).map((_, k) => (
                        <i key={k} style={{ "--a": `${k * 45}deg` } as CSSProperties} />
                      ))}
                    </span>
                  )}
                </button>

                <div
                  role="button"
                  tabIndex={0}
                  className={`qr-card ${s.status} ${isSel ? "sel" : ""}`}
                  style={
                    {
                      top: cardTop,
                      "--tilt": `${cardTilt}deg`,
                    } as CSSProperties
                  }
                  onClick={() => handlePick(s.index)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handlePick(s.index);
                    }
                  }}
                >
                  <div className="qr-ticket">
                    <span className="qr-wm">
                      {String(s.index + 1).padStart(2, "0")}
                    </span>
                    <div className="qr-t-top">
                      <div className="qr-daybox">
                        <b>{s.dayNum}</b>
                        <small>{s.monthLabel}</small>
                      </div>
                      <div className="qr-t-meta">
                        <span className="qr-date">{s.weekdayLabel}</span>
                        <span className={`qr-chip ${s.status}`}>
                          {s.status === "covered"
                            ? "Covered"
                            : s.status === "today"
                              ? "Today"
                              : "Up next"}
                        </span>
                      </div>
                    </div>
                    <div className="qr-area">{s.area}</div>
                    <div className="qr-title">{s.title}</div>
                    <div className="qr-t-foot">
                      {s.score !== null ? (
                        <>
                          <span className="qr-score">Scored {s.score}%</span>
                          <span className="qr-bar">
                            <i style={{ "--w": `${s.score}%` } as CSSProperties} />
                          </span>
                        </>
                      ) : (
                        <span className={`qr-bar ${s.status}`}>
                          <i />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="qr-foot">
        <div className="qr-legend">
          <span>
            <i className="g" /> Previously covered
          </span>
          <span>
            <i className="p" /> Today / active
          </span>
          <span>
            <i className="n" /> Next days
          </span>
        </div>
      </footer>
    </section>
  );
}

const css = `
.qr{
  --bg:#fafafa; --card:#fff; --ink:#111; --muted:#6b7280; --line:#ececec;
  --green:#2f8f6b; --green-soft:#e7f4ee; --green-line:#b9dccb;
  --indigo:#5b4bdb; --indigo-soft:#eeecfd;
  font-family: var(--font-sans, Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif);
  background:var(--bg); border:1px solid var(--color-border, var(--line)); border-radius:var(--radius-xl, 14px);
  box-shadow:var(--shadow-card, 0 1px 2px rgba(0,0,0,.04), 0 8px 24px rgba(0,0,0,.04));
  overflow:hidden; color:var(--ink);
}
.qr *{box-sizing:border-box}
.qr button,.qr a{font:inherit;cursor:pointer;text-decoration:none}

/* header */
.qr-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:18px 24px;border-bottom:1px solid var(--line);background:#fff;flex-wrap:wrap}
.qr-head-left,.qr-head-right{display:flex;align-items:center;gap:10px}
.qr-head h2{margin:0 0 0 6px;font-size:17px;line-height:24px;font-weight:600;letter-spacing:-0.01em}
.qr-icon,.qr-today,.qr-overview{background:#fff;border:1px solid var(--line);border-radius:10px;height:36px;box-shadow:0 1px 2px rgba(0,0,0,.05);transition:transform .15s, box-shadow .15s;display:inline-flex;align-items:center;justify-content:center}
.qr-icon{width:36px;font-size:18px;color:var(--muted)}
.qr-today{padding:0 14px;gap:8px;font-size:13px;font-weight:500}
.qr-overview{padding:0 16px;font-size:13px;font-weight:600;color:var(--ink)}
.qr-icon:hover,.qr-today:hover{transform:translateY(-1px);box-shadow:0 4px 10px rgba(0,0,0,.08)}
.qr-dot{width:8px;height:8px;border-radius:50%;background:var(--indigo)}
.qr-xp{width:190px;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}
.qr-xp-top{display:flex;justify-content:space-between;margin-bottom:5px}
.qr-xp-bar{height:7px;border-radius:99px;background:#eee;overflow:hidden}
.qr-xp-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--green),#5fc59b);animation:qr-grow 1.2s .3s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes qr-grow{to{width:var(--p)}}

/* trail */
.qr-scroll{overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;background:
  radial-gradient(circle at 1px 1px,#e8e8e8 1px,transparent 0) 0 0/22px 22px}
.qr-canvas{position:relative}

/* 3D road */
.qr-stage{position:absolute;height:26px;perspective:1400px;perspective-origin:50% -120%;z-index:1;
  filter:drop-shadow(0 10px 8px rgba(0,0,0,.14))}
.qr-road{position:absolute;inset:-15px 0 auto 0;height:56px;transform:rotateX(64deg);transform-origin:50% 50%;
  background:linear-gradient(180deg,#34363c,#2a2c31);border-top:2px solid #4a4d55;border-bottom:2px solid #4a4d55;
  border-radius:6px;overflow:hidden}
.qr-lane{position:absolute;left:0;right:0;top:50%;height:3px;margin-top:-1.5px;
  background:repeating-linear-gradient(90deg,#f3f3f3 0 22px,transparent 22px 44px);opacity:.75;
  animation:qr-flow 1.6s linear infinite}
@keyframes qr-flow{to{background-position:44px 0}}
.qr-lit{position:absolute;left:0;top:0;bottom:0;width:0;animation:qr-lit 1.8s .2s cubic-bezier(.4,0,.2,1) forwards;
  background:linear-gradient(90deg,rgba(47,143,107,.55),rgba(95,197,155,.35));box-shadow:inset 0 0 18px rgba(95,197,155,.5)}
.qr-lit b{position:absolute;left:0;right:0;top:50%;height:3px;margin-top:-1.5px;
  background:repeating-linear-gradient(90deg,#d8f5e8 0 22px,transparent 22px 44px);animation:qr-flow 1.6s linear infinite}
@keyframes qr-lit{to{width:var(--w)}}
.qr-curb{position:absolute;left:3px;right:3px;top:100%;height:7px;margin-top:-6px;border-radius:0 0 8px 8px;
  background:linear-gradient(180deg,#1d1e22,#111214)}

/* week banners */
.qr-week{position:absolute;top:14px;height:32px;display:flex;align-items:center;gap:10px;padding:0 12px;
  border-left:1px solid var(--line);font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}
.qr-week b{font-weight:600}
.qr-week span{color:var(--muted)}
.qr-week em{margin-left:auto;font-style:normal;font-size:12px;padding:2px 9px;border-radius:99px;background:#f0f0f0;color:var(--muted);border:1px solid var(--line)}
.qr-week em.full{background:var(--green-soft);color:var(--green);border-color:var(--green-line)}

/* character */
.qr-boy{position:absolute;width:64px;height:86px;margin-left:-32px;z-index:4;background:transparent;border:0;padding:0;cursor:pointer;
  opacity:0;animation:qr-drop .7s 1.9s cubic-bezier(.3,1.6,.5,1) forwards}
.qr-boy:focus-visible{outline:2px solid var(--indigo);outline-offset:4px;border-radius:12px}
@keyframes qr-drop{from{opacity:0;transform:translateY(-40px) scaleY(1.1)}to{opacity:1;transform:none}}
.qr-boy svg{position:relative;display:block;overflow:visible}
.qr-boy-body{transform-origin:32px 58px;animation:qr-sway 2.4s ease-in-out infinite}
@keyframes qr-sway{50%{transform:rotate(1.4deg) translateY(-.5px)}}
.qr-leg-l{transform-origin:25.5px 57px;animation:qr-kick 1.8s ease-in-out infinite}
.qr-leg-r{transform-origin:38.5px 57px;animation:qr-kick 1.8s .9s ease-in-out infinite}
@keyframes qr-kick{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}
.qr-boy-jump{transform-origin:32px 58px;animation:qr-jump .62s cubic-bezier(.34,1.56,.64,1)}
@keyframes qr-jump{
  0%{transform:scaleY(1) scaleX(1) translateY(0)}
  14%{transform:scaleY(.86) scaleX(1.12) translateY(3px)}
  45%{transform:scaleY(1.06) scaleX(.95) translateY(-28px)}
  75%{transform:scaleY(.93) scaleX(1.06) translateY(2px)}
  100%{transform:scaleY(1) scaleX(1) translateY(0)}
}
.qr-boy-arm{transform-origin:50px 38px;animation:qr-wave 1s ease-in-out infinite}
@keyframes qr-wave{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(22deg)}}
.qr-boy-shadow{position:absolute;left:50%;bottom:24px;width:36px;height:9px;margin-left:-18px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(0,0,0,.45),transparent)}
.qr-boy-shadow.jumping{animation:qr-shadow-jump .62s ease}
@keyframes qr-shadow-jump{
  0%,100%{transform:scale(1);opacity:1}
  45%{transform:scale(.58);opacity:.45}
}

/* milestone pins */
.qr-node-wrap{position:absolute;width:0;height:0;z-index:3;opacity:0;animation:qr-pop .5s calc(var(--i)*.12s + .15s) cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes qr-pop{from{opacity:0;transform:translateY(-14px) scale(.8)}to{opacity:1;transform:none}}
.qr-node{position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:0;padding:0;background:#fff;
  display:grid;place-items:center;transition:transform .2s cubic-bezier(.3,1.6,.5,1), box-shadow .2s;box-shadow:0 2px 8px rgba(0,0,0,.08)}
.qr-node:hover{transform:translateY(-4px) scale(1.1)}
.qr-node:active{transform:scale(.94)}
.qr-node.sel{transform:translateY(-4px) scale(1.12);box-shadow:0 0 0 6px var(--green-soft),0 8px 20px rgba(0,0,0,.1)}
.qr-node.today.sel{box-shadow:0 0 0 6px var(--indigo-soft),0 8px 20px rgba(0,0,0,.1)}
.qr-node-core{position:absolute;left:50%;top:50%;margin:-20px 0 0 -20px;z-index:1;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:16px;font-weight:600}
.qr-node.covered .qr-node-core{background:var(--green-soft);color:var(--green)}
.qr-node.today .qr-node-core{background:var(--indigo);color:#fff;font-size:18px}
.qr-node.next .qr-node-core{background:#f4f4f4;color:#a3a3a3;border:1.5px dashed #cfcfcf}
.qr-node.covered .qr-ground,.qr-node.today .qr-ground{position:absolute;left:50%;top:calc(100% + 8px);width:38px;height:11px;margin-left:-19px;border-radius:50%;
  background:radial-gradient(closest-side,rgba(0,0,0,.5),transparent)}
.qr-ring{position:absolute;left:50%;top:50%;margin:-32px 0 0 -32px}
.qr-ring-bg{fill:none;stroke:var(--green-soft);stroke-width:4}
.qr-ring-fg{fill:none;stroke:var(--green);stroke-width:4;stroke-linecap:round;stroke-dashoffset:var(--c);animation:qr-ring 1.2s .6s ease-out forwards}
@keyframes qr-ring{to{stroke-dashoffset:var(--to)}}
.qr-pulse{position:absolute;inset:0;border-radius:50%;border:2px solid var(--indigo);animation:qr-pulse 1.8s ease-out infinite}
@keyframes qr-pulse{from{transform:scale(.8);opacity:.8}to{transform:scale(1.7);opacity:0}}

/* burst */
.qr-burst{position:absolute;left:50%;top:50%;pointer-events:none}
.qr-burst i{position:absolute;width:8px;height:8px;margin:-4px;border-radius:50%;background:var(--green);animation:qr-spark .7s ease-out forwards}
.qr-burst i:nth-child(even){background:var(--indigo);width:6px;height:6px}
@keyframes qr-spark{from{transform:rotate(var(--a)) translateY(-20px);opacity:1}to{transform:rotate(var(--a)) translateY(-56px) scale(.2);opacity:0}}

/* connector stem from pin down to staggered card */
.qr-stem{position:absolute;left:-0.75px;top:46px;width:1.5px;border-left:1.5px dashed #d6d9e0;z-index:1;pointer-events:none}
.qr-stem.covered{border-left-color:var(--green-line)}
.qr-stem.today{border-left-color:#b8b0f7}

/* cards */
.qr-card{position:absolute;left:-92px;top:90px;width:184px;cursor:pointer;z-index:2;
  transform:rotate(var(--tilt, 0deg));
  filter:drop-shadow(0 1px 1px rgba(0,0,0,.05)) drop-shadow(0 8px 14px rgba(0,0,0,.07));
  transition:transform .25s cubic-bezier(.3,1.5,.5,1), filter .25s}
.qr-ticket{position:relative;overflow:hidden;border-radius:18px;background:#fff;border:1px solid var(--line);padding:11px 12px 0;
  -webkit-mask:radial-gradient(circle 8px at 0 calc(100% - 38px),#0000 97%,#000) left/51% 100% no-repeat,
               radial-gradient(circle 8px at 100% calc(100% - 38px),#0000 97%,#000) right/51% 100% no-repeat;
  mask:radial-gradient(circle 8px at 0 calc(100% - 38px),#0000 97%,#000) left/51% 100% no-repeat,
       radial-gradient(circle 8px at 100% calc(100% - 38px),#0000 97%,#000) right/51% 100% no-repeat}
.qr-ticket > *{position:relative;z-index:1}
.qr-wm{position:absolute !important;right:10px;top:9px;z-index:0 !important;font-size:12px;font-weight:600;letter-spacing:.04em;line-height:1;color:#f2f2f2;font-variant-numeric:tabular-nums}
.qr-card.covered .qr-wm{color:var(--green-soft)}
.qr-card.today .qr-wm{color:var(--indigo-soft)}
.qr-t-top{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.qr-daybox{width:38px;height:42px;border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:#f4f4f4;color:#9a9a9a;border:1px solid var(--line);transition:transform .25s cubic-bezier(.3,1.6,.5,1);font-variant-numeric:tabular-nums}
.qr-daybox b{font-size:15px;line-height:1;font-weight:700}
.qr-daybox small{font-size:9px;letter-spacing:.06em;text-transform:uppercase;margin-top:3px;font-weight:600}
.qr-card.covered .qr-daybox{background:var(--green-soft);color:var(--green);border-color:var(--green-line)}
.qr-card.today .qr-daybox{background:var(--indigo);color:#fff;border-color:var(--indigo);box-shadow:0 4px 10px rgba(91,75,219,.3)}
.qr-card:hover .qr-daybox{transform:rotate(-6deg) scale(1.06)}
.qr-t-meta{display:flex;flex-direction:column;align-items:flex-start;gap:5px}
.qr-date{font-size:12px;font-weight:600}
.qr-chip{font-size:10px;padding:1px 7px;border-radius:99px;border:1px solid var(--line);color:var(--muted);background:#f6f6f6}
.qr-chip.covered{background:var(--green-soft);color:var(--green);border-color:var(--green-line)}
.qr-chip.today{background:var(--indigo-soft);color:var(--indigo);border-color:#cfc9fa}
.qr-area{font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qr-title{font-size:14px;font-weight:600;line-height:1.35;margin-top:3px;min-height:56px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.qr-t-foot{height:38px;margin:8px -12px 0;padding:0 12px;display:flex;align-items:center;gap:10px;border-top:1.5px dashed #e2e2e2}
.qr-score{flex:none;font-size:11px;padding:3px 8px;border-radius:99px;background:var(--green-soft);color:var(--green);border:1px solid var(--green-line);font-variant-numeric:tabular-nums}
.qr-bar{flex:1;height:6px;border-radius:99px;background:#e6efea;overflow:hidden}
.qr-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--green),#5fc59b);animation:qr-bar 1s .9s ease-out forwards}
@keyframes qr-bar{to{width:var(--w)}}
.qr-bar.today{background:var(--indigo-soft)}
.qr-bar.today i{width:40%;background:linear-gradient(90deg,transparent,var(--indigo),transparent);animation:qr-scan 1.6s ease-in-out infinite}
@keyframes qr-scan{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
.qr-bar.next{background:none;border-top:2px dotted #d4d4d4;height:0;border-radius:0}
.qr-card.next{opacity:.85}
.qr-card.next .qr-ticket{border-style:dashed;background:#fcfcfc}
.qr-card.today{animation:qr-glow 2.2s ease-in-out infinite}
.qr-card.today .qr-ticket{border-color:#cfc9fa}
@keyframes qr-glow{50%{filter:drop-shadow(0 0 5px rgba(91,75,219,.35)) drop-shadow(0 10px 16px rgba(91,75,219,.16))}}
.qr-card:hover{transform:translateY(-6px) rotate(-.6deg);filter:drop-shadow(0 1px 1px rgba(0,0,0,.05)) drop-shadow(0 16px 20px rgba(0,0,0,.12))}
.qr-card.sel{transform:translateY(-4px)}
.qr-card.sel .qr-ticket{border-color:var(--green);box-shadow:inset 0 0 0 1px var(--green)}
.qr-card.today.sel .qr-ticket{border-color:var(--indigo);box-shadow:inset 0 0 0 1px var(--indigo)}

/* footer */
.qr-foot{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:12px 24px;border-top:1px solid var(--line);background:#fff;font-size:12px;color:var(--muted)}
.qr-legend{display:flex;flex-wrap:wrap;gap:18px}
.qr-legend span{display:flex;align-items:center;gap:7px}
.qr-legend i{width:8px;height:8px;border-radius:50%;display:inline-block}
.qr-legend .g{background:var(--green)} .qr-legend .p{background:var(--indigo)} .qr-legend .n{border:1.5px dashed #bbb}

@media (prefers-reduced-motion: reduce){
  .qr *{animation-duration:.01s !important;animation-delay:0s !important;transition:none !important}
}
`;
