import { isStudentStage, mapStages } from "./bank";

/**
 * Locked student path over the town map.
 *
 * The runtime path is the live `mapStages` order (Easy → Medium → Hard by
 * descending average facility, C23 filtered out). Nothing here hardcodes a
 * facility ranking; if the bank shifts, the path follows `mapStages`.
 *
 * A stage is "cleared" when it has {@link import("./progress").PERFECTS_TO_CLEAR}
 * perfect stage runs — the caller passes `progress.cleared`, which
 * `progress.ts` derives from `perfectRuns`. Generated practice and drills never
 * reach that list, so they never unlock or star a stage here.
 */

/** A per-stage view for the map UI. */
export type StageLock = {
  /** A student stage (C23 and any other hidden stage is off the map). */
  visible: boolean;
  /** Already cleared: two perfect stage runs. Replayable forever. */
  cleared: boolean;
  /** The student (or teacher) may enter the stage right now. */
  enterable: boolean;
  /** The student's next target — the first not-yet-cleared stage. */
  next: boolean;
};

/** Live map order. Used by the map, the unlock guards, and the tests. */
export function pathStageIds(): string[] {
  return mapStages.map((stage) => stage.id);
}

function clearedSet(cleared: readonly string[]): Set<string> {
  return new Set(cleared);
}

/**
 * May a student enter `stageId` under the locked path?
 *
 * A stage is enterable when it is the first stage in `mapStages`, when every
 * earlier stage in `mapStages` is cleared, or when the stage itself is already
 * cleared (replay). Mid-path stars from the free-pick era stay replayable but
 * never skip the student past an uncleared earlier stage.
 */
export function canStudentEnter(stageId: string, cleared: readonly string[]): boolean {
  if (!isStudentStage(stageId)) return false;
  const ids = pathStageIds();
  const index = ids.indexOf(stageId);
  if (index < 0) return false;
  const done = clearedSet(cleared);
  if (done.has(stageId)) return true;
  for (let i = 0; i < index; i += 1) {
    if (!done.has(ids[i])) return false;
  }
  return true;
}

/**
 * May `stageId` be opened (a stage run, or a Practice Drill started from the
 * map)? Teachers jump ahead and open any student stage. No one can open C23.
 */
export function canOpenStage(
  stageId: string,
  cleared: readonly string[],
  teacher: boolean,
): boolean {
  if (!isStudentStage(stageId)) return false;
  if (teacher) return true;
  return canStudentEnter(stageId, cleared);
}

/** The first not-yet-cleared stage in map order — the student's next target. */
export function nextStageId(cleared: readonly string[]): string | null {
  const done = clearedSet(cleared);
  return pathStageIds().find((id) => !done.has(id)) ?? null;
}

/**
 * Is `stageId` under student mist on the 3D map?
 *
 * Mist covers every stage two or more path-steps ahead of the frontier (the
 * first not-yet-cleared stage). The frontier and the next locked stage stay
 * visible; cleared stages — including old mid-path stars from the free-pick
 * era — stay clear of mist no matter where they sit. Teachers never see mist,
 * and off-map stages (C23) are not misted.
 */
export function isMisted(stageId: string, cleared: readonly string[], teacher: boolean): boolean {
  if (teacher) return false;
  const ids = pathStageIds();
  const index = ids.indexOf(stageId);
  if (index < 0) return false;
  const done = clearedSet(cleared);
  if (done.has(stageId)) return false;
  const frontier = ids.findIndex((id) => !done.has(id));
  if (frontier < 0) return false;
  return index >= frontier + 2;
}

/** One stop for the map UI: visible / cleared / enterable / next. */
export function stageLock(
  stageId: string,
  cleared: readonly string[],
  teacher: boolean,
): StageLock {
  const visible = isStudentStage(stageId);
  const clearedStage = visible && clearedSet(cleared).has(stageId);
  const enterable = teacher ? visible : canStudentEnter(stageId, cleared);
  const next = !teacher && enterable && !clearedStage && stageId === nextStageId(cleared);
  return { visible, cleared: clearedStage, enterable, next };
}
