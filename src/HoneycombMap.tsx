import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { formatFacility, type Difficulty, type StageCard } from "./bank";
import { hasGeneratedPool } from "./drillPools";
import { practiceDrillEnabled } from "./features";
import { perfectCount } from "./progress";
import { isMisted, nextStageId, stageLock, type StageLock } from "./stagePath";
import { loadKenneyNature, type NatureSet } from "./kenneyNature";
import {
  buildTown,
  HEX_SIZE,
  type Landmark,
  type TerrainKind,
  type TownCell,
  type TownProp,
} from "./townLayout";

const BANDS: { id: Difficulty; label: string }[] = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
  { id: "unknown", label: "Untagged" },
];

/** Hex tile circumradius. Equal to the layout spacing so packed hexes share
 * edges — no water shows in the gaps between land tiles. */
const TILE_RADIUS = HEX_SIZE;
const TILE_DEPTH = 0.2;
const VIEW_SIZE = 10;
const MIN_ZOOM = 0.35;
const MAX_ZOOM = 3.2;
const CAMERA_DISTANCE = 30;
/** World-space span the default view shows around the student frontier. */
const START_SPAN = 9;

/** Classic isometric look direction (≈ 35.26° elevation, 45° azimuth). */
const DIRECTION = new THREE.Vector3(1, 1, 1).normalize();

const TERRAIN_TOP: Record<TerrainKind, number> = {
  grass: 0x86cf4e,
  wheat: 0xe4c454,
  crop: 0xc6533f,
};

/**
 * Flat-top hex edges that face each axial neighbour direction. A missing
 * neighbour means that edge meets the sea, so a thin sand lip is added there.
 * Offsets are for a circumradius-1 flat-top hex; `angle` is the edge's long-axis
 * rotation around Y.
 */
const BEACH_EDGES: Record<string, { cx: number; cz: number; angle: number }> = {
  "1,-1": { cx: 0.75, cz: -0.433, angle: Math.PI / 3 },
  "0,-1": { cx: 0, cz: -0.866, angle: 0 },
  "-1,0": { cx: -0.75, cz: -0.433, angle: -Math.PI / 3 },
  "-1,1": { cx: -0.75, cz: 0.433, angle: Math.PI / 3 },
  "0,1": { cx: 0, cz: 0.866, angle: 0 },
  "1,0": { cx: 0.75, cz: 0.433, angle: -Math.PI / 3 },
};

type Props = {
  stages: StageCard[];
  perfectRuns: Record<string, string[]>;
  cleared: readonly string[];
  teacher: boolean;
  onOpen: (stageId: string) => void;
  onPractice: (stageId: string) => void;
};

type OverlayFrame = {
  /** Pixels per world unit at the current zoom. */
  ppwu: number;
  tiles: Record<string, { x: number; y: number }>;
};

type TownSceneBuilt = {
  group: THREE.Group;
  setMist: (cleared: readonly string[], teacher: boolean) => void;
  dispose: () => void;
};

function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

/** Build the low-poly town. Every procedural geometry/material is tracked for
 * disposal; Kenney resources are disposed by the nature set. */
async function createTownScene(town: TownCell[]): Promise<TownSceneBuilt> {
  const nature = await loadKenneyNature().catch(() => null);
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();

  const waterMat = track(new THREE.MeshLambertMaterial({ color: 0x35b2e8 }));
  const dirtMat = track(new THREE.MeshLambertMaterial({ color: 0x9c7a4e }));
  const sandMat = track(new THREE.MeshLambertMaterial({ color: 0xe9d8a4 }));
  const trunkMat = track(new THREE.MeshLambertMaterial({ color: 0x7a5230 }));
  const pineMat = track(new THREE.MeshLambertMaterial({ color: 0x2f7d4f }));
  const wheatMat = track(new THREE.MeshLambertMaterial({ color: 0xe7c14e }));
  const cropMat = track(new THREE.MeshLambertMaterial({ color: 0xc94f3d }));
  const wallMat = track(new THREE.MeshLambertMaterial({ color: 0xf4ecdb }));
  const roofMat = track(new THREE.MeshLambertMaterial({ color: 0xc8564a }));
  const roofBlueMat = track(new THREE.MeshLambertMaterial({ color: 0x5276b8 }));
  const fenceMat = track(new THREE.MeshLambertMaterial({ color: 0xb08a5a }));
  const stoneMat = track(new THREE.MeshLambertMaterial({ color: 0xc9c4b5 }));

  const pineTrunk = track(new THREE.CylinderGeometry(0.05, 0.07, 0.26, 5));
  const pineBottom = track(new THREE.ConeGeometry(0.3, 0.5, 6));
  const pineTop = track(new THREE.ConeGeometry(0.2, 0.42, 6));
  const houseBody = track(new THREE.BoxGeometry(0.5, 0.4, 0.5));
  const houseRoof = track(new THREE.ConeGeometry(0.42, 0.32, 4));
  const churchBody = track(new THREE.BoxGeometry(0.46, 0.6, 0.46));
  const churchRoof = track(new THREE.ConeGeometry(0.38, 0.5, 4));
  const spire = track(new THREE.ConeGeometry(0.09, 0.5, 6));
  const towerBody = track(new THREE.CylinderGeometry(0.18, 0.22, 0.7, 8));
  const towerRoof = track(new THREE.ConeGeometry(0.24, 0.22, 6));
  const statueBase = track(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 8));
  const statueHead = track(new THREE.SphereGeometry(0.1, 8, 6));
  const wheatGeo = track(new THREE.ConeGeometry(0.05, 0.26, 5));
  const cropGeo = track(new THREE.BoxGeometry(0.15, 0.24, 0.15));
  const fenceGeo = track(new THREE.BoxGeometry(0.42, 0.18, 0.05));
  const tileGeo = track(new THREE.CylinderGeometry(TILE_RADIUS, TILE_RADIUS, TILE_DEPTH, 6));
  const beachGeo = track(new THREE.BoxGeometry(1.06, 0.05, 0.2));
  const mistGeo = track(new THREE.CylinderGeometry(TILE_RADIUS * 1.04, TILE_RADIUS * 1.04, 0.12, 6));
  const mistMat = track(
    new THREE.MeshLambertMaterial({
      color: 0xdfe8f2,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );

  const water = new THREE.Mesh(track(new THREE.PlaneGeometry(200, 200)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.02;
  water.receiveShadow = true;
  group.add(water);

  const pineTemplates: NatureSet | null = nature;
  const PINE_TARGET = [1.25, 1.5, 1.0];
  const BUSH_TARGET = 0.45;

  function shadeTree(root: THREE.Object3D): void {
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }

  function addPine(x: number, z: number, y: number, scale: number, variant: number): void {
    if (pineTemplates) {
      const templates = [pineTemplates.treeCone, pineTemplates.treePineTallA, pineTemplates.treePineSmallA];
      const tpl = templates[variant % templates.length];
      const s = (PINE_TARGET[variant % PINE_TARGET.length] / tpl.height) * scale;
      const tree = tpl.object.clone();
      tree.position.set(x, y - tpl.minY * s, z);
      tree.scale.setScalar(s);
      shadeTree(tree);
      group.add(tree);
      return;
    }
    const trunk = new THREE.Mesh(pineTrunk, trunkMat);
    trunk.position.set(x, y + 0.13, z);
    trunk.castShadow = true;
    group.add(trunk);
    const bottom = new THREE.Mesh(pineBottom, pineMat);
    bottom.position.set(x, y + 0.42 * scale, z);
    bottom.scale.setScalar(scale);
    bottom.castShadow = true;
    group.add(bottom);
    const top = new THREE.Mesh(pineTop, pineMat);
    top.position.set(x, y + 0.86 * scale, z);
    top.scale.setScalar(scale);
    top.castShadow = true;
    group.add(top);
  }

  function addBush(x: number, z: number, y: number, scale: number): void {
    if (!pineTemplates) return;
    const tpl = pineTemplates.plantBush;
    const s = (BUSH_TARGET / tpl.height) * scale;
    const bush = tpl.object.clone();
    bush.position.set(x, y - tpl.minY * s, z);
    bush.scale.setScalar(s);
    shadeTree(bush);
    group.add(bush);
  }

  function addProp(cell: TownCell, prop: TownProp): void {
    const x = cell.x + prop.dx;
    const z = cell.z + prop.dz;
    const y = TILE_DEPTH;
    switch (prop.kind) {
      case "pine":
        addPine(x, z, y, prop.scale, prop.variant);
        break;
      case "bush":
        addBush(x, z, y, prop.scale);
        break;
      case "house": {
        const body = new THREE.Mesh(houseBody, wallMat);
        body.position.set(x, y + 0.2 * prop.scale, z);
        body.rotation.y = prop.rot;
        body.scale.setScalar(prop.scale);
        body.castShadow = true;
        group.add(body);
        const roof = new THREE.Mesh(houseRoof, roofMat);
        roof.position.set(x, y + (0.4 + 0.16) * prop.scale, z);
        roof.rotation.y = prop.rot + Math.PI / 4;
        roof.scale.setScalar(prop.scale);
        roof.castShadow = true;
        group.add(roof);
        break;
      }
      case "wheat": {
        const tuft = new THREE.Mesh(wheatGeo, wheatMat);
        tuft.position.set(x, y + 0.13, z);
        tuft.rotation.y = prop.rot;
        tuft.castShadow = true;
        group.add(tuft);
        break;
      }
      case "crop": {
        const tuft = new THREE.Mesh(cropGeo, cropMat);
        tuft.position.set(x, y + 0.12, z);
        tuft.rotation.y = prop.rot;
        tuft.castShadow = true;
        group.add(tuft);
        break;
      }
      case "fence": {
        const rail = new THREE.Mesh(fenceGeo, fenceMat);
        rail.position.set(x, y + 0.09, z);
        rail.rotation.y = prop.rot;
        rail.castShadow = true;
        group.add(rail);
        break;
      }
    }
  }

  function addLandmark(cell: TownCell, kind: Landmark): void {
    const x = cell.x;
    const z = cell.z;
    const y = TILE_DEPTH;
    if (kind === "church") {
      const body = new THREE.Mesh(churchBody, wallMat);
      body.position.set(x, y + 0.3, z);
      body.castShadow = true;
      group.add(body);
      const roof = new THREE.Mesh(churchRoof, roofBlueMat);
      roof.position.set(x, y + 0.85, z);
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      group.add(roof);
      const point = new THREE.Mesh(spire, stoneMat);
      point.position.set(x, y + 1.35, z);
      point.castShadow = true;
      group.add(point);
    } else if (kind === "tower") {
      const body = new THREE.Mesh(towerBody, stoneMat);
      body.position.set(x, y + 0.35, z);
      body.castShadow = true;
      group.add(body);
      const roof = new THREE.Mesh(towerRoof, roofMat);
      roof.position.set(x, y + 0.81, z);
      roof.castShadow = true;
      group.add(roof);
    } else {
      const base = new THREE.Mesh(statueBase, stoneMat);
      base.position.set(x, y + 0.08, z);
      base.castShadow = true;
      group.add(base);
      const head = new THREE.Mesh(statueHead, stoneMat);
      head.position.set(x, y + 0.26, z);
      head.castShadow = true;
      group.add(head);
    }
  }

  const mistMeshes = new Map<string, THREE.Mesh>();

  for (const cell of town) {
    const topMat = track(new THREE.MeshLambertMaterial({ color: TERRAIN_TOP[cell.terrain] }));
    const tile = new THREE.Mesh(tileGeo, [dirtMat, topMat, dirtMat]);
    tile.position.set(cell.x, TILE_DEPTH / 2, cell.z);
    tile.receiveShadow = true;
    group.add(tile);

    for (const dir of cell.beachDirs) {
      const edge = BEACH_EDGES[`${dir[0]},${dir[1]}`];
      if (!edge) continue;
      const lip = new THREE.Mesh(beachGeo, sandMat);
      lip.position.set(cell.x + edge.cx * TILE_RADIUS, TILE_DEPTH + 0.025, cell.z + edge.cz * TILE_RADIUS);
      lip.rotation.y = edge.angle;
      lip.receiveShadow = true;
      group.add(lip);
    }

    for (const prop of cell.props) addProp(cell, prop);
    if (cell.landmark) addLandmark(cell, cell.landmark);

    const mist = new THREE.Mesh(mistGeo, mistMat);
    mist.position.set(cell.x, TILE_DEPTH + 0.14, cell.z);
    mist.visible = false;
    mist.renderOrder = 2;
    group.add(mist);
    mistMeshes.set(cell.stageId, mist);
  }

  return {
    group,
    setMist: (cleared: readonly string[], teacher: boolean): void => {
      for (const cell of town) {
        const mesh = mistMeshes.get(cell.stageId);
        if (mesh) mesh.visible = isMisted(cell.stageId, cleared, teacher);
      }
    },
    dispose: () => {
      for (const item of disposables) item.dispose();
      nature?.dispose();
    },
  };
}

function tileLabel(
  stage: StageCard,
  bandLabel: string,
  lock: StageLock | undefined,
  perfects: number,
  practice: boolean,
): string {
  const facility =
    stage.averageFacility != null
      ? `Average facility ${formatFacility(stage.averageFacility)} percent.`
      : "No tagged facility.";
  const state = lock?.cleared
    ? "Starred."
    : perfects === 1
      ? "One of two perfect runs."
      : lock?.enterable
        ? "Available."
        : "Locked.";
  const practiceText = practice ? " Practice available." : "";
  return `${stage.id} ${stage.title}. ${bandLabel}. ${facility} ${state}${practiceText}`;
}

export function HoneycombMap({ stages, perfectRuns, cleared, teacher, onOpen, onPractice }: Props) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webgl, setWebgl] = useState<boolean>(() => webglAvailable());
  const [frame, setFrame] = useState<OverlayFrame>({ ppwu: 0, tiles: {} });

  const town = useMemo(() => buildTown(stages), [stages]);
  const stageById = useMemo(() => new Map(stages.map((stage) => [stage.id, stage])), [stages]);
  const access = useMemo(() => {
    const map = new Map<string, StageLock>();
    for (const stage of stages) map.set(stage.id, stageLock(stage.id, cleared, teacher));
    return map;
  }, [stages, cleared, teacher]);

  const mapApiRef = useRef<{ setMist: (cleared: readonly string[], teacher: boolean) => void } | null>(null);
  const mistStateRef = useRef({ cleared, teacher });
  mistStateRef.current = { cleared, teacher };

  useEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas || !webgl) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setWebgl(false);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    // Sky/ground hemisphere fill plus one warm sun with a single 1024 shadow map.
    // Low ambient fill keeps the sun's shadows crisp rather than flat.
    const hemi = new THREE.HemisphereLight(0xfff4e3, 0x9c8a6a, 0.55);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    scene.add(sun.target);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.up.set(0, 1, 0);

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const cell of town) {
      minX = Math.min(minX, cell.x - TILE_RADIUS);
      maxX = Math.max(maxX, cell.x + TILE_RADIUS);
      minZ = Math.min(minZ, cell.z - TILE_RADIUS);
      maxZ = Math.max(maxZ, cell.z + TILE_RADIUS);
    }
    const townCenter = new THREE.Vector3((minX + maxX) / 2, 0, (minZ + maxZ) / 2);
    // Default view starts at the path beginning / student frontier, not the
    // geographic centre. The student pans along the long axis from there.
    const focusId = nextStageId(mistStateRef.current.cleared) ?? town[0]?.stageId;
    const focus = town.find((cell) => cell.stageId === focusId) ?? town[0];
    const target = new THREE.Vector3(focus?.x ?? 0, 0, focus?.z ?? 0);

    // Point the sun at the whole town and size its shadow frustum to cover it.
    sun.position.set(townCenter.x + 14, townCenter.y + 18, townCenter.z + 9);
    sun.target.position.copy(townCenter);
    const shadowCam = sun.shadow.camera;
    shadowCam.left = -14;
    shadowCam.right = 14;
    shadowCam.top = 14;
    shadowCam.bottom = -14;
    shadowCam.near = 1;
    shadowCam.far = 80;
    shadowCam.updateProjectionMatrix();

    let zoom = 1;

    const projectV = new THREE.Vector3();
    const project = (x: number, y: number, z: number): { x: number; y: number } => {
      projectV.set(x, y, z).project(camera);
      const w = viewport.clientWidth;
      const h = viewport.clientHeight;
      return { x: (projectV.x * 0.5 + 0.5) * w, y: (-projectV.y * 0.5 + 0.5) * h };
    };

    const syncOverlay = (): void => {
      const tiles: Record<string, { x: number; y: number }> = {};
      for (const cell of town) tiles[cell.stageId] = project(cell.x, TILE_DEPTH, cell.z);
      const a = project(0, TILE_DEPTH, 0);
      const b = project(1, TILE_DEPTH, 0);
      setFrame({ ppwu: Math.hypot(b.x - a.x, b.y - a.y), tiles });
    };

    const apply = (): void => {
      camera.position.copy(target).addScaledVector(DIRECTION, CAMERA_DISTANCE);
      camera.lookAt(target);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
      syncOverlay();
    };

    const setZoom = (next: number): void => {
      zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
      apply();
    };

    const pan = (dx: number, dy: number): void => {
      const h = viewport.clientHeight;
      if (!h) return;
      const wpp = VIEW_SIZE / (zoom * h);
      camera.updateMatrixWorld();
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      target.addScaledVector(right, -dx * wpp).addScaledVector(up, dy * wpp);
      apply();
    };

    let fitted = false;
    const resize = (): void => {
      const w = viewport.clientWidth;
      const h = viewport.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.left = (-VIEW_SIZE / 2) * aspect;
      camera.right = (VIEW_SIZE / 2) * aspect;
      camera.top = VIEW_SIZE / 2;
      camera.bottom = -VIEW_SIZE / 2;
      // Fit once. Later resizes (iPad Safari toolbar show/hide) keep the
      // student's pan and zoom and only update the frustum.
      if (!fitted) {
        const fitW = (VIEW_SIZE * aspect) / START_SPAN;
        const fitH = VIEW_SIZE / START_SPAN;
        zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.min(fitW, fitH)));
        fitted = true;
      }
      apply();
    };

    const pointers = new Map<number, { x: number; y: number }>();
    let firstPoint: { x: number; y: number } | null = null;
    let lastPoint: { x: number; y: number } | null = null;
    let pinchDist = 0;
    let pinchZoom = 1;
    let pinchMid: { x: number; y: number } | null = null;
    let dragging = false;

    function onPointerDown(event: PointerEvent): void {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        firstPoint = { x: event.clientX, y: event.clientY };
        lastPoint = { x: event.clientX, y: event.clientY };
        dragging = false;
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchZoom = zoom;
        pinchMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      }
    }

    function onPointerMove(event: PointerEvent): void {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1 && firstPoint && lastPoint) {
        const dx = event.clientX - lastPoint.x;
        const dy = event.clientY - lastPoint.y;
        lastPoint = { x: event.clientX, y: event.clientY };
        if (!dragging && Math.hypot(event.clientX - firstPoint.x, event.clientY - firstPoint.y) > 6) {
          dragging = true;
        }
        if (dragging) pan(dx, dy);
      } else if (pointers.size >= 2) {
        const pts = [...pointers.values()];
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchDist > 0) setZoom(pinchZoom * (dist / pinchDist));
        const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        if (pinchMid) pan(mid.x - pinchMid.x, mid.y - pinchMid.y);
        pinchMid = mid;
        pinchDist = dist;
        pinchZoom = zoom;
      }
    }

    function onPointerUp(event: PointerEvent): void {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) {
        pinchDist = 0;
        pinchMid = null;
      }
      if (pointers.size === 0) {
        firstPoint = null;
        lastPoint = null;
        dragging = false;
      }
    }

    function onWheel(event: WheelEvent): void {
      event.preventDefault();
      setZoom(zoom * (event.deltaY > 0 ? 0.9 : 1.1));
    }

    viewport.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    viewport.addEventListener("wheel", onWheel, { passive: false });

    const observer = new ResizeObserver(() => resize());
    observer.observe(viewport);

    let built: TownSceneBuilt | null = null;
    let cancelled = false;

    mapApiRef.current = {
      setMist: (cleared: readonly string[], teacher: boolean): void => {
        if (built) {
          built.setMist(cleared, teacher);
          apply();
        }
      },
    };

    createTownScene(town).then((result) => {
      if (cancelled) {
        result.dispose();
        return;
      }
      built = result;
      scene.add(result.group);
      result.setMist(mistStateRef.current.cleared, mistStateRef.current.teacher);
      // Render once with the town, then freeze the static scene's shadow map so
      // pan/zoom never forces a shadow re-render.
      apply();
      sun.shadow.autoUpdate = false;
      renderer.shadowMap.autoUpdate = false;
    });

    resize();

    return () => {
      cancelled = true;
      observer.disconnect();
      viewport.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      viewport.removeEventListener("wheel", onWheel);
      if (built) built.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
      mapApiRef.current = null;
    };
  }, [town, webgl]);

  useEffect(() => {
    mapApiRef.current?.setMist(cleared, teacher);
  }, [cleared, teacher]);

  return (
    <div className="hex-town">
      <div className="town-legend" aria-label="District star counts">
        {BANDS.map((band) => {
          const group = stages.filter((stage) => stage.band === band.id);
          if (group.length === 0) return null;
          const starred = group.filter((stage) => perfectCount(perfectRuns, stage.id) >= 2).length;
          return (
            <span key={band.id} className={`town-legend-chip town-legend-${band.id}`}>
              <span className="town-legend-dot" aria-hidden="true" />
              {band.label}
              <span className="town-legend-count">★ {starred}/{group.length}</span>
            </span>
          );
        })}
      </div>

      {webgl ? (
        <div className="town-viewport" ref={viewportRef}>
          <canvas ref={canvasRef} className="town-canvas" />
          <div className="town-overlay">
            {town.map((cell) => {
              const pos = frame.tiles[cell.stageId];
              if (!pos) return null;
              return (
                <TownCard
                  key={cell.stageId}
                  cell={cell}
                  stage={stageById.get(cell.stageId)}
                  lock={access.get(cell.stageId)}
                  perfects={perfectCount(perfectRuns, cell.stageId)}
                  misted={isMisted(cell.stageId, cleared, teacher)}
                  pos={pos}
                  ppwu={frame.ppwu}
                  onOpen={onOpen}
                  onPractice={onPractice}
                />
              );
            })}
          </div>
          <p className="town-hint">Pinch to zoom · drag to pan</p>
        </div>
      ) : (
        <FallbackTownMap
          stages={stages}
          perfectRuns={perfectRuns}
          cleared={cleared}
          teacher={teacher}
          onOpen={onOpen}
          onPractice={onPractice}
        />
      )}
    </div>
  );
}

function TownCard({
  cell,
  stage,
  lock,
  perfects,
  misted,
  pos,
  ppwu,
  onOpen,
  onPractice,
}: {
  cell: TownCell;
  stage: StageCard | undefined;
  lock: StageLock | undefined;
  perfects: number;
  misted: boolean;
  pos: { x: number; y: number };
  ppwu: number;
  onOpen: (stageId: string) => void;
  onPractice: (stageId: string) => void;
}) {
  if (!stage) return null;
  const band = BANDS.find((item) => item.id === cell.band);
  const starred = perfects >= 2;
  const halfway = perfects === 1;
  const practice = practiceDrillEnabled(stage.id) && hasGeneratedPool(stage.id);
  const enterable = lock?.enterable ?? false;
  const practiceShown = practice && enterable && !misted;
  const label = tileLabel(stage, band?.label ?? "", lock, perfects, practice);
  const width = Math.max(44, ppwu * 1.5);
  const fontSize = Math.max(10, Math.min(15, ppwu * 0.3));
  return (
    <div
      className={[
        "town-tile",
        starred ? "town-tile-starred" : "",
        halfway ? "town-tile-half" : "",
        enterable ? "" : "town-tile-locked",
        lock?.next ? "town-tile-next" : "",
        misted ? "town-tile-misted" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ left: pos.x, top: pos.y, width, fontSize }}
    >
      <button
        type="button"
        className="town-open"
        disabled={!enterable}
        onClick={() => onOpen(stage.id)}
        aria-label={label}
        tabIndex={misted ? -1 : 0}
      >
        <span className="town-code">{stage.id}</span>
        <span className="town-title">{stage.title}</span>
        {starred ? (
          <span className="town-star" aria-hidden="true">
            ★
          </span>
        ) : halfway ? (
          <span className="town-half" aria-hidden="true">
            1/2
          </span>
        ) : !enterable ? (
          <span className="town-lock" aria-hidden="true">
            🔒
          </span>
        ) : null}
      </button>
      {practiceShown ? (
        <button
          type="button"
          className="town-practice"
          aria-label={`Practice ${stage.id}`}
          onClick={(event) => {
            event.stopPropagation();
            onPractice(stage.id);
          }}
        >
          Practice
        </button>
      ) : null}
      {lock?.next ? <span className="town-next-tag">Next</span> : null}
    </div>
  );
}

function FallbackTownMap({
  stages,
  perfectRuns,
  cleared,
  teacher,
  onOpen,
  onPractice,
}: {
  stages: StageCard[];
  perfectRuns: Record<string, string[]>;
  cleared: readonly string[];
  teacher: boolean;
  onOpen: (stageId: string) => void;
  onPractice: (stageId: string) => void;
}) {
  return (
    <div className="town-fallback">
      {BANDS.map((band) => {
        const group = stages.filter((stage) => stage.band === band.id);
        if (group.length === 0) return null;
        const starred = group.filter((stage) => perfectCount(perfectRuns, stage.id) >= 2).length;
        return (
          <section key={band.id} className={`hex-band hex-band-${band.id}`} aria-label={`${band.label} district`}>
            <div className="hex-band-head">
              <h2>
                <span className="hex-band-mark" aria-hidden="true" />
                {band.label}
              </h2>
              <p className="hex-band-count">
                ★ {starred} / {group.length}
              </p>
            </div>
            <ol className="town-fallback-list">
              {group.map((stage) => {
                const lock = stageLock(stage.id, cleared, teacher);
                const perfects = perfectCount(perfectRuns, stage.id);
                const practice = practiceDrillEnabled(stage.id) && hasGeneratedPool(stage.id);
                return (
                  <li key={stage.id} className="town-fallback-item">
                    <button
                      type="button"
                      className="town-fallback-open"
                      disabled={!lock.enterable}
                      onClick={() => onOpen(stage.id)}
                      aria-label={tileLabel(stage, band.label, lock, perfects, practice)}
                    >
                      <span className="town-fallback-code">{stage.id}</span>
                      <span className="town-fallback-title">{stage.title}</span>
                      {perfects >= 2 ? (
                        <span className="town-star" aria-hidden="true">★</span>
                      ) : perfects === 1 ? (
                        <span className="town-half" aria-hidden="true">1/2</span>
                      ) : !lock.enterable ? (
                        <span className="town-lock" aria-hidden="true">🔒</span>
                      ) : null}
                    </button>
                    {practice && lock.enterable ? (
                      <button
                        type="button"
                        className="hex-practice town-fallback-practice"
                        aria-label={`Practice ${stage.id}`}
                        onClick={() => onPractice(stage.id)}
                      >
                        Practice
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
