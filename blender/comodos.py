"""Mansão completa por dentro: porão, térreo, 1º andar e sótão.

Uso: blender -b --factory-startup -P comodos.py -- casa [amostras] [largura] [--render id,id|todos] [--glb] [--jogo destino] [--dados arquivo.json]
A planta, as portas e as escadas são lidas de src/world/mansion/Layout.ts; o porão só existe aqui.
"""
import math, pathlib, random, re, sys
import bmesh
import bpy
from mathutils import Vector

RAIZ = pathlib.Path(__file__).parent
sys.path.insert(0, str(RAIZ))
sys.dont_write_bytecode = True
import mansao as m
from mansao import caixa, cone, tubo, ogiva, Face, objeto, janela, luz, vela, material, texturizado

cena = m.cena
random.seed(11)
ALT, PE = 3.4, 3.2  # altura entre andares e pé-direito

# ---------- planta ----------
ts = (RAIZ.parent / "src/world/mansion/Layout.ts").read_text()
mapa = {n: re.findall(r'"([^"]+)"', re.search(rf"export const {n} = \[(.*?)\]", ts, re.S)[1]) for n in ("BASEMENT", "GROUND", "FIRST", "SECOND")}
ANDARES = {-1: mapa["BASEMENT"], 0: mapa["GROUND"], 1: mapa["FIRST"], 2: mapa["SECOND"]}
ABERTURAS = {}
for f, a, b, c, d, tipo in re.findall(r'floor: (-?\d), a: \[(\d+), (\d+)\], b: \[(\d+), (\d+)\], kind: "(\w+)"', ts):
    ABERTURAS[(int(f), frozenset({(int(a), int(b)), (int(c), int(d))}))] = tipo
ESCADAS = {}
for f, celulas, dc, dr in re.findall(r'fromFloor: (-?\d), cells: \[(.*?)\], dir: \[(-?\d), (-?\d)\]', ts):
    ESCADAS[int(f)] = ([(int(c), int(r)) for c, r in re.findall(r"\[(\d+), (\d+)\]", celulas)], (int(dc), int(dr)))

PREFIXO = {-1: "porao", 0: "terreo", 1: "andar1", 2: "sotao"}
NOMES = {
    -1: dict(V="adega", M="caldeira", L="lavanderia", D="deposito", b="corredor", X="celas", Z="cripta", I="ritual", e="escada-porao"),
    0: dict(K="cozinha", J="jantar", L="estar", D="despensa", C="corredor", O="escritorio", H="hall", U="estufa", E="escadaria"),
    1: dict(G="hospedes", W="banheiro", B="biblioteca", c="corredor", P="quarto-principal", R="costura", F="escada-sotao"),
    2: dict(A="laboratorio", S="deposito", n="corredor", Q="quarto-bruxa", T="pocoes"),
}
PISO_PEDRA = set("KDHUWATVMLDbXZI")

# ---------- materiais ----------
PAPEL = {k: texturizado(f"papel_{k}", "decrepit_wallpaper", t, 0.8) for k, t in
         dict(vinho=(0.32, 0.1, 0.12), verde=(0.11, 0.22, 0.17), azul=(0.12, 0.15, 0.3), roxo=(0.2, 0.11, 0.3), cinza=(0.28, 0.25, 0.24)).items()}
COR_SALA = dict(J="vinho", L="verde", O="verde", C="cinza", H="roxo", E="roxo", G="azul", B="vinho", c="cinza", P="vinho",
                R="cinza", F="roxo", S="cinza", n="cinza", Q="roxo")
PEDRA_PORAO = texturizado("pedra_porao", "stone_brick_wall_001", (0.6, 0.55, 0.5), 1.6)
PISO_PORAO = texturizado("piso_porao", "cobblestone_floor_08", (0.55, 0.52, 0.5), 1.4)
TAPETE = texturizado("tapete", "velour_velvet", (0.3, 0.04, 0.05), 1.0, 0.95)
VERDE = texturizado("veludo_verde", "velour_velvet", (0.03, 0.16, 0.08), 1.0, 0.9)
VINHO = texturizado("veludo_vinho", "velour_velvet", (0.25, 0.015, 0.04), 1.0, 0.9)
LILAS = texturizado("veludo_roxo", "velour_velvet", (0.1, 0.03, 0.2), 1.0, 0.9)
LINHO = texturizado("linho", "velour_velvet", (0.75, 0.7, 0.6), 0.6, 0.95)
COBRE = material("cobre", (0.4, 0.14, 0.06), 0.35, 1)
LOUCA = material("louca", (0.65, 0.63, 0.57), 0.12)
AGUA = material("agua", (0.01, 0.025, 0.03), 0.03, 0.5)
ESPELHO = material("espelho", (0.3, 0.33, 0.36), 0.04, 1)
FOLHA = material("folha", (0.02, 0.11, 0.03), 0.6)
TERRA = material("terra_vaso", (0.03, 0.018, 0.01), 1)
OSSO = material("osso", (0.55, 0.46, 0.32), 0.6)
FOGO = material("fogo", (0, 0, 0), emissao=(1, 0.28, 0.03), forca=7)
POT = {k: material(f"pocao_{k}", (0.02, 0.02, 0.02), 0.08, emissao=c, forca=1.8) for k, c in
       dict(verde=(0.03, 0.7, 0.15), roxa=(0.35, 0.04, 0.8), ambar=(0.9, 0.35, 0.02)).items()}
LOMBADAS = [VINHO, VERDE, LILAS, m.MADEIRA, material("couro", (0.18, 0.08, 0.025), 0.6)]


# ---------- primitivas locais (frente do móvel = -Y; +Y encosta na parede) ----------
def bx(x, y, z, w, d, h, mat, uv=1.2):
    return caixa(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + h, mat, uv)


def cil(x, y, z, r, h, mat, r1=None, n=20):
    return cone(x, y, z, r, r if r1 is None else r1, h, mat, n, 1.0)


def esfera(x, y, z, r, mat, sx=1, sy=1, sz=1, n=12):
    n = min(n, 3 if sz < 0.3 else 6 if r > 0.15 else 4) if m.BAIXO else n
    v, f = [], []
    for j in range(n + 1):
        t = math.pi * j / n
        for i in range(n):
            a = math.tau * i / n
            v.append((x + r * sx * math.sin(t) * math.cos(a), y + r * sy * math.sin(t) * math.sin(a), z - r * sz * math.cos(t)))
    for j in range(n):
        for i in range(n):
            quad = (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
            f.append((quad[0], quad[2], quad[3]) if j == 0 else quad[:3] if j == n - 1 else quad)
    return objeto("esfera", v, f, mat, 1.0, suave=True)


def aro(x, y, z, r, e, mat, plano="xy"):
    lados = 14 if m.BAIXO else 28
    p = [(math.cos(i * math.tau / lados) * r, math.sin(i * math.tau / lados) * r) for i in range(lados)]
    return tubo([(x + a, y + b, z) if plano == "xy" else (x + a, y, z + b) for a, b in p], e, mat, True)


def pe(w, d, h, mat, x=0, y=0):
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = x + sx * (w / 2 - 0.08), y + sy * (d / 2 - 0.08)
            cil(px, py, 0, 0.035, h, mat, 0.045)
            esfera(px, py, h * 0.72, 0.06, mat)


def mesa(w, d, mat=None, h=0.8, x=0, y=0):
    mat = mat or m.MADEIRA
    bx(x, y, h - 0.04, w, d, 0.07, mat)
    bx(x, y, h - 0.16, w - 0.14, d - 0.14, 0.12, m.MADEIRA)
    pe(w, d, h - 0.05, m.MADEIRA, x, y)


def cadeira(x, y, costas, assento=None):
    """costas: +1 encosto em +Y, -1 encosto em -Y."""
    a = assento or VINHO
    bx(x, y, 0.43, 0.52, 0.5, 0.05, m.MADEIRA)
    bx(x, y, 0.48, 0.46, 0.44, 0.07, a)
    pe(0.52, 0.5, 0.43, m.MADEIRA, x, y)
    yb = y + costas * 0.22
    for sx in (-0.22, 0.22):
        cil(x + sx, yb, 0.45, 0.032, 0.95, m.MADEIRA)
        cone(x + sx, yb, 1.4, 0.05, 0.003, 0.16, m.MADEIRA, 8)
    bx(x, yb, 0.68, 0.34, 0.05, 0.5, a)
    tubo([(x + u, yb, 1.18 + v * 0.45) for u, v in ogiva(0.44, 0)[1:-1]], 0.03, m.MADEIRA)


def sofa(w, mat, x=0, y=0):
    bx(x, y, 0.15, w, 0.85, 0.3, mat)
    bx(x, y + 0.32, 0.35, w, 0.22, 0.75, mat)
    n = max(1, round((w - 0.4) / 0.75))
    for i in range(n):
        bx(x - (w - 0.4) / 2 + (i + 0.5) * (w - 0.4) / n, y - 0.07, 0.45, (w - 0.4) / n - 0.03, 0.66, 0.14, mat)
    for s in (-1, 1):
        bx(x + s * (w / 2 - 0.1), y, 0.45, 0.2, 0.85, 0.22, mat)
        tubo([(x + s * (w / 2 - 0.1), y - 0.42, 0.7), (x + s * (w / 2 - 0.1), y + 0.4, 0.7)], 0.12, mat)
        for dy in (-0.33, 0.33):
            esfera(x + s * (w / 2 - 0.12), y + dy, 0.08, 0.08, m.MADEIRA)
    tubo([(x - w / 2 + w * i / 20, y + 0.32, 1.1 + 0.18 * math.sin(math.pi * i / 20)) for i in range(21)], 0.05, m.MADEIRA)


def abrir(o):
    """Tira o fundo e as costas, que a estante esconde."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < -0.9 or f.normal.y > 0.9], context="FACES_ONLY")
    bm.to_mesh(o.data)
    bm.free()


def livros(w, z, y):
    x = -w / 2
    while x < w / 2 - 0.08:
        t, h = random.uniform(0.035, 0.085), random.uniform(0.22, 0.36)
        if random.random() < 0.07:
            x += 0.12
            continue
        livro = bx(x + t / 2, y, z, t, 0.22, h, random.choice(LOMBADAS))
        if m.BAIXO:
            abrir(livro)
        x += t + 0.004


def potes(w, z, y, mats):
    x = -w / 2 + 0.12
    while x < w / 2 - 0.1:
        mat, h = random.choice(mats), random.uniform(0.13, 0.28)
        if random.random() < 0.5:
            cil(x, y, z, 0.065, h, mat)
            cil(x, y, z + h, 0.035, 0.04, m.MADEIRA)
        else:
            esfera(x, y, z + 0.085, 0.09, mat)
            cil(x, y, z + 0.15, 0.022, 0.13, mat)
        x += random.uniform(0.2, 0.3)


def estante(w, tipo, h=2.6):
    bx(0, 0.2, 0, w, 0.04, h, m.MADEIRA)
    for s in (-1, 1):
        bx(s * w / 2, 0, 0, 0.08, 0.44, h, m.MADEIRA)
        pinha = (s * w / 2, -0.18, h + 0.08)
        cone(*pinha, 0.05, 0.003, 0.22, m.MADEIRA, 8)
    bx(0, 0, h, w + 0.16, 0.52, 0.1, m.MADEIRA)
    z = 0.08
    while z < h - 0.35:
        bx(0, 0, z, w, 0.42, 0.04, m.MADEIRA)
        livros(w - 0.14, z + 0.04, -0.02) if tipo == "livros" else potes(w - 0.14, z + 0.04, -0.02, tipo)
        z += 0.48


def armario(w):
    bx(0, 0, 0, w, 0.6, 2.3, m.MADEIRA)
    bx(0, 0, 2.3, w + 0.16, 0.7, 0.13, m.MADEIRA)
    bx(0, 0, 0, w + 0.1, 0.66, 0.14, m.MADEIRA)
    for s in (-1, 1):
        tubo([(s * w / 4 + u, -0.32, 0.3 + v) for u, v in ogiva(w / 2 - 0.2, 1.3)], 0.025, m.MADEIRA, True)
        esfera(s * 0.07, -0.34, 1.2, 0.035, m.LATAO)
        cone(s * w / 2, -0.2, 2.43, 0.07, 0.003, 0.3, m.MADEIRA, 4)


def bau(w, x=0, y=0):
    bx(x, y, 0, w, 0.55, 0.45, m.MADEIRA)
    v, f, n = [], [], 10
    for s in (-1, 1):
        v += [(x + s * w / 2, y + 0.275 * math.cos(math.pi * i / n), 0.45 + 0.18 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    f += [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)] + [tuple(range(n + 1)), tuple(range(n + 1, 2 * n + 2))]
    objeto("tampa", v, f, m.MADEIRA, 1.0)
    for s in (-0.3, 0.3):
        tubo([(x + s * w, y - 0.285, 0)] + [(x + s * w, y - 0.285 * math.cos(math.pi * i / n), 0.45 + 0.19 * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(x + s * w, y + 0.285, 0)], 0.025, m.FERRO)
    bx(x, y - 0.29, 0.34, 0.12, 0.03, 0.16, m.LATAO)


def caixote(s, x, y, z=0):
    bx(x, y, z, s, s, s, m.TABUA)
    for sx in (-1, 1):
        for sy in (-1, 1):
            bx(x + sx * s / 2, y + sy * s / 2, z, 0.07, 0.07, s + 0.02, m.MADEIRA)
    for zz in (0, s - 0.07):
        bx(x, y, z + zz, s + 0.04, s + 0.04, 0.07, m.MADEIRA)


def barril(x, y, z=0):
    cil(x, y, z, 0.35, 0.45, m.TABUA, 0.43)
    cil(x, y, z + 0.45, 0.43, 0.45, m.TABUA, 0.35)
    for h, r in ((0.06, 0.37), (0.32, 0.425), (0.58, 0.425), (0.84, 0.37)):
        aro(x, y, z + h, r, 0.018, m.FERRO)


def cama(w, coberta, dossel):
    bx(0, 0, 0.15, w + 0.2, 2.3, 0.3, m.MADEIRA)
    bx(0, 0, 0.45, w, 2.15, 0.28, LINHO)
    bx(0, -0.34, 0.69, w + 0.06, 1.5, 0.09, coberta)
    for s in (-1, 1):
        esfera(s * w / 4, 0.75, 0.82, 0.22, LINHO, 1.4, 0.9, 0.5)
    bx(0, 1.15, 0.2, w + 0.25, 0.14, 1.4, m.MADEIRA)
    tubo([(u, 1.08, 1.0 + v) for u, v in ogiva(w - 0.2, 0.3)], 0.05, m.MADEIRA)
    bx(0, -1.15, 0.12, w + 0.25, 0.12, 0.75, m.MADEIRA)
    for sx in (-1, 1):
        for y in (-1.15, 1.15):
            h = 2.6 if dossel else 1.75 if y > 0 else 1.0
            cil(sx * (w / 2 + 0.12), y, 0, 0.065, h, m.MADEIRA)
            cone(sx * (w / 2 + 0.12), y, h, 0.1, 0.003, 0.3, m.MADEIRA, 8)
    if dossel:
        for y in (-1.15, 1.15):
            tubo([(-w / 2 - 0.12, y, 2.6), (w / 2 + 0.12, y, 2.6)], 0.05, m.MADEIRA)
        for sx in (-1, 1):
            tubo([(sx * (w / 2 + 0.12), -1.15, 2.6), (sx * (w / 2 + 0.12), 1.15, 2.6)], 0.05, m.MADEIRA)
            for i in range(5):
                cil(sx * (w / 2 + 0.14), 1.05 - i * 0.09, 0.55, 0.085, 2.0, coberta, 0.04, 10)


def quadro(w, h, z=1.95, y=0.0):
    """Retrato com moldura ogival."""
    c = [(u, z - h / 2 + v) for u, v in ogiva(w, h - w * 0.87)]
    f = Face(0, y, (0, -1))
    f.prisma(c, -0.02, 0.02, material("tela", (0.012, 0.007, 0.006), 0.35))
    tubo([f.p(u, v, 0.05) for u, v in c], 0.05, m.LATAO, True)
    esfera(0, y - 0.03, z + h * 0.08, w * 0.15, OSSO, 0.85, 0.15, 1.15)
    esfera(0, y - 0.025, z - h * 0.2, w * 0.3, m.ROXO, 1, 0.1, 0.85)
    for s in (-1, 1):
        esfera(s * w * 0.05, y - 0.055, z + h * 0.1, 0.012, m.FERRO)


def castical(x, y, z):
    cil(x, y, z, 0.06, 0.02, m.LATAO)
    vela(x, y, z + 0.02)


def cranio(x, y, z):
    esfera(x, y, z + 0.11, 0.1, OSSO, 0.95, 1.05, 0.9)
    bx(x, y - 0.04, z, 0.11, 0.1, 0.07, OSSO)
    for s in (-1, 1):
        esfera(x + s * 0.038, y - 0.09, z + 0.11, 0.024, m.FERRO)


def vaso(s, x=0, y=0):
    cil(x, y, 0, 0.22 * s, 0.45 * s, COBRE, 0.32 * s)
    cil(x, y, 0.43 * s, 0.3 * s, 0.03, TERRA)
    for _ in range(int(14 * s) + 6):
        a, r = random.uniform(0, math.tau), random.uniform(0.1, 0.45) * s
        fim = (x + r * math.cos(a), y + r * math.sin(a), s * random.uniform(0.7, 1.5))
        tubo([(x, y, 0.45 * s), ((x + fim[0]) / 2, (y + fim[1]) / 2, fim[2]), fim], 0.008, FOLHA)
        for _ in range(3):
            esfera(fim[0] + random.uniform(-0.1, 0.1), fim[1] + random.uniform(-0.1, 0.1), fim[2] + random.uniform(-0.12, 0.05), 0.09 * s, FOLHA, 1, 0.6, 0.2, 7)


def caldeirao():
    esfera(0, 0, 0.62, 0.5, m.FERRO, 1, 1, 0.85, 18)
    aro(0, 0, 0.99, 0.4, 0.045, m.FERRO)
    cil(0, 0, 0.99, 0.38, 0.03, POT["verde"])
    for i in range(3):
        cil(0.38 * math.cos(i * 2.1), 0.38 * math.sin(i * 2.1), 0, 0.045, 0.4, m.FERRO)
    for _ in range(9):
        esfera(random.uniform(-0.25, 0.25), random.uniform(-0.25, 0.25), 1.03, random.uniform(0.025, 0.06), POT["verde"])
    for i in range(9):
        cone(0.28 * math.cos(i), 0.28 * math.sin(i), 0.02, 0.07, 0.003, random.uniform(0.15, 0.3), FOGO, 8)


def escada(passos=18):
    """Sobe de y=0 até y=9 (comprimento de 3 células)."""
    for i in range(passos):
        h, y = (i + 1) * ALT / passos, (i + 0.5) * 9 / passos
        bx(0, y, 0, 2.2, 0.5, h - 0.05, m.MADEIRA)
        bx(0, y - 0.02, h - 0.05, 2.3, 0.54, 0.05, m.TABUA)
        bx(0, y - 0.02, h, 1.0, 0.54, 0.012, VINHO)
        for s in (-1.05, 1.05):
            cil(s, y, h, 0.028, 0.9, m.MADEIRA)
    for s in (-1.05, 1.05):
        tubo([(s, 0.25, ALT / passos + 0.92), (s, 8.75, ALT + 0.92)], 0.06, m.MADEIRA)
        bx(s, 0.05, 0, 0.2, 0.2, 1.35, m.MADEIRA)
        esfera(s, 0.05, 1.45, 0.11, m.LATAO)


# ---------- casca: pisos, tetos, paredes, portas e janelas ----------
def XY(c, r):
    return c * 3.0, 24.0 - r * 3.0


def letra(f, c, r):
    g = ANDARES[f]
    return g[r][c] if 0 <= r < len(g) and 0 <= c < 12 else "."


def parede_mat(f, ch):
    if f < 0:
        return PEDRA_PORAO
    return PAPEL[COR_SALA[ch]] if ch in COR_SALA else m.PEDRA


def lado(f, ch, vizinho, ox, oy, normal, tipo, z):
    """Acabamento de uma célula de parede visto de dentro de uma sala."""
    face = Face(ox, oy, normal)
    mat = parede_mat(f, ch)

    def painel(u0, u1, z0, z1, mm=mat, d0=0.0, d1=0.1, uv=2.0):
        m.caixa_face(face, u0, z + z0, u1, z + z1, d0, d1, mm, uv)

    if tipo:  # vão com arco ogival
        porta = tipo == "door"
        if m.BAIXO:  # vãos nas medidas do jogo (MansionBuilder.ts)
            w, mola = (1.16, 1.9) if porta else (1.5, 1.7)
        else:
            w, mola = (1.5, 1.7) if porta else (2.2, 1.0)
        arco = ogiva(w, mola)
        painel(-1.5, -w / 2, 0, PE)
        painel(w / 2, 1.5, 0, PE)
        meio = arco[1:-1]
        face.prisma([(u, z + v) for u, v in meio] + [(w / 2, z + PE), (-w / 2, z + PE)], 0, 0.1, mat, 2.0)
        tubo([face.p(u, z + v, 0.13) for u, v in arco], 0.085, m.CANTARIA)
        if porta and m.BAIXO:  # a folha é do jogo; aqui só a bandeira acima dela
            face.prisma([(-w / 2, z + 2.25)] + [(u, z + v) for u, v in arco if v > 2.25] + [(w / 2, z + 2.25)], 0, 0.05, m.MADEIRA)
        elif porta:  # folha aberta, encostada na parede
            face.prisma([(w / 2 + 0.05 + u + w / 4, z + v) for u, v in ogiva(w / 2, mola)], 0.11, 0.17, m.MADEIRA)
            esfera(*face.p(w / 2 + 0.15, z + 1.1, 0.2), 0.035, m.LATAO)
    else:
        painel(-1.5, 1.5, 0, PE)
        if vizinho == "." and f >= 0:
            janela(face, 0, z + 0.85, 1.0, 1.25, m.VIDRO_FRIO, d=0.12)
            for s in (-1, 1):
                for i in range(3):
                    cone(*face.p(s * (0.72 + i * 0.09), z + 0.25, 0.2), 0.09, 0.05, 2.65, VINHO, 10)
    vao = w / 2 + 0.05 if tipo else 0
    trechos = [(-1.5, -vao), (vao, 1.5)] if tipo else [(-1.5, 1.5)]
    for a, b in trechos:
        painel(a, b, 0, 0.18, m.MADEIRA, 0.1, 0.17, 1.2)
        painel(a, b, PE - 0.12, PE, m.MADEIRA, 0.1, 0.2, 1.2)
        if f >= 0 and ch in COR_SALA and vizinho != ".":
            painel(a, b, 0.18, 0.95, m.MADEIRA, 0.1, 0.13, 1.2)
            painel(a, b, 0.95, 1.04, m.MADEIRA, 0.1, 0.18, 1.2)
            u = a + 0.42
            while u < b - 0.3:
                if m.BAIXO:  # almofada chata no lugar do filete em tubo
                    face.prisma([(u + p, z + 0.25 + q) for p, q in ogiva(0.55, 0.15, 3)], 0.12, 0.145, m.MADEIRA)
                else:
                    tubo([face.p(u + p, z + 0.25 + q, 0.15) for p, q in ogiva(0.55, 0.15)], 0.018, m.MADEIRA, True)
                u += 0.75


def casca(f):
    z = f * ALT
    g = ANDARES[f]
    for r in range(len(g)):
        for c in range(12):
            ch = g[r][c]
            if ch == ".":
                continue
            x, y = XY(c, r)
            if ch != "v":
                piso = PISO_PORAO if f < 0 else (m.CALCADA if ch in "AT" else m.MARMORE_N if ch in "HW" else m.PEDRA) if ch in PISO_PEDRA and f >= 0 else m.TABUA
                caixa(x, y - 3, z - 0.1, x + 3, y, z, piso, 2.0)
            if not (f in ESCADAS and (c, r) in ESCADAS[f][0]):
                caixa(x, y - 3, z + PE, x + 3, y, z + PE + 0.08, m.TABUA if f >= 0 else PEDRA_PORAO, 2.0)
                bx(x + 1.5, y - 1.5, z + PE - 0.2, 0.18, 3, 0.2, m.MADEIRA)
            for dc, dr, ox, oy, normal in ((0, -1, x + 1.5, y, (0, -1)), (0, 1, x + 1.5, y - 3, (0, 1)),
                                           (-1, 0, x, y - 1.5, (1, 0)), (1, 0, x + 3, y - 1.5, (-1, 0))):
                viz = letra(f, c + dc, r + dr)
                if viz == ch:
                    continue
                tipo = ABERTURAS.get((f, frozenset({(c, r), (c + dc, r + dr)})))
                if {ch, viz} <= {"F", "v", "E"} and viz != ".":
                    continue
                lado(f, ch, viz, ox, oy, normal, tipo, z)


# ---------- mobília ----------
class Sala:
    def __init__(self, f, ch):
        self.f, self.ch, self.z = f, ch, f * ALT
        g = ANDARES[f]
        melhor = -1
        for ra in range(len(g)):
            for rb in range(ra, len(g)):
                for ca in range(12):
                    for cb in range(ca, 12):
                        if all(g[r][c] == ch for r in range(ra, rb + 1) for c in range(ca, cb + 1)):
                            a = (rb - ra + 1) * (cb - ca + 1) + (min(rb - ra, cb - ca) * 0.1 if ch == "R" else 0)
                            if a > melhor:
                                melhor, ret = a, (ca, cb + 1, ra, rb + 1)
        c0, c1, r0, r1 = ret
        self.x0, self.x1 = c0 * 3 + 0.12, c1 * 3 - 0.12
        self.y0, self.y1 = 24 - r1 * 3 + 0.12, 24 - r0 * 3 - 0.12
        self.w, self.d = self.x1 - self.x0, self.y1 - self.y0
        self.cx, self.cy = (self.x0 + self.x1) / 2, (self.y0 + self.y1) / 2
        self.vaos = []
        for (andar, par), _ in ABERTURAS.items():
            a, b = tuple(par)
            if andar == f and ch in (letra(f, *a), letra(f, *b)):
                self.vaos.append(((a[0] + b[0]) * 1.5 + 1.5, 24 - (a[1] + b[1]) * 1.5 - 1.5))
        self.luzes, self.esconderijos = [], []

    def por(self, x, y, fn, giro=0.0):
        """Executa fn em coordenadas locais e posiciona o resultado."""
        antes = set(cena.collection.objects)
        fn()
        novos = [o for o in cena.collection.objects if o not in antes]
        e = bpy.data.objects.new("movel", None)
        e["tipo"] = fn.__name__
        e.location, e.rotation_euler = (x, y, self.z), (0, 0, giro)
        cena.collection.objects.link(e)
        for o in novos:
            if o.parent is None:
                o.parent = e

    def luz(self, x, y, h, energia, cor=(1, 0.55, 0.22), tam=0.15):
        self.luzes.append(luz("POINT", (x, y, self.z + h), energia, cor, tam))

    def parede(self, lado_, t, w, d, fn):
        """Encosta um móvel na parede n/s/o/l, desviando de portas e arcos. t vai de 0 a 1."""
        horizontal = lado_ in "ns"
        comp, ini = (self.w, self.x0) if horizontal else (self.d, self.y0)
        for desvio in (0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2):
            u = ini + min(comp - w / 2 - 0.15, max(w / 2 + 0.15, t * comp + desvio))
            x = u if horizontal else (self.x0 + 0.16 + d / 2 if lado_ == "o" else self.x1 - 0.16 - d / 2)
            y = u if not horizontal else (self.y1 - 0.16 - d / 2 if lado_ == "n" else self.y0 + 0.16 + d / 2)
            if any(abs(vx - x) < (w / 2 + 0.7 if horizontal else d / 2 + 0.8) and abs(vy - y) < (d / 2 + 0.8 if horizontal else w / 2 + 0.7) for vx, vy in self.vaos):
                continue
            self.por(x, y, fn, {"n": 0, "o": math.pi / 2, "s": math.pi, "l": -math.pi / 2}[lado_])
            return (x, y)

    def esconder(self, ident, lado_, p, d):
        """Registra o móvel em p como esconderijo, com a saída à frente dele."""
        if not p:
            return print("SEM ESPAÇO", ident)
        dx, dy = {"n": (0, -1), "s": (0, 1), "o": (1, 0), "l": (-1, 0)}[lado_]
        recuo = max(0, d / 2 - 0.8)
        self.esconderijos.append((ident, (p[0] + dx * recuo, p[1] + dy * recuo), (p[0] + dx * (d / 2 + 0.6), p[1] + dy * (d / 2 + 0.6))))

    def lustre(self, x, y, energia=160):
        def fn():
            tubo([(0, 0, 2.55), (0, 0, PE)], 0.012, m.FERRO)
            for r, z, n in ((0.55, 2.35, 8), (0.28, 2.6, 4)):
                aro(0, 0, z, r, 0.022, m.FERRO)
                for i in range(n):
                    a = i * math.tau / n
                    vela(r * math.cos(a), r * math.sin(a), z + 0.02, 0.14)
                    tubo([(r * math.cos(a), r * math.sin(a), z), (0, 0, z + 0.3)], 0.006, m.FERRO)
        self.por(x, y, fn)
        self.luz(x, y, 2.45, energia, tam=0.5)

    def lanterna(self, x, y, energia=110):
        def fn():
            tubo([(0, 0, 2.45), (0, 0, PE)], 0.008, m.FERRO)
            cone(0, 0, 2.15, 0.08, 0.11, 0.25, m.LUZ_JANELA[0], 6)
            cone(0, 0, 2.4, 0.17, 0.01, 0.18, m.FERRO, 6)
        self.por(x, y, fn)
        self.luz(x, y, 2.0, energia)

    def tapete(self, w, d, x=None, y=None):
        x, y = self.cx if x is None else x, self.cy if y is None else y
        def fn():
            bx(0, 0, 0, w, d, 0.015, TAPETE, 1.0)
            for k in (0.12, 0.28):
                tubo([(-w / 2 + k, -d / 2 + k, 0.018), (w / 2 - k, -d / 2 + k, 0.018), (w / 2 - k, d / 2 - k, 0.018), (-w / 2 + k, d / 2 - k, 0.018)], 0.012, m.LATAO, True)
        self.por(x, y, fn)

    def lareira(self, lado_, t):
        def fn():
            for s in (-1, 1):
                bx(s * 0.95, 0, 0, 0.35, 0.5, 1.25, m.CANTARIA)
                cil(s * 0.95, -0.27, 0, 0.07, 1.2, m.CANTARIA)
            bx(0, -0.05, 1.25, 2.5, 0.65, 0.22, m.CANTARIA)
            bx(0, 0.22, 0, 1.6, 0.05, 1.25, m.FERRO)
            bx(0, -0.25, 0, 2.6, 1.0, 0.07, m.MARMORE_N)
            tubo([(u, -0.3, 0.45 + v * 0.55) for u, v in ogiva(1.5, 0.3)], 0.09, m.CANTARIA)
            for i in range(3):
                tubo([(-0.55, -0.1 + i * 0.09, 0.15 + i * 0.03), (0.55, 0.05 - i * 0.06, 0.18 + i * 0.03)], 0.065, m.MADEIRA)
            for i in range(14):
                cone(-0.46 + i * 0.07, random.uniform(-0.1, 0.05), 0.2, random.uniform(0.04, 0.08), 0.003, random.uniform(0.15, 0.45), FOGO, 8)
            quadro(1.0, 1.4, 2.3, 0.12)
            for s in (-0.95, 0.95):
                castical(s, -0.1, 1.47)
        p = self.parede(lado_, t, 2.7, 0.6, fn)
        if p:
            dx, dy = {"n": (0, -1), "s": (0, 1), "o": (1, 0), "l": (-1, 0)}[lado_]
            self.luz(p[0] + dx * 0.7, p[1] + dy * 0.7, 0.55, 90, (1, 0.33, 0.07), 0.35)


def corredor(s):
    def tapete_longo():
        bx(0, 0, 0, s.w - 1.2, 1.3, 0.015, TAPETE, 1.0)
    s.por(s.cx, s.cy, tapete_longo)
    for i, x in enumerate((3, 9, 15, 21, 27, 33)):
        if s.ch == "n" and i % 2:
            s.por(x, s.y0 + 0.5, lambda: (mesa(0.9, 0.45), castical(0, 0, 0.8), cranio(0.3, 0, 0.8)), math.pi)
        elif s.ch == "c" and i % 2:
            def armadura():
                bx(0, 0, 0, 0.5, 0.45, 0.25, m.CANTARIA)
                for sx in (-0.11, 0.11):
                    cil(sx, 0, 0.25, 0.08, 0.75, m.FERRO)
                cil(0, 0, 0.98, 0.17, 0.6, m.FERRO, 0.24)
                esfera(0, 0, 1.77, 0.14, m.FERRO)
                cone(0, 0, 1.87, 0.06, 0.003, 0.2, VINHO, 8)
                for sx in (-0.29, 0.29):
                    tubo([(sx * 0.8, 0, 1.52), (sx, -0.03, 1.15), (sx * 0.9, -0.15, 0.95)], 0.055, m.FERRO)
                tubo([(0.3, -0.2, 0.25), (0.3, -0.2, 2.25)], 0.015, m.MADEIRA)
                cone(0.3, -0.2, 2.25, 0.06, 0.002, 0.25, m.FERRO, 4)
            s.por(x, s.y1 - 0.45, armadura)
        else:
            s.por(x, s.y1 - 0.14, lambda: quadro(0.8, 1.2, 1.9))
        def arandela():
            tubo([(0, 0.05, 1.6), (0, -0.14, 1.6), (0, -0.14, 1.7)], 0.015, m.FERRO)
            castical(0, -0.14, 1.7)
        s.por(x + 1.2, s.y1 - 0.14, arandela)
        s.luz(x + 1.2, s.y1 - 0.45, 2.05, 28)


def mobiliar(s):
    nome = NOMES[s.f][s.ch]
    P, cx, cy, x0, x1, y0, y1, w, d = s.parede, s.cx, s.cy, s.x0, s.x1, s.y0, s.y1, s.w, s.d

    def em(x, y, fn, giro=0.0):
        s.por(x, y, fn, giro)

    if nome == "corredor":
        if s.f >= 0:
            return corredor(s)
        for x in (6, 15, 24, 33):
            for y, g in ((y1 - 0.14, 0), (y0 + 0.14, math.pi)):
                def tocha():
                    tubo([(0, 0.05, 1.65), (0, -0.18, 1.95)], 0.035, m.MADEIRA)
                    cone(0, -0.18, 1.95, 0.08, 0.003, 0.3, FOGO, 8)
                em(x, y, tocha, g)
                s.luz(x, y + (0.4 if g else -0.4), 2.2, 35, (1, 0.45, 0.12))
        em(x0 + 10, y0 + 0.65, lambda: (barril(-0.5, 0), caixote(0.6, 0.45, 0)))
    elif nome == "adega":
        def pilha():
            barril(-0.45, 0)
            barril(0.45, 0)
            barril(0, 0, 0.9)
        for lado_, total in (("n", 3), ("o", 2)):
            for i in range(total):
                P(lado_, (i + 0.5) / 3, 1.8, 0.8, pilha)
        em(1.62, y1 - 0.56, pilha)
        em(cx, cy, lambda: (mesa(1.5, 0.9), potes(0.9, 0.8, 0.1, [VERDE]), castical(0.55, -0.2, 0.8)))
        s.lanterna(cx, cy)
    elif nome == "caldeira":
        def caldeira():
            cil(0, 0, 0, 0.75, 2.0, COBRE)
            esfera(0, 0, 2.0, 0.75, COBRE, 1, 1, 0.6)
            for z in (0.25, 1.0, 1.75):
                aro(0, 0, z, 0.76, 0.04, m.FERRO)
            bx(0, -0.73, 0.25, 0.65, 0.1, 0.55, m.FERRO)
            bx(0, -0.79, 0.33, 0.45, 0.02, 0.32, FOGO)
            for sx in (-1, 1):
                tubo([(sx * 0.6, 0, 1.9), (sx * 1.05, 0.2, 2.2), (sx * 1.05, 0.2, PE)], 0.09, COBRE)
        p = P("n", 0.5, 2.4, 1.6, caldeira)
        if p:
            s.luz(p[0], p[1] - 1.3, 0.7, 150, (1, 0.35, 0.06), 0.3)
        P("o", 0.55, 2.0, 1.1, lambda: [esfera(random.uniform(-0.8, 0.8), random.uniform(-0.35, 0.35), random.uniform(0.05, 0.3), random.uniform(0.08, 0.16), m.FERRO, 1, 1, 0.7, 6) for _ in range(80)])
        s.lanterna(cx + 1, cy - 1.5)
    elif nome == "lavanderia":
        for t in (0.25, 0.65):
            P("n", t, 1.4, 1.1, lambda: (cil(0, 0, 0.35, 0.5, 0.55, m.TABUA, 0.57), aro(0, 0, 0.9, 0.57, 0.025, m.FERRO), cil(0, 0, 0.83, 0.53, 0.02, AGUA), pe(0.9, 0.7, 0.36, m.MADEIRA)))
        P("o", 0.55, 1.8, 0.8, lambda: (mesa(1.6, 0.7), [bx(-0.4, 0, 0.83 + i * 0.075, 0.55, 0.45, 0.07, LINHO) for i in range(4)]))
        def varal():
            tubo([(-w / 2 + 0.3, 0, 2.3), (w / 2 - 0.3, 0, 2.3)], 0.008, m.FERRO)
            for i in range(4):
                xx, h = -w / 2 + 1 + i * (w - 2) / 3, random.uniform(1.0, 1.4)
                v = [(xx - 0.4 + k * 0.1, 0.05 * math.sin(k * 2.2), zz) for k in range(9) for zz in (2.3, 2.3 - h)]
                objeto("lencol", v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(8)], LINHO, 1.0, suave=True)
        em(cx, cy - 0.8, varal)
        s.lanterna(cx, cy + 1)
    elif nome == "deposito" and s.f < 0:
        for lado_, t in (("n", 0.2), ("n", 0.75), ("o", 0.3), ("o", 0.7)):
            P(lado_, t, 1.8, 0.9, lambda: (caixote(0.8, -0.42, 0), caixote(0.7, 0.42, 0.05), caixote(0.55, -0.2, 0, 0.8)))
        em(cx, cy, lambda: bau(1.2))
        def coberto():
            cil(0, 0, 0, 0.55, 1.1, LINHO, 0.4, 28)
            esfera(0, 0, 1.1, 0.4, LINHO, 1, 1, 0.5)
        em(cx + 1.4, cy + 2.4, coberto)
        s.lanterna(cx, cy + 0.8)
    elif nome == "celas":
        def grade(x0_, x1_):
            n = int((x1_ - x0_) / 0.18)
            for i in range(n + 1):
                cil(x0_ + i * (x1_ - x0_) / n, 0, 0, 0.022, PE, m.FERRO, n=8)
            for z in (0.1, 1.2, 2.7):
                bx((x0_ + x1_) / 2, 0, z, x1_ - x0_, 0.07, 0.07, m.FERRO)
        yg = y1 - 3.7
        em(0, yg, lambda: [grade(x0 + k * w / 3 + 1.3, x0 + (k + 1) * w / 3) for k in range(3)])
        for x in (x0 + w / 3, x0 + 2 * w / 3):
            em(x, yg, lambda: [cil(0, i * 0.18, 0, 0.022, PE, m.FERRO, n=8) for i in range(21)])
        for i in range(3):
            def catre():
                bx(0, 0, 0.35, 1.0, 1.8, 0.12, m.MADEIRA)
                bx(0, 0, 0.47, 0.9, 1.6, 0.1, LINHO)
                for k in range(9):
                    aro(0.75, 0.9 - k * 0.09, 1.3 - k * 0.1, 0.055, 0.012, m.FERRO, "xz" if k % 2 else "xy")
            em(x0 + (i + 0.5) * w / 3, y1 - 1.1, catre)
        em(x0 + w / 2, y1 - 1.6, lambda: cranio(0.2, 0, 0.57))
        s.lanterna(cx + 2, y1 - 5.5)
        s.lanterna(cx - 3, y1 - 2)
    elif nome == "cripta":
        for i in range(3):
            def sarcofago():
                bx(0, 0, 0, 1.4, 2.7, 0.2, m.CANTARIA)
                bx(0, 0, 0.2, 1.1, 2.3, 0.75, m.CANTARIA)
                bx(0, 0, 0.95, 1.3, 2.5, 0.18, m.MARMORE_N)
                bx(0, 0, 1.13, 0.12, 1.3, 0.04, m.FERRO)
                bx(0, 0.3, 1.14, 0.6, 0.12, 0.04, m.FERRO)
                for sx in (-0.54, 0.54):
                    for k in range(3):
                        tubo([(sx * 1.03, -0.7 + k * 0.7 + u, 0.28 + v) for u, v in ogiva(0.45, 0.2)], 0.02, m.CANTARIA)
                cranio(0.3, -0.8, 1.13)
                castical(-0.45, -1.0, 1.13)
            em(x0 + (i + 0.5) * w / 3, cy - 0.5, sarcofago)
        for t in (0.08, 0.92):
            P("n", t, 0.8, 0.8, lambda: (cil(0, 0, 0, 0.27, PE, m.CANTARIA), bx(0, 0, 0, 0.75, 0.75, 0.2, m.CANTARIA), bx(0, 0, PE - 0.2, 0.75, 0.75, 0.2, m.CANTARIA)))
        s.luz(cx, cy, 2.6, 90, (0.45, 0.6, 1), 0.6)
        s.luz(x0 + 2, cy - 1, 1.6, 45)
        s.luz(x1 - 3, cy + 1, 1.6, 45)
    elif nome == "ritual":
        def circulo():
            for r in (2.3, 1.95, 0.7):
                aro(0, 0, 0.015, r, 0.016, POT["roxa"])
            p = [(1.95 * math.sin(i * math.tau * 2 / 5), 1.95 * math.cos(i * math.tau * 2 / 5), 0.015) for i in range(5)]
            tubo(p, 0.016, POT["roxa"], True)
            for i in range(12):
                castical(2.3 * math.cos(i * math.pi / 6), 2.3 * math.sin(i * math.pi / 6), 0)
            cil(0, 0, 0, 0.25, 0.9, m.CANTARIA, 0.18)
            bx(0, 0, 0.9, 0.7, 0.55, 0.09, m.MADEIRA)
            bx(0, 0, 0.99, 0.5, 0.38, 0.06, VINHO)
        em(cx, cy, circulo)
        P("n", 0.3, 2.2, 0.5, lambda: estante(2.0, [POT["roxa"], LOUCA, OSSO]))
        P("o", 0.5, 1.8, 0.7, lambda: (mesa(1.6, 0.7), cranio(-0.4, 0, 0.8), castical(0.4, 0, 0.8)))
        s.luz(cx, cy, 1.5, 70, (0.6, 0.2, 1), 0.8)
        s.lanterna(x1 - 2, y0 + 2)
    elif nome == "cozinha":
        def fogao():
            bx(0, 0, 0, 2.6, 0.9, 0.9, m.FERRO)
            bx(0, 0, 0.9, 2.7, 1.0, 0.07, m.LATAO)
            for xx in (-0.85, 0.85):
                bx(xx, -0.46, 0.25, 0.7, 0.03, 0.45, m.FERRO)
                tubo([(xx - 0.25, -0.5, 0.75), (xx + 0.25, -0.5, 0.75)], 0.018, m.LATAO)
            bx(0, -0.46, 0.25, 0.5, 0.02, 0.3, FOGO)
            bx(0, 0, 2.15, 2.9, 1.0, 0.4, m.PEDRA)
            bx(0, 0.2, 2.55, 0.9, 0.6, PE - 2.55, m.PEDRA)
            for xx in (-0.7, 0.2):
                cil(xx, 0, 0.97, 0.22, 0.33, COBRE)
                aro(xx, 0, 1.3, 0.22, 0.014, m.LATAO)
        p = P("n", 0.3, 2.9, 1.0, fogao)
        if p:
            s.luz(p[0], p[1] - 1.0, 1.6, 60)
        def balcao():
            bx(0, 0, 0, 1.9, 0.65, 0.85, m.MADEIRA)
            bx(0, 0, 0.85, 2.0, 0.72, 0.07, m.MARMORE)
            potes(1.6, 0.92, 0, [LOUCA, COBRE])
            bx(0, 0.2, 1.7, 1.9, 0.3, 0.05, m.MADEIRA)
            potes(1.8, 1.75, 0.2, [LOUCA, COBRE, VERDE])
        P("o", 0.3, 2.0, 0.7, balcao)
        em(1.62, y1 - 0.51, balcao)
        def bancada():
            mesa(2.6, 1.2)
            for i in range(6):
                esfera(-0.7 + random.random() * 0.6, random.uniform(-0.3, 0.3), 0.87, 0.075, COBRE if i % 2 else VINHO)
            cil(0.6, 0, 0.8, 0.2, 0.05, LOUCA)
            castical(0.1, -0.3, 0.8)
            tubo([(-1.2, 0, 2.55), (1.2, 0, 2.55)], 0.02, m.FERRO)
            for i in range(5):
                xx = -1 + i * 0.5
                tubo([(xx, 0, 2.55), (xx, 0, 2.3)], 0.006, m.FERRO)
                cil(xx, 0, 2.15, 0.15, 0.14, COBRE, 0.18)
        em(cx + 0.5, cy - 0.5, bancada)
        s.lanterna(cx - 2, cy - 2.5, 150)
        s.lanterna(cx + 2.5, cy, 90)
    elif nome == "jantar":
        s.tapete(7.5, 3.8)
        def jantar():
            mesa(5.0, 1.6, h=0.82)
            bx(0, 0, 0.855, 4.4, 0.6, 0.012, VINHO)
            for i in range(5):
                xx = -1.9 + i * 0.95
                cadeira(xx, 1.1, 1)
                cadeira(xx, -1.1, -1)
                for yy in (-0.5, 0.5):
                    cil(xx, yy, 0.855, 0.17, 0.018, LOUCA)
                    cil(xx + 0.3, yy, 0.855, 0.025, 0.09, m.LATAO)
                    cil(xx + 0.3, yy, 0.945, 0.03, 0.07, m.LATAO, 0.05)
            for xx in (-1.3, 0, 1.3):
                for dx in (-0.12, 0.12):
                    castical(xx + dx, dx, 0.87)
        em(cx, cy, jantar)
        s.lustre(cx - 1.4, cy, 130)
        s.lustre(cx + 1.4, cy, 130)
        s.lareira("n", 0.75)
        P("o", 0.5, 2.2, 0.6, lambda: (bx(0, 0, 0, 2.0, 0.55, 0.9, m.MADEIRA), bx(0, 0, 0.9, 2.1, 0.62, 0.06, m.MADEIRA), potes(1.8, 0.96, 0, [LOUCA, m.LATAO]), quadro(1.0, 1.4, 2.1, 0.25)))
    elif nome == "estar":
        s.tapete(4.2, 6)
        s.lareira("o", 0.55)
        P("n", 0.5, 2.9, 1.0, lambda: sofa(2.6, VERDE))
        em(cx + 1.3, cy - 0.8, lambda: sofa(1.1, VINHO), -math.pi / 2)
        em(cx - 0.6, cy - 3, lambda: sofa(2.2, VERDE), math.pi)
        em(cx, cy - 0.6, lambda: (mesa(0.8, 1.5, h=0.45), castical(0, 0.3, 0.45), bx(0, -0.3, 0.45, 0.3, 0.4, 0.09, VINHO)))
        s.lustre(cx, cy, 170)
    elif nome == "despensa":
        for t in (0.25, 0.75):
            P("n", t, 1.3, 0.5, lambda: estante(1.2, [LOUCA, COBRE, VERDE, POT["ambar"]]))
        P("o", 0.4, 1.0, 0.9, lambda: barril(0, 0))
        def sacos():
            for i in range(3):
                esfera(-i * 0.5, 0, 0.3, 0.27, LINHO, 1, 0.9, 1.15)
                cil(-i * 0.5, 0, 0.55, 0.08, 0.14, LINHO, 0.12)
        em(x1 - 0.6, y0 + 0.6, sacos)
        s.lanterna(cx, cy)
    elif nome == "escritorio":
        s.tapete(4, 3)
        for t in (0.22, 0.75):
            P("n", t, 2.4, 0.5, lambda: estante(2.2, "livros"))
        P("o", 0.35, 2.4, 0.5, lambda: estante(2.2, "livros"))
        def escrivaninha():
            bx(0, 0, 0.78, 2.1, 1.0, 0.09, m.MADEIRA)
            bx(0, 0, 0.87, 1.9, 0.75, 0.01, VERDE)
            for xx in (-0.75, 0.75):
                bx(xx, 0, 0, 0.5, 0.9, 0.78, m.MADEIRA)
            castical(-0.8, 0.2, 0.88)
            bx(0, -0.15, 0.88, 0.4, 0.3, 0.014, LINHO)
            esfera(0.6, 0.15, 1.13, 0.16, m.LATAO)
            aro(0.6, 0.15, 1.13, 0.2, 0.012, m.MADEIRA, "xz")
            cil(0.6, 0.15, 0.88, 0.09, 0.08, m.MADEIRA, 0.02)
            cadeira(0, 0.9, 1)
            cadeira(0.4, -1.1, -1, VERDE)
        em(cx, cy + 0.3, escrivaninha)
        P("o", 0.8, 1.2, 0.3, lambda: quadro(1.0, 1.5))
        s.esconder("armario-escritorio", "l", P("l", 0.5, 1.6, 0.6, lambda: armario(1.4)), 0.6)
        s.lustre(cx, cy, 110)
    elif nome == "hall":
        s.tapete(3.0, 7, 21, cy)
        s.lustre(21, cy, 190)
        s.lustre(12, cy, 130)
        P("n", 0.85, 1.6, 0.6, lambda: armario(1.3))
        P("l", 0.4, 2.2, 0.5, lambda: (mesa(1.8, 0.5), castical(-0.6, 0, 0.8), castical(0.6, 0, 0.8), quadro(1.2, 1.7, 2.1, 0.2)))
        em(x0 + 1.2, cy, lambda: (cil(0, 0, 0, 0.35, 0.08, m.MADEIRA), cil(0, 0, 0, 0.045, 1.8, m.MADEIRA), cil(0.05, -0.1, 0.7, 0.2, 1.0, m.ROXO, 0.08), esfera(0, 0, 1.85, 0.07, m.MADEIRA)))
    elif nome == "estufa":
        for t in (0.2, 0.55, 0.85):
            def bancada():
                mesa(1.7, 0.7, h=0.75)
                for i in range(4):
                    em_x = -0.6 + i * 0.4
                    cil(em_x, 0, 0.75, 0.09, 0.17, COBRE, 0.13)
                    for _ in range(14):
                        esfera(em_x + random.uniform(-0.17, 0.17), random.uniform(-0.17, 0.17), random.uniform(0.95, 1.25), 0.07, FOLHA, 1, 0.6, 0.25, 6)
            P("n", t, 1.8, 0.8, bancada)
        for t in (0.3, 0.7):
            P("o", t, 1.4, 1.2, lambda: vaso(1.5))
        em(cx, cy, lambda: (vaso(2.0), vaso(1.0, 1.5, -1.1), vaso(0.9, -1.4, -1.6)))
        s.luz(cx, cy + 1, 2.8, 140, (0.55, 0.7, 1), 1.0)
        s.lanterna(cx + 2, cy - 2, 80)
    elif nome in ("escadaria", "escada-sotao", "escada-porao"):
        cel, direcao = ESCADAS[s.f]
        c, r = cel[0]
        x, y = XY(c, r)
        inicio = (x + 1.5 - direcao[0] * 1.5, y - 1.5 + direcao[1] * 1.5)
        em(*inicio, escada, 0.0 if direcao == (0, -1) else math.pi / 2)
        if nome == "escadaria":
            s.luz(16.5, 2.6, 2.4, 45)
            s.luz(16.5, 7.5, 3.6, 60)
        elif nome == "escada-porao":
            s.luz(1.5, 19.5, 2.4, 40)
            s.luz(1.5, 13.5, 3.6, 50)
        else:
            s.luz(32, 4.5, 2.4, 40)
            s.luz(26.5, 4.5, 3.6, 60)
    elif nome == "hospedes":
        s.tapete(4.5, 4)
        P("n", 0.3, 1.9, 2.4, lambda: cama(1.4, VERDE, False))
        s.esconder("armario-hospedes", "n", P("n", 0.75, 1.6, 0.7, lambda: armario(1.4)), 0.7)
        P("o", 0.45, 1.3, 0.6, lambda: (mesa(1.1, 0.55), castical(0.3, 0, 0.8), cil(-0.2, 0, 0.8, 0.13, 0.25, LOUCA, 0.09), quadro(0.7, 1.1, 1.8, 0.25)))
        em(cx + 1, cy - 1, lambda: bau(1.0))
        s.lustre(cx, cy, 160)
    elif nome == "banheiro":
        def banheira():
            esfera(0, 0, 0.55, 0.5, LOUCA, 2.0, 0.95, 0.7, 20)
            cil(0, 0, 0.82, 0.02, 0.02, AGUA)
            esfera(0, 0, 0.86, 0.45, AGUA, 1.9, 0.85, 0.06)
            tubo([(0.98 * math.cos(i * math.tau / 30), 0.46 * math.sin(i * math.tau / 30), 0.87) for i in range(30)], 0.04, LOUCA, True)
            for sx in (-0.65, 0.65):
                for sy in (-0.25, 0.25):
                    esfera(sx, sy, 0.1, 0.09, m.LATAO)
            tubo([(-1.05, 0, 0), (-1.05, 0, 1.15), (-0.85, 0, 1.15)], 0.025, m.LATAO)
        P("n", 0.35, 2.2, 1.1, banheira)
        P("o", 0.3, 1.0, 0.6, lambda: (cil(0, 0, 0, 0.1, 0.8, LOUCA, 0.07), cil(0, 0, 0.8, 0.2, 0.17, LOUCA, 0.33), tubo([(0, 0.2, 0.97), (0, 0.2, 1.15), (0, 0.05, 1.12)], 0.018, m.LATAO), tubo([(u, 0.27, 1.25 + v) for u, v in ogiva(0.7, 0.55)], 0.04, m.LATAO, True), Face(0, 0.3, (0, -1)).prisma([(u, 1.25 + v) for u, v in ogiva(0.7, 0.55)], 0, 0.02, ESPELHO)))
        em(x0 + 0.6, y0 + 0.6, lambda: (bx(0, 0, 0.45, 0.6, 0.4, 0.05, m.MADEIRA), pe(0.6, 0.4, 0.45, m.MADEIRA), [bx(0, 0, 0.5 + i * 0.085, 0.45, 0.32, 0.08, VINHO if i % 2 else LINHO) for i in range(3)]))
        s.lanterna(cx, cy, 90)
    elif nome == "biblioteca":
        for i in range(6):
            P("n", 0.1 + i * 0.165, 2.3, 0.5, lambda: estante(2.2, "livros", 2.85))
        P("o", 0.25, 2.3, 0.5, lambda: estante(2.2, "livros", 2.85))
        s.esconder("atras-estante", "o", P("o", 0.7, 2.3, 0.5, lambda: estante(2.2, "livros", 2.85)), 0.5)
        s.tapete(9, 5)
        for dx in (-3, 3):
            def leitura():
                mesa(2.4, 1.2)
                cadeira(0, 0.9, 1, VERDE)
                cadeira(0.4, -0.9, -1, VERDE)
                bx(-0.3, 0, 0.8, 0.5, 0.36, 0.05, LINHO)
                bx(0.6, -0.2, 0.8, 0.34, 0.26, 0.13, VINHO)
                castical(0.9, 0.3, 0.8)
            em(cx + dx, cy, leitura)
            s.lustre(cx + dx, cy, 160)
        em(x1 - 2, y0 + 3, lambda: sofa(1.1, VINHO), -2.2)
    elif nome == "quarto-principal":
        s.tapete(5, 5)
        s.esconder("cama-principal", "n", P("n", 0.5, 2.4, 2.5, lambda: cama(1.9, VINHO, True)), 2.5)
        for t in (0.3, 0.7):
            P("n", t, 0.6, 0.5, lambda: (mesa(0.55, 0.45, h=0.65), castical(0, 0, 0.65)))
        P("o", 0.3, 1.9, 0.7, lambda: armario(1.7))
        P("o", 0.72, 1.5, 0.6, lambda: (mesa(1.3, 0.55), tubo([(u, 0.2, 0.95 + v) for u, v in ogiva(0.75, 0.6)], 0.04, m.LATAO, True), Face(0, 0.23, (0, -1)).prisma([(u, 0.95 + v) for u, v in ogiva(0.75, 0.6)], 0, 0.02, ESPELHO), potes(1.0, 0.8, 0, [LOUCA, POT["roxa"], m.LATAO]), cadeira(0, -0.7, -1)))
        em(cx + 3.5, cy - 1, lambda: sofa(1.1, LILAS), -1.2)
        s.lustre(cx, cy, 190)
    elif nome == "costura":
        def maquina():
            mesa(2.2, 0.9)
            bx(-0.4, 0, 0.8, 0.55, 0.25, 0.1, m.FERRO)
            tubo([(-0.6, 0, 0.9), (-0.6, 0, 1.2), (-0.2, 0, 1.2), (-0.2, 0, 1.02)], 0.05, m.FERRO)
            aro(-0.72, 0, 1.12, 0.11, 0.018, m.LATAO, "xz")
            bx(0.5, -0.05, 0.8, 0.9, 0.6, 0.04, LILAS)
            castical(0.9, 0.25, 0.8)
            cadeira(-0.3, -0.8, -1)
        P("n", 0.3, 2.4, 1.0, maquina)
        P("n", 0.75, 1.8, 0.45, lambda: estante(1.6, [VINHO, VERDE, LILAS, LINHO]))
        def manequins():
            for xx, mm in ((-0.45, VINHO), (0.45, VERDE)):
                cil(xx, 0, 0, 0.025, 1.1, m.MADEIRA)
                cil(xx, 0, 0, 0.25, 0.04, m.MADEIRA)
                cil(xx, 0, 0.65, 0.28, 0.6, mm, 0.09)
                cil(xx, 0, 1.22, 0.11, 0.45, LINHO, 0.18)
                esfera(xx, 0, 1.75, 0.06, m.MADEIRA)
        P("o", 0.5, 1.8, 0.8, manequins)
        s.esconder("armario-costura", "l", P("l", 0.5, 1.6, 0.6, lambda: armario(1.4)), 0.6)
        s.lanterna(cx, cy, 140)
        s.luz(cx, cy - 2, 2.4, 45)
    elif nome == "laboratorio":
        em(cx + 0.5, cy - 0.3, caldeirao)
        s.luz(cx + 0.5, cy - 0.3, 1.5, 55, (0.2, 1, 0.4), 0.4)
        for t in (0.22, 0.75):
            P("n", t, 2.0, 0.5, lambda: estante(1.8, [POT["verde"], POT["roxa"], LOUCA, OSSO]))
        P("o", 0.5, 2.8, 0.9, lambda: (mesa(2.6, 0.85), potes(2.2, 0.8, 0.2, [POT["verde"], POT["ambar"], COBRE]), cranio(0.6, -0.2, 0.8), bx(-0.5, -0.2, 0.8, 0.45, 0.32, 0.07, VINHO), castical(1.1, -0.2, 0.8)))
        def ervas():
            for _ in range(16):
                xx, yy = random.uniform(-w / 2 + 1, w / 2 - 1), random.uniform(-1.5, 1.5)
                tubo([(xx, yy, 2.75), (xx, yy, PE)], 0.006, m.MADEIRA)
                cone(xx, yy, 2.35, 0.11, 0.02, 0.42, FOLHA, 8)
        em(cx, cy + 0.5, ervas)
        s.lanterna(cx - 2, cy + 1, 80)
    elif nome == "deposito":
        for t in (0.15, 0.5, 0.85):
            P("n", t, 2.2, 1.0, lambda: (caixote(0.8, -0.6, 0), caixote(0.6, 0.3, 0.1), caixote(0.5, -0.5, 0, 0.8)))
        def lencol(a, h):
            def fn():
                cil(0, 0, 0, a * 0.62, h, LINHO, a * 0.42, 28)
                esfera(0, 0, h, a * 0.42, LINHO, 1, 1, 0.55)
            return fn
        em(cx - 5, cy - 0.5, lencol(1.2, 0.9))
        em(cx + 4, cy - 1, lencol(0.8, 1.5))
        em(cx + 1, cy, lambda: bau(1.3), -0.4)
        s.esconderijos.append(("bau-sotao", (cx + 1, cy), (cx + 1, cy - 1.0)))
        P("o", 0.5, 1.6, 0.5, lambda: quadro(1.0, 1.5, 0.8))
        s.lanterna(cx - 3, cy)
        s.lanterna(cx + 5, cy)
        s.luz(x1 - 1, y1 - 1, 2, 50, (0.45, 0.6, 1), 0.8)
    elif nome == "quarto-bruxa":
        s.tapete(6, 5)
        s.esconder("cama-bruxa", "n", P("n", 0.3, 2.2, 2.5, lambda: cama(1.7, LILAS, True)), 2.5)
        def altar():
            bx(0, 0, 0, 1.6, 0.6, 0.9, m.MADEIRA)
            bx(0, 0, 0.9, 1.7, 0.7, 0.05, LILAS)
            cranio(0, 0, 0.95)
            for xx in (-0.65, -0.45, 0.45, 0.65):
                castical(xx, 0, 0.95)
            aro(0, 0.27, 1.9, 0.5, 0.045, m.LATAO, "xz")
            cil(0, 0, 0, 0.001, 0.001, m.LATAO)
            esfera(0, 0.29, 1.9, 0.48, ESPELHO, 1, 0.05, 1, 24)
        p = P("n", 0.72, 1.8, 0.7, altar)
        if p:
            s.luz(p[0], p[1] - 0.8, 1.5, 40, (0.6, 0.2, 1))
        P("o", 0.3, 1.9, 0.5, lambda: estante(1.7, "livros"))
        P("o", 0.75, 1.8, 0.7, lambda: armario(1.6))
        em(cx + 3, cy - 0.5, lambda: sofa(1.1, LILAS), -1.0)
        em(cx + 1.8, cy - 1.2, lambda: (mesa(0.6, 0.6, h=0.6), esfera(0, 0, 0.8, 0.15, POT["roxa"])))
        s.lustre(cx, cy, 150)
    elif nome == "pocoes":
        for t in (0.15, 0.5, 0.85):
            P("n", t, 2.1, 0.5, lambda: estante(2.0, [POT["verde"], POT["roxa"], POT["ambar"], LOUCA]))
        em(cx, cy - 0.3, lambda: (mesa(2.4, 0.9), potes(2.2, 0.8, 0.2, list(POT.values())), cil(0.3, -0.2, 0.8, 0.15, 0.2, m.CANTARIA, 0.19), bx(-0.5, -0.2, 0.8, 0.5, 0.36, 0.06, LINHO), castical(1.0, -0.2, 0.8)))
        s.lanterna(cx - 4, cy, 100)
        s.lanterna(cx + 4, cy, 100)


# ---------- montagem ----------
salas, por_andar = {}, {}
for f, g in ANDARES.items():
    antes = set(cena.collection.objects)
    casca(f)
    for ch, nome in NOMES[f].items():
        s = Sala(f, ch)
        mobiliar(s)
        s.luzes.append(luz("AREA", (s.cx, s.cy, s.z + PE - 0.3), 2.0 * s.w * s.d + 30, (0.65, 0.66, 0.85) if f else (0.9, 0.72, 0.58), min(s.w, s.d) * 0.6, alvo=(s.cx, s.cy, s.z)))
        salas[f"{PREFIXO[f]}-{nome}"] = s
    por_andar[f] = [o for o in cena.collection.objects if o not in antes]
    print("andar", PREFIXO[f], len(por_andar[f]))

mundo = bpy.data.worlds.new("noite")
cena.world = mundo


def renderizar(ids, amostras, largura):
    r = cena.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y = largura, largura * 9 // 16
    r.use_persistent_data = True
    cena.cycles.device = "CPU"
    cena.cycles.samples = amostras
    cena.cycles.use_denoising = True
    cena.cycles.max_bounces = 5
    cena.view_settings.view_transform = "AgX"
    cena.view_settings.look = "AgX - Medium High Contrast"
    cena.view_settings.exposure = 1.0
    cam = bpy.data.cameras.new("cam")
    cam.lens, cam.clip_start = 19, 0.05
    co = bpy.data.objects.new("cam", cam)
    cena.collection.objects.link(co)
    cena.camera = co
    for i in ids:
        s = salas[i]
        for nome, outra in salas.items():
            for l in outra.luzes:
                l.hide_render = outra is not s
        longa = s.d <= 3.0
        pos = Vector((s.x1 - 0.8, s.cy - 0.6 if longa else s.y0 + 0.8, s.z + 2.3))
        alvo = Vector((s.x1 - min(s.w, 9) * 0.7, s.cy + 0.25, s.z + 1.05)) if longa else Vector((s.x0 + s.w * 0.3, s.y1 - s.d * 0.3, s.z + 1.0))
        if s.ch == "H" and s.f == 0:
            pos, alvo = Vector((11.2, -2.3, 2.45)), Vector((18.5, 4.0, 1.3))
        if s.ch == "E":
            pos, alvo = Vector((16.5, 0.4, 1.9)), Vector((16.5, 7, 1.7))
        if s.ch == "F":
            pos, alvo = Vector((33.7, 4.5, s.z + 1.9)), Vector((28, 4.5, s.z + 1.7))
        co.location = pos
        co.rotation_euler = (alvo - pos).to_track_quat("-Z", "Y").to_euler()
        andar, resto = i.split("-", 1)
        r.filepath = str(RAIZ / "renders" / andar / f"{resto}.png")
        bpy.ops.render.render(write_still=True)
        print("OK", i, flush=True)


if "--render" in m.args:
    pedido = m.args[m.args.index("--render") + 1]
    renderizar(list(salas) if pedido == "todos" else pedido.split(","), m.AMOSTRAS, m.LARGURA)

if "--glb" in m.args:
    for s in salas.values():
        for l in s.luzes:
            l.hide_render = False
    destino = RAIZ / "modelos"
    destino.mkdir(exist_ok=True)
    for f, objs in por_andar.items():
        bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            if o.name in bpy.context.view_layer.objects and not (o.type == "LIGHT" and o.data.type == "AREA"):
                o.select_set(True)
        arq = destino / f"interior-{PREFIXO[f]}.glb"
        bpy.ops.export_scene.gltf(filepath=str(arq), use_selection=True, export_apply=True, export_lights=True)
        print("GLB", arq.name, flush=True)

if "--jogo" in m.args:
    import exportar_jogo
    dados = pathlib.Path(m.args[m.args.index("--dados") + 1]) if "--dados" in m.args else None
    exportar_jogo.exportar(pathlib.Path(m.args[m.args.index("--jogo") + 1]), por_andar, salas, PREFIXO, dados)
