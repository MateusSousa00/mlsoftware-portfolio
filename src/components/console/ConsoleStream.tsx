'use client';

import { useEffect, useReducer, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { BlockedIcon, CheckIcon, PauseIcon, PlayIcon } from '@/components/icons';
import {
  EVENTS,
  FIRST_EVENT_DELAY,
  INITIAL_ROWS,
  INTERVALS,
  PROCESSING,
  VISIBLE_ROWS,
  clockTime,
  type PillarId,
  type Row,
  type RowState
} from './console-data';
import styles from './console.module.css';

type Props = {
  /** Rendered event labels, indexed like EVENTS. */
  eventLabels: ReactNode[];
  /** The same events while still processing ("Conciliando Pix…"), indexed like EVENTS. */
  pendingLabels: ReactNode[];
  /** Screen-reader suffix per pillar, e.g. "Ver Pagamentos e conciliação". */
  goTo: Record<PillarId, string>;
  labels: { listLabel: string; running: string; paused: string; pause: string; resume: string };
};

/** `now` is simulated seconds since load; each event advances it by the time that passed. */
type State = { rows: Row[]; now: number };
type Action = { type: 'insert'; row: Omit<Row, 't'>; elapsed: number } | { type: 'settle'; key: number; state: RowState };

function reducer(state: State, action: Action): State {
  if (action.type === 'insert') {
    // Keep one extra row so the outgoing one can slide out under the mask.
    const now = state.now + action.elapsed;
    return { now, rows: [{ ...action.row, t: now }, ...state.rows].slice(0, VISIBLE_ROWS + 1) };
  }
  return { ...state, rows: state.rows.map((r) => (r.key === action.key ? { ...r, state: action.state } : r)) };
}

const subscribeMotion = (onChange: () => void) => {
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};
const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

function StatusGlyph({ state, live }: { state: RowState; live?: boolean }) {
  return (
    <span className={styles.glyph}>
      {/* A live row keeps its ring under the outcome glyph, fading out as the outcome lands, so
          the hand-over never leaves the slot blank. */}
      {live && <span className={styles.ring} data-on={state === 'processing' || undefined} />}
      {state === 'done' && <CheckIcon className={`${styles.check} h-4 w-4`} strokeWidth={2} />}
      {state === 'blocked' && <BlockedIcon className={`${styles.blocked} h-4 w-4`} />}
      {state === 'flagged' && (
        <svg aria-hidden viewBox="0 0 16 16" className={`${styles.flagged} h-4 w-4`}>
          <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 4.75v4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="11.1" r="0.95" fill="currentColor" />
        </svg>
      )}
    </span>
  );
}

/**
 * The live part of the hero console: a scripted stream of operations events. It pauses while the
 * pointer is over the list (so a row can be read and clicked), when scrolled away or the tab is
 * hidden, and on request (the status-bar button); with reduced motion it starts paused.
 */
export function ConsoleStream({ eventLabels, pendingLabels, goTo, labels }: Props) {
  const [{ rows }, dispatch] = useReducer(reducer, { rows: INITIAL_ROWS, now: 0 });
  const [choice, setChoice] = useState<'run' | 'pause' | null>(null);
  const [hovered, setHovered] = useState(false);
  const [inView, setInView] = useState(true);
  const [tick, setTick] = useState(0);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false
  );
  const hidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
  const rootRef = useRef<HTMLDivElement>(null);
  const clock = useRef({ started: false, next: 0, key: INITIAL_ROWS.length, settle: 0 });

  const userPaused = choice ? choice === 'pause' : reduced;
  const paused = userPaused || hovered || !inView || hidden;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (paused) return;
    const c = clock.current;
    const delay = c.started ? INTERVALS[c.next % INTERVALS.length] : FIRST_EVENT_DELAY;
    const timer = window.setTimeout(() => {
      c.started = true;
      const event = c.next % EVENTS.length;
      const key = c.key++;
      dispatch({ type: 'insert', elapsed: delay / 1000, row: { key, event, state: 'processing', fresh: true } });
      c.settle = window.setTimeout(
        () => dispatch({ type: 'settle', key, state: EVENTS[event].outcome }),
        PROCESSING[c.next % PROCESSING.length]
      );
      c.next++;
      setTick((n) => n + 1);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [paused, tick]);

  useEffect(() => () => window.clearTimeout(clock.current.settle), []);

  return (
    <div ref={rootRef} data-console className={styles.console}>
      <ol
        className={`${styles.list} px-1.5 pt-1.5`}
        aria-label={labels.listLabel}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        {rows.map((row, i) => {
          const exiting = i >= VISIBLE_ROWS;
          const event = EVENTS[row.event];
          return (
            <li
              key={row.key}
              className={styles.row}
              style={{ '--i': i } as CSSProperties}
              data-fresh={row.fresh || undefined}
              data-state={row.state}
              aria-hidden={exiting || undefined}
            >
              {/* Mouse shortcut to the area; kept out of the tab order (the rows keep moving and the
                  same areas are one Tab away in the page nav). */}
              <a href={`#${event.pillar}`} tabIndex={-1} className={`${styles.link} text-sm`}>
                <StatusGlyph state={row.state} live={row.fresh} />
                {/* Live rows hold both wordings in one slot: "Conciliando…" clears, then the
                    outcome wording comes in (the hidden one stays out of the accessible name). */}
                <span className={styles.text}>
                  {row.fresh && (
                    <span
                      className={styles.label}
                      data-pending
                      data-on={row.state === 'processing' || undefined}
                      aria-hidden={row.state !== 'processing' || undefined}
                    >
                      {pendingLabels[row.event]}
                    </span>
                  )}
                  <span
                    className={styles.label}
                    data-on={row.state !== 'processing' || undefined}
                    aria-hidden={row.state === 'processing' || undefined}
                  >
                    {eventLabels[row.event]}
                  </span>
                </span>
                <span className="sr-only">. {goTo[event.pillar]}</span>
                <span aria-hidden className={styles.age}>
                  {clockTime(row.t)}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className={styles.live} data-paused={paused} />
          {paused ? labels.paused : labels.running}
        </span>
        <button
          type="button"
          onClick={() => setChoice(userPaused ? 'run' : 'pause')}
          className="-mr-2 inline-flex h-8 items-center gap-1.5 rounded-md px-2 font-medium transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-offset-0"
        >
          {userPaused ? <PlayIcon className="h-3.5 w-3.5" /> : <PauseIcon className="h-3.5 w-3.5" />}
          {userPaused ? labels.resume : labels.pause}
        </button>
      </div>
    </div>
  );
}
