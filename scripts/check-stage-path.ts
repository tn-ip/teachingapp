import assert from "node:assert/strict";
import { isStudentStage, mapStages } from "../src/bank.ts";
import {
  canOpenStage,
  canStudentEnter,
  isMisted,
  nextStageId,
  stageLock,
} from "../src/stagePath.ts";
import {
  AXIAL_DIRS,
  axialToWorld,
  beachEdge,
  buildTown,
  flatEdgeMidpoint,
  HEX_YAW,
  STRIP_WIDTH,
  threeWideStrip,
} from "../src/townLayout.ts";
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

// --- Linear 3-wide strip layout ---
const strip = threeWideStrip(ids.length);
assert.equal(strip.length, ids.length, "one tile per map stage");
assert.deepEqual(strip[0], { q: 0, r: 0 }, "the path starts at the origin (J11)");

function cubeDistance(a: { q: number; r: number }, b: { q: number; r: number }): number {
  const dq = b.q - a.q;
  const dr = b.r - a.r;
  const ds = -b.q - b.r - (-a.q - a.r);
  return (Math.abs(dq) + Math.abs(dr) + Math.abs(ds)) / 2;
}

// Consecutive path stages are hex neighbours.
for (let i = 1; i < strip.length; i += 1) {
  assert.equal(cubeDistance(strip[i - 1], strip[i]), 1, `path step ${i} is a hex neighbour`);
}

// No two stages share a tile.
const seenCoords = new Set<string>();
for (const coord of strip) {
  const key = `${coord.q},${coord.r}`;
  assert.equal(seenCoords.has(key), false, `duplicate tile ${key}`);
  seenCoords.add(key);
}

// Not radial: the town is a long thin strip, not a spiral blob.
let diameter = 0;
for (let i = 0; i < strip.length; i += 1) {
  for (let j = i + 1; j < strip.length; j += 1) {
    diameter = Math.max(diameter, cubeDistance(strip[i], strip[j]));
  }
}
assert.ok(diameter >= 12, `linear strip is long (diameter ${diameter}), not radial`);

// The strip is 3 wide: the shortest straight-line run through the layout is the
// short axis, and it holds exactly STRIP_WIDTH cells.
function longestLine(dir: readonly [number, number]): number {
  const index = new Map<string, number>();
  for (let i = 0; i < strip.length; i += 1) index.set(`${strip[i].q},${strip[i].r}`, i);
  let best = 0;
  for (const p of strip) {
    let n = 1;
    let q = p.q + dir[0];
    let r = p.r + dir[1];
    while (index.has(`${q},${r}`)) {
      n += 1;
      q += dir[0];
      r += dir[1];
    }
    q = p.q - dir[0];
    r = p.r - dir[1];
    while (index.has(`${q},${r}`)) {
      n += 1;
      q -= dir[0];
      r -= dir[1];
    }
    best = Math.max(best, n);
  }
  return best;
}
const widths = AXIAL_DIRS.map((dir) => longestLine(dir));
assert.equal(Math.min(...widths), STRIP_WIDTH, `strip short axis is exactly ${STRIP_WIDTH} wide`);

// buildTown follows the same coordinates and puts J11 first.
const town = buildTown(mapStages);
assert.equal(town.length, ids.length);
assert.equal(town[0].stageId, "J11");
assert.deepEqual({ q: town[0].q, r: town[0].r }, { q: 0, r: 0 });
for (let i = 0; i < town.length; i += 1) {
  assert.equal(town[i].q, strip[i].q, `town[${i}] q matches the strip`);
  assert.equal(town[i].r, strip[i].r, `town[${i}] r matches the strip`);
}

// --- Hex tile / mist-cap orientation: flat edge against flat edge ---
// The Three.js cylinder is built pointy-top (a vertex on +Z). The shared tile
// and mist-cap geometries are yawed by HEX_YAW so a flat edge — not a vertex —
// faces each axial neighbour direction, matching the flat-top layout.
assert.equal(HEX_YAW, Math.PI / 6, "tile/cap yaw is exactly 30°");

for (const dir of AXIAL_DIRS) {
  const mid = flatEdgeMidpoint(dir);
  const world = axialToWorld(dir[0], dir[1]);

  // A flat-top hex of circumradius 1 meets its neighbour at distance sqrt(3)/2
  // along the neighbour direction; a vertex would sit at distance 1 instead.
  assert.ok(
    Math.abs(Math.hypot(mid.x, mid.z) - Math.sqrt(3) / 2) < 1e-9,
    `${dir} flat edge midpoint is sqrt(3)/2 from the centre`,
  );

  // The midpoint is parallel to and points the same way as the axial neighbour
  // direction, so each tile's flat edge lines up with its neighbour's flat edge.
  assert.ok(
    Math.abs(mid.x * world.z - mid.z * world.x) < 1e-9,
    `${dir} flat edge is parallel to the neighbour direction`,
  );
  assert.ok(mid.x * world.x + mid.z * world.z > 0, `${dir} flat edge faces the neighbour`);

  // The beach lip sits at that same midpoint, and its long axis (local X, yawed
  // by `angle`) runs along the edge, i.e. perpendicular to the outward normal.
  const edge = beachEdge(dir);
  assert.equal(edge.cx, mid.x, `${dir} beach midpoint x`);
  assert.equal(edge.cz, mid.z, `${dir} beach midpoint z`);
  const len = Math.hypot(mid.x, mid.z);
  const dot = (mid.x / len) * Math.cos(edge.angle) + (mid.z / len) * -Math.sin(edge.angle);
  assert.ok(Math.abs(dot) < 1e-9, `${dir} beach lip runs parallel to the edge`);
}

// --- Student mist (2+ ahead of the frontier) ---
// Frontier J11 (0): J11 and the next locked J1 (1) stay visible; J9 (2)+ misted.
assert.equal(isMisted("J11", [], false), false);
assert.equal(isMisted("J1", [], false), false);
assert.equal(isMisted("J9", [], false), true);
assert.equal(isMisted("J7", [], false), true);
assert.equal(isMisted("C10", [], false), true);

// Teachers never see mist.
for (const id of ids) {
  assert.equal(isMisted(id, [], true), false, `teacher sees ${id} without mist`);
}

// Clear J11 → frontier J1: J1 and J9 visible, J7 (3) and beyond misted.
const mistAfterJ11 = clearedStageIds(perfect("J11"));
assert.equal(isMisted("J11", mistAfterJ11, false), false, "cleared stage stays clear of mist");
assert.equal(isMisted("J1", mistAfterJ11, false), false);
assert.equal(isMisted("J9", mistAfterJ11, false), false);
assert.equal(isMisted("J7", mistAfterJ11, false), true);

// Mid-path stars from the free-pick era stay clear of mist even far ahead.
const mistMid = clearedStageIds({ J11: ["a", "b"], J9: ["a", "b"] });
assert.equal(isMisted("J9", mistMid, false), false, "mid-path star stays clear of mist");
assert.equal(isMisted("J7", mistMid, false), true, "uncleared J7 ahead is misted");

// C23 stays off the map, never misted.
assert.equal(isMisted("C23", [], false), false);
assert.equal(isMisted("C23", [], true), false);

// Everything cleared → no mist, no next.
assert.equal(nextStageId([...ids]), null);
for (const id of ids) {
  assert.equal(isMisted(id, [...ids], false), false, `${id} clear of mist once all cleared`);
}

console.log("stage path checks passed");
