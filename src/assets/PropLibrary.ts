import type { AssetContainer } from "@babylonjs/core/assetContainer";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import type { Scene } from "@babylonjs/core/scene";
import type { AssetLibrary, PackId } from "./AssetLoader";

export interface PropInstance {
  readonly root: TransformNode;
  readonly meshes: readonly Mesh[];
}

export class PropLibrary {
  private readonly templates = new Map<string, { node: TransformNode; flip: TransformNode; pack: PackId }>();
  readonly missing = new Set<string>();

  constructor(
    private readonly scene: Scene,
    assets: AssetLibrary,
  ) {
    for (const pack of Object.keys(assets.packs) as PackId[]) this.register(pack, assets.packs[pack]);
  }

  has(model: string): boolean {
    return this.templates.has(model);
  }

  names(): readonly string[] {
    return [...this.templates.keys()];
  }

  spawn(model: string, name: string): PropInstance | null {
    const template = this.templates.get(model);
    if (!template) {
      this.missing.add(model);
      return null;
    }
    const root = new TransformNode(name, this.scene);
    const flip = new TransformNode(`${name}-flip`, this.scene);
    flip.parent = root;
    flip.scaling.copyFrom(template.flip.scaling);
    flip.rotation.copyFrom(template.flip.rotation);
    flip.rotationQuaternion = template.flip.rotationQuaternion?.clone() ?? null;
    const clone = template.node.instantiateHierarchy(flip);
    const meshes = (clone?.getChildMeshes(false) ?? []) as Mesh[];
    for (const mesh of meshes) mesh.isPickable = false;
    return { root, meshes };
  }

  private register(pack: PackId, container: AssetContainer): void {
    container.addAllToScene();
    const root = container.rootNodes[0] as TransformNode | undefined;
    if (!root) return;
    for (const node of root.getChildTransformNodes(true)) {
      this.templates.set(node.name, { node, flip: root, pack });
      for (const mesh of node.getChildMeshes(false)) {
        mesh.isVisible = false;
        mesh.isPickable = false;
      }
    }
  }
}
