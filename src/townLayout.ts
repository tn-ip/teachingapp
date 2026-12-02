import type { Difficulty, StageCard } from "./bank";

/**
 * Pure layout for the 3D hex town: a linear 3-wide flat-top hex strip that
 * snakes from the start (Easy) to the far end (Hard), turns once by 60° so it
 * reads like a winding road instead of a ruler, and sits in a surrounding sea.
 * Nothing here touches WebGL; it only computes coordinates, terrain, decoration,
 * and which edges face the water so the Three.js layer stays thin.
 */

export type TerrainKind = "grass" | "wheat" | "crop";

export type Landmark = "church" | "tower" | "statue";

export type TownProp =
  | { kind: "pine"; dx: number; dz: number; scale: number; variant: number }
  | { kind: "bush"; dx: number; dz: number; scale: number }
  | { kind: "house"; dx: number; dz: number; rot: number; scale: number }
  | { kind: "wheat"; dx: number; dz: number; rot: number }
  | { kind: "crop"; dx: number; dz: number; rot: number }
  | { kind: "fence"; dx: number; dz: number; rot: number };

export type TownCell = {
  stageId: string;
  band: Difficulty;
  /** Flat-top axial coordinates. */
  q: number;
  r: number;
  /** World X/Z centre (Y is up; the tile sits on the water at y=0). */
  x: number;
  z: number;
  terrain: TerrainKind;
  landmark: Landmark | null;
  props: TownProp[];
  /** Axial directions whose neighbour is missing — these edges face the sea. */
  beachDirs: ReadonlyArray<readonly [number, number]>;
};

/** Hex circumradius in world units. The scene scales this to taste. */
export const HEX_SIZE = 1;

/** Flat-top axial → world XZ. Adjacent centres are exactly `sqrt(3) * size` apart. */
export function axialToWorld(q: number, r: number, size = HEX_SIZE): { x: number; z: number } {
  return {
    x: size * 1.5 * q,
    z: size * (Math.sqrt(3) / 2) * q + size * Math.sqrt(3) * r,
  };
}

/** Flat-top axial neighbour deltas, in cyclic order (60° apart). */
export const AXIAL_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
  [1, 0],
];

/**
 * Yaw applied around Y to the shared hex tile and mist-cap geometries so a flat
 * edge (not a vertex) faces each neighbour. Three.js builds a 6-gon cylinder
 * pointy-top (a vertex sits on +Z); this turns it flat-top to match the flat-top
 * axial layout above, so packed tiles share whole edges instead of meeting
 * vertex-to-vertex with star-shaped gaps.
 */
export const HEX_YAW = Math.PI / 6;

/**
 * Flat-edge midpoint (circumradius-1, flat-top) for an axial neighbour
 * direction. The shared edge sits halfway to the neighbour's centre, i.e. at
 * distance `sqrt(3)/2` along {@link axialToWorld}(dir).
 */
export function flatEdgeMidpoint(dir: readonly [number, number]): { x: number; z: number } {
  const { x, z } = axialToWorld(dir[0], dir[1], 1);
  return { x: x / 2, z: z / 2 };
}

/**
 * Beach-lip placement for a flat-top hex edge: the midpoint offset plus the
 * Y-rotation that turns the lip's long axis parallel to the edge (perpendicular
 * to the outward normal `dir`). Offsets are for a circumradius-1 flat-top hex.
 */
export function beachEdge(dir: readonly [number, number]): {
  cx: number;
  cz: number;
  angle: number;
} {
  const { x, z } = flatEdgeMidpoint(dir);
  return { cx: x, cz: z, angle: Math.atan2(x, z) };
}

type Cube = readonly [number, number, number];

function cubeAdd(a: Cube, b: Cube): Cube {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function cubeScale(a: Cube, k: number): Cube {
  return [a[0] * k, a[1] * k, a[2] * k];
}

/** The short axis of the strip is exactly this many hexes. */
export const STRIP_WIDTH = 3;

// Segment 1 travels along L1 with cross direction C1 (60° away); segment 2 is
// the same pair rotated +60° around the hex grid, so the strip turns on the
// lattice without breaking edge sharing.
const L1: Cube = [0, -1, 1]; // axial (0, 1)
const C1: Cube = [1, -1, 0]; // axial (1, 0)
const L2: Cube = [1, -1, 0]; // axial (1, 0)
const C2: Cube = [1, 0, -1]; // axial (1, -1)

/**
 * A linear 3-wide flat-top hex strip, snaked (even rows left-to-right, odd rows
 * right-to-left) so the last cell of a row is a neighbour of the first cell of
 * the next. It turns once, by 60°, at the halfway row. Consecutive cells are
 * always hex neighbours; the short axis is exactly {@link STRIP_WIDTH} wide.
 */
export function threeWideStrip(count: number): Array<{ q: number; r: number }> {
  const cells: Array<{ q: number; r: number }> = [];
  if (count <= 0) return cells;
  const rows = Math.ceil(count / STRIP_WIDTH);
  const bend = rows > 2 ? Math.floor(rows / 2) : rows;

  // The second segment starts one step (in the new heading) past the first
  // segment's last cell, so the path stays connected across the turn.
  const lastRow = bend - 1;
  const lastLane = lastRow % 2 === 0 ? STRIP_WIDTH - 1 : 0;
  const lastCell1 = cubeAdd(cubeScale(L1, lastRow), cubeScale(C1, lastLane));
  const firstLane2 = bend % 2 === 0 ? 0 : STRIP_WIDTH - 1;
  const base2 = cubeAdd(cubeAdd(lastCell1, L2), cubeScale(C2, -firstLane2));

  const laneOrder = (row: number, lane: number): number =>
    row % 2 === 0 ? lane : STRIP_WIDTH - 1 - lane;

  for (let row = 0; row < rows && cells.length < count; row += 1) {
    const second = row >= bend;
    const L = second ? L2 : L1;
    const C = second ? C2 : C1;
    const rowOffset = second ? row - bend : row;
    const base = second ? base2 : ([0, 0, 0] as Cube);
    for (let lane = 0; lane < STRIP_WIDTH && cells.length < count; lane += 1) {
      const w = laneOrder(row, lane);
      const cube = cubeAdd(cubeAdd(base, cubeScale(L, rowOffset)), cubeScale(C, w));
      cells.push({ q: cube[0], r: cube[2] });
    }
  }
  return cells;
}

/** Deterministic PRNG so the town looks the same on every load. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function spread(rand: () => number, amount = 0.55): number {
  return (rand() - 0.5) * amount;
}

function terrainFor(rand: () => number, band: Difficulty): TerrainKind {
  if (band === "easy") return rand() < 0.32 ? "wheat" : "grass";
  if (band === "medium") {
    const v = rand();
    if (v < 0.5) return "wheat";
    if (v < 0.72) return "grass";
    return "crop";
  }
  // Hard reads as the working plots: red vegetable rows with some grass.
  return rand() < 0.7 ? "crop" : "grass";
}

function propsFor(rand: () => number, terrain: TerrainKind): TownProp[] {
  const props: TownProp[] = [];
  const tufts = 2 + Math.floor(rand() * 3);
  if (terrain === "grass") {
    const trees = rand() < 0.5 ? 1 : 2;
    for (let i = 0; i < trees; i += 1) {
      props.push({
        kind: "pine",
        dx: spread(rand),
        dz: spread(rand),
        scale: 0.7 + rand() * 0.5,
        variant: Math.floor(rand() * 3),
      });
    }
    const bushes = rand() < 0.55 ? 1 : 0;
    for (let i = 0; i < bushes; i += 1) {
      props.push({
        kind: "bush",
        dx: spread(rand),
        dz: spread(rand),
        scale: 0.7 + rand() * 0.6,
      });
    }
    if (rand() < 0.28) {
      props.push({
        kind: "house",
        dx: spread(rand),
        dz: spread(rand),
        rot: rand() * Math.PI,
        scale: 0.8 + rand() * 0.3,
      });
    }
    if (rand() < 0.2) {
      props.push({
        kind: "fence",
        dx: spread(rand) * 0.6,
        dz: spread(rand) * 0.6,
        rot: rand() * Math.PI,
      });
    }
  } else if (terrain === "wheat") {
    for (let i = 0; i < tufts + 2; i += 1) {
      props.push({
        kind: "wheat",
        dx: spread(rand),
        dz: spread(rand),
        rot: rand() * Math.PI,
      });
    }
    if (rand() < 0.22) {
      props.push({
        kind: "house",
        dx: spread(rand),
        dz: spread(rand),
        rot: rand() * Math.PI,
        scale: 0.8 + rand() * 0.35,
      });
    }
  } else {
    for (let i = 0; i < tufts + 1; i += 1) {
      props.push({
        kind: "crop",
        dx: spread(rand) * 0.72,
        dz: spread(rand) * 0.72,
        rot: (i * Math.PI) / 3,
      });
    }
  }
  return props;
}

/** Landmarks live along the path, one each, spread across the town. */
const LANDMARK_AT: ReadonlyArray<[Landmark, number]> = [
  ["church", 11],
  ["tower", 24],
  ["statue", 33],
];

export function buildTown(stages: StageCard[]): TownCell[] {
  const strip = threeWideStrip(stages.length);
  const occupied = new Set(strip.map((coord) => `${coord.q},${coord.r}`));
  const landmarks = new Map<number, Landmark>();
  for (const [kind, index] of LANDMARK_AT) {
    if (index < stages.length) landmarks.set(index, kind);
  }
  return stages.map((stage, index) => {
    const coord = strip[index] ?? { q: 0, r: 0 };
    const { x, z } = axialToWorld(coord.q, coord.r);
    const rand = mulberry32(Math.imul(index + 1, 0x9e3779b1));
    const landmark = landmarks.get(index) ?? null;
    // Landmarks sit on grass so a church or tower never rises out of crops.
    const terrain = landmark ? "grass" : terrainFor(rand, stage.band);
    const beachDirs = AXIAL_DIRS.filter(
      (dir) => !occupied.has(`${coord.q + dir[0]},${coord.r + dir[1]}`),
    );
    return {
      stageId: stage.id,
      band: stage.band,
      q: coord.q,
      r: coord.r,
      x,
      z,
      terrain,
      landmark,
      props: propsFor(rand, terrain),
      beachDirs,
    };
  });
}
