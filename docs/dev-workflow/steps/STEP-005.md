# STEP-005 — Bruxa com patrulha

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/witch/WitchAI.ts` (puro, estado único PATRULHANDO), `src/witch/Witch.ts`, `WitchAI.test.ts`, `Patrol.test.ts`; alterados `Level.ts` (7 waypoints: sala, doorway, corredor), `Game.ts`.
- **Sem dependência nova.**

## Critérios
| Critério | Resultado | Evidência |
|---|---|---|
| Completa o ciclo sem travar em paredes | PASS (NullEngine) | `Patrol.test.ts`: 2 ciclos completos dentro de 500 s simulados |
| Pausa em waypoints configurável em `Config` | PASS | `waypointWaitSeconds`, `waypointReachDistance`; teste de espera |
| TEST-006 próximo waypoint/ciclo | PASS | `WitchAI.test.ts` |
| TEST-007 visual de 2 ciclos | BLOCKED | sem navegador |

## DECISÃO PARA O USUÁRIO (assumida, reversível)
A porta fechada bloqueia a bruxa e a patrulha cruza a porta. Assumi que a bruxa abre a porta ao chegar perto (`Game.ts`, mesma `Door.toggle`, origem `witch`, gera ruído e som). Alternativas: porta que a bruxa ignora, ou deixá-la aberta. Se o jogador fechar a porta com a bruxa no vão, ela reabre; comportamento não coberto por teste.

## Comandos
- `npx vitest run`: 37 testes passam. `typecheck` e `build` sem erro.

## Pontos de atenção
- Bruxa não reage ao jogador nem ao ruído (Fase 2). Ruído gerado por ela mesma aparece no HUD.
- `chaseSpeed` da Config segue sem uso.

## Correção do RVW-005 (REV-007) - 2026-12-21
- Regra extraída para `Door.autoOpenFor`, usada por `Game.ts` e `Patrol.test.ts`. `Door.test.ts` cobre abrir, ignorar e o quadro duplo (jogador fecha com bruxa a <1.5 m: ela reabre, 2 ruídos). Comportamento mantido; a decisão do usuário sobre a bruxa abrir a porta continua pendente.
