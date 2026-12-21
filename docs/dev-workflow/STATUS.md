# STATUS — shhh, a bruxa está em casa

- **Planejamento:** `APPROVED`
- **Etapa atual:** STEP-007..009 IMPLEMENTED (aguardam `/dev-review`; playtest no navegador pendente); STEP-003 IMPLEMENTED (aguarda reverificação de REV-005); STEP-001, 002, 004..006 APPROVED
- **Atualizado em:** 2026-12-21

| Etapa | Título | Status | Depende de |
|---|---|---|---|
| STEP-001 | Scaffold Vite + TS + Babylon | APPROVED | — |
| STEP-002 | Config e camada de entrada | APPROVED | STEP-001 |
| STEP-003 | Personagem, câmera 3ª pessoa e colisões | IMPLEMENTED | STEP-002 |
| STEP-004 | Áudio mínimo, porta e NoiseSystem | APPROVED | STEP-003 |
| STEP-005 | Bruxa com patrulha | APPROVED | STEP-003 |
| STEP-006 | Detecção por visão | APPROVED | STEP-005 |
| STEP-007 | Esconderijo | IMPLEMENTED | STEP-006 |
| STEP-008 | Captura, derrota e reinício | IMPLEMENTED | STEP-006, STEP-007 |
| STEP-009 | Verificação da Fase 1 | IMPLEMENTED | STEP-001..008 |

Fases 2–6: sem etapas (detalhar por emenda após a Fase 1).

## Retomada (próxima sessão)
Ler só este arquivo; abrir `ROADMAP.md` na seção da etapa atual (`grep -n '^### STEP' docs/dev-workflow/ROADMAP.md`). O documento de design agora está em `docs/DESIGN.md` (antes `readme.md`; não reler inteiro); `README.md` novo explica o jogo.

## Pendências abertas
- Rodar `/dev-review` em STEP-007, 008 e 009; usuário executa o roteiro de playtest em `steps/STEP-009.md` (inclui REV-005 e decisão da Fase 2).
- Imagem de referência `WhatsApp Image ... .jpeg` (282 KB) na raiz: renomear/mover ou não versionar antes de subir ao GitHub.
- STEP-003: reverificar REV-005 no navegador (mesmos passos do RVW-003) e rodar `/dev-review STEP-003`.
- REV-006 e REV-007 corrigidos (testes); REV-008 (INFO: cone sem indicador visual) segue aberto.
- Usuário: ouvir o som da porta (TEST-005 auditivo) e decidir se a bruxa abre a porta (ver `steps/STEP-005.md`).
- STEP-004..006 aprovadas, mas STEP-007 depende de câmera utilizável: confirmar REV-005 no navegador antes.
- ADR-001..006 aceitos; roadmap aprovado pelo usuário (2026-12-21).
- Git: repositório será criado depois, a pedido do usuário.
- P1 (topologia de rede PC+celular): usuário autorizou ignorar "sem servidor dedicado" do readme; decidir em ADR antes da Fase 5.
