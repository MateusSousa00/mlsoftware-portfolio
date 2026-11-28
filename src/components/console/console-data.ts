// The hero console's script. Everything is fixed data so the server render and the first client
// render match exactly (no clocks, no randomness), and the stream reads as plausible operations.

export const PILLAR_IDS = ['payments', 'documents', 'whatsapp', 'legacy'] as const;
export type PillarId = (typeof PILLAR_IDS)[number];

export type Outcome = 'done' | 'blocked' | 'flagged';
export type RowState = 'processing' | Outcome;

export const EVENTS = [
  { id: 'pixReconciled', pillar: 'payments', outcome: 'done' },
  { id: 'invoiceToErp', pillar: 'documents', outcome: 'done' },
  { id: 'injectionBlocked', pillar: 'whatsapp', outcome: 'blocked' },
  { id: 'statementMatched', pillar: 'payments', outcome: 'done' },
  { id: 'routeMigrated', pillar: 'legacy', outcome: 'done' },
  { id: 'humanReview', pillar: 'documents', outcome: 'flagged' },
  { id: 'duplicateBill', pillar: 'whatsapp', outcome: 'done' },
  { id: 'contractTests', pillar: 'legacy', outcome: 'done' },
  { id: 'invoiceBatch', pillar: 'documents', outcome: 'done' },
  { id: 'refundPosted', pillar: 'payments', outcome: 'done' },
  { id: 'phishingStopped', pillar: 'whatsapp', outcome: 'blocked' },
  { id: 'trafficShifted', pillar: 'legacy', outcome: 'done' }
] as const satisfies readonly { id: string; pillar: PillarId; outcome: Outcome }[];

/** Gaps between events (ms), cycled; uneven on purpose so the stream doesn't feel metronomic. */
export const INTERVALS = [2600, 3400, 2200, 3000, 2800, 3800, 2400];
/** How long a new event shows "processing" before its outcome (ms), cycled. */
export const PROCESSING = [900, 1300, 700, 1100, 1000];
/** Delay before the first live event after hydration (ms). */
export const FIRST_EVENT_DELAY = 1600;
export const VISIBLE_ROWS = 5;
/** The log's clock: a fixed simulated start (14:32:00), so server and client render the same times. */
export const CLOCK_START = 14 * 3600 + 32 * 60;

export function clockTime(t: number) {
  const total = CLOCK_START + Math.round(t);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(total / 3600) % 24)}:${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
}

export type Row = { key: number; event: number; state: RowState; t: number; fresh?: boolean };

/** Server-rendered rows: the five events preceding EVENTS[0], newest first, already resolved. */
export const INITIAL_ROWS: Row[] = [3, 7, 12, 16, 23].map((age, i) => {
  const event = (EVENTS.length - 1 - i + EVENTS.length) % EVENTS.length;
  return { key: i, event, state: EVENTS[event].outcome, t: -age };
});
