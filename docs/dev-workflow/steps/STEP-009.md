# STEP-009 — Verificação da Fase 1

- **Estado:** IMPLEMENTED parcial (2026-12-21): verificações automáticas PASS; playtest no navegador pendente do usuário.

| Critério | Resultado | Evidência |
|---|---|---|
| `npm run typecheck` | PASS | sem erro |
| `npm test` | PASS | 72 testes, 12 arquivos |
| `npm run build` | PASS | build em 0,8 s (aviso de tamanho de chunk do Babylon) |
| Vite dev serve `/` e `/src/main.ts` | PASS | HTTP 200 |
| Playtest registrado | BLOCKED | sem navegador nesta sessão |

## Roteiro de playtest (para o usuário)
1. `npm run dev`; arrastar o mouse gira a câmera; WASD move; câmera não atravessa parede (REV-005).
2. Andar até o armário verde (canto noroeste da sala), `E` entra: some, não anda; a bruxa passa e não captura; `E` sai na frente do armário.
3. Ficar à vista da bruxa: tela "A bruxa te pegou!"; `E` reinicia; repetir 3 vezes sem travar.
4. Abrir a porta (`E`): ouvir o rangido; conferir ruído no HUD.

## Para decidir a Fase 2
Registrar após o playtest: a captura imediata é injusta? O cone de 10 m / 45 graus é legível sem indicador visual (REV-008)? A sala dá espaço para fugir?
