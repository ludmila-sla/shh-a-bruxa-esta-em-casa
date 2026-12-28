"""Teste gótico da mansão: fachada e hall.

Uso: blender -b --factory-startup -P mansao.py -- <fachada|hall> [amostras] [largura]
Medidas vêm de src/world/mansion/Layout.ts (célula 3 m, andar 3,4 m, 12 colunas).
Eixos: X = largura, -Y = frente, Z = altura.
"""
import math, pathlib, random, sys
import bpy, bmesh
from mathutils import Vector

RAIZ = pathlib.Path(__file__).parent
args = sys.argv[sys.argv.index("--") + 1:]
CENA = args[0]
AMOSTRAS = int(args[1]) if len(args) > 1 else 96
LARGURA = int(args[2]) if len(args) > 2 else 1600
BAIXO = "--jogo" in args  # malha leve para o jogo
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene


# ---------- materiais ----------
def material(nome, cor=(0.5, 0.5, 0.5), rug=0.7, metal=0.0, emissao=None, forca=1.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*cor, 1)
    p.inputs["Roughness"].default_value = rug
    p.inputs["Metallic"].default_value = metal
    if emissao:
        p.inputs["Emission Color"].default_value = (*emissao, 1)
        p.inputs["Emission Strength"].default_value = forca
    return m


def texturizado(nome, tex, tom=(1, 1, 1), relevo=1.0, rug=None):
    m = material(nome)
    m["tex"], m["tom"], m["relevo"] = tex, tom, relevo
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]

    def img(sufixo, cor):
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(str(RAIZ / "texturas" / f"{tex}_{sufixo}.jpg"), check_existing=True)
        if not cor:
            n.image.colorspace_settings.name = "Non-Color"
        return n

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs["Factor"].default_value = 1
    mix.inputs["B"].default_value = (*tom, 1)
    nt.links.new(img("cor", True).outputs["Color"], mix.inputs["A"])
    nt.links.new(mix.outputs["Result"], p.inputs["Base Color"])
    nm = nt.nodes.new("ShaderNodeNormalMap")
    nm.inputs["Strength"].default_value = relevo
    nt.links.new(img("normal", False).outputs["Color"], nm.inputs["Color"])
    nt.links.new(nm.outputs["Normal"], p.inputs["Normal"])
    if rug is None:
        nt.links.new(img("rugosidade", False).outputs["Color"], p.inputs["Roughness"])
    else:
        p.inputs["Roughness"].default_value = rug
    return m


PEDRA = texturizado("pedra", "stone_brick_wall_001", (0.8, 0.77, 0.78), 1.3)
CANTARIA = texturizado("cantaria", "castle_wall_slates", (0.8, 0.76, 0.72), 0.6)
TELHA = texturizado("telha", "roof_slates_02", (0.35, 0.36, 0.45), 1.2)
TABUA = texturizado("tabua", "dark_wooden_planks", (0.6, 0.45, 0.38))
MADEIRA = texturizado("madeira", "dark_wood", (0.55, 0.38, 0.3), 0.5, 0.35)
MARMORE = texturizado("marmore", "marble_01", (0.75, 0.72, 0.68), 0.3, 0.12)
MARMORE_N = texturizado("marmore_negro", "marble_01", (0.04, 0.035, 0.045), 0.3, 0.1)
CALCADA = texturizado("calcada", "cobblestone_floor_08", (0.4, 0.4, 0.45), 1.0)
FERRO = material("ferro", (0.012, 0.012, 0.014), 0.45, 0.8)
LATAO = material("latao", (0.55, 0.34, 0.09), 0.25, 1)
VELUDO = material("veludo", (0.09, 0.003, 0.008), 0.9)
ROXO = material("roxo", (0.035, 0.008, 0.07), 0.85)
CERA = material("cera", (0.7, 0.62, 0.45), 0.5)
CHAMA = material("chama", (0, 0, 0), emissao=(1, 0.42, 0.09), forca=18)
LUZ_JANELA = [material(f"vidro{i}", (0.02, 0.012, 0.005), 0.1, emissao=(1, 0.42, 0.1), forca=f) for i, f in enumerate((2.2, 1.0, 0.35))]
VIDRO_FRIO = material("vidro_frio", (0.01, 0.015, 0.03), 0.05, emissao=(0.12, 0.2, 0.45), forca=0.5)
VITRAL = [material(f"vitral{i}", (0.02, 0.02, 0.02), 0.2, emissao=c, forca=1.6) for i, c in
          enumerate(((0.25, 0.01, 0.02), (0.03, 0.05, 0.35), (0.16, 0.02, 0.28), (0.35, 0.2, 0.03), (0.02, 0.18, 0.1)))]


# ---------- geometria ----------
def objeto(nome, verts, faces, mat, uv=1.6, suave=False):
    """Cria malha com UV por projeção em caixa (escala em metros por repetição)."""
    me = bpy.data.meshes.new(nome)
    me.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    camada = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        f.smooth = suave
        n = f.normal
        eixo = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            c = l.vert.co
            u, v = (c.y, c.z) if eixo == 0 else (c.x, c.z) if eixo == 1 else (c.x, c.y)
            l[camada].uv = (u / uv, v / uv)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(nome, me)
    cena.collection.objects.link(o)
    return o


def caixa(x0, y0, z0, x1, y1, z1, mat, uv=1.6):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return objeto("caixa", v, f, mat, uv)


def cone(x, y, z, r0, r1, h, mat, lados=8, uv=1.6, giro=None):
    suave = lados > 12
    if BAIXO:
        grosso = max(r0, r1)
        lados = min(lados, 4 if grosso < 0.05 else 6 if grosso < 0.2 else 8)
    giro = math.pi / lados if giro is None else giro
    ang = [giro + i * math.tau / lados for i in range(lados)]
    v = [(x + r0 * math.cos(a), y + r0 * math.sin(a), z) for a in ang]
    v += [(x + r1 * math.cos(a), y + r1 * math.sin(a), z + h) for a in ang]
    f = [(i, (i + 1) % lados, (i + 1) % lados + lados, i + lados) for i in range(lados)]
    f += [tuple(range(lados)), tuple(range(lados, 2 * lados))]
    return objeto("cone", v, f, mat, uv, suave=suave)


def tubo(pontos, raio, mat, fechado=False):
    cu = bpy.data.curves.new("tubo", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", raio, 0 if BAIXO else 2, not BAIXO or raio > 0.02
    s = cu.splines.new("POLY")
    s.points.add(len(pontos) - 1)
    for p, co in zip(s.points, pontos):
        p.co = (*co, 1)
    s.use_cyclic_u = fechado
    cu.materials.append(mat)
    o = bpy.data.objects.new("tubo", cu)
    cena.collection.objects.link(o)
    return o


def ogiva(w, mola, n=10):
    """Contorno (u, v) de arco ogival: ombreiras até `mola`, depois dois arcos de raio w."""
    n = min(n, 4) if BAIXO else n
    h = w * math.sqrt(3) / 2
    pts = [(-w / 2, 0), (-w / 2, mola)]
    for i in range(1, n + 1):
        a = math.pi - (math.pi / 3) * i / n
        pts.append((w / 2 + w * math.cos(a), mola + w * math.sin(a)))
    pts[-1] = (0, mola + h)
    pts += [(-u, v) for u, v in reversed(pts[:-1])]
    return pts


class Face:
    """Plano vertical de uma parede: origem, direção horizontal e normal para fora."""

    def __init__(self, ox, oy, normal):
        self.o = Vector((ox, oy, 0))
        self.n = Vector((*normal, 0)).normalized()
        self.t = Vector((-self.n.y, self.n.x, 0))

    def p(self, u, v, d=0.0):
        return tuple(self.o + self.t * u + self.n * d + Vector((0, 0, v)))

    def prisma(self, contorno, d0, d1, mat, uv=1.6):
        k = len(contorno)
        v = [self.p(u, z, d0) for u, z in contorno] + [self.p(u, z, d1) for u, z in contorno]
        f = [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)]
        f += [tuple(range(k)), tuple(range(k, 2 * k))]
        return objeto("prisma", v, f, mat, uv)


def janela(face, u, z, w, mola, vidro, moldura=CANTARIA, d=0.0):
    c = [(u + a, z + b) for a, b in ogiva(w, mola)]
    topo = z + mola + w * math.sqrt(3) / 2
    face.prisma(c, d - 0.05, d + 0.03, vidro)
    tubo([face.p(a, b, d + 0.08) for a, b in c], 0.09, moldura, True)
    tubo([face.p(u + a, z + b, d + 0.1) for a, b in ogiva(w + 0.42, mola + 0.05)[1:-1]], 0.055, moldura)  # pingadeira
    caixa_face(face, u - w / 2 - 0.18, z - 0.14, u + w / 2 + 0.18, z, d, d + 0.24, moldura)
    # rendilhado: montante, dois arcos menores e um óculo
    tubo([face.p(u, z, d + 0.06), face.p(u, z + mola, d + 0.06)], 0.035, moldura)
    if not BAIXO:
        for s in (-1, 1):
            tubo([face.p(u + s * w / 4 + a, z + b, d + 0.06) for a, b in ogiva(w / 2, mola)[1:-1]], 0.03, moldura)
        r = w * 0.15
        cz = z + mola + w * 0.53
        if cz + r < topo:
            tubo([face.p(u + r * math.cos(i * math.tau / 16), cz + r * math.sin(i * math.tau / 16), d + 0.06) for i in range(16)], 0.03, moldura, True)
    for k in range(1, int(mola / 0.45) + 1):
        tubo([face.p(u - w / 2, z + k * 0.45, d + 0.045), face.p(u + w / 2, z + k * 0.45, d + 0.045)], 0.012, FERRO)
    for s in (-0.25, 0.25):
        tubo([face.p(u + s * w, z, d + 0.045), face.p(u + s * w, z + mola, d + 0.045)], 0.012, FERRO)


def caixa_face(face, u0, z0, u1, z1, d0, d1, mat, uv=1.6):
    return face.prisma([(u0, z0), (u1, z0), (u1, z1), (u0, z1)], d0, d1, mat, uv)


def rosacea(face, u, z, r, vidros, d=0.0):
    def circ(raio, cu=u, cz=z, n=40, dd=d + 0.09):
        return [face.p(cu + raio * math.cos(i * math.tau / n), cz + raio * math.sin(i * math.tau / n), dd) for i in range(n)]
    for i in range(12):
        a, b = i * math.tau / 12, (i + 1) * math.tau / 12
        pts = [(u, z)] + [(u + r * math.cos(a + (b - a) * k / 4), z + r * math.sin(a + (b - a) * k / 4)) for k in range(5)]
        face.prisma(pts, d - 0.05, d + 0.02 + (i % 2) * 0.004, vidros[i % len(vidros)])
        tubo([face.p(u, z, d + 0.07), face.p(u + r * math.cos(a), z + r * math.sin(a), d + 0.07)], 0.035, CANTARIA)
        tubo(circ(r * 0.17, u + r * 0.73 * math.cos(a + 0.26), z + r * 0.73 * math.sin(a + 0.26), 14), 0.028, CANTARIA, True)
    tubo(circ(r), 0.14, CANTARIA, True)
    tubo(circ(r + 0.22), 0.07, CANTARIA, True)
    tubo(circ(r * 0.3), 0.06, CANTARIA, True)


def pinaculo(x, y, z, s=1.0):
    caixa(x - 0.2 * s, y - 0.2 * s, z, x + 0.2 * s, y + 0.2 * s, z + 0.6 * s, CANTARIA)
    cone(x, y, z + 0.6 * s, 0.34 * s, 0.02, 1.5 * s, CANTARIA, 4)
    for k in (0.35, 0.65):
        cone(x, y, z + (0.6 + 1.5 * k) * s, 0.34 * (1 - k) * s + 0.09 * s, 0.03, 0.14 * s, CANTARIA, 4, giro=0)
    cone(x, y, z + 2.05 * s, 0.09 * s, 0.09 * s, 0.12 * s, CANTARIA, 8)


def contraforte(face, u, altura):
    for z0, z1, prof, larg in ((0, altura * 0.42, 1.0, 0.75), (altura * 0.42, altura * 0.75, 0.7, 0.65), (altura * 0.75, altura, 0.45, 0.55)):
        caixa_face(face, u - larg / 2, z0, u + larg / 2, z1, 0, prof, PEDRA)
        caixa_face(face, u - larg / 2 - 0.06, z1 - 0.12, u + larg / 2 + 0.06, z1 + 0.04, 0, prof + 0.09, CANTARIA)
    p = face.p(u, 0, 0.3)
    pinaculo(p[0], p[1], altura, 0.8)


def luz(tipo, pos, energia, cor=(1, 0.55, 0.22), tam=0.2, alvo=None):
    l = bpy.data.lights.new("luz", tipo)
    l.energy, l.color = energia, cor
    if tipo == "POINT":
        l.shadow_soft_size = tam
    elif tipo == "AREA":
        l.size = tam
    o = bpy.data.objects.new("luz", l)
    o.location = pos
    if alvo:
        o.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    cena.collection.objects.link(o)
    return o


def vela(x, y, z, h=0.22):
    cone(x, y, z, 0.035, 0.032, h, CERA, 12)
    cone(x, y, z + h + 0.015, 0.018, 0.001, 0.08, CHAMA, 8)


# ---------- fachada ----------
def fachada():
    L, P, H = 36.0, 24.0, 10.4  # largura, profundidade, altura da parede (3 andares + embasamento)
    AV = 3.0                    # avanço do corpo central (linha 8 do mapa)
    BASE = 0.9
    frente = Face(0, 0, (0, -1))

    caixa(0, 0, 0, L, P, H, PEDRA, 2.4)
    caixa(9, -AV, 0, 27, 0, H + 0.6, PEDRA, 2.4)
    for a, b, y in ((0, 9, 0), (27, 36, 0), (9, 27, -AV)):
        caixa(a - 0.15, y - 0.25, 0, b + 0.15, y + 0.3, BASE, CANTARIA)
        for z in (BASE + 3.4, BASE + 6.8):
            caixa(a, y - 0.14, z - 0.1, b, y + 0.2, z + 0.1, CANTARIA)
        caixa(a - 0.2, y - 0.3, H - 0.1, b + 0.2, y + 0.3, H + 0.2, CANTARIA)
        x = a + 0.3
        while x < b:  # dentículos
            caixa(x, y - 0.24, H - 0.34, x + 0.18, y, H - 0.1, CANTARIA)
            x += 0.5

    def fileira(face, us, alturas=(BASE + 0.45, BASE + 3.85, BASE + 7.25), w=1.3):
        for i, z in enumerate(alturas):
            for u in us:
                janela(face, u, z, w, 1.6 - i * 0.12, random.choices([*LUZ_JANELA, VIDRO_FRIO], (2, 2, 2, 5))[0])

    fileira(frente, (2.6, 6.2, 29.8, 33.4))
    centro = Face(0, -AV, (0, -1))
    fileira(centro, (11.4, 14.2, 21.8, 24.6))
    fileira(centro, (18,), (BASE + 6.0,), 2.4)
    for u in (4.4, 31.6):
        contraforte(frente, u, 8.6)
    for u in (9.35, 12.8, 15.7, 20.3, 23.2, 26.65):
        contraforte(centro, u, 9.4 if u in (15.7, 20.3) else 8.8)
    for lado, x, n in (("o", 0, (-1, 0)), ("l", L, (1, 0))):
        f = Face(x, 0, n)
        s = -1 if lado == "o" else 1
        fileira(f, [s * u for u in (6, 11, 16, 21)])
        for u in (8.5, 18.5):
            contraforte(f, s * u, 8.6)

    # porta principal em arquivoltas
    for i, (w, d) in enumerate(((4.2, 0.45), (3.6, 0.33), (3.0, 0.21))):
        arco = [(18 + a, 0.45 + b) for a, b in ogiva(w, 2.5, 16)]
        tubo([centro.p(u, v, d) for u, v in arco], 0.2 - i * 0.02, CANTARIA)
    centro.prisma([(18 + a, 0.45 + b) for a, b in ogiva(2.7, 2.5, 16)], 0, 0.08, MADEIRA)
    for k in range(-6, 7):
        u = 18 + k * 0.2
        tubo([centro.p(u, 0.45, 0.1), centro.p(u, 3.0 + (1.35 - abs(k * 0.2)) * 1.2, 0.1)], 0.008, FERRO)
    for z in (1.0, 2.0, 3.0):
        for s in (-1, 1):
            tubo([centro.p(18 + s * 1.3, z, 0.13), centro.p(18 + s * 0.3, z, 0.13)], 0.035, FERRO)
    for i in range(4):
        caixa(15.4 - i * 0.35, -AV - 0.9 - i * 0.4, 0, 20.6 + i * 0.35, -AV - 0.5 - i * 0.4, 0.45 - i * 0.11, CANTARIA)
    caixa(15.4, -AV - 0.5, 0, 20.6, -AV, 0.45, CANTARIA)
    for x in (15.2, 20.8):
        p = (x, -AV - 0.75, 2.7)
        tubo([(x, -AV - 0.1, 3.3), (x, -AV - 0.75, 3.3), (x, -AV - 0.75, 3.0)], 0.035, FERRO)
        cone(p[0], p[1], p[2] - 0.22, 0.12, 0.17, 0.4, LUZ_JANELA[0], 6)
        cone(p[0], p[1], p[2] + 0.18, 0.25, 0.02, 0.28, FERRO, 6)
        luz("POINT", (x, -AV - 1.1, 2.6), 90)

    # telhados: águas íngremes + empena central com rosácea
    def telhado_x(x0, x1, y0, y1, z, h):
        m = (y0 + y1) / 2
        v = [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (x0 + 2.5, m, z + h), (x1 - 2.5, m, z + h)]
        objeto("telhado", v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], TELHA, 2.2)
        tubo([v[4], v[5]], 0.14, FERRO)
        x = x0 + 2.5
        while x <= x1 - 2.5:
            cone(x, m, z + h, 0.09, 0.01, 0.6, FERRO, 4)
            x += 0.9

    telhado_x(-0.4, L + 0.4, -0.45, P + 0.4, H + 0.15, 9.5)

    def empena(x0, x1, y, z, h, fundo, rosa=0.0):
        m = (x0 + x1) / 2
        f = Face(0, y, (0, -1))
        f.prisma([(x0, z), (x1, z), (m, z + h)], -0.5, 0, PEDRA, 2.4)
        v = [(x0 - 0.3, y + 0.05, z), (m, y + 0.05, z + h + 0.2), (x1 + 0.3, y + 0.05, z),
             (x0 - 0.3, fundo, z), (m, fundo, z + h + 0.2), (x1 + 0.3, fundo, z)]
        objeto("aguas", v, [(0, 3, 4, 1), (1, 4, 5, 2)], TELHA, 2.2)
        for s, x in ((1, x0), (-1, x1)):
            tubo([f.p(x - s * 0.3, z, 0.12), f.p(m, z + h + 0.25, 0.12)], 0.17, CANTARIA)
            for k in range(1, 9):  # crochês
                t = k / 9
                cone(x - s * 0.3 + (m - x + s * 0.3) * t, y - 0.12, z + 0.1 + (h + 0.15) * t, 0.13, 0.02, 0.36, CANTARIA, 4)
            pinaculo(x, y + 0.1, z, 0.9)
        pinaculo(m, y - 0.05, z + h - 0.2, 0.9)
        if rosa:
            rosacea(f, m, z + h * 0.36, rosa, LUZ_JANELA[:2] + [VITRAL[0]], 0.02)

    empena(12.8, 23.2, -AV, H + 0.6, 8.6, 9, 1.9)
    for x0, x1 in ((3.0, 7.0), (29.0, 33.0)):
        empena(x0, x1, -0.05, H + 0.2, 3.8, 6)
        janela(frente, (x0 + x1) / 2, H + 0.7, 0.9, 0.9, LUZ_JANELA[1], d=0.07)

    # torres
    for x in (0, L):
        cone(x, 0, 0, 2.75, 2.75, BASE, CANTARIA, 8)
        cone(x, 0, BASE, 2.5, 2.5, 13.6, PEDRA, 8, 2.4)
        for z in (BASE + 3.4, BASE + 6.8, BASE + 10.2, BASE + 13.4):
            cone(x, 0, z - 0.1, 2.68, 2.68, 0.25, CANTARIA, 8)
        cone(x, 0, 14.75, 2.95, 0.04, 10.5, TELHA, 8, 2.2)
        cone(x, 0, 25.1, 0.05, 0.02, 1.4, FERRO, 6)
        tubo([(x - 0.35, 0, 26), (x + 0.35, 0, 26)], 0.03, FERRO)
        ap = 2.5 * math.cos(math.pi / 8)
        for i in range(8):
            a = i * math.tau / 8
            n = (math.cos(a), math.sin(a))
            f = Face(x + n[0] * ap, n[1] * ap, n)
            if n[1] < 0.5 and not (n[0] * (18 - x) > 0.5 and n[1] > -0.5):
                for k, z in enumerate((BASE + 0.6, BASE + 4.0, BASE + 7.4, BASE + 10.6)):
                    janela(f, 0, z, 0.75, 1.3, random.choice([LUZ_JANELA[1], VIDRO_FRIO, VIDRO_FRIO]))
            c = a + math.pi / 8
            pinaculo(x + 2.6 * math.cos(c), 2.6 * math.sin(c), 14.5, 0.55)

    for x in (9.5, 26.5):
        caixa(x - 0.5, 14, H + 3, x + 0.5, 15.4, H + 12, PEDRA)
        caixa(x - 0.65, 13.85, H + 12, x + 0.65, 15.55, H + 12.35, CANTARIA)
        for y in (14.35, 15.05):
            cone(x, y, H + 12.35, 0.24, 0.18, 0.8, CANTARIA, 8)

    # terreno, caminho, grade e árvores secas
    caixa(-80, -80, -0.5, 116, 80, 0, material("terra", (0.012, 0.014, 0.01), 0.95))
    caixa(15.6, -34, 0, 20.4, -AV - 2, 0.04, CALCADA, 2.5)
    x = -6.0
    while x <= 42:
        if not 15.4 < x < 20.6:
            caixa(x - 0.025, -15.02, 0, x + 0.025, -14.98, 1.7, FERRO)
            cone(x, -15, 1.7, 0.07, 0.005, 0.22, FERRO, 4)
        x += 0.22
    for a, b in ((-6, 15.4), (20.6, 42)):
        for z in (0.25, 1.5):
            tubo([(a, -15, z), (b, -15, z)], 0.035, FERRO)
    for x in (15.2, 20.8):
        caixa(x - 0.4, -15.4, 0, x + 0.4, -14.6, 2.6, PEDRA)
        pinaculo(x, -15, 2.6, 0.9)

    def galho(p, d, comp, r, nivel):
        fim = p + d * comp
        meio = p.lerp(fim, 0.5) + Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.5, 0.5))) * comp * 0.12
        tubo([tuple(p), tuple(meio), tuple(fim)], r, FERRO if nivel < 1 else MADEIRA)
        if nivel > 0:
            for _ in range(3):
                nd = (d + Vector((random.uniform(-1, 1), random.uniform(-1, 1), random.uniform(-0.3, 0.8)))).normalized()
                galho(fim, nd, comp * 0.72, r * 0.55, nivel - 1)

    for x, y in ((-6, -8), (42, -6), (-9, 9), (45, 12)):
        galho(Vector((x, y, 0)), Vector((0, 0, 1)), 4.2, 0.42, 4)

    # céu, lua e neblina
    mundo = bpy.data.worlds.new("ceu")
    cena.world = mundo
    mundo.use_nodes = True
    nt = mundo.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ruido = nt.nodes.new("ShaderNodeTexNoise")
    ruido.inputs["Scale"].default_value = 3.0
    ruido.inputs["Detail"].default_value = 9
    mapa = nt.nodes.new("ShaderNodeMapping")
    mapa.inputs["Scale"].default_value = (1, 1, 3)
    rampa = nt.nodes.new("ShaderNodeValToRGB")
    rampa.color_ramp.elements[0].position = 0.42
    rampa.color_ramp.elements[0].color = (0.012, 0.018, 0.045, 1)
    rampa.color_ramp.elements[1].position = 0.75
    rampa.color_ramp.elements[1].color = (0.11, 0.13, 0.22, 1)
    nt.links.new(tc.outputs["Generated"], mapa.inputs["Vector"])
    nt.links.new(mapa.outputs["Vector"], ruido.inputs["Vector"])
    nt.links.new(ruido.outputs["Fac"], rampa.inputs["Fac"])
    nt.links.new(rampa.outputs["Color"], bg.inputs["Color"])

    cone_lua = bpy.data.meshes.new("lua")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=5)
    bm.to_mesh(cone_lua)
    bm.free()
    cone_lua.materials.append(material("lua", (0, 0, 0), emissao=(0.75, 0.8, 0.95), forca=3))
    lua = bpy.data.objects.new("lua", cone_lua)
    lua.location = (-16, 120, 55)
    cena.collection.objects.link(lua)

    sol = luz("SUN", (0, 0, 30), 2.6, (0.5, 0.6, 0.95), alvo=(14, 16, 8))
    sol.data.angle = 0.02
    luz("AREA", (44, -30, 14), 1800, (0.35, 0.4, 0.85), 12, alvo=(18, 0, 8))
    for x in (3, 33):
        luz("POINT", (x, -5, 0.4), 60, (0.35, 0.45, 0.9))

    nev = bpy.data.materials.new("neblina")
    nev.use_nodes = True
    nt = nev.node_tree
    nt.nodes.remove(nt.nodes["Principled BSDF"])
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Color"].default_value = (0.5, 0.6, 0.85, 1)
    vol.inputs["Density"].default_value = 0.012
    nt.links.new(vol.outputs["Volume"], nt.nodes["Material Output"].inputs["Volume"])
    caixa(-40, -35, 0, 76, 45, 1.6, nev)

    return (6.5, -37, 2.0), (18.6, 0, 11.6), 28


# ---------- hall ----------
def hall():
    X0, X1, Y0, Y1, H = 9.0, 27.0, 0.0, 15.0, 8.2  # pé-direito duplo
    GAL = 3.8                                      # altura da galeria
    cx = 18.0
    for i in range(15):
        for j in range(13):
            x, y = X0 + i * 1.2, Y0 + j * 1.2
            caixa(x, y, -0.1, min(x + 1.2, X1), min(y + 1.2, Y1), 0, MARMORE if (i + j) % 2 else MARMORE_N, 2.4)
    caixa(X0 - 0.3, Y0 - 0.3, -0.1, X0, Y1, H, PEDRA)
    caixa(X1, Y0 - 0.3, -0.1, X1 + 0.3, Y1, H, PEDRA)
    caixa(X0, Y1, -0.1, X1, Y1 + 0.3, H, PEDRA)
    caixa(X0, Y0 - 0.3, -0.1, X1, Y0, H, PEDRA)
    caixa(X0, Y0, H, X1, Y1, H + 0.2, TABUA, 2)

    paredes = (Face(X0, 0, (1, 0)), Face(X1, 0, (-1, 0)), Face(0, Y1, (0, -1)))
    trechos = ((-Y1, -Y0), (Y0, Y1), (X0, X1))  # u ao longo de cada face
    for f, (a, b) in zip(paredes, trechos):
        a, b = min(a, b), max(a, b)
        if f is paredes[0]:
            a, b = -Y1, -Y0
        if f is paredes[2]:
            a, b = X0, X1
        caixa_face(f, a, 0, b, 2.3, 0, 0.08, MADEIRA)
        caixa_face(f, a, 2.3, b, 2.45, 0, 0.18, MADEIRA)
        caixa_face(f, a, 0, b, 0.2, 0, 0.16, MADEIRA)
        u = a + 0.55
        while u < b - 0.4:  # painéis ogivais do lambril
            tubo([f.p(u + p, 0.4 + q, 0.11) for p, q in ogiva(0.7, 1.15)], 0.028, MADEIRA, True)
            u += 0.9

    # arcos estruturais, colunas e nervuras do teto
    for y in (0.2, 5.2, 10.2, 14.8):
        f = Face(0, y, (0, -1))
        for x in (X0 + 0.35, X1 - 0.35):
            cone(x, y, 0, 0.34, 0.34, 0.35, CANTARIA, 8)
            for dx, dy in ((0.14, 0), (-0.14, 0), (0, 0.14), (0, -0.14)):
                cone(x + dx, y + dy, 0.3, 0.11, 0.11, 5.0, CANTARIA, 16)
            cone(x, y, 5.25, 0.27, 0.42, 0.3, CANTARIA, 8)
        meio = (X1 - X0) / 2 - 0.35
        for s in (-1, 1):
            pts = [(cx + s * meio * math.cos(t * math.pi / 40), 5.5 + (H - 5.55) * math.sin(t * math.pi / 40) ** 0.8) for t in range(0, 19)]
            pts.append((cx, H - 0.05))
            tubo([(u, y, v) for u, v in pts], 0.16, CANTARIA)
    for y0, y1 in ((0.2, 5.2), (5.2, 10.2), (10.2, 14.8)):
        for a, b in (((X0 + 0.35, y0), (X1 - 0.35, y1)), ((X0 + 0.35, y1), (X1 - 0.35, y0))):
            pts = []
            for k in range(25):
                t = k / 24
                pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 5.5 + (H - 5.55) * math.sin(math.pi * t) ** 0.7))
            tubo(pts, 0.08, CANTARIA)
    tubo([(cx, Y0, H - 0.06), (cx, Y1, H - 0.06)], 0.1, CANTARIA)

    # vitrais no fundo e janelas laterais
    fundo = paredes[2]
    for u, w, z, mola in ((cx, 2.6, GAL + 0.5, 1.9), (cx - 3.2, 1.3, GAL + 0.5, 1.6), (cx + 3.2, 1.3, GAL + 0.5, 1.6)):
        fundo.prisma([(u + a, z + b) for a, b in ogiva(w, mola)], 0, 0.03, VITRAL[1])
        passo = 0.32
        for j in range(int((mola + w * 0.6) / (passo * 0.75))):
            for i in range(int(w / passo) + 1):
                pu, pv = u - w / 2 + i * passo + (j % 2) * passo / 2, z + 0.25 + j * passo * 0.75
                topo = mola + math.sqrt(max(0, w * w - (abs(pu - u) + passo / 2 + w / 2) ** 2)) - 0.15
                if abs(pu - u) < w / 2 - passo / 2 and pv - z < topo:
                    r = passo * 0.46
                    fundo.prisma([(pu, pv - r * 1.4), (pu + r, pv), (pu, pv + r * 1.4), (pu - r, pv)], 0.03, 0.036, random.choice(VITRAL))
        janela(fundo, u, z, w, mola, VITRAL[1], d=-0.02)
        luz("AREA", (u, Y1 - 0.5, z + 1.6), 70 * w, (0.35, 0.4, 1.0), w, alvo=(u, 7, 0))
    for f, s in ((paredes[0], -1), (paredes[1], 1)):
        for y in (2.7, 7.7, 12.5):
            janela(f, s * y, 3.0 if y < 9 else GAL + 0.5, 1.2, 1.5, VIDRO_FRIO)

    # galeria no fundo e escada central
    caixa(X0, 11.4, GAL - 0.3, X1, Y1, GAL, MADEIRA)
    caixa(X0, 11.3, GAL - 0.45, X1, 11.45, GAL + 0.05, MADEIRA)
    for x in (12.2, 15.3, 20.7, 23.8):
        cone(x, 11.5, 0, 0.2, 0.2, GAL - 0.4, MADEIRA, 8)
        for s in (-1, 1):
            tubo([(x, 11.5, 2.4), (x + s * 0.4, 11.5, 3.1), (x + s * 1.1, 11.5, GAL - 0.4)], 0.07, MADEIRA)

    def balaustre(x, y, z):
        cone(x, y, z, 0.045, 0.028, 0.45, MADEIRA, 8)
        cone(x, y, z + 0.45, 0.028, 0.045, 0.45, MADEIRA, 8)

    x = X0 + 0.3
    while x < X1:
        if abs(x - cx) > 2:
            balaustre(x, 11.45, GAL)
        x += 0.28
    for a, b in ((X0, cx - 2), (cx + 2, X1)):
        tubo([(a, 11.45, GAL + 0.93), (b, 11.45, GAL + 0.93)], 0.075, MADEIRA)

    N, Y_INI, Y_FIM = 22, 4.4, 11.3
    piso = (Y_FIM - Y_INI) / N
    for i in range(N):
        t = i / N
        meia = 1.85 + 0.9 * (1 - t) ** 3
        y, z = Y_INI + i * piso, (i + 1) * GAL / N
        caixa(cx - meia, y, 0, cx + meia, y + piso, z - 0.05, MADEIRA)
        caixa(cx - meia - 0.05, y - 0.05, z - 0.05, cx + meia + 0.05, y + piso, z, TABUA)
        caixa(cx - 0.9, y - 0.06, z, cx + 0.9, y + piso, z + 0.012, VELUDO)
        caixa(cx - 0.9, y - 0.065, z - GAL / N, cx + 0.9, y - 0.05, z, VELUDO)
        for s in (-1, 1):
            balaustre(cx + s * (meia - 0.12), y + piso / 2, z)
    for s in (-1, 1):
        pts = [(cx + s * (1.73 + 0.9 * (1 - i / N) ** 3), Y_INI + (i + 0.5) * piso, (i + 1) * GAL / N + 0.93) for i in range(N)]
        tubo(pts + [(cx + s * 2, 11.45, GAL + 0.93)], 0.075, MADEIRA)
        x, y = pts[0][0], Y_INI
        caixa(x - 0.17, y - 0.17, 0, x + 0.17, y + 0.17, 1.35, MADEIRA)
        cone(x, y, 1.35, 0.24, 0.16, 0.1, MADEIRA, 8)
        for k in range(3):
            a = k * math.tau / 3
            tubo([(x, y, 1.45), (x + 0.2 * math.cos(a), y + 0.2 * math.sin(a), 1.55), (x + 0.22 * math.cos(a), y + 0.22 * math.sin(a), 1.7)], 0.018, LATAO)
            vela(x + 0.22 * math.cos(a), y + 0.22 * math.sin(a), 1.7)
        luz("POINT", (x, y - 0.3, 2.1), 30)

    # tapete, lustre, candelabros, armaduras de parede
    caixa(cx - 1.3, 0.4, 0, cx + 1.3, 4.3, 0.015, VELUDO)
    for dx in (-1.3, 1.22):
        caixa(cx + dx, 0.4, 0.015, cx + dx + 0.08, 4.3, 0.02, LATAO)

    def aro(x, y, z, r, n):
        tubo([(x + r * math.cos(i * math.tau / 40), y + r * math.sin(i * math.tau / 40), z) for i in range(40)], 0.04, FERRO, True)
        for i in range(n):
            a = i * math.tau / n
            px, py = x + r * math.cos(a), y + r * math.sin(a)
            vela(px, py, z + 0.04)
            tubo([(px, py, z), (x, y, z + 1.2)], 0.012, FERRO)

    LY, LZ = 5.2, 5.1
    aro(cx, LY, LZ, 1.35, 16)
    aro(cx, LY, LZ + 0.6, 0.7, 8)
    tubo([(cx, LY, LZ + 1.2), (cx, LY, H)], 0.03, FERRO)
    luz("POINT", (cx, LY, LZ + 0.45), 650, tam=0.9)

    for x, s in ((X0 + 0.25, 1), (X1 - 0.25, -1)):
        for y in (2.7, 7.7):
            tubo([(x, y, 2.6), (x + s * 0.35, y, 2.6), (x + s * 0.4, y, 2.8)], 0.025, FERRO)
            for dy in (-0.18, 0, 0.18):
                vela(x + s * 0.4, y + dy, 2.82)
            tubo([(x + s * 0.4, y - 0.18, 2.8), (x + s * 0.4, y + 0.18, 2.8)], 0.025, FERRO)
            luz("POINT", (x + s * 0.65, y, 3.1), 55)
    for x in (13.6, 22.4):
        fundo.prisma([(x + a, b) for a, b in ogiva(1.7, 2.1)], 0.02, 0.09, MADEIRA)
        tubo([fundo.p(x + a, b, 0.14) for a, b in ogiva(1.8, 2.1)], 0.11, CANTARIA)
        tubo([fundo.p(x, 0, 0.11), fundo.p(x, 2.1, 0.11)], 0.015, FERRO)
        luz("POINT", (x, Y1 - 1.6, 2.6), 45)
    for y in (5.2, 10.2):
        for x, s in ((X0 + 0.45, 1), (X1 - 0.45, -1)):
            f = Face(x, y, (s, 0))
            f.prisma([(-0.35, 4.9), (0.35, 4.9), (0.35, 3.0), (0, 2.6), (-0.35, 3.0)], 0.02, 0.05, ROXO)
            tubo([f.p(-0.45, 4.92, 0.05), f.p(0.45, 4.92, 0.05)], 0.025, LATAO)

    mundo = bpy.data.worlds.new("vazio")
    cena.world = mundo
    luz("AREA", (cx, 1.0, 6.0), 190, (0.45, 0.5, 0.8), 5, alvo=(cx, 9, 1))
    return (cx + 3.6, 0.45, 2.3), (cx - 0.9, 9.5, 3.0), 19


if __name__ == "__main__":
    pos, alvo, lente = {"fachada": fachada, "hall": hall}[CENA]()
    cam = bpy.data.cameras.new("cam")
    cam.lens = lente
    co = bpy.data.objects.new("cam", cam)
    co.location = pos
    co.rotation_euler = (Vector(alvo) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
    cena.collection.objects.link(co)
    cena.camera = co

    r = cena.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y = LARGURA, LARGURA * 9 // 16
    cena.cycles.device = "CPU"
    cena.cycles.samples = AMOSTRAS
    cena.cycles.use_denoising = True
    cena.cycles.max_bounces = 6
    cena.view_settings.view_transform = "AgX"
    cena.view_settings.look = "AgX - Medium High Contrast"
    saida = RAIZ / "renders"
    saida.mkdir(exist_ok=True)
    r.filepath = str(saida / f"{CENA}.png")
    bpy.ops.render.render(write_still=True)
    print("OK", r.filepath, "objetos:", len(cena.objects))

    if "--glb" in args:
        for o in list(cena.objects):  # a neblina é só para o render
            if o.type == "MESH" and o.data.materials and o.data.materials[0].name == "neblina":
                bpy.data.objects.remove(o)
        destino = RAIZ / "modelos"
        destino.mkdir(exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(destino / f"{CENA}.glb"), export_apply=True, export_lights=True, export_cameras=True)
        print("GLB", destino / f"{CENA}.glb")
