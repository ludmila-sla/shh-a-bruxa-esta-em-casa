# STEP-002 — Config e camada de entrada

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos:** criados `src/core/Config.ts`, `src/input/InputManager.ts`, `src/input/InputManager.test.ts`; alterado `src/main.ts` (anexa `InputManager` à `window`; em DEV loga mudanças de ação com `console.debug`).
- **Sem dependência nova.**

## Critérios
| Critério | Resultado | Evidência |
|---|---|---|
| Intensidades/raios de ruído e parâmetros da bruxa em `Config.ts` | PASS | `Config.noise` (intensidade, raio, fonte→nível, limiar), `Config.witch` (velocidades, visão, captura), `Config.player` |
| Nenhum valor de ruído/visão fora de `Config.ts` | PASS | `grep` de números em `InputManager.ts`: só `Math.SQRT1_2` (normalização de diagonal); demais módulos de lógica ainda não existem |
| Ações lidas no console ao pressionar teclas | PASS parcial | `onChange` coberto por teste; `console.debug` em `main.ts` (DEV) não exercitado em navegador nesta execução: conferir na revisão |
| TEST-002 mapeamento tecla→ação | PASS | `npx vitest run`: 9 testes passam (mapa, teclas alternativas, repetição, `wasPressed`, blur, detach, eixos) |
| `npm run typecheck` / `npm run build` | PASS | sem erro; "built in 649ms" |

## Pontos de atenção para a revisão
- Valores de `Config` são provisórios (referência qualitativa do readme §5.1: baixa/média/alta); ajustar no playtest.
- `InputManager` usa `KeyboardEvent.code` (layout-independente); `preventDefault` em teclas mapeadas (inclui Space/setas).
- `KeyTarget` abstrai `window` para testar sem DOM (REQ-009); toque entrará como outra fonte de ações (REQ-015).
- Ctrl esquerdo + W pode fechar a aba no navegador; `KeyC` é a alternativa para agachar.
