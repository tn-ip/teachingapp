import { isStudentStage, type Difficulty, type StageCard } from "./bank";
import { BAND_UNLOCK_ENABLED } from "./features";
import { perfectCount, PERFECTS_TO_CLEAR } from "./progress";

/**
 * Band-level stage unlock for the 2D Soft UI hex map.
 *
 * The clear rule is unchanged: a stage is cleared / starred when it has
 * {@link PERFECTS_TO_CLEAR} (2) perfect stage runs. Only perfect **stage**
 * runs count; Practice Drill / map Practice / generated runs never clear.
 *
 * Bands come from the live `mapStages` `stage.band` (average facility):
 * Easy, Medium, Hard. `unknown` (Untagged) is not a product band and is
 * never unlockable, so it stays locked for students after Hard.
 *
 * The whole unlock / dim / mist path is gated behind {@link BAND_UNLOCK_ENABLED}
 * (`src/features.ts`), which defaults to `false`. While the flag is off every
 * band is `open` and every student stage on the map is enterable. The unlock
 * logic below is preserved so it can be turned back on by flipping that flag.
 */

/** Bands that participate in the student unlock path, in order. */
export type BandState = "open" | "dimmed" | "misted";

/**
 * True when every stage of `band` on `stages` is starred. An empty band is
 * trivially cleared, so a band with no live stages does not block the next one.
 */
export function bandCleared(
  stages: readonly StageCard[],
  perfectRuns: Record<string, string[]>,
  band: Difficulty,
): boolean {
  const inBand = stages.filter((stage) => stage.band === band);
  if (inBand.length === 0) return true;
  return inBand.every((stage) => perfectCount(perfectRuns, stage.id) >= PERFECTS_TO_CLEAR);
}

/**
 * Student presentation for a band on the map:
 * - `open` — every stage may be entered.
 * - `dimmed` — the next locked band: visible but muted, not enterable except
 *   already-starred stages.
 * - `misted` — the band after the next locked band: frosted/fogged, not
 *   enterable except already-starred stages.
 *
 * Teachers see every band `open`. Untagged stages stay locked for students
 * only while the flag is on.
 *
 * `options.enabled` overrides {@link BAND_UNLOCK_ENABLED} for tests. When the
 * flag is off, every band (including `unknown`) returns `"open"`.
 */
export function bandState(
  stages: readonly StageCard[],
  perfectRuns: Record<string, string[]>,
  teacher: boolean,
  band: Difficulty,
  options?: { enabled?: boolean },
): BandState {
  if (teacher) return "open";
  if (!(options?.enabled ?? BAND_UNLOCK_ENABLED)) return "open";
  if (band === "easy") return "open";
  if (band === "unknown") return "misted";

  const easyCleared = bandCleared(stages, perfectRuns, "easy");
  if (band === "medium") return easyCleared ? "open" : "dimmed";

  // Hard opens only after every Easy and every Medium stage is cleared.
  const mediumCleared = bandCleared(stages, perfectRuns, "medium");
  if (easyCleared && mediumCleared) return "open";
  return easyCleared ? "dimmed" : "misted";
}

/**
 * Whether a stage may be entered for a new run. Used by the hex button and by
 * `openStage` / `beginMapPractice`, so the lock is enforced in both places.
 *
 * - Hidden stages (C23) are never enterable.
 * - A stage not on the live map is never enterable.
 * - Teachers may open any student stage on the map.
 * - While {@link BAND_UNLOCK_ENABLED} is off (the default), every student
 *   stage on the map is enterable, including `unknown`.
 * - An already-starred stage stays replayable, even inside a locked band.
 * - Otherwise the stage is enterable only when its band is `open`.
 *
 * `options.enabled` overrides {@link BAND_UNLOCK_ENABLED} for tests.
 */
export function canEnterStage(
  stages: readonly StageCard[],
  perfectRuns: Record<string, string[]>,
  teacher: boolean,
  stageId: string,
  options?: { enabled?: boolean },
): boolean {
  if (!isStudentStage(stageId)) return false;
  const stage = stages.find((candidate) => candidate.id === stageId);
  if (!stage) return false;
  if (teacher) return true;
  if (!(options?.enabled ?? BAND_UNLOCK_ENABLED)) return true;
  if (perfectCount(perfectRuns, stageId) >= PERFECTS_TO_CLEAR) return true;
  return bandState(stages, perfectRuns, teacher, stage.band, options) === "open";
}
