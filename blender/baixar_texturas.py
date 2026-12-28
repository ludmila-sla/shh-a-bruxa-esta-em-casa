"""Baixa do Poly Haven (CC0) as texturas usadas em mansao.py."""
import json, pathlib, urllib.request

DEST = pathlib.Path(__file__).parent / "texturas"
IDS = ["stone_brick_wall_001", "castle_wall_slates", "roof_slates_02", "dark_wooden_planks", "dark_wood", "marble_01", "cobblestone_floor_08", "decrepit_wallpaper", "velour_velvet"]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "asset-fetch/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()

for i in IDS:
    info = json.loads(get(f"https://api.polyhaven.com/files/{i}"))
    for chave, nome in (("Diffuse", "cor"), ("nor_gl", "normal"), ("Rough", "rugosidade")):
        out = DEST / f"{i}_{nome}.jpg"
        if not out.exists():
            out.write_bytes(get(info[chave]["1k"]["jpg"]["url"]))
    print(i, "ok")
