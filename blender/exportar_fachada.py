"""Exporta o lado de fora da mansão para a cena de saída: fachada.glb (Draco, sem imagens) e fachada.json.

Uso: blender -b --factory-startup -P exportar_fachada.py -- fachada 1 64 --jogo <destino> <arquivo.json>
"""
import json, pathlib, sys
import bpy

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import mansao as m
import exportar_jogo as e

FORA = {"neblina", "lua", "terra"}

posicao = m.args.index("--jogo")
destino, dados = pathlib.Path(m.args[posicao + 1]), pathlib.Path(m.args[posicao + 2])
m.fachada()
bpy.context.view_layer.update()
pecas = [o for o in m.cena.objects if o.type in ("MESH", "CURVE") and o.data.materials and o.data.materials[0].name not in FORA]
juntos = e.juntar(pecas, "fachada", 0, bpy.context.evaluated_depsgraph_get(), cortar=False)
materiais = {o.data.materials[0].name: e.descrever(o.data.materials[0]) for o in juntos}
bpy.ops.object.select_all(action="DESELECT")
for o in juntos:
    o.select_set(True)
arquivo = destino / "fachada.glb"
bpy.ops.export_scene.gltf(
    filepath=str(arquivo), use_selection=True, export_lights=False, export_cameras=False, export_animations=False,
    export_image_format="NONE", export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14, export_draco_normal_quantization=8, export_draco_texcoord_quantization=14)
for tex in sorted({d["tex"] for d in materiais.values() if "tex" in d}):
    for sufixo in ("cor", "normal"):
        if not (destino / "tex" / f"{tex}_{sufixo}.webp").exists():
            e.textura(tex, sufixo, destino / "tex")
dados.write_text(json.dumps({"materiais": materiais}, separators=(",", ":")))
tris = sum(len(p.vertices) - 2 for o in juntos for p in o.data.polygons)
print("GLB fachada malhas", len(juntos), "tris", tris, "KB", arquivo.stat().st_size // 1024, flush=True)
