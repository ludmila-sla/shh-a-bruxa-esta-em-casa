import type { Scene } from "@babylonjs/core/scene";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";

export interface LanternModel {
  readonly node: TransformNode;
  /** `code` segue o estado do lampião: 0 some, 1 apagado, 2 aceso. */
  show(code: number): void;
  dispose(): void;
}

export function createLanternModel(scene: Scene, name: string): LanternModel {
  const node = new TransformNode(name, scene);
  const metal = new StandardMaterial(`${name}-metal`, scene);
  metal.diffuseColor = new Color3(0.3, 0.22, 0.1);
  metal.emissiveColor = new Color3(0.06, 0.045, 0.02);
  const glass = new StandardMaterial(`${name}-glass`, scene);
  glass.diffuseColor = new Color3(0.2, 0.18, 0.15);

  const part = (mesh: Mesh, y: number, material: StandardMaterial): Mesh => {
    mesh.parent = node;
    mesh.position.y = y;
    mesh.material = material;
    mesh.isPickable = false;
    return mesh;
  };
  part(MeshBuilder.CreateCylinder(`${name}-base`, { diameter: 0.2, height: 0.05, tessellation: 8 }, scene), 0.025, metal);
  part(MeshBuilder.CreateCylinder(`${name}-vidro`, { diameter: 0.15, height: 0.2, tessellation: 8 }, scene), 0.15, glass);
  part(MeshBuilder.CreateCylinder(`${name}-tampa`, { diameterTop: 0.04, diameterBottom: 0.2, height: 0.09, tessellation: 8 }, scene), 0.295, metal);
  part(MeshBuilder.CreateTorus(`${name}-alca`, { diameter: 0.13, thickness: 0.015, tessellation: 12 }, scene), 0.39, metal).rotation.x = Math.PI / 2;

  let current = -1;
  return {
    node,
    show(code) {
      if (code === current) return;
      current = code;
      node.setEnabled(code > 0);
      glass.emissiveColor = code === 2 ? new Color3(1, 0.68, 0.28) : new Color3(0.02, 0.015, 0.01);
    },
    dispose() {
      node.dispose(false, true);
    },
  };
}
