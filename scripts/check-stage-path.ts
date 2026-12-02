import assert from "node:assert/strict";
import { isStudentStage, mapStages } from "../src/bank.ts";
import {
  canOpenStage,
  canStudentEnter,
  nextStageId,
  stageLock,
} from "../src/stagePath.ts";
import {
  CLEAR_RULE,
  clearedStageIds,
  grantPerfectRun,
  normalizeProgress,
  perfectCount,
  PERFECTS_TO_CLEAR,
  stageClearedBy,
  type Progress,
  type Run,
} from "../src/progress.ts";

function blank(partial: Partial<Progress> = {}): Progress {
  return normalizeProgress({
    clearRule: CLEAR_RULE,
    perfectRuns: {},
    cleared: [],
    used: {},
    last: {},
    run: null,
    ...partial,
  });
}

function stageRun(stageId: string, clientId: string): Run {
  return {
    stage: stageId,
    mode: "stage",
    ids: ["a", "b", "c", "d", "e"],
    picks: {},
    index: 0,
    marked: true,
    clientId,
  };
}

function drillRun(stageId: string, clientId: string): Run {
  return {
    stage: stageId,
    mode: "drill",
    source: "generated",
    ids: ["g1"],
    picks: {},
    index: 0,
    marked: true,
    clientId,
  };
}

function perfect(stageId: string, n = 2): Record<string, string[]> {
  return { [stageId]: Array.from({ length: n }, (_, i) => `${stageId}-r${i + 1}`) };
}

// --- Runtime path is `mapStages` order, never a hardcoded list. ---
const ids = mapStages.map((stage) => stage.id);
assert.equal(ids[0], "J11", "today's first stage is J11");
assert.equal(ids.length, 40, "40 student stages on the map");

// Snapshot of today's order, for documentation. Not used as runtime data.
assert.deepEqual(ids, [
  // Easy
  "J11", "J1", "J9", "J7", "J2", "J18", "C11",
  // Medium
  "J16", "J4", "C4", "J8", "C17", "J10", "C3", "J19", "C2", "J17", "C14",
  "C15", "C12", "J12", "J13", "C20", "J15", "C16", "J3", "J5", "C1", "C19",
  "C22", "C9", "C5", "C13", "C7", "C18", "C6",
  // Hard
  "C21", "C8", "J14", "C10",
]);

const bandCount = (band: string): number => mapStages.filter((s) => s.band === band).length;
assert.equal(bandCount("easy"), 7);
assert.equal(bandCount("medium"), 29);
assert.equal(bandCount("hard"), 4);
assert.equal(bandCount("unknown"), 0);

// --- C23 stays hidden. ---
assert.equal(ids.includes("C23"), false);
assert.equal(isStudentStage("C23"), false);
assert.equal(canStudentEnter("C23", []), false);
assert.equal(canOpenStage("C23", [], true), false);
assert.equal(nextStageId([]), "J11");

// --- Students cannot open a locked stage. ---
assert.equal(canStudentEnter("J11", []), true);
assert.equal(canStudentEnter("J1", []), false);
assert.equal(canStudentEnter("C21", []), false);
assert.equal(canOpenStage("J1", [], false), false);
assert.equal(canOpenStage("J11", [], false), true);

// --- Teachers can open any map stage (still not C23). ---
for (const id of ids) {
  assert.equal(canOpenStage(id, [], true), true, `teacher should open ${id}`);
}

// --- Clear of one stage unlocks the next. ---
const afterJ11 = clearedStageIds(perfect("J11"));
assert.equal(canStudentEnter("J11", afterJ11), true, "cleared stage stays replayable");
assert.equal(canStudentEnter("J1", afterJ11), true, "next stage unlocks");
assert.equal(canStudentEnter("J9", afterJ11), false, "stage after next stays locked");
assert.equal(nextStageId(afterJ11), "J1");

// Mid-path stars stay replayable but never skip past an uncleared earlier stage.
const mid = clearedStageIds({ J11: ["a", "b"], J9: ["a", "b"] });
assert.equal(canStudentEnter("J11", mid), true);
assert.equal(canStudentEnter("J1", mid), true, "J1 is next after J11");
assert.equal(canStudentEnter("J9", mid), true, "J9 is already cleared (replay)");
assert.equal(canStudentEnter("J7", mid), false, "J7 locked until J1 is cleared");

// --- Practice / generated perfects do not clear or unlock. ---
let p = blank();
p = grantPerfectRun(p, stageRun("J11", "s1"), 5, 5);
p = grantPerfectRun(p, drillRun("J11", "d1"), 5, 5); // generated drill: ignored
assert.deepEqual(p.perfectRuns.J11, ["s1"]);
assert.deepEqual(clearedStageIds(p.perfectRuns), []);
p = grantPerfectRun(p, stageRun("J11", "s2"), 5, 5);
assert.deepEqual(clearedStageIds(p.perfectRuns), ["J11"]);
assert.equal(perfectCount(p.perfectRuns, "J11"), 2);
assert.equal(PERFECTS_TO_CLEAR, 2);
assert.equal(stageClearedBy(stageRun("J11", "s2"), 5, 5, 1), true);
assert.equal(stageClearedBy(drillRun("J11", "d2"), 5, 5, 0), false);

let q = blank();
q = grantPerfectRun(q, drillRun("J1", "d1"), 5, 5);
q = grantPerfectRun(q, drillRun("J1", "d2"), 5, 5);
assert.deepEqual(clearedStageIds(q.perfectRuns), [], "two generated perfects still do not clear");
assert.equal(canStudentEnter("J1", clearedStageIds(q.perfectRuns)), false);

// --- The frontier follows `mapStages` order exactly. ---
const done = new Set<string>();
for (let k = 0; k < ids.length; k += 1) {
  assert.equal(
    canStudentEnter(ids[k], [...done]),
    true,
    `${ids[k]} should be enterable after ${k} clears`,
  );
  done.add(ids[k]);
}
assert.equal(nextStageId([...done]), null, "all cleared leaves no next");

// --- Per-stage lock descriptor. ---
assert.deepEqual(stageLock("J1", [], false), {
  visible: true,
  cleared: false,
  enterable: false,
  next: false,
});
assert.deepEqual(stageLock("J11", [], false), {
  visible: true,
  cleared: false,
  enterable: true,
  next: true,
});
assert.deepEqual(stageLock("J1", [], true), {
  visible: true,
  cleared: false,
  enterable: true,
  next: false,
});
assert.deepEqual(stageLock("C23", [], true), {
  visible: false,
  cleared: false,
  enterable: false,
  next: false,
});

console.log("stage path checks passed");
