# Decisões

## ADR-001 — Stack mínima e dependências
- **Status:** ACCEPTED (2026-12-21)
- **Contexto:** readme §11.1 fixa TypeScript, Babylon.js e Vite; §15.6 exige poucas dependências.
- **Alternativas:** pacote `babylonjs` completo (bundle grande); Playwright/Jest para testes (mais peso).
- **Decisão:** `@babylonjs/core` com imports modulares, `vite`, `typescript`, `vitest` (dev; integra com Vite, testa a lógica pura). Verificação visual via navegador, sem Playwright.
- **Consequências:** bundle menor; cada recurso Babylon exige import explícito; `@babylonjs/loaders` só quando houver GLB.

## ADR-002 — Colisão e física
- **Status:** ACCEPTED (2026-12-21)
- **Contexto:** readme §11.5 prefere recursos nativos e colisões simples.
- **Alternativas:** Havok/Cannon (física completa); colisão nativa (`checkCollisions`, elipsoide, `moveWithCollisions`).
- **Decisão:** colisão nativa do Babylon; raycast para visão; sem motor de física.
- **Consequências:** escadas exigem rampa proxy (RISK-001); objetos arremessáveis (Fase 2) terão movimento balístico simples, não física completa.

## ADR-003 — Navegação da bruxa
- **Status:** ACCEPTED (2026-12-21)
- **Contexto:** readme §6.2 pede rotas e pontos predefinidos; §11.5 pede navegação por pontos.
- **Alternativas:** plugin Recast/navmesh (dependência pesada); grafo de waypoints.
- **Decisão:** grafo de waypoints com busca de caminho simples (Fase 2+; Fase 1 usa ciclo linear).
- **Consequências:** o level design precisa posicionar waypoints; sem desvio dinâmico de obstáculos.

## ADR-004 — Separação lógica/render e preparação para multiplayer
- **Status:** ACCEPTED (2026-12-21)
- **Contexto:** readme §11.3 e §11.6: lógica separada de render/entrada; a IA da bruxa não pode rodar independente em cada cliente.
- **Alternativas:** lógica acoplada a nós Babylon (rápido, difícil de testar e sincronizar); lógica em TS puro com adaptadores finos.
- **Decisão:** ruído, visão (geometria) e máquina de estados da bruxa em TS puro, recebendo dados simples; a cena Babylon é um adaptador (raycast injetado). Entrada em ações abstratas. Sem camada de rede até a Fase 5.
- **Consequências:** testável com `vitest` sem GPU; caminho aberto para host autoritativo; pequena indireção a mais, aceita só onde há ganho (ruído, visão, IA).

## ADR-005 — Política de assets
- **Status:** ACCEPTED (2026-12-21)
- **Contexto:** não há fonte oficial de assets; o usuário autorizou qualquer material público sem direitos autorais (ambientCG, Kenney, Sketchfab etc.). Readme §14 exige licença comercial verificada e registro por asset.
- **Alternativas:** criar tudo proceduralmente (lento, visual pobre); aceitar qualquer licença gratuita (risco legal).
- **Decisão:** usar apenas assets CC0/domínio público. No Sketchfab, filtrar por CC0 e conferir a licença na página do asset (a plataforma mistura licenças). CC-BY só com aprovação do usuário. Todo asset é registrado em `ASSETS.md` (nome, autor, URL, licença, data, arquivo no projeto) antes de entrar no repositório. A imagem de referência da pasta não é asset do jogo.
- **Consequências:** custo de conferência por asset; visual dependente da oferta CC0; modelos devem respeitar orçamento de polígonos/texturas (celular, ADR-006).

## ADR-006 — Alvo online multiplataforma (PC e celular, até 5 jogadores)
- **Status:** ACCEPTED (2026-12-21) quanto ao alvo; topologia de rede PENDENTE (ver P1 no roadmap)
- **Contexto:** o jogo será online, até 5 jogadores em PCs e celulares diferentes.
- **Alternativas:** manter mobile como "futuro"; tratar celular como alvo de desempenho desde as primeiras fases.
- **Decisão:** celular é alvo de lançamento. Mantém-se implementação em ordem (PC primeiro; rede na Fase 5; toque na Fase 5/6), mas decisões de arte e renderização respeitam desde a Fase 3 um orçamento compatível com celular. A lógica da bruxa roda uma única vez (host autoritativo), conforme ADR-004.
- **Consequências:** teste de desempenho em celular a partir da Fase 3; topologia de rede (P2P com sinalização mínima x servidor leve) decidida em ADR própria antes da Fase 5, o que pode exigir emenda ao readme §11.6/§16.
