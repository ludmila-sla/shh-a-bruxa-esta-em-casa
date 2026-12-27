# Shhh! A bruxa está em casa

Jogo de furtividade em terceira pessoa, com humor e clima de Halloween, que roda no navegador.

Você invadiu sem querer a mansão de uma bruxa. Ela está em casa, patrulha os cômodos e vai te pegar se te vir. Ande devagar, faça pouco barulho, esconda-se e escape sem ser descoberto. Não há combate nem enigmas: a única arma é a cautela.

> Estado: protótipo da Fase 1 (uma sala greybox com blocos simples, sem arte final). O design completo do jogo é mantido localmente, fora do repositório.

## Como jogar

| Ação | Teclas |
|---|---|
| Andar | `W` `A` `S` `D` ou setas |
| Correr (mais rápido) | `Shift` |
| Agachar (mais lento) | `Ctrl` ou `C` |
| Interagir: abrir/fechar porta, entrar/sair do armário, reiniciar após ser pego | `E` ou `Espaço` |
| Girar a câmera | mouse (arrastar com o botão direito) |

No celular (tela de toque, na horizontal): arraste no lado esquerdo para andar (joystick), arraste no lado direito para girar a câmera, e use os botões Interagir, Correr e Agachar. Toque na tela para reiniciar após ser pego.

O HUD no canto superior esquerdo mostra a dica de interação e os últimos ruídos gerados (útil para depuração).

## Como o jogo funciona

- **A bruxa patrulha.** Ela percorre uma rota fixa de pontos pela casa, parando um instante em cada um.
- **Ela enxerga em um cone.** Vê você se estiver à frente dela, a até 10 m, em um ângulo de 45 graus para cada lado, e sem parede ou porta fechada no caminho.
- **Ser visto é ser pego.** Ao ser detectado, os controles travam, aparece a tela "A bruxa te pegou!" e `E`/`Espaço` reinicia a sala (jogador, bruxa e porta voltam ao início).
- **Esconda-se.** Perto do armário verde, `E` te coloca dentro: você fica invisível e indetectável, mas não anda. `E` de novo te devolve à frente do armário.
- **Ruído.** Por enquanto só a porta gera ruído (a velha range alto), registrado no HUD. Passos, corrida e a reação da bruxa ao barulho (investigar, procurar, perseguir) vêm nas próximas fases.
- **Porta.** Abre e fecha com `E`. A bruxa também a abre ao se aproximar. Não dá para fechar a porta com alguém no vão.

## Rodar localmente

Requer Node.js 20.19 ou superior.

```bash
npm install
npm run dev        # servidor de desenvolvimento (Vite)
npm test           # testes (Vitest)
npm run typecheck  # checagem de tipos
npm run build      # build de produção em dist/
npm run relay      # relay do modo cooperativo (porta 8787, ou PORT)
```

### Cooperativo

O anfitrião cria uma sala e até 4 amigos entram pelo código. A bruxa roda só no anfitrião; os convidados recebem o estado dela pelo relay (`server/relay.mjs`, WebSocket). Para jogar em rede local:

1. `npm run relay` na máquina que será o servidor.
2. Abrir o jogo com a variável `VITE_RELAY_URL` apontando para ele (por exemplo `VITE_RELAY_URL=ws://192.168.0.10:8787 npm run dev`). Sem a variável, o cliente usa `ws://localhost:8787`.

A hospedagem pública do relay ainda não foi decidida. A dependência `ws` existe só para o relay (Node não traz servidor WebSocket).

Arte e licenças: [`ASSETS.md`](ASSETS.md).

## Tecnologia

TypeScript, [Babylon.js](https://www.babylonjs.com/) (`@babylonjs/core` e `@babylonjs/loaders`), Vite e `ws` (relay). Os parâmetros de ajuste (velocidades, cone de visão, intensidade e raio de ruído) ficam em [`src/core/Config.ts`](src/core/Config.ts).

```
src/
  core/    Game (laço principal), Config, GameState, World
  game/    objetivo, furtividade, eventos cômicos, configurações
  input/   teclado, toque e mapeamento de ações
  player/  jogador, controle de movimento, câmera 3ª pessoa
  witch/   bruxa, WitchBrain (estados), Navigator e visão
  world/   mansão (grade, layout, mobília), porta, esconderijo, ruído
  art/     personagens GLB, animação, texturas e atmosfera
  assets/  carregamento dos GLB e biblioteca de props
  net/     cliente do relay, protocolo, interpolação, jogadores remotos
  audio/   áudio gerado por código
  ui/      menu, HUD e telas
server/    relay de salas (Node + ws)
```

## Roteiro

- **Atual:** mansão de 3 andares, bruxa com estados, objetivo (chave e porta principal), personagens, eventos cômicos, áudio e cooperativo (PC + celular).
- **Pendente:** publicação do relay, teste em aparelho real e playtest completo.

O planejamento e o registro de cada etapa são mantidos localmente, fora do repositório.
