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
| Girar a câmera | mouse (arrastar) |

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
```

## Tecnologia

TypeScript, [Babylon.js](https://www.babylonjs.com/) (somente `@babylonjs/core`) e Vite. Os parâmetros de ajuste (velocidades, cone de visão, intensidade e raio de ruído) ficam em [`src/core/Config.ts`](src/core/Config.ts).

```
src/
  core/    Game (laço principal), Config, GameState (JOGANDO/CAPTURADO)
  input/   mapeamento de teclas para ações
  player/  jogador, controle de movimento, câmera 3ª pessoa
  witch/   bruxa, patrulha (WitchAI) e visão (cone + raycast)
  world/   nível greybox, porta, esconderijo, sistema de ruído
  audio/   áudio mínimo
  ui/      HUD e tela de captura
```

## Roteiro

- **Fase 1 (atual):** mover, evitar a bruxa, esconder-se, ser capturado e reiniciar.
- **Fases 2 a 6:** agachar/correr com ruído real, estados da bruxa (investigar, procurar, perseguir), distrações arremessáveis, mansão de vários andares, personagens, eventos cômicos, áudio real e cooperativo (PC + celular).

O planejamento e o registro de cada etapa são mantidos localmente, fora do repositório.
