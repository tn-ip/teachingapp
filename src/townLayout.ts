import type { Difficulty, StageCard } from "./bank";

/**
 * Pure layout for the 3D hex town: a flat-top hex spiral so the path winds
 * from the centre (Easy) outward through Medium to Hard at the rim, with water
 * around the whole island. Nothing here touches WebGL; it only computes
 * coordinates, terrain, and decoration so the Three.js layer stays thin.
 */

export type TerrainKind = "grass" | "wheat" | "crop" | "sand";

export type Landmark = "church" | "tower" | "statue";

export type TownProp =
  | { kind: "pine"; dx: number; dz: number; scale: number }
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
};

/** Hex circumradius in world units. The scene scales this to taste. */
export const HEX_SIZE = 1;

/** Flat-top axial → world XZ. Neighbours are exactly `2 * size` apart. */
export function axialToWorld(q: number, r: number, size = HEX_SIZE): { x: number; z: number } {
  return {
    x: size * 1.5 * q,
    z: size * (Math.sqrt(3) / 2) * q + size * Math.sqrt(3) * r,
  };
}

const CUBE_DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, -1],
  [0, 1, -1],
  [-1, 1, 0],
  [-1, 0, 1],
  [0, -1, 1],
  [1, -1, 0],
];

/**
 * A flat-top hex spiral from the origin outward. Cube coordinates become
 * flat-top axial via (q = x, r = z). Consecutive cells follow the winding path;
 * ring boundaries reconnect on the outward corner, so the town reads as one
 * island with Easy at its heart.
 */
export function hexSpiral(count: number): Array<{ q: number; r: number }> {
  const cells: Array<{ q: number; r: number }> = [{ q: 0, r: 0 }];
  let ring = 1;
  while (cells.length < count) {
    // Start this ring one step outward from where the previous ring ended.
    let x = CUBE_DIRS[4][0] * ring;
    let y = CUBE_DIRS[4][1] * ring;
    let z = CUBE_DIRS[4][2] * ring;
    for (let i = 0; i < 6 && cells.length < count; i += 1) {
      for (let j = 0; j < ring && cells.length < count; j += 1) {
        cells.push({ q: x, r: z });
        x += CUBE_DIRS[i][0];
        y += CUBE_DIRS[i][1];
        z += CUBE_DIRS[i][2];
      }
    }
    ring += 1;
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
  if (band === "easy") return rand() < 0.3 ? "wheat" : "grass";
  if (band === "medium") {
    const v = rand();
    if (v < 0.52) return "wheat";
    if (v < 0.74) return "grass";
    if (v < 0.92) return "crop";
    return "wheat";
  }
  if (band === "hard") return rand() < 0.35 ? "sand" : "crop";
  return "sand";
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
  } else if (terrain === "crop") {
    for (let i = 0; i < tufts + 1; i += 1) {
      props.push({
        kind: "crop",
        dx: spread(rand) * 0.72,
        dz: spread(rand) * 0.72,
        rot: (i * Math.PI) / 3,
      });
    }
  } else {
    if (rand() < 0.3) {
      props.push({
        kind: "fence",
        dx: spread(rand) * 0.5,
        dz: spread(rand) * 0.5,
        rot: rand() * Math.PI,
      });
    }
  }
  return props;
}

/** Landmarks live in the Medium band, one each, spread along the path. */
const LANDMARK_AT: ReadonlyArray<[Landmark, number]> = [
  ["church", 11],
  ["tower", 24],
  ["statue", 33],
];

export function buildTown(stages: StageCard[]): TownCell[] {
  const spiral = hexSpiral(stages.length);
  const landmarks = new Map<number, Landmark>();
  for (const [kind, index] of LANDMARK_AT) {
    if (index < stages.length) landmarks.set(index, kind);
  }
  return stages.map((stage, index) => {
    const coord = spiral[index] ?? { q: 0, r: 0 };
    const { x, z } = axialToWorld(coord.q, coord.r);
    const rand = mulberry32(Math.imul(index + 1, 0x9e3779b1));
    const terrain = terrainFor(rand, stage.band);
    return {
      stageId: stage.id,
      band: stage.band,
      q: coord.q,
      r: coord.r,
      x,
      z,
      terrain,
      landmark: landmarks.get(index) ?? null,
      props: propsFor(rand, terrain),
    };
  });
}
