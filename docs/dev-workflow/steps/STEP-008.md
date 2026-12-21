# STEP-008 — Captura, derrota e reinício

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/core/GameState.ts` (JOGANDO/CAPTURADO, `isDetected`, atraso de 0,6 s para reiniciar); alterados `HUD.ts` (`CaptureScreen`), `Game.ts` (captura, reinício), `Witch.ts`/`WitchAI.ts`/`Door.ts`/`Player.ts`/`HidingSpot.ts` (`reset`), testes `HidingSpot.test.ts`, `witch/Reset.test.ts`.
- **Sem dependência nova.**

| Critério | Resultado | Evidência |
|---|---|---|
| Detectado bloqueia controles e mostra tela | PASS | `Game.ts`: em CAPTURADO só trata reinício; tela via `CaptureScreen` (leitura de código) |
| Tecla reinicia | PASS | `E`/`Espaço` após 0,6 s (teste de `GameState`) |
| Estado totalmente resetado (porta, esconderijo, bruxa, jogador, ruídos) | PASS | testes de reset de `Door`, `WitchAI`, `HidingSpot`, `Player`, `Witch` |
| Sem acúmulo após vários reinícios | PASS | teste: 5 ciclos sem criar meshes; reinício reaproveita a cena e não registra listeners |
| TEST-012 visual 3 ciclos | BLOCKED | sem navegador |

## Atenção
- Captura é imediata ao ser visto (sem tolerância); ajuste de dificuldade é decisão para a Fase 2.
- `input.endFrame()` é chamado também nos ramos sem `controller.update` para não acumular `wasPressed`.
