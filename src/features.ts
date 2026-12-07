/**
 * Student-facing Practice Drill: generated Weekly Question Generator sets
 * inside this app. Pool JSON, `scripts/convert-drill-pools.mjs`, and
 * `npm run check:drills` stay in the repo for every stage.
 *
 * `enabledStages` is the only student-facing switch. J11 Simultaneous
 * equations, J9 Factorization, expansion, J1 Change of subjects, J7
 * Indices, J2 Significant figure, J4 Percentage, J8 Identities, J18
 * Sequences, C11 Variations, C17 Inequalities in one unknown, J16
 * Statistics, and C4 More about polynomials are on.
 * The green Practice label on those hexes is its own tap: three questions
 * drawn from that stage's pool. Every other stage stays hidden: no map badge,
 * no practice button, and no post-wrong drills.
 */
export const PRACTICE_DRILL_ENABLED = {
  enabledStages: ["J11", "J9", "J1", "J7", "J2", "J18", "C11", "J4", "J8", "C17", "J16", "C4"],
} as const;

/**
 * Band-level stage unlock and the dim/mist presentation on the 2D hex map
 * (PR #57). The logic lives in `src/bandUnlock.ts` and is OFF by default until
 * it is fully developed. Flip this to `true` to restore the #57 behaviour:
 * Easy is open from the start, Medium opens after every Easy stage is starred,
 * Hard opens after every Medium stage is starred, and the next locked band is
 * dimmed while the band after is misted.
 */
export const BAND_UNLOCK_ENABLED = false;

export function practiceDrillEnabled(stageId: string | null | undefined): boolean {
  if (!stageId) return false;
  return (PRACTICE_DRILL_ENABLED.enabledStages as readonly string[]).includes(stageId);
}

/** A generated practice set, or any run stored as a drill. */
export function isPracticeDrillRun(
  run: { mode: string; source?: string } | null | undefined,
): boolean {
  if (!run) return false;
  return run.mode === "drill" || run.source === "generated";
}
