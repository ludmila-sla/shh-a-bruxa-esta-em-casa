# STEP-003 — Personagem, câmera 3ª pessoa e colisões

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/player/Player.ts`, `src/player/PlayerController.ts`, `src/world/Level.ts`, `src/player/PlayerController.test.ts`, `src/player/Collision.test.ts`; alterados `src/core/Game.ts` (nível, jogador, câmera, loop), `src/main.ts` (passa `input` ao `Game`), `src/input/InputManager.ts` e seu teste (REV do RVW-002).
- **Sem dependência nova.**

## Critérios
| Critério | Resultado | Evidência |
|---|---|---|
| WASD move relativo à câmera | PASS (unidade) | `computeMoveVector` testado em 4 casos (frente, direita, giro da câmera, escala) |
| Não atravessa paredes nem móveis | PASS (NullEngine) | `Collision.test.ts`: parede norte, caixa (para em z≈-2.2) e fundo do corredor |
| Câmera não atravessa parede | NÃO VERIFICADO | `checkCollisions` + `collisionRadius` 0.4 configurados em `Game.ts`; exige verificação visual |
| Sem tremor ao deslizar em quinas | PARCIAL | deslize testado em NullEngine (x diminui ao empurrar na diagonal); tremor visual não observado |
| TEST-003 visual | BLOCKED | sem navegador nesta execução; conferir na revisão: `npm run dev` |

## Correções do RVW-002 (regressão provada: testes falham sem a correção, passam com ela)
- REV-001: `pressedThisFrame` só quando a ação não estava ativa.
- REV-002: teste com `preventDefault` espião.
- REV-003: `endFrame()` chamado por quadro em `PlayerController.update`; soltar `Meta` libera as ações presas. `visibilitychange` não adicionado (fora do `KeyTarget`).
- REV-004 (INFO): sem ação.

## Comandos
- `npx vitest run`: 22 testes passam (12 de entrada, 10 do jogador).
- `npm run typecheck`: sem erro. `npm run build`: "built in 591ms" (aviso de chunk >500 kB, preexistente por Babylon).

## Pontos de atenção para a revisão
- `moveWithCollisions` com elipsoide fazia o jogador subir em móvel baixo (0.8 m): `Player.move` fixa `y` a cada quadro; achado em teste.
- Rotação da câmera por arrastar o mouse (ArcRotate); teclado e roda do mouse da câmera removidos para não competir com WASD/setas.
- Cena greybox: sala 8x8, porta de 2 m, corredor de 12 m, 3 móveis; dimensões provisórias, em `Level.ts`.
- Velocidades vêm de `Config.player`; agachar vence correr. Agachar não altera altura/elipsoide ainda.

## Correção do RVW-003 (REV-005) - 2026-12-21
- `src/player/CameraRig.ts` (novo): `clampCameraRadius` (puro) e `resolveCameraRadius` (raio do foco até a câmera, `pickWithRay` em meshes com `checkCollisions`, exceto jogador e bruxa). `Game.ts`: removidos `checkCollisions`/`collisionRadius` da câmera; `radius` ajustado por quadro; `CAMERA_RADIUS` 4.5 -> 3.5; `lowerRadiusLimit` = mínimo.
- Testes: `CameraRig.test.ts` (6). Regressão provada: com `resolveCameraRadius` devolvendo o raio desejado, 2 testes de parede falham; restaurado, passam.
- Não verificado: navegador (sem GPU/CDP nesta execução). Repetir os passos do RVW-003 (S até a parede sul, beta 1.3, spawn). Possível efeito: câmera quase dentro do jogador junto à parede (mínimo 0.3).
