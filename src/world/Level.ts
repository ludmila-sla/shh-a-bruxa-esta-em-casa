import type { Scene } from "@babylonjs/core/scene";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Door } from "./Door";
import { HidingSpot } from "./HidingSpot";
import { PLAYER_RADIUS } from "../player/Player";

const WALL_HEIGHT = 3;
const WALL_THICKNESS = 0.3;

export interface Level {
  readonly spawn: Vector3;
  readonly door: Door;
  readonly hidingSpot: HidingSpot;
  readonly witchWaypoints: readonly { readonly x: number; readonly z: number }[];
}

export function buildGreyboxLevel(scene: Scene): Level {
  scene.collisionsEnabled = true;

  const wallMaterial = solidMaterial(scene, "wall-material", new Color3(0.45, 0.43, 0.5));
  const floorMaterial = solidMaterial(scene, "floor-material", new Color3(0.22, 0.2, 0.25));
  const furnitureMaterial = solidMaterial(scene, "furniture-material", new Color3(0.55, 0.1, 0.2));

  const floor = MeshBuilder.CreateGround("floor", { width: 24, height: 16 }, scene);
  floor.material = floorMaterial;
  floor.checkCollisions = true;

  const wall = (name: string, x: number, z: number, width: number, depth: number): Mesh =>
    solid(scene, name, new Vector3(x, WALL_HEIGHT / 2, z), width, WALL_HEIGHT, depth, wallMaterial);

  wall("wall-room-north", -4, 4, 8, WALL_THICKNESS);
  wall("wall-room-south", -4, -4, 8, WALL_THICKNESS);
  wall("wall-room-west", -8, 0, WALL_THICKNESS, 8);
  wall("wall-room-east-a", 0, 2.5, WALL_THICKNESS, 3);
  wall("wall-room-east-b", 0, -2.5, WALL_THICKNESS, 3);

  wall("wall-corridor-north", 6, 1, 12, WALL_THICKNESS);
  wall("wall-corridor-south", 6, -1, 12, WALL_THICKNESS);
  wall("wall-corridor-end", 12, 0, WALL_THICKNESS, 2);

  solid(scene, "furniture-table", new Vector3(-5, 0.4, 1.5), 1.6, 0.8, 0.9, furnitureMaterial);
  solid(scene, "furniture-shelf", new Vector3(-7.5, 1, -2), 0.6, 2, 2.4, furnitureMaterial);
  solid(scene, "furniture-crate", new Vector3(-2, 0.4, -3), 0.8, 0.8, 0.8, furnitureMaterial);

  const wardrobeMaterial = solidMaterial(scene, "wardrobe-material", new Color3(0.15, 0.4, 0.3));
  solid(scene, "hiding-wardrobe", new Vector3(-6.5, 1.1, 3.4), 1.2, 2.2, 0.8, wardrobeMaterial);
  const hidingSpot = new HidingSpot({ x: -6.5, y: 0, z: 3.4 }, { x: -6.5, z: 2.4 });

  return { spawn: new Vector3(-6.5, 0, 1.4), door: buildDoor(scene), hidingSpot, witchWaypoints: WITCH_WAYPOINTS };
}

function solidMaterial(scene: Scene, name: string, color: Color3): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = color;
  return material;
}

function solid(scene: Scene, name: string, position: Vector3, width: number, height: number, depth: number, material: StandardMaterial): Mesh {
  const mesh = MeshBuilder.CreateBox(name, { width, height, depth }, scene);
  mesh.position = position;
  mesh.material = material;
  mesh.checkCollisions = true;
  return mesh;
}

const WITCH_WAYPOINTS = [
  { x: -4, z: 2.5 },
  { x: -3, z: -2 },
  { x: -1, z: 0 },
  { x: 2, z: 0 },
  { x: 10, z: 0 },
  { x: 2, z: 0 },
  { x: -1, z: 0 },
] as const;

const DOOR_WIDTH = 2;
const DOOR_THICKNESS = 0.15;
const DOOR_OPEN_ANGLE = Math.PI / 2;

function buildDoor(scene: Scene): Door {
  const material = solidMaterial(scene, "door-material", new Color3(0.4, 0.25, 0.12));
  const hinge = new TransformNode("door-hinge", scene);
  hinge.position = new Vector3(0, 0, -DOOR_WIDTH / 2);
  const panel = solid(scene, "door-panel", new Vector3(0, WALL_HEIGHT / 2, DOOR_WIDTH / 2), DOOR_THICKNESS, WALL_HEIGHT, DOOR_WIDTH, material);
  panel.parent = hinge;
  const clearance = { x: DOOR_THICKNESS / 2 + PLAYER_RADIUS, z: DOOR_WIDTH / 2 + PLAYER_RADIUS };
  return new Door(
    { x: 0, y: 0, z: 0 },
    "doorRusty",
    (open) => {
      hinge.rotation.y = open ? DOOR_OPEN_ANGLE : 0;
    },
    clearance,
  );
}
