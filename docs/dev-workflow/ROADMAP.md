# ROADMAP — shhh, a bruxa está em casa

- **Status:** `APPROVED` (usuário, 2026-12-21)
- **Porte:** G no conjunto (multiplayer, publicação); o detalhamento desta versão cobre só a Fase 1 (porte M)
- **Data:** 2026-12-21
- **Fonte:** `readme.md` (fonte de verdade do design; este roadmap não o duplica)
- **Referência visual:** `WhatsApp Image 2026-12-21 at 13.47.26.jpeg` (mansão vitoriana sob lua cheia, escadaria de pedra com lampiões, abóboras, folhas vermelhas, gato preto em galho, bruxa de vestido vinho com chapéu de rosas). Serve só de atmosfera/paleta (readme §2.1); não entra no jogo como asset.
- **Emenda 2026-12-21:** nome do jogo; jogo online para até 5 jogadores em PC e celular; política de assets; ADR-001..004 aceitos.

## 1. Problema, objetivo e resultado esperado
Jogo de stealth em 3ª pessoa no navegador (Babylon.js + TypeScript): fugir da mansão sem ser achado pela bruxa. A prioridade é validar cedo se a mecânica de furtividade é divertida (Fase 1) antes de investir em conteúdo, arte ou multiplayer.

## 2. Escopo e fora de escopo
- **Dentro (detalhado):** Fase 1 — protótipo funcional (readme §12).
- **Dentro (macro, detalhar por emenda ao fim da fase anterior):** Fases 2–6.
- **Fora:** tudo do readme §16; mobile; servidor dedicado; qualquer sistema não previsto. Nada é antecipado de fases futuras.

## 3. Requisitos
Fase 1:
- `REQ-001` `npm run dev` abre uma cena 3D no navegador desktop; `npm run build` gera build sem erro.
- `REQ-002` Um personagem se move em 3ª pessoa (andar) com câmera e colide com paredes/móveis.
- `REQ-003` Uma porta abre com som e gera ruído.
- `REQ-004` NoiseSystem registra local, intensidade, origem e instante de cada ruído; intensidades vêm de `Config.ts`.
- `REQ-005` A bruxa patrulha waypoints predefinidos entre a sala e o corredor.
- `REQ-006` A bruxa detecta o jogador por distância + ângulo + linha de visão (raycast); obstáculo bloqueia.
- `REQ-007` O jogador entra/sai de um esconderijo; escondido, não é detectado.
- `REQ-008` Ao ser detectado, ocorre captura → tela de derrota → reinício da sala.
- `REQ-009` Lógica de jogo (ruído, IA, visão) não depende de Babylon nem do DOM; entrada passa por ações abstratas.

Não funcionais:
- `REQ-NF-01` Sem física completa, sem sombras dinâmicas em tudo, sem pós-processamento pesado (readme §2.5, §13). Meta de partida: ≥30 fps em iGPU (suposição, confirmar).
- `REQ-NF-02` Dependências mínimas (ADR-001); cada nova exige justificativa.

Fases 2–6 (macro, sem etapas ainda): `REQ-010` furtividade completa (agachar, correr, investigar, perseguir, retornar, distrações); `REQ-011` mansão multi-andar conectada; `REQ-012` personagens/animações/gato/eventos/áudio/UI; `REQ-013` coop online de até 5 jogadores em dispositivos diferentes (PC e celular); `REQ-014` objetivo de fuga, menus, otimização, navegadores desktop e móveis suportados; `REQ-015` controles por toque (camada de entrada, Fase 5/6; não antes).

## 4. Suposições e pendências
Suposições (valem até o usuário corrigir):
- S1 — Visual da Fase 1 continua greybox com primitivas Babylon: validar a mecânica antes de gastar com arte. Assets reais entram na Fase 3 (ADR-005).
- S2 — Sons da Fase 1 são sintetizados no código (WebAudio/oscilador), sem arquivos. Áudio real entra na Fase 4, conforme ADR-005.
- S3 — Captura na Fase 1 = reinício da sala. A regra definitiva (readme §6.4) fica para a Fase 2/6.
- S4 — Navegadores suportados: Chrome, Edge e Firefox recentes no desktop; Chrome Android e Safari iOS recentes no celular (verificação nas Fases 5–6).
- S5 — Verificação visual obrigatória (readme §15.5) via navegador controlado pela skill `run`/Chrome; sem adicionar Playwright.
- S6 — Máximo de 5 jogadores (confirmado), todos online; arquitetura (estado em TS puro, entrada abstrata) já considera isso, mas nada de rede é implementado antes da Fase 5.

Pendentes (não bloqueiam a Fase 1; perguntar antes da fase indicada):
- P1 — Topologia de rede (P2P WebRTC com host autoritativo + sinalização mínima, ou servidor leve): decidir em ADR antes da Fase 5. O usuário autorizou ignorar a cláusula "sem servidor dedicado" do readme (§11.6/§16).
- Resolvidas: nome ("shhh, a bruxa está em casa"); nº de jogadores (5, online); origem dos assets (ADR-005); imagem de referência (na pasta).

## 5. Arquitetura atual
Projeto novo: a pasta contém `readme.md`, a imagem de referência e `docs/`. Todo o código será criado do zero (autorizado). O repositório Git será criado depois, a pedido do usuário; até lá não há como reverter via Git.

## 6. Solução e trade-offs
Resumo (detalhe em `DECISIONS.md`):
- ADR-001 Stack mínima: `vite`, `typescript`, `@babylonjs/core` (imports modulares), `vitest` (dev).
- ADR-002 Colisão com `checkCollisions` + elipsoide nativos do Babylon; sem motor de física.
- ADR-003 Bruxa navega por grafo de waypoints; sem plugin de navmesh.
- ADR-004 Lógica em TS puro (testável sem GPU) separada da cena; entrada por ações abstratas; bruxa e ruídos numa simulação única, preparada para ser autoritativa no host (multiplayer).

Estrutura-alvo da Fase 1 (subconjunto de readme §11.4, só o que for usado):
`src/main.ts`, `core/{Game,Config}.ts`, `input/InputManager.ts`, `player/{Player,PlayerController}.ts`, `witch/{Witch,WitchAI}.ts`, `world/{NoiseSystem,HidingSpot,Door}.ts`, `audio/AudioManager.ts`, `ui/HUD.ts`. `SceneManager`, `multiplayer/` e `MainMenu` só quando houver necessidade.

## 7. Etapas — Fase 1 (protótipo funcional)
Comandos de verificação padrão (definidos na STEP-001): `npm run typecheck`, `npm test`, `npm run build`, `npm run dev` (+ verificação visual).

### STEP-001 — Scaffold Vite + TS + Babylon
- **Objetivo / requisitos:** projeto roda e desenha uma cena vazia com câmera e luz. REQ-001, REQ-NF-02.
- **Dependências:** nenhuma.
- **Arquivos esperados:** `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/core/Game.ts`, `.gitignore`.
- **Aceitação:** `npm run typecheck` e `npm run build` sem erro; `npm run dev` mostra o canvas com um cubo no navegador; scripts `dev/build/typecheck/test` existem.
- **Testes:** TEST-001 verificação visual + build.
- **Riscos / rollback:** baixo; apagar o scaffold.

### STEP-002 — Config e camada de entrada
- **Objetivo / requisitos:** `Config.ts` com intensidades/raios de ruído e parâmetros da bruxa; `InputManager` converte teclado em ações abstratas (mover, interagir, agachar…). REQ-009, REQ-004 (parte).
- **Dependências:** STEP-001.
- **Arquivos:** `src/core/Config.ts`, `src/input/InputManager.ts`.
- **Aceitação:** nenhum valor de ruído/visão fora de `Config.ts` (`grep` por números mágicos nos módulos de lógica); ações lidas no console/HUD de debug ao pressionar teclas.
- **Testes:** TEST-002 unitário do mapeamento tecla→ação (lógica pura).
- **Riscos:** baixo.

### STEP-003 — Personagem, câmera 3ª pessoa e colisões
- **Objetivo / requisitos:** cápsula controlável com câmera de 3ª pessoa em sala + corredor (greybox). REQ-002.
- **Dependências:** STEP-002.
- **Arquivos:** `src/player/Player.ts`, `PlayerController.ts`, cena greybox em `Game.ts` (ou `world/Level.ts` se crescer).
- **Aceitação:** WASD move relativo à câmera; não atravessa paredes nem móveis; câmera não atravessa parede de forma perceptível; sem tremor ao deslizar em quinas. Verificação visual.
- **Testes:** TEST-003 visual (andar, bater em parede/quina); teste unitário da conversão entrada→vetor de movimento.
- **Riscos / rollback:** câmera clipando em paredes (RISK-005) → colisão simples da câmera.

### STEP-004 — Áudio mínimo, porta e NoiseSystem
- **Objetivo / requisitos:** porta interativa com som sintetizado; `NoiseSystem` registra e expõe eventos de ruído. REQ-003, REQ-004.
- **Dependências:** STEP-003.
- **Arquivos:** `src/audio/AudioManager.ts`, `src/world/Door.ts`, `src/world/NoiseSystem.ts`.
- **Aceitação:** tecla de interação abre/fecha a porta tocando som; cada abertura gera um `NoiseEvent {posição, intensidade, origem, instante}`; HUD de debug lista os últimos ruídos; áudio só inicia após gesto do usuário (política do navegador).
- **Testes:** TEST-004 unitário do NoiseSystem (registro, expiração, consulta por raio/intensidade); TEST-005 visual/auditivo da porta.
- **Riscos:** autoplay bloqueado → iniciar o contexto no primeiro input.

### STEP-005 — Bruxa com patrulha
- **Objetivo / requisitos:** bruxa (cápsula colorida) percorre waypoints em ciclo na sala e no corredor, respeitando colisões. REQ-005.
- **Dependências:** STEP-003.
- **Arquivos:** `src/witch/Witch.ts`, `WitchAI.ts` (estado único PATRULHANDO; máquina de estados preparada, sem estados futuros).
- **Aceitação:** a bruxa completa o ciclo repetidamente sem travar em paredes; pausa curta em waypoints configurável em `Config`.
- **Testes:** TEST-006 unitário da seleção do próximo waypoint/ciclo; TEST-007 visual de 2 ciclos completos.
- **Riscos:** travar em quina → waypoints bem posicionados e raio de chegada.

### STEP-006 — Detecção por visão
- **Objetivo / requisitos:** a bruxa detecta o jogador por distância, ângulo e raycast. REQ-006.
- **Dependências:** STEP-005.
- **Arquivos:** `src/witch/Vision.ts` (cálculo puro de cone/distância) + raycast na integração (`Witch.ts`).
- **Aceitação:** detecta no cone e dentro do alcance; não detecta atrás, fora do alcance ou com parede entre ambos; cone/alcance de `Config`; indicador de debug opcional do cone.
- **Testes:** TEST-008 unitário da geometria (dentro/fora/atrás/limite); TEST-009 visual com parede bloqueando.
- **Riscos:** raycast atingir o próprio jogador/bruxa → filtrar por máscara de colisão.

### STEP-007 — Esconderijo
- **Objetivo / requisitos:** entrar/sair de um armário; escondido, o jogador fica invisível e indetectável. REQ-007.
- **Dependências:** STEP-006.
- **Arquivos:** `src/world/HidingSpot.ts`; ajuste em `Player`/`PlayerController`.
- **Aceitação:** interação entra e sai; escondido não se move e a visão da bruxa o ignora; sair devolve o controle na posição correta (sem ficar preso na parede).
- **Testes:** TEST-010 unitário (detecção ignora jogador escondido); TEST-011 visual (bruxa passa em frente ao armário).
- **Riscos:** posição de saída inválida → ponto de saída explícito no esconderijo.

### STEP-008 — Captura, derrota e reinício
- **Objetivo / requisitos:** detecção leva à captura; tela de derrota simples; reinício reposiciona jogador e bruxa. REQ-008.
- **Dependências:** STEP-006, STEP-007.
- **Arquivos:** `src/ui/HUD.ts`, `core/Game.ts` (estado de jogo mínimo: JOGANDO / CAPTURADO).
- **Aceitação:** detectado → bloqueia controles → mostra tela → tecla reinicia; estado totalmente resetado (porta, esconderijo, bruxa), sem acúmulo de listeners/objetos após vários reinícios.
- **Testes:** TEST-012 visual de 3 ciclos captura→reinício; unitário do reset de estado.
- **Riscos:** vazamento ao reiniciar → reinício reaproveita a cena e reseta estado em vez de recriar tudo.

### STEP-009 — Verificação da Fase 1
- **Objetivo:** confirmar o critério de conclusão (readme §12): mover, evitar a bruxa, esconder-se e ser capturado ao falhar.
- **Dependências:** STEP-001..008.
- **Aceitação:** `npm run typecheck`, `npm test`, `npm run build` limpos; roteiro de playtest executado e registrado em `steps/STEP-009.md`; lista curta do que está/não está divertido para decidir a Fase 2.
- **Riscos:** o protótipo não ser divertido → decisão do usuário antes de investir (ponto de parada).

## 7.1 Fases 2–6 (macro; detalhar por emenda em `ROADMAP.md` ao concluir a anterior)
- **Fase 2:** agachar/correr, intensidades de ruído, estados Investigando/Procurando/Perseguindo/Retornando, distrações arremessáveis. Pré-requisito: Fase 1 aprovada.
- **Fase 3:** mansão multi-andar contínua (escadas), portas, esconderijos, objetos, iluminação. Inicia com *spike* de escada/colisão vertical (RISK-001). Primeiros assets reais (ADR-005; `@babylonjs/loaders` para GLB) com orçamento de polígonos/texturas pensado para celular; paleta e atmosfera guiadas pela imagem de referência.
- **Fase 4:** personagens selecionáveis, animações, gato, eventos cômicos (com limite de frequência), áudio real (ADR-005), UI.
- **Fase 5:** coop online até 5 jogadores. Resolver P1 antes; exige ADR de rede, host autoritativo para a bruxa/ruídos, e revisão de segurança. Inclui controles por toque (REQ-015) para celular.
- **Fase 6:** objetivo de fuga, vitória/derrota, menus, configurações gráficas, otimização (PC e celular), compatibilidade (S4).

## 8. Riscos
| ID | Risco | P×I | Mitigação |
|---|---|---|---|
| RISK-001 | Escadas/colisão vertical com elipsoide dão trancos ou prendem | 3×4 | Rampa invisível sobre degraus; spike no início da Fase 3 |
| RISK-002 | Multiplayer tardio força reescrita da IA/ruído | 3×4 | REQ-009/ADR-004: lógica pura, entrada abstrata, simulação única da bruxa; sem rede antes da hora |
| RISK-003 | Asset com licença incompatível (ex.: Sketchfab mistura licenças) | 3×4 | ADR-005: só CC0/domínio público; conferir a licença na página do asset e registrar em `ASSETS.md` antes de usar; greybox na Fase 1 |
| RISK-008 | Rede entre PC e celular (NAT, latência, servidor) e segurança de sessão | 4×4 | Decidir P1 cedo na Fase 5; host autoritativo; validar toda mensagem; teste com 5 clientes |
| RISK-004 | Estouro da cota de tokens (teto 40%) | 3×3 | Etapas pequenas; `STATUS.md` como ponto de retomada; sem subagentes; sem releitura do readme |
| RISK-005 | Câmera 3ª pessoa atravessa paredes | 4×2 | Colisão simples da câmera (STEP-003) |
| RISK-006 | Desempenho em PC modesto e celulares | 3×4 | Orçamento de luzes/sombras/draw calls; imports modulares; texturas pequenas; medir fps no STEP-009 e em cada fase, incluindo celular a partir da Fase 3 |
| RISK-007 | Protótipo não divertido | 2×5 | Ponto de parada no STEP-009 antes das fases seguintes |

## 9. Segurança, dependências e rollback (para as próximas etapas)
- **Superfícies de segurança:** nenhuma na Fase 1 (sem rede, sem dados de usuário). Fase 5: validação de mensagens de rede, autoridade do host, limite de taxa, sessão.
- **Dependências:** `@babylonjs/core`, `vite`, `typescript`, `vitest` (dev), todas aceitas no ADR-001; `@babylonjs/loaders` a partir da Fase 3 (GLB); biblioteca/serviço de rede só após ADR da Fase 5.
- **Migrations/configurações:** nenhuma. Rollback: cada etapa é revisável isolada; sem Git ainda, recomenda-se `git init` antes da STEP-001 para permitir reverter.
- **Refatorações oportunas:** nenhuma (projeto novo).
- **Protocolo de sessão (readme §15.1):** não há indicador de cota acessível ao agente; consumo é estimado de forma conservadora e nunca afirmado como medido. Ao se aproximar do teto, o agente grava o ponto em `STATUS.md` e para.
