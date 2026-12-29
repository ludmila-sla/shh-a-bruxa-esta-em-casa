"""Exporta os cômodos para o jogo: um .glb por andar (Draco, sem imagens), texturas WebP e mansao.json.

Coordenadas do jogo: x = X, y = Z, z = 24 - Y. O .glb sai em (X, Z, -Y); o jogo soma 24 em z.
"""
import json, pathlib
import bpy

RAIZ = pathlib.Path(__file__).parent
LADO_TEXTURA = 512
CORTE_TETO = 3.1
CORTE_FUNDO = 1.5
ALTURA_MIN, ALTURA_MAX, FOLGA = 0.4, 1.2, 0.15


def srgb(cor):
    return [round(max(0.0, c) ** (1 / 2.2), 3) for c in cor[:3]]


def caixas(movel, chao, dg):
    """Caixas [x0, y0, x1, y1, topo] do que atrapalha a passagem, unindo peças vizinhas."""
    res = []
    for o in movel.children_recursive:
        if o.type not in ("MESH", "CURVE"):
            continue
        ev = o.evaluated_get(dg)
        pts = [o.matrix_world @ v.co for v in ev.to_mesh().vertices]
        ev.to_mesh_clear()
        if not pts:
            continue
        xs, ys, zs = zip(*pts)
        if min(zs) - chao < ALTURA_MAX and max(zs) - chao > ALTURA_MIN:
            res.append([min(xs), min(ys), max(xs), max(ys), max(zs) - chao])
    uniu = True
    while uniu:
        uniu, unidas = False, []
        for c in res:
            for u in unidas:
                if c[0] <= u[2] + FOLGA and u[0] <= c[2] + FOLGA and c[1] <= u[3] + FOLGA and u[1] <= c[3] + FOLGA:
                    u[:] = [min(u[0], c[0]), min(u[1], c[1]), max(u[2], c[2]), max(u[3], c[3]), max(u[4], c[4])]
                    uniu = True
                    break
            else:
                unidas.append(c)
        res = unidas
    return res


def de_escada(o):
    while o:
        if o.get("tipo") == "escada":
            return True
        o = o.parent
    return False


def juntar(objs, andar, chao, dg, cortar=True):
    """Uma malha por material, para poucas chamadas de desenho no jogo.

    Como a câmera enxerga o cômodo por cima, saem as faces voltadas para cima na altura do teto
    e as voltadas para baixo perto do chão.
    """
    grupos = {}
    for o in objs:
        if o.type not in ("MESH", "CURVE"):
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        if me.polygons and me.materials:
            g = grupos.setdefault(me.materials[0].name, {"mat": bpy.data.materials[me.materials[0].name], "v": [], "f": [], "uv": [], "s": []})
            base, mw = len(g["v"]), o.matrix_world
            pontos = [mw @ v.co for v in me.vertices]
            g["v"].extend(pontos)
            uv = me.uv_layers.active.uv if me.uv_layers else None
            escada = de_escada(o)
            for p in me.polygons:
                n = mw.to_3x3() @ p.normal
                if cortar and not escada and n.normalized().z > 0.5 and min(pontos[i].z for i in p.vertices) > chao + CORTE_TETO:
                    continue
                if cortar and not escada and n.normalized().z < -0.9 and max(pontos[i].z for i in p.vertices) < chao + CORTE_FUNDO:
                    continue
                g["f"].append([base + i for i in p.vertices])
                g["s"].append(p.use_smooth)
                if uv:
                    g["uv"].extend(uv[i].vector[:] for i in p.loop_indices)
                else:
                    eixo = max(range(3), key=lambda i: abs(n[i]))
                    for i in p.vertices:
                        c = pontos[i]
                        g["uv"].append((c.y, c.z) if eixo == 0 else (c.x, c.z) if eixo == 1 else (c.x, c.y))
        ev.to_mesh_clear()
    saida = []
    for nome, g in grupos.items():
        me = bpy.data.meshes.new(f"{andar}:{nome}")
        me.from_pydata(g["v"], [], g["f"])
        me.uv_layers.new(name="UVMap").uv.foreach_set("vector", [x for par in g["uv"] for x in par])
        me.polygons.foreach_set("use_smooth", g["s"])
        me.materials.append(g["mat"])
        o = bpy.data.objects.new(me.name, me)
        bpy.context.scene.collection.objects.link(o)
        saida.append(o)
    return saida


def descrever(mat):
    p = mat.node_tree.nodes["Principled BSDF"].inputs
    tex = mat.get("tex")
    d = {"cor": srgb(mat["tom"]) if tex else srgb(p["Base Color"].default_value), "metal": round(p["Metallic"].default_value, 2),
         "rug": 0.6 if p["Roughness"].is_linked else round(p["Roughness"].default_value, 2)}
    if tex:
        d["tex"], d["relevo"] = tex, round(mat["relevo"], 2)
    forca = p["Emission Strength"].default_value
    if forca and max(p["Emission Color"].default_value[:3]) > 0:
        d["emissivo"], d["forca"] = srgb(p["Emission Color"].default_value), round(forca, 2)
    return d


def textura(tex, sufixo, destino):
    img = bpy.data.images.load(str(RAIZ / "texturas" / f"{tex}_{sufixo}.jpg"))
    if sufixo == "normal":
        img.colorspace_settings.name = "Non-Color"
    img.scale(LADO_TEXTURA, LADO_TEXTURA)
    img.file_format = "WEBP"
    img.save(filepath=str(destino / f"{tex}_{sufixo}.webp"), quality=80)
    bpy.data.images.remove(img)


def exportar(destino, por_andar, salas, prefixo, arquivo_dados=None):
    (destino / "tex").mkdir(parents=True, exist_ok=True)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    dados = {"materiais": {}, "andares": {}, "esconderijos": []}
    colisores = {}
    for f, objs in por_andar.items():
        chao = f * 3.4
        colisores[f] = [[round(x0, 2), round(24 - y1, 2), round(x1, 2), round(24 - y0, 2), round(topo, 2)]
                        for e in objs if e.type == "EMPTY" and e.get("tipo") != "escada"
                        for x0, y0, x1, y1, topo in caixas(e, chao, dg)]
    for f, objs in por_andar.items():
        andar = prefixo[f]
        juntos = juntar(objs, andar, f * 3.4, bpy.context.evaluated_depsgraph_get())
        for o in juntos:
            mat = o.data.materials[0]
            dados["materiais"][mat.name] = descrever(mat)
        bpy.ops.object.select_all(action="DESELECT")
        for o in juntos:
            o.select_set(True)
        arq = destino / f"{andar}.glb"
        bpy.ops.export_scene.gltf(
            filepath=str(arq), use_selection=True, export_lights=False, export_cameras=False, export_animations=False,
            export_image_format="NONE", export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
            export_draco_position_quantization=14, export_draco_normal_quantization=8, export_draco_texcoord_quantization=14)
        luzes = [{"x": round(l.location.x, 2), "y": round(l.location.z, 2), "z": round(24 - l.location.y, 2),
                  "cor": [round(c, 2) for c in l.data.color], "energia": round(l.data.energy)}
                 for s in salas.values() if s.f == f for l in s.luzes if l.data.type == "POINT"]
        dados["andares"][andar] = {"floor": f, "colisores": colisores[f], "luzes": luzes}
        tris = sum(len(p.vertices) - 2 for o in juntos for p in o.data.polygons)
        print("GLB", andar, "malhas", len(juntos), "tris", tris, "KB", arq.stat().st_size // 1024, "colisores", len(colisores[f]), flush=True)
    for s in salas.values():
        for ident, (x, y), (ex, ey) in s.esconderijos:
            dados["esconderijos"].append({"id": ident, "floor": s.f, "x": round(x, 2), "z": round(24 - y, 2),
                                          "exit": [round(ex, 2), round(24 - ey, 2)]})
    for tex in sorted({d["tex"] for d in dados["materiais"].values() if "tex" in d}):
        for sufixo in ("cor", "normal"):
            textura(tex, sufixo, destino / "tex")
    (arquivo_dados or destino / "mansao.json").write_text(json.dumps(dados, separators=(",", ":")))
    print("GLB total KB", sum(p.stat().st_size for p in destino.rglob("*") if p.is_file()) // 1024, flush=True)
