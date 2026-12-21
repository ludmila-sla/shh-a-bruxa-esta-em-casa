# STEP-006 — Detecção por visão

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/witch/Vision.ts` (cone puro, usa `Config.witch.vision`), `Vision.test.ts`; alterados `Witch.ts` (`canSee` com `Ray`/`pickWithRay`), `Game.ts` (HUD mostra "VISTO PELA BRUXA").
- **Sem dependência nova.**

## Critérios
| Critério | Resultado | Evidência |
|---|---|---|
| Detecta no cone e dentro do alcance | PASS | teste de cone e raycast com linha livre |
| Não detecta atrás, fora do alcance ou com parede/porta fechada | PASS | testes de cone (atrás, além, 46 graus) e raycast (parede norte, porta fechada) |
| Cone/alcance de `Config` | PASS | teste com valores padrão |
| Indicador de debug do cone | PARCIAL | só texto no HUD; cone desenhado não implementado (opcional) |
| TEST-008 geometria | PASS | 6 testes |
| TEST-009 visual com parede | BLOCKED | sem navegador; coberto em NullEngine |

## Comandos
- `npx vitest run`: 47 testes passam (8 arquivos). `typecheck` e `build` sem erro.

## Pontos de atenção
- Raycast do olho (y=1.6) ao peito do jogador (y+0.5); bloqueiam meshes com `checkCollisions`, exceto bruxa e alvo (máscara por predicado). Matrizes de mundo vêm do quadro anterior (porta recém-aberta pode atrasar 1 quadro).
- Detecção só informa; captura e esconderijo ficam em STEP-007/008.
