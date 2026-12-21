# STEP-007 — Esconderijo

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/world/HidingSpot.ts` (estado puro + ponto de saída explícito), `HidingSpot.test.ts`; alterados `Player.ts` (`hideAt`/`revealAt`/`isHidden`: invisível e sem colisão enquanto escondido), `Level.ts` (armário em (-6.5, 3.4), saída em (-6.5, 2.4)), `Game.ts` (interação, dica, jogador escondido não se move).
- **Sem dependência nova.**

| Critério | Resultado | Evidência |
|---|---|---|
| Interação entra e sai | PASS | testes de `HidingSpot` |
| Escondido não se move | PASS | `Game.ts` pula `controller.update` quando `isHidden` (leitura de código; sem teste automático) |
| Visão da bruxa ignora escondido | PASS | `isDetected` (TEST-010) e teste NullEngine TEST-011 (visto na saída, não visto escondido) |
| Sair devolve na posição correta | PASS | `revealAt(exitPoint)` testado |
| TEST-011 visual no navegador | BLOCKED | sem navegador; coberto em NullEngine |

## Atenção para a revisão
- Escondido, o jogador fica `isVisible=false` e `checkCollisions=false`; o `moveWithCollisions` não roda. O ponto de saída (z=2.4) fica livre da mesa (z 1.05..1.95) e do armário; vale conferir no navegador.
- A bruxa passa em (-4, 2.5), a ~2,5 m do armário.
