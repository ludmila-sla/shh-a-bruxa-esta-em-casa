# Assets

Os assets de terceiros são CC0 (domínio público), com as exceções indicadas na tabela. Licença ou crédito em `public/assets/licenses/`.

| Arquivo | Autor | Origem | Licença | Data de adoção |
|---|---|---|---|---|
| public/assets/models/lua.glb | MakeHuman; animações em parte do CMU Mocap; chapéu gerado no Meshy | makehumancommunity.org, mocap.cs.cmu.edu, meshy.ai | Corpo CC0; chapéu CC BY 4.0 (Meshy) | 2026-12-28 |
| public/assets/models/bruxa.glb | MakeHuman; animações em parte do CMU Mocap; chapéu gerado no Meshy | makehumancommunity.org, mocap.cs.cmu.edu, meshy.ai | Corpo CC0; chapéu CC BY 4.0 (Meshy) | 2026-12-28 |
| public/assets/models/raposa.glb | MakeHuman; animações em parte do CMU Mocap | makehumancommunity.org, mocap.cs.cmu.edu | CC0 | 2026-12-28 |
| public/assets/models/sombra.glb | Fornecido pelo projeto; esqueleto e animações dos modelos acima | a confirmar | a confirmar antes de publicar | 2026-12-28 |
| public/assets/models/escudeiro.glb | Fornecido pelo projeto; esqueleto e animações dos modelos acima | a confirmar | a confirmar antes de publicar | 2026-12-28 |
| public/assets/models/urso.glb | Fornecido pelo projeto; esqueleto e animações dos modelos acima | a confirmar | a confirmar antes de publicar | 2026-12-28 |
| public/assets/models/halloween.glb | Kay Lousberg | KayKit Halloween Bits 1.0, www.kaylousberg.com | CC0 | 2026-12-21 |
| public/assets/licenses/personagens.txt | MakeHuman, CMU Mocap, Meshy | crédito publicado junto do jogo | CC0; CC BY 4.0 (chapéus) | 2026-12-28 |
| public/assets/licenses/kaykit-halloween-bits.txt | Kay Lousberg | texto da licença do pacote Halloween Bits | CC0 | 2026-12-21 |
| public/assets/mansao/porao.glb | Projeto | gerado por `blender/comodos.py` | próprio do projeto | 2026-12-28 |
| public/assets/mansao/terreo.glb | Projeto | gerado por `blender/comodos.py` | próprio do projeto | 2026-12-28 |
| public/assets/mansao/andar1.glb | Projeto | gerado por `blender/comodos.py` | próprio do projeto | 2026-12-28 |
| public/assets/mansao/sotao.glb | Projeto | gerado por `blender/comodos.py` | próprio do projeto | 2026-12-28 |
| public/assets/mansao/fachada.glb | Projeto | gerado por `blender/exportar_fachada.py` | próprio do projeto | 2026-12-29 |
| public/assets/mansao/tex/castle_wall_slates_cor.webp | Poly Haven | castle_wall_slates, polyhaven.com/a/castle_wall_slates | CC0 | 2026-12-28 |
| public/assets/mansao/tex/castle_wall_slates_normal.webp | Poly Haven | castle_wall_slates, polyhaven.com/a/castle_wall_slates | CC0 | 2026-12-28 |
| public/assets/mansao/tex/cobblestone_floor_08_cor.webp | Poly Haven | cobblestone_floor_08, polyhaven.com/a/cobblestone_floor_08 | CC0 | 2026-12-28 |
| public/assets/mansao/tex/cobblestone_floor_08_normal.webp | Poly Haven | cobblestone_floor_08, polyhaven.com/a/cobblestone_floor_08 | CC0 | 2026-12-28 |
| public/assets/mansao/tex/dark_wood_cor.webp | Poly Haven | dark_wood, polyhaven.com/a/dark_wood | CC0 | 2026-12-28 |
| public/assets/mansao/tex/dark_wood_normal.webp | Poly Haven | dark_wood, polyhaven.com/a/dark_wood | CC0 | 2026-12-28 |
| public/assets/mansao/tex/dark_wooden_planks_cor.webp | Poly Haven | dark_wooden_planks, polyhaven.com/a/dark_wooden_planks | CC0 | 2026-12-28 |
| public/assets/mansao/tex/dark_wooden_planks_normal.webp | Poly Haven | dark_wooden_planks, polyhaven.com/a/dark_wooden_planks | CC0 | 2026-12-28 |
| public/assets/mansao/tex/decrepit_wallpaper_cor.webp | Poly Haven | decrepit_wallpaper, polyhaven.com/a/decrepit_wallpaper | CC0 | 2026-12-28 |
| public/assets/mansao/tex/decrepit_wallpaper_normal.webp | Poly Haven | decrepit_wallpaper, polyhaven.com/a/decrepit_wallpaper | CC0 | 2026-12-28 |
| public/assets/mansao/tex/marble_01_cor.webp | Poly Haven | marble_01, polyhaven.com/a/marble_01 | CC0 | 2026-12-28 |
| public/assets/mansao/tex/marble_01_normal.webp | Poly Haven | marble_01, polyhaven.com/a/marble_01 | CC0 | 2026-12-28 |
| public/assets/mansao/tex/roof_slates_02_cor.webp | Poly Haven | roof_slates_02, polyhaven.com/a/roof_slates_02 | CC0 | 2026-12-29 |
| public/assets/mansao/tex/roof_slates_02_normal.webp | Poly Haven | roof_slates_02, polyhaven.com/a/roof_slates_02 | CC0 | 2026-12-29 |
| public/assets/mansao/tex/stone_brick_wall_001_cor.webp | Poly Haven | stone_brick_wall_001, polyhaven.com/a/stone_brick_wall_001 | CC0 | 2026-12-28 |
| public/assets/mansao/tex/stone_brick_wall_001_normal.webp | Poly Haven | stone_brick_wall_001, polyhaven.com/a/stone_brick_wall_001 | CC0 | 2026-12-28 |
| public/assets/mansao/tex/velour_velvet_cor.webp | Poly Haven | velour_velvet, polyhaven.com/a/velour_velvet | CC0 | 2026-12-28 |
| public/assets/mansao/tex/velour_velvet_normal.webp | Poly Haven | velour_velvet, polyhaven.com/a/velour_velvet | CC0 | 2026-12-28 |

## Gerados por código, sem asset de terceiros

- Áudio (passos, portas, cues, música ambiente): sintetizado em tempo de execução com WebAudio em `src/audio/AudioManager.ts`.
- Texturas procedurais (papel de parede, pisos, lua, céu): geradas em `src/art/`.

## Personagens

- Gerados por `tools/personagens.py` (Blender) a partir dos modelos originais, que não são versionados.
- Chapéus de Lua e da bruxa: modelos gerados com Meshy (https://www.meshy.ai), licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); malha reduzida, textura reassada e presa à cabeça.
- Os dados de captura de movimento do CMU podem ser usados em produtos comerciais, mas não revendidos isoladamente.
