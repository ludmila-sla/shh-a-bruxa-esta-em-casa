"""Gera os GLB dos personagens do jogo a partir dos modelos originais.

Uso: blender -b --factory-startup -P tools/personagens.py -- <modelos-3d> <saida> [nome ...]
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

SRC, OUT, *ONLY = sys.argv[sys.argv.index("--") + 1 :]

DONOR = "burxa-lua/Bruxa_Esmeralda/glb/Bruxa_Esmeralda.glb"
TRIS = 7500
HAT_TRIS = 1500
TEXTURE = 512
HIDDEN = ("Teeth", "Tongue", "Mouth")
CLIPS = {
    "Idle": "Idle",
    "Walking_A": "Walk",
    "Running_A": "Run",
    "Crouch_Idle": "Crouch idle",
    "Walking_C": "Crouch walk (aiming)",
    "Death_A": "Death (fall backward)",
    "Cheer": "Cheer",
    "Spellcasting": "Talk with gestures",
    "Interact": "Use / press",
}
LOWER = ("Hips", "Spine", "UpLeg", "Leg", "Foot", "ToeBase", "Toe_End")
SIDES = ("Left", "Right")
CORE = ["Hips", "Spine", "Spine1", "Spine2", "Neck", "Head", "HeadTop_End"]
LIMB = ["Shoulder", "Arm", "ForeArm", "Hand", "UpLeg", "Leg", "Foot", "ToeBase", "Toe_End"]
AIM = {
    "Arm": "ForeArm",
    "ForeArm": "Hand",
    "Hand": "HandMiddle1",
    "UpLeg": "Leg",
    "Leg": "Foot",
}

DONORS = {
    "lua": {"src": DONOR, "hat": "burxa-lua/chapeu-verde.glb"},
    "bruxa": {"src": "bruxa-da-casa/Bruxa_Esmeralda.glb", "hat": "bruxa-da-casa/chapeu-roxo.glb"},
    "raposa": {"src": "raposa/raposa.glb"},
}

STATUES = {
    "sombra": {
        "src": "sombra/um-homem-caucasiano-usando-uma-roupa-par.glb",
        "arm_out": 8,
        "voxel": 250,
        "weapon_hand": "Left",
        "grip": (0.25, -0.18, 1.05),
        "flip": None,
        "weapon": [
            (0.055, [(0.06, -0.50, 1.40), (0.09, -0.40, 1.33), (0.12, -0.30, 1.18), (0.17, -0.24, 1.08), (0.23, -0.20, 0.95),
                     (0.29, -0.12, 0.82), (0.34, -0.02, 0.72), (0.37, 0.10, 0.63), (0.39, 0.27, 0.55)]),
        ],
        "c": {"Hips": (0, .08, 1.02), "Spine": (0, .08, 1.14), "Spine1": (0, .09, 1.28), "Spine2": (0, .10, 1.42),
              "Neck": (0, .09, 1.65), "Head": (0, .06, 1.73), "HeadTop_End": (0, .06, 2.0)},
        "Left": [(.07, .10, 1.57), (.24, .12, 1.52), (.38, .12, 1.20), (.27, -.14, 1.07), (.12, .09, .94), (.18, .08, .52),
                 (.23, .14, .12), (.26, 0, .04), (.28, -.07, .03)],
        "Right": [(-.07, .10, 1.57), (-.24, .12, 1.52), (-.35, .12, 1.22), (-.34, .02, .98), (-.12, .09, .94), (-.18, .08, .52),
                  (-.21, .14, .12), (-.23, 0, .04), (-.25, -.07, .03)],
        "tips": {"Left": (.20, -.22, 1.04), "Right": (-.31, -.03, .87)},
    },
    "escudeiro": {
        "src": "escudeiro/white_mesh.glb",
        "arm_out": 14,
        "weapon_hand": "Right",
        "grip": (-0.42, -0.16, 1.20),
        "flip": (-0.30, 0.28, 1.0),
        "weapon": [
            (0.04, [(-0.32, -0.24, 0.0), (-0.34, -0.22, 0.2)]),
            (0.075, [(-0.34, -0.22, 0.2), (-0.37, -0.20, 0.6), (-0.41, -0.17, 1.02)]),
            (0.055, [(-0.54, -0.17, 0.99), (-0.23, -0.17, 1.02)]),
            (0.055, [(-0.41, -0.17, 1.02), (-0.41, -0.16, 1.17)]),
        ],
        "c": {"Hips": (.09, .03, 1.08), "Spine": (.085, .03, 1.20), "Spine1": (.08, .03, 1.33), "Spine2": (.08, .03, 1.47),
              "Neck": (.08, .04, 1.74), "Head": (.08, .03, 1.82), "HeadTop_End": (.08, .03, 2.0)},
        "Left": [(.15, .04, 1.66), (.32, .06, 1.60), (.42, .07, 1.32), (.46, -.01, 1.05), (.22, .03, 1.02), (.31, .03, .58),
                 (.39, .05, .14), (.45, -.08, .04), (.50, -.14, .03)],
        "Right": [(0, .04, 1.66), (-.17, .05, 1.60), (-.31, .02, 1.40), (-.42, -.14, 1.27), (-.04, .03, 1.02), (-.14, .02, .58),
                  (-.21, .05, .14), (-.25, -.10, .04), (-.28, -.17, .03)],
        "tips": {"Left": (.45, -.03, .90), "Right": (-.43, -.20, 1.21)},
    },
    "urso": {
        "src": "urso/white_mesh (1).glb",
        "arm_out": 24,
        "weapon_hand": "Right",
        "grip": (-0.33, 0.0, 0.92),
        "flip": None,
        "weapon": [(0.065, [(-0.68, 0.0, 0.63), (-0.22, 0.0, 1.03)])],
        "weapon_box": ((-1.0, -0.3, 0.25), (-0.34, 0.3, 0.75)),
        "c": {"Hips": (.19, .02, .92), "Spine": (.19, .01, 1.08), "Spine1": (.19, .01, 1.25), "Spine2": (.19, .02, 1.42),
              "Neck": (.19, .02, 1.66), "Head": (.19, 0, 1.75), "HeadTop_End": (.19, 0, 2.0)},
        "Left": [(.28, .03, 1.58), (.50, .05, 1.50), (.66, .07, 1.22), (.70, 0, .97), (.36, .02, .85), (.44, .02, .50),
                 (.52, .06, .14), (.58, -.10, .05), (.62, -.20, .03)],
        "Right": [(.10, .03, 1.58), (-.12, .05, 1.50), (-.28, .07, 1.24), (-.35, 0, .97), (.02, .02, .85), (-.06, .02, .50),
                  (-.13, .06, .14), (-.18, -.10, .05), (-.22, -.20, .03)],
        "tips": {"Left": (.69, -.01, .83), "Right": (-.33, -.02, .85)},
    },
}


def load(path):
    """Importa um GLB e devolve os objetos novos."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, path))
    new = [o for o in bpy.data.objects if o not in before]
    for o in list(new):
        if o.type == "MESH" and o.name.startswith("Icosphere"):
            new.remove(o)
            bpy.data.objects.remove(o)
    return new


def activate(obj):
    """Deixa apenas obj selecionado e ativo."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def detach(obj):
    """Solta o objeto do pai aplicando a transformação na malha."""
    matrix = obj.matrix_world.copy()
    obj.parent = None
    obj.matrix_world = Matrix.Identity(4)
    obj.data.transform(matrix)


def decimate(mesh, tris):
    """Reduz a malha até cerca de tris triângulos."""
    mesh.data.calc_loop_triangles()
    count = len(mesh.data.loop_triangles)
    if count > tris:
        activate(mesh)
        modifier = mesh.modifiers.new("decimate", "DECIMATE")
        modifier.ratio = tris / count
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def cleanup(mesh, tris):
    """Remove morph targets e o interior da boca, solda vértices e reduz triângulos."""
    activate(mesh)
    if mesh.data.shape_keys:
        mixed = mesh.shape_key_add(from_mix=True)
        coords = [point.co.copy() for point in mixed.data]
        mesh.shape_key_clear()
        for vertex, co in zip(mesh.data.vertices, coords):
            vertex.co = co
    hidden = {i for i, m in enumerate(mesh.data.materials) if m and m.name.split(".")[0] in HIDDEN}
    bm = bmesh.new()
    bm.from_mesh(mesh.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in hidden], context="FACES")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(mesh.data)
    bm.free()
    decimate(mesh, tris)


def rebuild(mesh, tris, size=1024, detail=125):
    """Refaz uma malha quebrada em voxels, reduz os triângulos e assa a textura original nela."""
    low = mesh.copy()
    low.data = mesh.data.copy()
    bpy.context.scene.collection.objects.link(low)
    activate(low)
    low.data.remesh_voxel_size = max(mesh.dimensions) / detail
    bpy.ops.object.voxel_remesh()
    low.data.calc_loop_triangles()
    modifier = low.modifiers.new("decimate", "DECIMATE")
    modifier.ratio = tris / len(low.data.loop_triangles)
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.shade_smooth()

    image = bpy.data.images.new("baked", size, size)
    mat = bpy.data.materials.new("baked")
    mat.use_nodes = True
    texture = mat.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    mat.node_tree.nodes.active = texture
    low.data.materials.clear()
    low.data.materials.append(mat)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 4
    mesh.select_set(True)
    bpy.ops.object.bake(
        type="DIFFUSE",
        pass_filter={"COLOR"},
        use_selected_to_active=True,
        cage_extrusion=max(mesh.dimensions) * 0.012,
        max_ray_distance=max(mesh.dimensions) * 0.05,
        margin=8,
    )
    image.pack()
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    mat.node_tree.links.new(texture.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.8
    bpy.data.objects.remove(mesh)
    return low


def rest(arm, name):
    """Rotação de repouso do osso no espaço do esqueleto."""
    return arm.data.bones[name].matrix_local.to_3x3()


def set_action(arm, action):
    """Ativa uma action no esqueleto."""
    if not arm.animation_data:
        arm.animation_data_create()
    arm.animation_data.action = action
    if action.slots:
        arm.animation_data.action_slot = action.slots[0]


def sample(source, actions):
    """Lê, por clipe e quadro, rotação de cada osso e posição do quadril na origem."""
    scene = bpy.context.scene
    result = {}
    for clip, original in CLIPS.items():
        set_action(source, actions[original])
        first, last = map(int, actions[original].frame_range)
        frames = []
        for frame in range(first, last + 1):
            scene.frame_set(frame)
            frames.append((
                {b.name: b.matrix.to_3x3().normalized() for b in source.pose.bones},
                source.pose.bones["Hips"].head.copy(),
            ))
        result[clip] = frames
    set_action(source, actions["Crouch idle"])
    first, last = map(int, actions["Crouch idle"].frame_range)
    for index, (rotations, _) in enumerate(result["Walking_C"]):
        scene.frame_set(first + index % (last - first + 1))
        for bone in source.pose.bones:
            if not bone.name.endswith(LOWER) or bone.name in ("Spine1", "Spine2"):
                rotations[bone.name] = bone.matrix.to_3x3().normalized()
    source.animation_data.action = None
    return result


def bake(target, samples, source_rest, hips_rest, config=None):
    """Grava os clipes no esqueleto alvo copiando a orientação mundial de cada osso da origem."""
    for bone in target.pose.bones:
        bone.rotation_mode = "QUATERNION"
    bones = sorted(target.pose.bones, key=lambda b: len(b.parent_recursive))
    hips_home = target.data.bones["Hips"].head_local.copy()
    ratio = hips_home.z / hips_rest.z
    created = []
    for clip, frames in samples.items():
        action = bpy.data.actions.new(f"new:{clip}")
        set_action(target, action)
        previous = {}
        for index, (rotations, hips) in enumerate(frames):
            desired = {}
            for bone in bones:
                name = bone.name
                if name == "Weapon":
                    torso = rotations["Spine2"] @ source_rest["Spine2"].inverted()
                    desired[name] = torso @ config["fix"] @ rest(target, name)
                else:
                    desired[name] = rotations[name]
                    if config and name.endswith(("Arm", "ForeArm", "Hand")):
                        angle = math.radians(config["arm_out"]) * (-1 if name.startswith("Left") else 1)
                        desired[name] = Matrix.Rotation(angle, 3, "Y") @ rotations[name]
                if bone.parent:
                    parent = bone.parent.name
                    basis = rest(target, name).inverted() @ rest(target, parent) @ desired[parent].inverted() @ desired[name]
                else:
                    basis = rest(target, name).inverted() @ desired[name]
                quat = basis.to_quaternion()
                if name in previous:
                    quat.make_compatible(previous[name])
                previous[name] = quat
                bone.rotation_quaternion = quat
                bone.keyframe_insert("rotation_quaternion", frame=index)
                if name == "Hips":
                    bone.location = rest(target, name).inverted() @ ((hips - hips_rest) * ratio)
                    bone.keyframe_insert("location", frame=index)
        created.append((clip, action))
    target.animation_data.action = None
    return created


def keep_only(arm, created):
    """Descarta as actions originais e dá aos novos clipes o nome usado pelo jogo."""
    if arm.animation_data:
        for track in list(arm.animation_data.nla_tracks):
            arm.animation_data.nla_tracks.remove(track)
    keep = {action for _, action in created}
    for action in list(bpy.data.actions):
        if action not in keep:
            bpy.data.actions.remove(action)
    for clip, action in created:
        action.name = clip
    for bone in arm.pose.bones:
        bone.matrix_basis = Matrix.Identity(4)


def add_hat(arm, mesh, path):
    """Carrega o chapéu, reduz e prende ao osso da cabeça."""
    new = load(path)
    hat = next(o for o in new if o.type == "MESH")
    detach(hat)
    for o in new:
        if o != hat:
            bpy.data.objects.remove(o)
    hat = rebuild(hat, HAT_TRIS, TEXTURE)
    top = arm.data.bones["HeadTop_End"].head_local
    head = arm.data.bones["Head"].head_local
    skull = [v.co for v in mesh.data.vertices if v.co.z > top.z - 0.03]
    crown = max(v.z for v in skull)
    points = [v.co for v in hat.data.vertices]
    low = Vector(min(p[i] for p in points) for i in range(3))
    high = Vector(max(p[i] for p in points) for i in range(3))
    width = (top.z - head.z) * 2.9
    scale = width / (high.x - low.x)
    center = sum((v for v in skull), Vector()) / len(skull)
    hat.data.transform(
        Matrix.Translation((center.x, center.y + 0.01, crown - 0.075))
        @ Matrix.Rotation(math.radians(-8), 4, "X")
        @ Matrix.Scale(scale, 4)
        @ Matrix.Translation((-(low.x + high.x) / 2, -(low.y + high.y) / 2, -low.z))
    )
    hat.name = "Hat"
    group = hat.vertex_groups.new(name="Head")
    group.add(range(len(hat.data.vertices)), 1.0, "REPLACE")
    hat.parent = arm
    hat.modifiers.new("armature", "ARMATURE").object = arm


def build_skeleton(arm, config):
    """Ajusta o esqueleto do doador à pose da estátua."""
    donor_rest = {b.name: (b.matrix_local.to_3x3(), b.head_local.copy(), b.length) for b in arm.data.bones}
    joints = {name: Vector(p) for name, p in config["c"].items()}
    for side in SIDES:
        for part, point in zip(LIMB, config[side]):
            joints[side + part] = Vector(point)
    activate(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    edit = arm.data.edit_bones
    for bone in list(edit):
        if bone.name not in joints:
            edit.remove(bone)
    for bone in edit:
        bone.use_connect = False
    for name, head in joints.items():
        rotation, donor_head, length = donor_rest[name]
        side = next((s for s in SIDES if name.startswith(s)), None)
        part = name[len(side):] if side else None
        if part in AIM:
            child = side + AIM[part]
            end = joints.get(child, Vector(config["tips"][side]))
            turn = (donor_rest[child][1] - donor_head).rotation_difference(end - head)
            rotation = turn.to_matrix() @ rotation
        edit[name].matrix = Matrix.Translation(head) @ rotation.to_4x4()
        edit[name].length = length
    weapon = edit.new("Weapon")
    weapon.head = Vector(config["grip"])
    weapon.tail = weapon.head + Vector((0, 0, 0.1))
    weapon.parent = edit[config["weapon_hand"] + "Hand"]
    bpy.ops.object.mode_set(mode="OBJECT")


def segment_distance(point, a, b):
    """Distância de um ponto a um segmento."""
    line = b - a
    t = max(0.0, min(1.0, (point - a).dot(line) / max(line.length_squared, 1e-9)))
    return (point - a - line * t).length


def is_weapon(point, config):
    """Indica se o vértice pertence à arma segurada."""
    hand = Vector(config["grip"])
    if config["weapon_hand"] == "Right" and config["flip"]:
        hand = hand + Vector((0, 0, 0.05))
    if (point - hand).length < 0.085:
        return False
    box = config.get("weapon_box")
    if box and all(box[0][i] <= point[i] <= box[1][i] for i in range(3)):
        return True
    return any(
        segment_distance(point, Vector(a), Vector(b)) < radius
        for radius, line in config["weapon"]
        for a, b in zip(line, line[1:])
    )


def split_weapon(mesh, config):
    """Separa as faces da arma do corpo, para que nenhuma face estique entre os dois."""
    bm = bmesh.new()
    bm.from_mesh(mesh.data)
    weapon = {face for face in bm.faces if is_weapon(face.calc_center_median(), config)}
    seam = [e for e in bm.edges if 0 < sum(f in weapon for f in e.link_faces) < len(e.link_faces)]
    bmesh.ops.split_edges(bm, edges=seam)
    bm.verts.index_update()
    indices = {v.index for f in weapon for v in f.verts}
    bm.to_mesh(mesh.data)
    bm.free()
    return indices


def islands(mesh, indices):
    """Agrupa os vértices dados em pedaços conectados entre si."""
    links = {index: [] for index in indices}
    for edge in mesh.data.edges:
        a, b = edge.vertices
        if a in links and b in links:
            links[a].append(b)
            links[b].append(a)
    seen = set()
    for start in links:
        if start in seen:
            continue
        seen.add(start)
        piece, stack = [], [start]
        while stack:
            index = stack.pop()
            piece.append(index)
            fresh = [other for other in links[index] if other not in seen]
            seen.update(fresh)
            stack.extend(fresh)
        yield piece


def skin(arm, mesh, config):
    """Calcula pesos por calor e prende a arma rigidamente ao seu osso."""
    arm.data.bones["Weapon"].use_deform = False
    held = split_weapon(mesh, config)
    activate(mesh)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    weapon = mesh.vertex_groups.get("Weapon") or mesh.vertex_groups.new(name="Weapon")
    deform = [b for b in arm.data.bones if b.use_deform and not b.name.endswith(("_End", "Weapon"))]
    orphans = []
    for vertex in mesh.data.vertices:
        if vertex.index in held:
            for group in mesh.vertex_groups:
                group.remove([vertex.index])
            weapon.add([vertex.index], 1.0, "REPLACE")
        elif sum(g.weight for g in vertex.groups) < 0.01:
            orphans.append(vertex.index)
    for piece in islands(mesh, orphans):
        center = sum((mesh.data.vertices[i].co for i in piece), Vector()) / len(piece)
        nearest = min(deform, key=lambda b: segment_distance(center, b.head_local, b.tail_local)).name
        group = mesh.vertex_groups.get(nearest) or mesh.vertex_groups.new(name=nearest)
        group.add(piece, 1.0, "REPLACE")
    activate(mesh)
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    print("orfaos", len(orphans), "de", len(mesh.data.vertices))


def material(name, color, metallic=0.0, roughness=0.8):
    """Cria um material PBR de cor chapada a partir de um hexadecimal sRGB."""
    linear = [(int(color[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*linear, 1)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


PALETTE = {
    "skin": ("c48a6a",), "hair": ("4a2e1c",), "steel": ("8f98a6", 0.6, 0.45), "darksteel": ("4d5360", 0.6, 0.5),
    "tabard": ("7a1f2b",), "boots": ("2e2119",), "leather": ("503320",), "blade": ("c4cad2", 0.8, 0.3),
    "gold": ("c59a3d", 0.8, 0.4), "fur": ("6b4426",), "beard": ("8a4a24",), "shirt": ("7d3226",),
    "pants": ("33404f",), "wood": ("6e4a2a",),
}


def paint_escudeiro(p, bone):
    """Escolhe a cor de uma face do escudeiro pela posição e pelo osso."""
    if bone == "Weapon":
        return "blade" if p.z < 0.96 else "gold" if p.z < 1.05 else "leather"
    if bone == "Head" and p.z > 1.76:
        return "hair" if p.z > 1.93 or p.y > 0.07 else "skin"
    if p.z < 0.2:
        return "boots"
    if abs(p.x - 0.085) < 0.14 and 0.22 < p.z < 1.06 and p.y < 0.02:
        return "tabard"
    if 1.06 <= p.z < 1.17 and abs(p.x - 0.08) < 0.26:
        return "leather"
    return "darksteel" if p.z < 1.0 or bone.endswith(("Hand", "ForeArm")) else "steel"


def paint_urso(p, bone):
    """Escolhe a cor de uma face do urso pela posição e pelo osso."""
    if bone == "Weapon":
        return "blade" if p.x < -0.52 and p.z < 0.75 else "wood"
    if bone.endswith("Hand"):
        return "skin"
    if p.z > 1.6 and abs(p.x - 0.19) < 0.2:
        if p.z > 1.86 or p.y > -0.02:
            return "fur"
        return "skin" if p.z > 1.765 else "beard"
    if p.z < 0.28:
        return "boots"
    if p.z < 0.45:
        return "fur"
    if 0.99 <= p.z < 1.1 and -0.14 < p.x < 0.54:
        return "gold" if abs(p.x - 0.2) < 0.07 and p.y < -0.2 else "leather"
    return "pants" if p.z < 0.86 else "shirt"


def paint(mesh, chooser):
    """Aplica materiais chapados por face em uma malha sem cor."""
    names = [g.name for g in mesh.vertex_groups]
    mesh.data.materials.clear()
    slots = {}
    for face in mesh.data.polygons:
        totals = {}
        for index in face.vertices:
            for group in mesh.data.vertices[index].groups:
                totals[names[group.group]] = totals.get(names[group.group], 0) + group.weight
        key = chooser(face.center, max(totals, key=totals.get))
        if key not in slots:
            slots[key] = len(slots)
            mesh.data.materials.append(material(key, *PALETTE[key]))
        face.material_index = slots[key]


def export(name, arm):
    """Reduz texturas e exporta o GLB final."""
    for image in [i for i in bpy.data.images if i.depth == 8]:
        color = bpy.data.images.new(f"{image.name}-rgb", *image.size, alpha=True)
        color.pixels = image.pixels[:]
        color.pack()
        image.user_remap(color)
        bpy.data.images.remove(image)
    for image in bpy.data.images:
        width, height = image.size
        if max(width, height) > TEXTURE:
            factor = TEXTURE / max(width, height)
            image.scale(int(width * factor), int(height * factor))
            image.pack()
    bpy.ops.object.select_all(action="DESELECT")
    arm.select_set(True)
    for child in arm.children_recursive:
        child.select_set(True)
    path = os.path.join(OUT, f"{name}.glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_animation_mode="ACTIONS",
        export_image_format="WEBP",
        export_image_quality=85,
        export_morph=False,
    )
    print("gerado", path, round(os.path.getsize(path) / 1e6, 2), "MB")


def reset():
    """Começa uma cena vazia a 30 quadros por segundo."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30


def source_data(arm):
    """Amostra os clipes e o repouso do esqueleto de origem."""
    actions = {a.name: a for a in bpy.data.actions}
    for original in CLIPS.values():
        if original not in actions:
            actions[original] = next(a for a in bpy.data.actions if a.name.startswith(original + "_"))
    samples = sample(arm, actions)
    rests = {b.name: b.matrix_local.to_3x3() for b in arm.data.bones}
    return samples, rests, arm.data.bones["Hips"].head_local.copy()


def build_donor(name, config):
    """Otimiza um personagem que já veio com esqueleto."""
    reset()
    new = load(config["src"])
    arm = next(o for o in new if o.type == "ARMATURE")
    mesh = next(o for o in new if o.type == "MESH")
    cleanup(mesh, TRIS - HAT_TRIS if "hat" in config else TRIS)
    created = bake(arm, *source_data(arm))
    keep_only(arm, created)
    if "hat" in config:
        add_hat(arm, mesh, config["hat"])
    export(name, arm)


def build_statue(name, config):
    """Cria o esqueleto e as animações de um modelo sem rig."""
    reset()
    new = load(DONOR)
    arm = next(o for o in new if o.type == "ARMATURE")
    data = source_data(arm)
    for o in new:
        if o != arm:
            bpy.data.objects.remove(o)
    arm.parent = None

    new = load(config["src"])
    mesh = next(o for o in new if o.type == "MESH")
    detach(mesh)
    for o in new:
        if o != mesh:
            bpy.data.objects.remove(o)
    points = [v.co for v in mesh.data.vertices]
    low = Vector(min(p[i] for p in points) for i in range(3))
    high = Vector(max(p[i] for p in points) for i in range(3))
    mesh.data.transform(
        Matrix.Scale(2.0 / (high.z - low.z), 4) @ Matrix.Translation((-(low.x + high.x) / 2, -(low.y + high.y) / 2, -low.z))
    )
    if "voxel" in config:
        mesh = rebuild(mesh, TRIS, detail=config["voxel"])
    else:
        cleanup(mesh, TRIS)

    build_skeleton(arm, config)
    down = Vector((0, 0, -1))
    config["fix"] = down.rotation_difference(Vector(config["flip"]).normalized()).to_matrix() if config["flip"] else Matrix.Identity(3)
    skin(arm, mesh, config)
    if name == "escudeiro":
        paint(mesh, paint_escudeiro)
    if name == "urso":
        paint(mesh, paint_urso)
    hips = config["c"]["Hips"]
    center = Matrix.Translation((-hips[0], -hips[1], 0))
    mesh.data.transform(center)
    arm.data.transform(center)
    created = bake(arm, *data, config=config)
    keep_only(arm, created)
    export(name, arm)


os.makedirs(OUT, exist_ok=True)
for key, value in DONORS.items():
    if not ONLY or key in ONLY:
        build_donor(key, value)
for key, value in STATUES.items():
    if not ONLY or key in ONLY:
        build_statue(key, value)
