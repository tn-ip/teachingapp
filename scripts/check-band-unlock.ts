import assert from "node:assert/strict";
import { isStudentStage, mapStages, type Difficulty, type StageCard } from "../src/bank.ts";
import {
  bandCleared,
  bandState,
  canEnterStage,
  type BandState,
} from "../src/bandUnlock.ts";
import {
  emptyProgress,
  grantPerfectRun,
  perfectCount,
  PERFECTS_TO_CLEAR,
  type Run,
} from "../src/progress.ts";

function star(id: string): Record<string, string[]> {
  return { [id]: [`${id}-r1`, `${id}-r2`] };
}

function starAll(ids: readonly string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const id of ids) out[id] = [`${id}-r1`, `${id}-r2`];
  return out;
}

function merge(...parts: Record<string, string[]>[]): Record<string, string[]> {
  return Object.assign({}, ...parts);
}

function bandIds(band: Difficulty): string[] {
  return mapStages.filter((stage) => stage.band === band).map((stage) => stage.id);
}

const EASY = bandIds("easy");
const MEDIUM = bandIds("medium");
const HARD = bandIds("hard");

/* --- snapshot of today's live bands (not runtime data) ------------- */

assert.deepEqual(EASY, ["J11", "J1", "J9", "J7", "J2", "J18", "C11"]);
assert.equal(MEDIUM.length, 29);
assert.equal(HARD.length, 4);
assert.deepEqual(bandIds("unknown"), []);
assert.equal(mapStages.length, EASY.length + MEDIUM.length + HARD.length);

/* --- clear rule unchanged ------------------------------------------ */

assert.equal(PERFECTS_TO_CLEAR, 2);
assert.equal(perfectCount({}, "J1"), 0);
assert.equal(perfectCount({ J1: ["one"] }, "J1"), 1);

/* --- band presentation transitions --------------------------------- */

const none: Record<string, string[]> = {};
assert.equal(bandState(mapStages, none, false, "easy"), "open");
assert.equal(bandState(mapStages, none, false, "medium"), "dimmed");
assert.equal(bandState(mapStages, none, false, "hard"), "misted");
assert.equal(bandState(mapStages, none, false, "unknown"), "misted");

const easyCleared = starAll(EASY);
assert.equal(bandState(mapStages, easyCleared, false, "medium"), "open");
assert.equal(bandState(mapStages, easyCleared, false, "hard"), "dimmed");

const throughMedium = merge(easyCleared, starAll(MEDIUM));
assert.equal(bandState(mapStages, throughMedium, false, "hard"), "open");

// Medium stars alone do not open Medium or Hard until Easy is also done.
const mediumOnly = starAll(MEDIUM);
assert.equal(bandState(mapStages, mediumOnly, false, "medium"), "dimmed");
assert.equal(bandState(mapStages, mediumOnly, false, "hard"), "misted");

// Teachers see every band open.
for (const band of ["easy", "medium", "hard", "unknown"] as const) {
  assert.equal(bandState(mapStages, none, true, band), "open");
}

/* --- canEnterStage for students ------------------------------------ */

// Easy is always enterable for a student.
for (const id of EASY) assert.equal(canEnterStage(mapStages, none, false, id), true);

// No Easy stars: Medium and Hard are blocked.
assert.equal(canEnterStage(mapStages, none, false, "J16"), false);
assert.equal(canEnterStage(mapStages, none, false, "J4"), false);
assert.equal(canEnterStage(mapStages, none, false, "C21"), false);

// One perfect run is not a star, so it does not reopen a locked stage.
assert.equal(canEnterStage(mapStages, { J16: ["J16-r1"] }, false, "J16"), false);

// A pre-existing mid-band star stays replayable, but the rest of the band stays locked.
const j16Star = star("J16");
assert.equal(canEnterStage(mapStages, j16Star, false, "J16"), true);
assert.equal(canEnterStage(mapStages, j16Star, false, "J4"), false);
assert.equal(canEnterStage(mapStages, j16Star, false, "C21"), false);

// Every Easy starred unlocks Medium; Hard stays locked until Medium is done.
for (const id of MEDIUM) assert.equal(canEnterStage(mapStages, easyCleared, false, id), true);
assert.equal(canEnterStage(mapStages, easyCleared, false, "C21"), false);

// Easy + Medium starred unlocks Hard.
for (const id of HARD) assert.equal(canEnterStage(mapStages, throughMedium, false, id), true);

/* --- canEnterStage for teachers ------------------------------------ */

// Teachers may open any map stage with no stars.
for (const stage of mapStages) {
  assert.equal(canEnterStage(mapStages, none, true, stage.id), true);
}

/* --- C23 stays hidden and unopenable ------------------------------- */

assert.equal(isStudentStage("C23"), false);
assert.equal(mapStages.some((stage) => stage.id === "C23"), false);
assert.equal(canEnterStage(mapStages, none, false, "C23"), false);
assert.equal(canEnterStage(mapStages, none, true, "C23"), false);

// A stage that is not on the live map is never enterable.
assert.equal(canEnterStage(mapStages, none, false, "does-not-exist"), false);
assert.equal(canEnterStage(mapStages, none, true, "does-not-exist"), false);

/* --- practice / generated runs never clear or unlock --------------- */

function generatedRun(stage: string, entry?: "map" | "logbook"): Run {
  return {
    stage,
    mode: "drill",
    source: "generated",
    ids: ["gen-1"],
    picks: {},
    index: 0,
    marked: true,
    clientId: "gen-run",
    ...(entry ? { entry } : {}),
  };
}

const base = emptyProgress();
const practicePerfect = grantPerfectRun(base, generatedRun("J16"), 5, 5);
assert.deepEqual(practicePerfect.perfectRuns, {});
assert.deepEqual(practicePerfect.cleared, []);

const mapPracticePerfect = grantPerfectRun(base, generatedRun("J16", "map"), 1, 1);
assert.deepEqual(mapPracticePerfect.perfectRuns, {});
assert.deepEqual(mapPracticePerfect.cleared, []);

// Even a full sweep of perfect generated drills across every Medium stage
// grants no stars, so Medium stays locked.
let practiceSweep = emptyProgress();
for (const id of MEDIUM) {
  practiceSweep = grantPerfectRun(practiceSweep, generatedRun(id), 5, 5);
}
assert.deepEqual(practiceSweep.perfectRuns, {});
assert.deepEqual(practiceSweep.cleared, []);
assert.equal(bandCleared(mapStages, practiceSweep.perfectRuns, "medium"), false);
assert.equal(canEnterStage(mapStages, practiceSweep.perfectRuns, false, "J16"), false);

/* --- bandCleared reads the stages argument (empty band is cleared) -- */

assert.equal(bandCleared(mapStages, none, "easy"), false);
assert.equal(bandCleared(mapStages, easyCleared, "easy"), true);
assert.equal(bandCleared(mapStages, none, "unknown"), true);

/* --- injected fixture stages: runtime helpers read live stages ----- */

const fixture: StageCard[] = [
  { id: "A1", title: "Alpha", questionCount: 5, averageFacility: 90, band: "easy", taggedCount: 5 },
  { id: "B1", title: "Beta", questionCount: 5, averageFacility: 50, band: "medium", taggedCount: 5 },
  { id: "B2", title: "Beta two", questionCount: 5, averageFacility: 45, band: "medium", taggedCount: 5 },
  { id: "C1", title: "Gamma", questionCount: 5, averageFacility: 30, band: "hard", taggedCount: 5 },
  { id: "U1", title: "Untagged", questionCount: 3, averageFacility: null, band: "unknown", taggedCount: 0 },
];

assert.equal(canEnterStage(fixture, none, false, "A1"), true);
assert.equal(canEnterStage(fixture, none, false, "B1"), false);
assert.equal(canEnterStage(fixture, none, false, "C1"), false);

const fixtureEasy = starAll(["A1"]);
assert.equal(bandState(fixture, fixtureEasy, false, "medium"), "open");
assert.equal(bandState(fixture, fixtureEasy, false, "hard"), "dimmed");
assert.equal(canEnterStage(fixture, fixtureEasy, false, "B1"), true);
assert.equal(canEnterStage(fixture, fixtureEasy, false, "C1"), false);

const fixtureThroughMedium = merge(fixtureEasy, starAll(["B1", "B2"]));
assert.equal(bandState(fixture, fixtureThroughMedium, false, "hard"), "open");
assert.equal(canEnterStage(fixture, fixtureThroughMedium, false, "C1"), true);

// Untagged never unlocks, even after Easy/Medium/Hard are starred.
const fixtureAll = merge(fixtureThroughMedium, starAll(["C1"]));
assert.equal(bandState(fixture, fixtureAll, false, "unknown"), "misted");
assert.equal(canEnterStage(fixture, fixtureAll, false, "U1"), false);
// A teacher can still open an untagged stage.
assert.equal(canEnterStage(fixture, none, true, "U1"), true);

/* --- BandState exhaustiveness (type-level sanity) ------------------- */

const states: BandState[] = ["open", "dimmed", "misted"];
assert.equal(states.length, 3);

console.log("band unlock checks passed");
