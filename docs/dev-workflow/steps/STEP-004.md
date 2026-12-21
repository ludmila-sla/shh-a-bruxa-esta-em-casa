# STEP-004 — Áudio mínimo, porta e NoiseSystem

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/world/NoiseSystem.ts`, `src/world/Door.ts`, `src/audio/AudioManager.ts`, `src/ui/HUD.ts` (HUD de debug), testes `NoiseSystem.test.ts` (inclui Door) e `AudioManager.test.ts`; alterados `Config.ts` (`noise.lifetimeSeconds`, `noise.hudMaxEntries`), `Level.ts` (porta com dobradiça em x=0, z=-1), `Game.ts` (interação, relógio, HUD), `Collision.test.ts` (porta fechada bloqueia; teste do corredor abre a porta).
- **Sem dependência nova.**

## Critérios
| Critério | Resultado | Evidência |
|---|---|---|
| E/Espaço abre/fecha a porta tocando som | PASS (lógica) / BLOCKED (auditivo) | `Door.toggle` testado; som exige navegador (TEST-005) |
| Cada abertura gera `NoiseEvent {posição, intensidade, origem, instante}` | PASS | `NoiseSystem.test.ts` |
| HUD de debug lista últimos ruídos | PASS (código) / BLOCKED (visual) | `DebugHud` + `formatNoise`; não verificado no navegador |
| Áudio só inicia após gesto | PASS | `AudioManager.test.ts`: sem contexto antes do gesto; listeners removidos após o primeiro |
| TEST-004 NoiseSystem (registro, expiração, raio/intensidade) | PASS | 5 testes |

## Comandos
- `npx vitest run`: 32 testes passam nesta etapa. `npm run typecheck` e `npm run build`: sem erro.

## Pontos de atenção
- Porta fechada agora bloqueia o doorway (colisão do painel); o jogador precisa abri-la.
- Som: oscilador com rampa; só `doorQuiet` e `doorRusty` têm timbre. A porta do greybox usa `doorRusty` (alto, raio 14).
- `Door` não depende de Babylon (o visual entra por callback); `SoundPlayer` é a interface de áudio.
- `Game` consulta `wasPressed("interact")` antes de `controller.update` (que chama `endFrame`).

## Correção do RVW-004 (REV-006) - 2026-12-21
- `Door.tryToggle` recusa fechar (sem ruído, retorna null) se jogador/bruxa estiver no vão (`clearance` = espessura/2 + raio no eixo x; largura/2 + raio no z). `Game.ts` usa `tryToggle` para o jogador. Testes em `world/Door.test.ts`; regressão provada (falha sem a checagem). Sem feedback sonoro de "emperrada" (não pedido).
- Não verificado no navegador.
