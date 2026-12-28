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
| public/assets/models/furniture.glb | Kay Lousberg | KayKit Furniture Bits 1.0, www.kaylousberg.com | CC0 | 2026-12-21 |
| public/assets/models/halloween.glb | Kay Lousberg | KayKit Halloween Bits 1.0, www.kaylousberg.com | CC0 | 2026-12-21 |
| public/assets/licenses/personagens.txt | MakeHuman, CMU Mocap, Meshy | crédito publicado junto do jogo | CC0; CC BY 4.0 (chapéus) | 2026-12-28 |
| public/assets/licenses/kaykit-furniture-bits.txt | Kay Lousberg | texto da licença do pacote Furniture Bits | CC0 | 2026-12-21 |
| public/assets/licenses/kaykit-halloween-bits.txt | Kay Lousberg | texto da licença do pacote Halloween Bits | CC0 | 2026-12-21 |

## Gerados por código, sem asset de terceiros

- Áudio (passos, portas, cues, música ambiente): sintetizado em tempo de execução com WebAudio em `src/audio/AudioManager.ts`.
- Texturas procedurais (papel de parede, pisos, lua, céu): geradas em `src/art/`.

## Personagens

- Gerados por `tools/personagens.py` (Blender) a partir dos modelos originais, que não são versionados.
- Chapéus de Lua e da bruxa: modelos gerados com Meshy (https://www.meshy.ai), licença CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); malha reduzida, textura reassada e presa à cabeça.
- Os dados de captura de movimento do CMU podem ser usados em produtos comerciais, mas não revendidos isoladamente.
