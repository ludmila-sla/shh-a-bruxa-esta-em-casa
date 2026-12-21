# STEP-001 — Scaffold Vite + TS + Babylon

- **Estado:** IMPLEMENTED (2026-12-21)
- **Arquivos criados:** `package.json`, `package-lock.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.ts`, `src/core/Game.ts`.
- **Dependências (ADR-001):** `@babylonjs/core ^9.40.0`; dev: `vite ^8.4.5`, `typescript ^7.1.2`, `vitest ^4.1.12`. `npm install`: 0 vulnerabilidades.

## Critérios
| Critério | Resultado | Evidência |
|---|---|---|
| `npm run typecheck` sem erro | PASS | saída vazia (exit 0) |
| `npm run build` sem erro | PASS | `tsc --noEmit && vite build`, "built in 744ms" |
| `npm run dev` mostra canvas com cubo | PASS | Chrome headless (SwiftShader) em `http://localhost:5173/`, screenshot mostra cubo vinho sobre fundo escuro |
| Scripts `dev/build/typecheck/test` existem | PASS | `package.json` |
| `npm test` roda | PASS (sem testes) | `vitest run --passWithNoTests`: "No test files found, exit 0" |

## Pontos de atenção para a revisão
- Build avisa chunk > 500 kB (1,27 MB, 309 kB gzip): o Babylon puxa vários loaders/shaders. Esperado nesta etapa; revisar tamanho na Fase 6 (RISK-006).
- TypeScript 7 e Vite 8 foram as versões resolvidas pelo npm (as mais recentes); typecheck e build funcionam com elas.
- Renderização verificada só em Chrome headless por software; fps e Firefox não medidos.
- `tsconfig.json` usa `"types": ["vite/client"]` e `noUnusedLocals/Parameters`.
- Git ainda não criado (a pedido do usuário, depois).
