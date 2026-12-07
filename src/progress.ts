import {
  byWarmup,
  CHOICES,
  isStudentStage,
  questionById,
  questionsFor,
  RUN_SIZE,
  shuffle,
  type Choice,
} from "./bank";
import { generatedById, generatedQuestions, hasGeneratedPool } from "./drillPools";
import { practiceDrillEnabled } from "./features";
import {
  pickFromPool,
  planC11Misses,
  planC17Misses,
  planC4Misses,
  planJ1Misses,
  planJ18Misses,
  planJ2Misses,
  planJ4Misses,
  planJ7Misses,
  planJ8Misses,
  planJ9Misses,
  planJ11Misses,
  planJ16Misses,
  skillsForMisses,
  type MissPlan,
  type PlannedMiss,
  type PoolItem,
} from "./drillPick";
import { questionById as questionOrDrillById } from "./questions";

export type Mode = "stage" | "drill";
export type DrillSource = "bank" | "generated";

/** Perfect stage runs required before a stage earns its star. */
export const PERFECTS_TO_CLEAR = 2;

/**
 * Saves from the one-perfect rule have no `clearRule`. Those clears are dropped.
 * 2 means perfect-run ids are the only source of stars.
 */
export const CLEAR_RULE = 2;

/** Reserved `used` keys so the existing trainer_state jsonb can carry the new rule. */
export const CLEAR_RULE_KEY = "$clearRule";
export const PERFECT_RUNS_KEY = "$perfectRuns";
export const ERROR_LOG_BACKFILL_KEY = "$errorLogBackfill";

/** Bank letters in display order. Index 0 is shown as A. */
export type ChoiceOrder = [Choice, Choice, Choice, Choice];

export type Run = {
  stage: string;
  mode: Mode;
  ids: string[];
  picks: Partial<Record<string, Choice>>;
  /**
   * Shuffle for this attempt, keyed by question id. Display A–D follow this
   * order of bank letters. Missing means the published A–D order (older runs).
   */
  optionOrders?: Partial<Record<string, ChoiceOrder>>;
  index: number;
  marked: boolean;
  /**
   * "generated" on a Weekly Question Generator Paper 2 MC practice drill.
   * Those ids are not added to `used`. Stage runs omit this. Older saves may
   * still say "bank"; a new drill is not started from the past-paper bank.
   */
  source?: DrillSource;
  /** Archetypes preferred because they match the missed bank questions. */
  focus?: string[];
  /** Generated ids already shown in this drill session. */
  seenIds?: string[];
  /**
   * J1, J2, J4, J7, J8, J9, J11, J16, J18, C11, C17, and C4 remedial pairs, in paper order. Each entry is the
   * two generated items for one wrong bank question. Absent on stage runs and
   * on older drills.
   */
  repairs?: DrillRepair[];
  /**
   * Bank question ids whose two practice slots were skipped.
   * The stem had no skill or Choose mapping, or that mapping could not be filled.
   */
  unmatchedMisses?: string[];
  /**
   * "map" when this drill was opened from the hex Practice chip; "logbook"
   * for a single-item retry started from the error logbook. Absent on stage
   * runs and on the post-wrong remedial drill.
   */
  entry?: "map" | "logbook";
  /** Stable id for one finished attempt, so an account upload can skip duplicates. */
  clientId?: string;
};

export type DrillRepair = {
  /** Bank question this pair repairs. */
  bankId: string;
  /** 1-based place of that question on the stage paper. */
  paperNumber: number;
  /** Generated ids for this miss. Two when the miss was mapped. */
  ids: string[];
};

export type LastResult = {
  correct: number;
  total: number;
  mode: Mode;
  source?: DrillSource;
  /** ISO time the attempt was marked. Older saves omit it. */
  at?: string;
};

export type Progress = {
  /** Always {@link CLEAR_RULE} after normalize. Older blobs omit it. */
  clearRule: typeof CLEAR_RULE;
  /**
   * Stages with at least {@link PERFECTS_TO_CLEAR} perfect stage runs.
   * Derived from `perfectRuns`. A stored list from the old rule is not trusted.
   */
  cleared: string[];
  /**
   * Client ids of perfect stage runs, per stage. Drills are never listed.
   * Two ids star the stage. The same id is not counted twice. Misses do not remove ids.
   */
  perfectRuns: Record<string, string[]>;
  used: Record<string, string[]>;
  last: Record<string, LastResult>;
  run: Run | null;
  /** True once the error-log backfill has run for this account. Stamped in `used` as `$errorLogBackfill`. */
  errorLogBackfilled: boolean;
};

export const PROGRESS_KEY = "teachingapp.dse-paper2.v1";

export const emptyProgress = (): Progress => ({
  clearRule: CLEAR_RULE,
  cleared: [],
  perfectRuns: {},
  used: {},
  last: {},
  run: null,
  errorLogBackfilled: false,
});

export function normalizeProgress(value: unknown): Progress {
  if (!value || typeof value !== "object") return emptyProgress();
  const parsed = value as Partial<Progress>;
  const used = normalizeUsed(parsed.used);
  const ruleFromUsed = used.rule;
  delete used.used[CLEAR_RULE_KEY];
  delete used.used[PERFECT_RUNS_KEY];
  delete used.used[ERROR_LOG_BACKFILL_KEY];
  const migrated = parsed.clearRule === CLEAR_RULE || ruleFromUsed === String(CLEAR_RULE);
  const perfectRuns = migrated
    ? mergePerfectRuns(normalizePerfectRuns(parsed.perfectRuns), decodePerfectRuns(used.encoded))
    : {};
  return {
    clearRule: CLEAR_RULE,
    perfectRuns,
    cleared: clearedStageIds(perfectRuns),
    used: used.used,
    last: normalizeLast(parsed.last),
    run: normalizeRun(parsed.run),
    errorLogBackfilled: parsed.errorLogBackfilled === true || used.backfilled,
  };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(progress: Progress): void {
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
}

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || seen.has(item)) continue;
    seen.add(item);
    ids.push(item);
  }
  return ids;
}

function normalizeUsed(value: unknown): { used: Record<string, string[]>; rule: string | null; encoded: string[]; backfilled: boolean } {
  const used: Record<string, string[]> = {};
  let rule: string | null = null;
  let encoded: string[] = [];
  let backfilled = false;
  if (!value || typeof value !== "object") return { used, rule, encoded, backfilled };
  for (const [stage, ids] of Object.entries(value)) {
    const list = uniqueStrings(ids);
    if (stage === CLEAR_RULE_KEY) {
      rule = list[0] ?? null;
      continue;
    }
    if (stage === PERFECT_RUNS_KEY) {
      encoded = list;
      continue;
    }
    if (stage === ERROR_LOG_BACKFILL_KEY) {
      backfilled = list.length > 0;
      continue;
    }
    used[stage] = list;
  }
  return { used, rule, encoded, backfilled };
}

function normalizePerfectRuns(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object") return {};
  const perfectRuns: Record<string, string[]> = {};
  for (const [stage, ids] of Object.entries(value)) {
    const list = uniqueStrings(ids);
    if (list.length === 0) continue;
    perfectRuns[stage] = list;
  }
  return perfectRuns;
}

export function mergePerfectRuns(
  local: Record<string, string[]>,
  remote: Record<string, string[]>,
): Record<string, string[]> {
  const stages = new Set([...Object.keys(local), ...Object.keys(remote)]);
  const merged: Record<string, string[]> = {};
  for (const stage of stages) {
    const ids = uniqueStrings([...(remote[stage] ?? []), ...(local[stage] ?? [])]);
    if (ids.length > 0) merged[stage] = ids;
  }
  return merged;
}

export function clearedStageIds(perfectRuns: Record<string, string[]>): string[] {
  return Object.entries(perfectRuns)
    .filter(([, ids]) => ids.length >= PERFECTS_TO_CLEAR)
    .map(([stage]) => stage)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

export function encodePerfectRuns(perfectRuns: Record<string, string[]>): string[] {
  const encoded: string[] = [];
  const stages = Object.keys(perfectRuns).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  for (const stage of stages) {
    for (const id of perfectRuns[stage] ?? []) {
      if (!id || id.includes("|")) continue;
      encoded.push(`${stage}|${id}`);
    }
  }
  return encoded;
}

export function decodePerfectRuns(entries: readonly string[]): Record<string, string[]> {
  const perfectRuns: Record<string, string[]> = {};
  for (const entry of entries) {
    const split = entry.indexOf("|");
    if (split <= 0) continue;
    const stage = entry.slice(0, split);
    const id = entry.slice(split + 1);
    if (!stage || !id || id.includes("|")) continue;
    const list = perfectRuns[stage] ?? [];
    if (!list.includes(id)) list.push(id);
    perfectRuns[stage] = list;
  }
  return perfectRuns;
}

export function perfectCount(perfectRuns: Record<string, string[]>, stageId: string): number {
  return perfectRuns[stageId]?.length ?? 0;
}

function normalizeLast(value: unknown): Record<string, LastResult> {
  if (!value || typeof value !== "object") return {};
  const last: Record<string, LastResult> = {};
  for (const [stage, raw] of Object.entries(value)) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<LastResult>;
    if (item.mode !== "stage" && item.mode !== "drill") continue;
    if (typeof item.correct !== "number" || typeof item.total !== "number") continue;
    last[stage] = {
      correct: item.correct,
      total: item.total,
      mode: item.mode,
      source: item.source === "bank" || item.source === "generated" ? item.source : undefined,
      at: typeof item.at === "string" ? item.at : undefined,
    };
  }
  return last;
}

function normalizeRun(value: unknown): Run | null {
  if (!value || typeof value !== "object") return null;
  const run = value as Partial<Run>;
  if (typeof run.stage !== "string") return null;
  if (run.mode !== "stage" && run.mode !== "drill") return null;
  if (!Array.isArray(run.ids) || run.ids.some((id) => typeof id !== "string")) return null;
  const picks: Partial<Record<string, Choice>> = {};
  if (run.picks && typeof run.picks === "object") {
    for (const [id, letter] of Object.entries(run.picks)) {
      if (letter === "A" || letter === "B" || letter === "C" || letter === "D") picks[id] = letter;
    }
  }
  const optionOrders = normalizeOptionOrders(run.optionOrders);
  return {
    stage: run.stage,
    mode: run.mode,
    ids: run.ids,
    picks,
    optionOrders,
    index: typeof run.index === "number" && Number.isFinite(run.index) && run.index > 0
      ? Math.floor(run.index)
      : 0,
    marked: Boolean(run.marked),
    source: run.source === "bank" || run.source === "generated" ? run.source : undefined,
    focus: Array.isArray(run.focus) ? uniqueStrings(run.focus) : undefined,
    seenIds: Array.isArray(run.seenIds) ? uniqueStrings(run.seenIds) : undefined,
    repairs: normalizeRepairs(run.repairs),
    unmatchedMisses: Array.isArray(run.unmatchedMisses) ? uniqueStrings(run.unmatchedMisses) : undefined,
    entry: run.entry === "map" || run.entry === "logbook" ? run.entry : undefined,
    clientId: typeof run.clientId === "string" && run.clientId ? run.clientId : undefined,
  };
}

function normalizeRepairs(value: unknown): DrillRepair[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const repairs: DrillRepair[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const repair = item as Partial<DrillRepair>;
    if (typeof repair.bankId !== "string" || repair.bankId.length === 0) continue;
    if (typeof repair.paperNumber !== "number" || !Number.isFinite(repair.paperNumber)) continue;
    const ids = uniqueStrings(repair.ids);
    if (ids.length === 0) continue;
    repairs.push({
      bankId: repair.bankId,
      paperNumber: Math.floor(repair.paperNumber),
      ids,
    });
  }
  return repairs.length > 0 ? repairs : undefined;
}

function isChoice(value: unknown): value is Choice {
  return value === "A" || value === "B" || value === "C" || value === "D";
}

function normalizeOptionOrders(value: unknown): Run["optionOrders"] {
  if (!value || typeof value !== "object") return undefined;
  const optionOrders: Partial<Record<string, ChoiceOrder>> = {};
  for (const [id, raw] of Object.entries(value)) {
    if (!Array.isArray(raw) || raw.length !== 4) continue;
    if (!raw.every(isChoice)) continue;
    if (new Set(raw).size !== 4) continue;
    optionOrders[id] = [raw[0], raw[1], raw[2], raw[3]];
  }
  return Object.keys(optionOrders).length > 0 ? optionOrders : undefined;
}

export function freshOptionOrders(ids: readonly string[]): Partial<Record<string, ChoiceOrder>> {
  const optionOrders: Partial<Record<string, ChoiceOrder>> = {};
  for (const id of ids) {
    const shuffled = shuffle([...CHOICES]);
    optionOrders[id] = [shuffled[0], shuffled[1], shuffled[2], shuffled[3]];
  }
  return optionOrders;
}

/** Display order for this question in this run. Older runs keep published A–D. */
export function choiceOrder(run: Run, questionId: string): ChoiceOrder {
  return run.optionOrders?.[questionId] ?? [CHOICES[0], CHOICES[1], CHOICES[2], CHOICES[3]];
}

/** Letter the student must tap after the shuffle. The bank answer stays the source of truth. */
export function paperAnswer(question: { answer: Choice }, order: readonly Choice[]): Choice {
  const index = order.indexOf(question.answer);
  return index >= 0 ? CHOICES[index] : question.answer;
}

export function pickIsCorrect(run: Run, question: { id: string; answer: Choice }): boolean {
  return run.picks[question.id] === paperAnswer(question, choiceOrder(run, question.id));
}

export function scoreRun(run: Run): { correct: number; total: number } {
  let correct = 0;
  for (const id of run.ids) {
    const question = questionOrDrillById(id);
    if (question && pickIsCorrect(run, question)) correct += 1;
  }
  return { correct, total: run.ids.length };
}

/** A perfect stage paper. Generated practice and other drills never qualify. */
export function isPerfectStageRun(run: Run, correct: number, total: number): boolean {
  return (
    run.mode === "stage" &&
    run.source !== "generated" &&
    run.entry !== "logbook" &&
    total > 0 &&
    correct === total
  );
}

/**
 * A star is earned when this perfect stage run is the one that reaches
 * {@link PERFECTS_TO_CLEAR}. `already` is the count of other perfect stage runs.
 * A miss does not reset that count. One perfect run alone does not star the stage.
 */
export function stageClearedBy(run: Run, correct: number, total: number, already = 0): boolean {
  if (!isPerfectStageRun(run, correct, total)) return false;
  return already < PERFECTS_TO_CLEAR && already + 1 >= PERFECTS_TO_CLEAR;
}

/** Append this perfect stage run's client id. The same id is not counted twice. */
export function grantPerfectRun(
  progress: Progress,
  run: Run,
  correct: number,
  total: number,
): Progress {
  if (!isPerfectStageRun(run, correct, total) || !run.clientId) return progress;
  const existing = progress.perfectRuns[run.stage] ?? [];
  if (existing.includes(run.clientId)) return progress;
  const perfectRuns = {
    ...progress.perfectRuns,
    [run.stage]: [...existing, run.clientId],
  };
  return {
    ...progress,
    clearRule: CLEAR_RULE,
    perfectRuns,
    cleared: clearedStageIds(perfectRuns),
  };
}

function missedStems(run: Run | null, stageId: string): string[] {
  if (!run || run.stage !== stageId) return [];
  const stems: string[] = [];
  for (const id of run.ids) {
    const question = questionById(id);
    if (!question || question.generated) continue;
    if (pickIsCorrect(run, question)) continue;
    stems.push(question.stem);
  }
  return stems;
}

function isMarkedStageRun(run: Run | null, stageId: string): run is Run {
  return run != null && run.stage === stageId && run.mode === "stage" && run.source !== "generated" && run.marked;
}

function bankMisses(run: Run): PlannedMiss[] {
  const misses: PlannedMiss[] = [];
  for (let index = 0; index < run.ids.length; index += 1) {
    const id = run.ids[index];
    const question = questionById(id);
    if (!question || question.generated) continue;
    if (pickIsCorrect(run, question)) continue;
    misses.push({ bankId: id, paperNumber: index + 1, stem: question.stem });
  }
  return misses;
}

const MAPPED_DRILL_STAGES = ["J9", "J11", "J1", "J7", "J2", "J18", "C11", "J4", "J8", "C17", "J16", "C4"] as const;

function isMappedDrillStage(stageId: string): boolean {
  return (MAPPED_DRILL_STAGES as readonly string[]).includes(stageId);
}

function stagePool(stageId: string): PoolItem[] {
  return generatedQuestions(stageId).map((question) => ({
    id: question.id,
    tpl: question.archetype ?? "",
    stem: question.stem,
    difficulty: question.difficulty,
  }));
}

function planStageMisses(
  stageId: string,
  misses: readonly PlannedMiss[],
  random?: () => number,
): MissPlan | null {
  const pool = stagePool(stageId);
  if (stageId === "J1") return planJ1Misses(misses, pool, random);
  if (stageId === "J2") return planJ2Misses(misses, pool, random);
  if (stageId === "J4") return planJ4Misses(misses, pool, random);
  if (stageId === "J7") return planJ7Misses(misses, pool, random);
  if (stageId === "J8") return planJ8Misses(misses, pool, random);
  if (stageId === "J9") return planJ9Misses(misses, pool, random);
  if (stageId === "J11") return planJ11Misses(misses, pool, random);
  if (stageId === "J16") return planJ16Misses(misses, pool, random);
  if (stageId === "J18") return planJ18Misses(misses, pool, random);
  if (stageId === "C11") return planC11Misses(misses, pool, random);
  if (stageId === "C17") return planC17Misses(misses, pool, random);
  if (stageId === "C4") return planC4Misses(misses, pool, random);
  return null;
}

/**
 * Whether a marked J1, J2, J4, J7, J8, J9, J11, J16, J18, C11, C17, or C4 stage paper can open the remedial drill, and
 * which misses have no mapped pair. The check is deterministic, so the Result
 * page does not reshuffle while it is open. Starting the drill draws again.
 */
export function remedialOffer(run: Run | null): { mapped: number; unmappedBankIds: string[] } | null {
  if (!run || !isMappedDrillStage(run.stage) || !isMarkedStageRun(run, run.stage)) return null;
  const plan = planStageMisses(run.stage, bankMisses(run), () => 0);
  if (!plan) return null;
  return {
    mapped: plan.repairs.length,
    unmappedBankIds: plan.unmatched.map((miss) => miss.bankId),
  };
}

/** J11 papers only. Prefer {@link remedialOffer} for the stage on the run. */
export function j11RemedialOffer(run: Run | null): { mapped: number; unmappedBankIds: string[] } | null {
  if (run && run.stage !== "J11") return null;
  return remedialOffer(run);
}

/**
 * J1, J2, J4, J7, J8, J9, J11, J16, J18, C11, C17, or C4 remedial set: two generated items for each wrong bank question,
 * mapped to that miss. `used` and stars stay as they were. A drill never
 * clears a stage. Misses that cannot be mapped are recorded and those slots
 * are left out.
 */
function startMappedDrill(progress: Progress, stageId: string): Progress | null {
  const prev = progress.run;
  if (!isMarkedStageRun(prev, stageId)) return null;
  const plan = planStageMisses(stageId, bankMisses(prev));
  if (!plan || plan.repairs.length === 0) return null;
  const ids = plan.repairs.flatMap((repair) => repair.ids);
  return {
    ...progress,
    run: {
      stage: stageId,
      mode: "drill",
      source: "generated",
      ids,
      picks: {},
      index: 0,
      marked: false,
      focus: plan.focus,
      seenIds: ids,
      repairs: plan.repairs.map((repair) => ({
        bankId: repair.bankId,
        paperNumber: repair.paperNumber,
        ids: repair.ids,
      })),
      unmatchedMisses: plan.unmatched.map((miss) => miss.bankId),
      optionOrders: freshOptionOrders(ids),
    },
  };
}

/**
 * Practice drills for stages that have a Weekly Question Generator pool.
 * `used` is left as it was, so a practice drill does not burn real Paper 2
 * questions and does not change a cleared stage. Another drill in the same
 * session keeps the original focus and skips stems already shown, until the
 * pool cannot fill five fresh items. Items carry their generator band so the
 * draw can prefer Easy, then Medium, then Hard.
 * J1, J2, J4, J7, J8, J9, J11, J16, J18, C11, C17, and C4 do not use this five-item draw. See {@link startMappedDrill}.
 */
function startGeneratedDrill(progress: Progress, stageId: string): Progress | null {
  if (isMappedDrillStage(stageId)) return startMappedDrill(progress, stageId);
  const pool = generatedQuestions(stageId);
  if (pool.length === 0) return null;
  const prev = progress.run;
  const continued =
    prev != null &&
    prev.stage === stageId &&
    prev.mode === "drill" &&
    prev.source === "generated";
  const focus = continued
    ? (prev.focus ?? [])
    : skillsForMisses(stageId, missedStems(prev, stageId));
  let avoidIds = continued ? (prev.seenIds ?? []) : [];
  if (avoidIds.length >= pool.length) avoidIds = continued ? prev.ids : [];
  const avoid = new Set<string>();
  for (const id of avoidIds) {
    avoid.add(id);
    const stem = generatedById(id)?.stem;
    if (stem) avoid.add(stem);
  }
  const picked = pickFromPool(
    pool.map((question) => ({
      id: question.id,
      tpl: question.archetype ?? "",
      stem: question.stem,
      difficulty: question.difficulty,
    })),
    focus,
    avoid,
    RUN_SIZE,
  );
  if (picked.length === 0) return null;
  const ids = picked.map((question) => question.id);
  const seen = new Set(avoidIds);
  for (const id of ids) seen.add(id);
  return {
    ...progress,
    run: {
      stage: stageId,
      mode: "drill",
      source: "generated",
      ids,
      picks: {},
      index: 0,
      marked: false,
      focus,
      seenIds: seen.size >= pool.length ? ids : [...seen],
      optionOrders: freshOptionOrders(ids),
    },
  };
}

/** A drill opened from the hex Practice chip, not from a marked stage miss. */
export function isMapPracticeRun(
  run: { entry?: string } | null | undefined,
): boolean {
  return run?.entry === "map";
}

/**
 * Map Practice for a stage that already shows the Practice label.
 * One item, chosen at random from that stage's Weekly Question Generator pool
 * (the same pool the post-wrong drill draws from). The run has no fixed
 * length: it keeps drawing from the pool until the student leaves. Nothing is
 * written to `used`, `perfectRuns`, or `cleared`.
 */
export function startMapPractice(
  progress: Progress,
  stageId: string,
  random: () => number = Math.random,
): Progress | null {
  if (!isStudentStage(stageId) || !practiceDrillEnabled(stageId)) return null;
  if (!hasGeneratedPool(stageId)) return null;
  const poolIds = generatedQuestions(stageId).map((question) => question.id);
  if (poolIds.length === 0) return null;
  const ids = [poolIds[Math.floor(random() * poolIds.length)]];
  return {
    ...progress,
    run: {
      stage: stageId,
      mode: "drill",
      source: "generated",
      entry: "map",
      ids,
      picks: {},
      index: 0,
      marked: false,
      seenIds: ids,
      optionOrders: freshOptionOrders(ids),
    },
  };
}

/**
 * Draw the next item for an open map Practice run. The run keeps drawing from
 * the stage's generated pool until the student leaves: `ids` stays the current
 * item only. Prefers an id not already seen and never repeats the item just
 * shown while other items remain; when every other item has been seen it
 * reshuffles and draws again. Nothing is written to `used`, `perfectRuns`, or
 * `cleared`.
 */
export function advanceMapPractice(
  progress: Progress,
  random: () => number = Math.random,
): Progress | null {
  const run = progress.run;
  if (!run || !isMapPracticeRun(run)) return null;
  const poolIds = generatedQuestions(run.stage).map((question) => question.id);
  if (poolIds.length === 0) return null;
  const previous = run.ids[run.index] ?? run.ids[0];
  const seen = run.seenIds ?? run.ids;

  let nextId: string;
  let reshuffled = false;
  if (poolIds.length === 1) {
    // A one-item pool may repeat; that is the only time a repeat is required.
    nextId = poolIds[0];
  } else {
    const unseen = poolIds.filter((id) => id !== previous && !seen.includes(id));
    if (unseen.length > 0) {
      nextId = unseen[Math.floor(random() * unseen.length)];
    } else {
      // Bag exhausted: reshuffle and draw again from the pool, still avoiding
      // the item just shown.
      const others = poolIds.filter((id) => id !== previous);
      nextId = others[Math.floor(random() * others.length)];
      reshuffled = true;
    }
  }

  return {
    ...progress,
    run: {
      ...run,
      entry: "map",
      ids: [nextId],
      picks: {},
      index: 0,
      marked: false,
      seenIds: reshuffled ? [nextId] : [...seen, nextId],
      optionOrders: freshOptionOrders([nextId]),
    },
  };
}

/**
 * A single-item retry of one logbook question (bank or generated), opened
 * from the error logbook. Unmarked, `entry` is "logbook" so it is not treated
 * as map Practice and never stars. Returns null when the id is no longer in
 * the bank/pool, so the caller can show a short note instead of crashing.
 */
export function startLogbookRetry(
  progress: Progress,
  questionId: string,
  stageId: string,
): Progress | null {
  const question = questionOrDrillById(questionId);
  if (!question) return null;
  const ids = [questionId];
  return {
    ...progress,
    run: {
      stage: stageId,
      // "stage" (not "drill") so a bank-item retry in a stage without
      // Practice is not treated as a practice drill and never blocked.
      mode: "stage",
      source: question.generated ? "generated" : undefined,
      entry: "logbook",
      ids,
      picks: {},
      index: 0,
      marked: false,
      seenIds: ids,
      optionOrders: freshOptionOrders(ids),
    },
  };
}

export function startRun(
  progress: Progress,
  stageId: string,
  mode: Mode,
): Progress | null {
  if (!isStudentStage(stageId)) return null;
  if (mode === "drill") {
    if (!hasGeneratedPool(stageId)) return null;
    return startGeneratedDrill(progress, stageId);
  }
  const all = questionsFor(stageId);
  let usedIds = progress.used[stageId] ?? [];
  let pool = all.filter((q) => !usedIds.includes(q.id));
  if (pool.length === 0) {
    usedIds = [];
    pool = all.slice();
  }
  if (pool.length === 0) return null;
  const ids = byWarmup(pool).map((question) => question.id).slice(0, Math.min(RUN_SIZE, pool.length));
  return {
    ...progress,
    used: { ...progress.used, [stageId]: [...usedIds, ...ids] },
    run: {
      stage: stageId,
      mode,
      ids,
      picks: {},
      optionOrders: freshOptionOrders(ids),
      index: 0,
      marked: false,
    },
  };
}
