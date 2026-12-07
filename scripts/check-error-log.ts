import assert from "node:assert/strict";
import {
  applyEvent,
  conceptForQuestion,
  conceptLabel,
  errorSourceForRun,
  eventsForRun,
  reduceErrorLog,
  runFromDetail,
  type ErrorEvent,
} from "../src/errorLog.ts";
import { generatedQuestions } from "../src/drillPools.ts";
import { skillsForStem } from "../src/drillPick.ts";
import {
  choiceOrder,
  emptyProgress,
  grantPerfectRun,
  isMapPracticeRun,
  isPerfectStageRun,
  normalizeProgress,
  paperAnswer,
  scoreRun,
  stageClearedBy,
  startLogbookRetry,
  type Run,
} from "../src/progress.ts";
import { questionById } from "../src/questions.ts";
import { progressFromRemote, snapshotForRemote } from "../src/sync.ts";

function wrong(partial: Partial<Extract<ErrorEvent, { kind: "wrong" }>> = {}): ErrorEvent {
  return {
    kind: "wrong",
    questionId: "q1",
    stageId: "J1",
    concept: "CS2",
    source: "stage",
    pick: "B",
    key: "A",
    at: "2026-11-01T00:00:00.000Z",
    ...partial,
  };
}

function correct(partial: Partial<Extract<ErrorEvent, { kind: "correct" }>> = {}): ErrorEvent {
  return {
    kind: "correct",
    questionId: "q1",
    stageId: "J1",
    concept: "CS2",
    source: "stage",
    at: "2026-11-02T00:00:00.000Z",
    ...partial,
  };
}

/* --- pure upsert reducer ------------------------------------------- */

const firstMiss = applyEvent(null, wrong());
assert.ok(firstMiss);
assert.equal(firstMiss.status, "open");
assert.equal(firstMiss.miss_count, 1);
assert.equal(firstMiss.first_missed_at, "2026-11-01T00:00:00.000Z");
assert.equal(firstMiss.last_missed_at, "2026-11-01T00:00:00.000Z");
assert.equal(firstMiss.pick, "B");
assert.equal(firstMiss.key, "A");
assert.equal(firstMiss.source, "stage");
assert.equal(firstMiss.last_corrected_at, null);

// wrong again while open: bump, keep first_missed_at, update last + pick.
const secondMiss = applyEvent(firstMiss, wrong({ at: "2026-11-03T00:00:00.000Z", pick: "C" }));
assert.equal(secondMiss?.status, "open");
assert.equal(secondMiss?.miss_count, 2);
assert.equal(secondMiss?.first_missed_at, "2026-11-01T00:00:00.000Z");
assert.equal(secondMiss?.last_missed_at, "2026-11-03T00:00:00.000Z");
assert.equal(secondMiss?.pick, "C");

// correct: mark corrected, keep miss_count / first / last wrong pick.
const markedCorrect = applyEvent(secondMiss, correct({ at: "2026-11-04T00:00:00.000Z" }));
assert.equal(markedCorrect?.status, "corrected");
assert.equal(markedCorrect?.last_corrected_at, "2026-11-04T00:00:00.000Z");
assert.equal(markedCorrect?.miss_count, 2);
assert.equal(markedCorrect?.first_missed_at, "2026-11-01T00:00:00.000Z");
assert.equal(markedCorrect?.pick, "C");

// miss after corrected: reopen, keep first, increment.
const reopened = applyEvent(markedCorrect, wrong({ at: "2026-11-05T00:00:00.000Z", pick: "D" }));
assert.equal(reopened?.status, "open");
assert.equal(reopened?.miss_count, 3);
assert.equal(reopened?.first_missed_at, "2026-11-01T00:00:00.000Z");
assert.equal(reopened?.last_missed_at, "2026-11-05T00:00:00.000Z");
assert.equal(reopened?.pick, "D");

// first-time correct is a no-op.
assert.equal(applyEvent(null, correct()), null);

/* --- chronological fold -------------------------------------------- */

const folded = reduceErrorLog([
  wrong(),
  correct({ source: "drill" }),
]);
assert.equal(folded.length, 1);
assert.equal(folded[0].status, "corrected");
assert.equal(folded[0].miss_count, 1);

const refolded = reduceErrorLog([
  wrong(),
  correct({ source: "drill" }),
  wrong({ source: "drill", at: "2026-11-06T00:00:00.000Z", pick: "D" }),
]);
assert.equal(refolded.length, 1);
assert.equal(refolded[0].status, "open");
assert.equal(refolded[0].miss_count, 2);
assert.equal(refolded[0].source, "drill"); // latest source wins
assert.equal(refolded[0].first_missed_at, "2026-11-01T00:00:00.000Z");

// same question_id across stage and drill stays one row.
const twoSources = reduceErrorLog([
  wrong({ questionId: "shared", source: "stage" }),
  wrong({ questionId: "shared", source: "drill", at: "2026-11-07T00:00:00.000Z" }),
]);
assert.equal(twoSources.length, 1);
assert.equal(twoSources[0].miss_count, 2);
assert.equal(twoSources[0].source, "drill");

/* --- event + concept derivation ------------------------------------ */

const sample = questionById("J1-sample-q2");
assert.ok(sample);
const runWithWrongPick: Run = {
  stage: "J1",
  mode: "stage",
  ids: [sample.id],
  picks: { [sample.id]: "A" },
  index: 0,
  marked: false,
};
const events = eventsForRun(runWithWrongPick, "2026-11-01T00:00:00.000Z");
assert.equal(events.length, 1);
const firstEvent = events[0];
assert.equal(firstEvent.kind, "wrong");
if (firstEvent.kind === "wrong") {
  assert.equal(firstEvent.source, "stage");
  assert.equal(firstEvent.pick, "A");
  assert.equal(firstEvent.key, sample.answer);
}

assert.equal(errorSourceForRun(runWithWrongPick), "stage");
assert.equal(
  errorSourceForRun({ ...runWithWrongPick, entry: "map" } as Run),
  "map_practice",
);
assert.equal(
  errorSourceForRun({ ...runWithWrongPick, entry: "logbook" } as Run),
  "logbook_retry",
);
assert.equal(
  errorSourceForRun({ ...runWithWrongPick, mode: "drill", source: "generated" } as Run),
  "drill",
);

// Concept label map.
assert.equal(conceptLabel(null), "Unmapped");
assert.equal(conceptLabel("ID2"), "ID2 · Ratio");
assert.equal(conceptLabel("ZZZ"), "ZZZ");

// J7 vs C17 label clash: I1–I6 stay Indices wording on J7 and inequality
// wording on C17. C17 must never render any Indices phrase.
assert.equal(conceptLabel("I1", "J7"), "I1 · Letter base with a power");
assert.equal(conceptLabel("I3", "J7"), "I3 · Negative index");
assert.equal(conceptLabel("I6", "J7"), "I6 · Reciprocal of a power");
const INDICES_PHRASES = [
  "Letter base",
  "Negative index",
  "Reciprocal",
  "Integer bases",
  "Same-base",
  "Quotient with a letter",
];
for (const code of ["I1", "I2", "I3", "I4", "I5", "I6"]) {
  const label = conceptLabel(code, "C17");
  assert.ok(!INDICES_PHRASES.some((phrase) => label.includes(phrase)), `${code} ${label}`);
}
assert.equal(conceptLabel("I1", "C17"), "I1 · Compound AND");
assert.equal(conceptLabel("I2", "C17"), "I2 · Compound OR");
assert.equal(conceptLabel("I3", "C17"), "I3 · Chained inequality");
assert.equal(conceptLabel("I4", "C17"), "I4 · Least / greatest integer");
assert.equal(conceptLabel("I5", "C17"), "I5 · Double inequality");
assert.equal(conceptLabel("I6", "C17"), "I6 · Range of k");

// J16 Statistics labels are stage-aware, and the no-stage fallback still
// shows Statistics wording (there is no other ST collision today).
assert.equal(conceptLabel("ST1", "J16"), "ST1 · List median");
assert.equal(conceptLabel("ST2", "J16"), "ST2 · Combined / remaining mean");
assert.equal(conceptLabel("ST3", "J16"), "ST3 · Mean and mode to median");
assert.equal(conceptLabel("ST4", "J16"), "ST4 · Mean / median / mode statements");
assert.equal(conceptLabel("ST5", "J16"), "ST5 · Pie chart");
assert.equal(conceptLabel("ST6", "J16"), "ST6 · Small-list mean / mode / range");
assert.equal(conceptLabel("ST1"), "ST1 · List median");
assert.equal(conceptLabel("ST5"), "ST5 · Pie chart");

// C4 More about polynomials labels are stage-aware. F1–F4 must never show
// the J9 Factorization wording; H1–H4 stay stage-aware too.
assert.equal(conceptLabel("F1", "C4"), "F1 · Remainder when divided by (x - a)");
assert.equal(conceptLabel("F2", "C4"), "F2 · Find k so a linear factor divides f");
assert.equal(conceptLabel("F3", "C4"), "F3 · Divisible by one linear, remainder by another");
assert.equal(conceptLabel("F4", "C4"), "F4 · Given a factor, evaluate at a related point");
assert.equal(conceptLabel("H1", "C4"), "H1 · H.C.F. of monomials");
assert.equal(conceptLabel("H2", "C4"), "H2 · L.C.M.");
assert.equal(conceptLabel("H3", "C4"), "H3 · Third expression from HCF and LCM");
assert.equal(conceptLabel("H4", "C4"), "H4 · Simplify a rational");
const FACTORIZATION_PHRASES = [
  "Grouping",
  "Expand",
  "Difference of squares",
  "Quadratic",
  "Product then add",
];
for (const code of ["F1", "F2", "F3", "F4"]) {
  const label = conceptLabel(code, "C4");
  assert.ok(!FACTORIZATION_PHRASES.some((phrase) => label.includes(phrase)), `${code} ${label}`);
}
// J9 Factorization F1–F4 keep their own wording when the row is J9.
assert.equal(conceptLabel("F1", "J9"), "F1 · Grouping / difference of squares");
assert.equal(conceptLabel("F4", "J9"), "F4 · Quadratic with a cross term");

// conceptForQuestion is stage-aware for C17 bank stems.
const c17Sample9 = questionById("C17-sample-q9");
const c17Sample8 = questionById("C17-sample-q8");
const c17q2019 = questionById("C17-2019-q7");
const c17q2021 = questionById("C17-2021-q37");
assert.ok(c17Sample9 && c17Sample8 && c17q2019 && c17q2021);
assert.equal(conceptForQuestion(c17Sample9), "I1");
assert.equal(conceptForQuestion(c17q2019), "I4");
assert.equal(conceptForQuestion(c17Sample8), null);
assert.equal(conceptForQuestion(c17q2021), "I6");
// A C17 "and" stem is classified under C17, never passed through skillsJ7.
assert.deepEqual(skillsForStem("J7", c17Sample9.stem), []);
assert.deepEqual(skillsForStem("C17", c17Sample9.stem), ["I1"]);

// conceptForQuestion is stage-aware for J16 bank stems (ST tags).
const j16Sample28 = questionById("J16-sample-q28");
const j16q2013 = questionById("J16-2013-q27");
const j16q2012 = questionById("J16-2012-q30");
const j16q2014a = questionById("J16-2014-q28");
const j16q2014b = questionById("J16-2014-q29");
const j16q2016 = questionById("J16-2016-q30");
const j16q2023 = questionById("J16-2023-q30");
assert.ok(j16Sample28 && j16q2013 && j16q2012 && j16q2014a && j16q2014b && j16q2016 && j16q2023);
assert.equal(conceptForQuestion(j16Sample28), "ST1");
assert.equal(conceptForQuestion(j16q2013), "ST3");
assert.equal(conceptForQuestion(j16q2012), "ST4");
assert.equal(conceptForQuestion(j16q2014a), "ST2");
assert.equal(conceptForQuestion(j16q2014b), "ST5");
assert.equal(conceptForQuestion(j16q2016), "ST3");
assert.equal(conceptForQuestion(j16q2023), "ST2");

// conceptForQuestion is stage-aware for C4 bank stems (F / H tags). An
// unmatched C4 stem (combine-fraction or quadratic remainder) is null.
const c4Sample5 = questionById("C4-sample-q5");
const c4q2012 = questionById("C4-2012-q4");
const c4q2021 = questionById("C4-2021-q8");
const c4q2014 = questionById("C4-2014-q31");
const c4q2016 = questionById("C4-2016-q31");
const c4q2012q31 = questionById("C4-2012-q31");
assert.ok(c4Sample5 && c4q2012 && c4q2021 && c4q2014 && c4q2016 && c4q2012q31);
assert.equal(conceptForQuestion(c4Sample5), "F1");
assert.equal(conceptForQuestion(c4q2012), "F2");
assert.equal(conceptForQuestion(c4q2021), null);
assert.equal(conceptForQuestion(c4q2014), "H1");
assert.equal(conceptForQuestion(c4q2016), "H2");
assert.equal(conceptForQuestion(c4q2012q31), "H3");

// Generated items carry their archetype as the concept.
const generated = generatedQuestions("J8")[0];
assert.ok(generated);
assert.equal(conceptForQuestion(generated), generated.archetype);

/* --- backfill detail rebuild --------------------------------------- */

const detailRun = runFromDetail(
  {
    mode: "stage",
    ids: [sample.id],
    picks: { [sample.id]: "A" },
    option_orders: {},
  },
  "J1",
);
assert.ok(detailRun);
assert.equal(detailRun.ids.length, 1);
const detailEvents = eventsForRun(detailRun, "2026-11-01T00:00:00.000Z");
assert.equal(detailEvents[0].source, "stage");

/* --- reserved-key plumbing ----------------------------------------- */

const stamped = normalizeProgress({
  used: { J1: ["x"], $errorLogBackfill: ["1"] },
});
assert.deepEqual(stamped.used, { J1: ["x"] });
assert.equal(stamped.used.$errorLogBackfill, undefined);
assert.equal(stamped.errorLogBackfilled, true);

const snap = snapshotForRemote({ ...emptyProgress(), used: { J1: ["x"] }, errorLogBackfilled: true });
assert.deepEqual(snap.used.$errorLogBackfill, ["1"]);

const round = progressFromRemote(snap, [], []);
assert.equal(round.errorLogBackfilled, true);
assert.equal(round.used.$errorLogBackfill, undefined);
assert.equal(round.used.$clearRule, undefined);
assert.equal(round.used.$perfectRuns, undefined);

const unsnapped = snapshotForRemote(emptyProgress());
assert.deepEqual(unsnapped.used.$errorLogBackfill, []);
assert.equal(progressFromRemote(unsnapped, [], []).errorLogBackfilled, false);

/* --- logbook retry -------------------------------------------------- */

const retry = startLogbookRetry(emptyProgress(), sample.id, "J1");
assert.ok(retry);
assert.equal(retry.run?.ids.length, 1);
assert.equal(retry.run?.marked, false);
assert.equal(isMapPracticeRun(retry.run), false);
assert.equal(retry.run?.entry, "logbook");

// A perfect answer on a logbook retry never stars.
const retryRun = retry.run as Run;
const retryKey = paperAnswer(sample, choiceOrder(retryRun, sample.id));
const perfectRetry: Run = { ...retryRun, picks: { [sample.id]: retryKey } };
const result = scoreRun(perfectRetry);
assert.equal(result.correct, 1);
assert.equal(isPerfectStageRun(perfectRetry, result.correct, result.total), false);
assert.equal(stageClearedBy(perfectRetry, result.correct, result.total, 0), false);
const starred = grantPerfectRun(retry, { ...perfectRetry, clientId: "retry-id" }, result.correct, result.total);
assert.deepEqual(starred.perfectRuns, {});
assert.deepEqual(starred.cleared, []);

// Missing question -> no run, no crash.
assert.equal(startLogbookRetry(emptyProgress(), "does-not-exist", "J1"), null);

console.log("error log checks passed");
