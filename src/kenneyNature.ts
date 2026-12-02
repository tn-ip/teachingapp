import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/**
 * Kenney's CC0 Nature Kit, used sparingly for trees and plants only.
 *
 * The packed hex tiles, houses, church, tower, statue, fences, wheat and crop
 * rows stay our own procedural geometry; these five self-contained GLBs (no
 * external textures, colour via `baseColorFactor`, ~38 KB total) replace only
 * the cone pines and add a few round bushes so the farm keeps the reference's
 * look. Credit: Kenney — https://kenney.nl/assets/nature-kit (CC0).
 *
 * Materials are converted to MeshLambertMaterial so the trees receive the new
 * sun and cast/receive the frozen 1024 shadow instead of staying unlit.
 */

const ASSET_BASE = `${import.meta.env.BASE_URL}assets/kenney-nature/`;

export type NatureModel = {
  /** The loaded scene, base near its own origin (min Y kept, not baked). */
  object: THREE.Object3D;
  /** Natural bounding-box height, used to scale to a target height. */
  height: number;
  /** Natural bounding-box minimum Y, so a placed copy can sit on the ground. */
  minY: number;
};

export type NatureSet = {
  treeCone: NatureModel;
  treePineTallA: NatureModel;
  treePineSmallA: NatureModel;
  plantBush: NatureModel;
  plantBushSmall: NatureModel;
  dispose: () => void;
};

const NAMES = [
  "tree_cone",
  "tree_pineTallA",
  "tree_pineSmallA",
  "plant_bush",
  "plant_bushSmall",
] as const;

function isMesh(object: THREE.Object3D): object is THREE.Mesh {
  return (object as THREE.Mesh).isMesh === true;
}

async function loadModel(loader: GLTFLoader, name: string, disposables: Array<{ dispose(): void }>): Promise<NatureModel> {
  const gltf = await loader.loadAsync(`${ASSET_BASE}${name}.glb`);
  const scene = gltf.scene;

  scene.traverse((object) => {
    if (!isMesh(object)) return;
    const source = object.material;
    const materials = Array.isArray(source) ? source : [source];
    const converted = materials.map((material) => {
      const standard = material as THREE.MeshStandardMaterial;
      const color = standard.color ? standard.color.clone() : new THREE.Color(0xffffff);
      const lambert = new THREE.MeshLambertMaterial({ color });
      disposables.push(lambert);
      // Drop the original PBR material (it has no texture to release).
      material.dispose();
      return lambert;
    });
    object.material = Array.isArray(source) ? converted : converted[0];
    if (object.geometry) disposables.push(object.geometry);
  });

  const box = new THREE.Box3().setFromObject(scene);
  const height = Math.max(0.001, box.max.y - box.min.y);
  return { object: scene, height, minY: box.min.y };
}

/**
 * Load the five Kenney Nature Kit GLBs once. The returned templates are cloned
 * per tree/bush (geometries and materials are shared), so the bundle stays tiny.
 * Call `dispose()` when the town unmounts.
 */
export async function loadKenneyNature(): Promise<NatureSet> {
  const disposables: Array<{ dispose(): void }> = [];
  const loader = new GLTFLoader();
  const [treeCone, treePineTallA, treePineSmallA, plantBush, plantBushSmall] = await Promise.all(
    NAMES.map((name) => loadModel(loader, name, disposables)),
  );
  return {
    treeCone,
    treePineTallA,
    treePineSmallA,
    plantBush,
    plantBushSmall,
    dispose: () => {
      for (const item of disposables) item.dispose();
    },
  };
}
