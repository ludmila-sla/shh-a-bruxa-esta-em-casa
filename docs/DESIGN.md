# PROJETO: MANSÃO DA BRUXA

## Documento de design e especificação técnica

**Status:** Planejamento inicial
**Engine:** Babylon.js
**Linguagem:** TypeScript
**Plataforma inicial:** Navegadores desktop
**Plataformas futuras:** PC e dispositivos móveis
**Gênero:** Stealth, exploração e comédia
**Modo de jogo:** Individual e cooperativo
**Diretriz principal:** Desenvolver um jogo divertido, visualmente marcante e tecnicamente simples, evitando funcionalidades e estruturas desnecessárias.

---

# 1. VISÃO GERAL

## 1.1. Conceito

Um grupo de amigos acaba entrando acidentalmente na propriedade de uma bruxa durante a noite de Halloween.

Ao perceberem onde estão, descobrem que precisam encontrar uma maneira de sair da mansão sem serem descobertos pela proprietária.

A mansão é enorme, possui vários andares, corredores, escadarias, quartos, passagens e ambientes que podem apresentar diferentes riscos.

A bruxa circula pela residência seguindo sua própria rotina. Os jogadores precisam observar seus movimentos, evitar ruídos, utilizar esconderijos e aproveitar oportunidades para atravessar os ambientes.

O jogo combina furtividade, exploração e situações cômicas.

O objetivo não é derrotar a bruxa, combater criaturas ou resolver enigmas. O objetivo é escapar sem ser encontrado.

## 1.2. Identidade do jogo

- Gênero: stealth e exploração.
- Perspectiva: terceira pessoa.
- Ambiente: mansão gótica de Halloween.
- Estilo gráfico: 3D estilizado, gótico e fantasioso.
- Atmosfera: sombria, misteriosa e ocasionalmente engraçada.
- Jogabilidade: individual ou cooperativa.
- Dificuldade: acessível, mas com desafios de furtividade.
- Progressão: exploração de diferentes ambientes e andares.
- Combate: não haverá sistema de combate.
- Puzzles: não haverá enigmas ou desafios baseados em sequências e combinações.

## 1.3. Experiência desejada

O jogador deve sentir que está invadindo um lugar onde definitivamente não deveria estar.

A tensão deve surgir da possibilidade de ser descoberto, dos sons da casa, da movimentação da bruxa e dos acontecimentos inesperados.

O humor deve surgir principalmente das situações e interações, não de diálogos constantes ou piadas forçadas.

O jogo não deve ser infantil, mas também não deve apresentar terror pesado, violência gráfica ou situações excessivamente perturbadoras.

---

# 2. DIREÇÃO ARTÍSTICA

## 2.1. Referência visual

A referência visual fornecida pelo criador do projeto apresenta uma mansão gótica durante uma noite de Halloween.

Elementos que devem orientar a direção artística:

- Arquitetura vitoriana e gótica.
- Mansão alta, com torres, telhados inclinados e janelas iluminadas.
- Árvores retorcidas e vegetação de outono.
- Folhas avermelhadas, abóboras e jardins abandonados.
- Escadarias de pedra.
- Iluminação quente nas janelas e ambientes internos.
- Luar frio, neblina e sombras.
- Bruxaria representada por elementos clássicos de fantasia.

A imagem é uma referência de atmosfera e composição, não um modelo a ser reproduzido literalmente.

## 2.2. Paleta de cores

Cores predominantes:

- Preto e cinza-escuro.
- Roxo profundo.
- Vinho e vermelho escuro.
- Marrom envelhecido.
- Laranja queimado.
- Dourado e amarelo de iluminação.
- Azul frio para iluminação noturna.

## 2.3. Personagens

Os personagens devem ter aparência estilizada, com proporções levemente exageradas e expressões bem definidas.

Não devem parecer personagens infantis ou excessivamente caricatos.

O objetivo é equilibrar uma aparência simpática com a atmosfera gótica do ambiente.

## 2.4. Cenários

A mansão deve transmitir a sensação de ser maior do que a área efetivamente explorável.

Utilizar:

- Móveis antigos.
- Quadros e retratos.
- Armaduras decorativas.
- Velas e candelabros.
- Cortinas pesadas.
- Estantes.
- Relógios antigos.
- Objetos de bruxaria.
- Portas e escadarias de madeira.
- Elementos decorativos que possam provocar sustos.

Os objetos decorativos não precisam ser interativos.

Priorizar reutilização de modelos, materiais e componentes.

## 2.5. Desempenho visual

O projeto deve priorizar desempenho em computadores modestos.

Evitar:

- Modelos excessivamente detalhados.
- Texturas gigantes.
- Muitas luzes dinâmicas.
- Sombras dinâmicas em todos os objetos.
- Efeitos de partículas em excesso.
- Física desnecessária.
- Pós-processamento pesado.

A iluminação deve ser construída principalmente com iluminação estática ou simplificada, complementada por poucas fontes dinâmicas.

---

# 3. ESTRUTURA DA MANSÃO

## 3.1. Conceito

A mansão deve possuir vários andares fisicamente conectados.

Escadarias, corredores e passagens devem permitir que os jogadores circulem verticalmente pelo ambiente.

Não utilizar carregamento de cenas separadas para simular andares que deveriam ser conectados fisicamente.

O primeiro cenário completo deve ser pequeno, mas representar a estrutura vertical da mansão.

## 3.2. Distribuição inicial

### Área externa

- Jardim.
- Caminho de entrada.
- Escadaria principal.
- Porta de entrada.
- Vegetação e abóboras.

### Térreo

- Hall principal.
- Sala de estar.
- Cozinha.
- Corredor.
- Escadaria principal.

### Primeiro andar

- Corredor.
- Quarto de hóspedes.
- Biblioteca.
- Banheiro.
- Escadaria.

### Segundo andar

- Sótão.
- Laboratório da bruxa.
- Quarto da bruxa.
- Corredores menores.

Essa distribuição representa a estrutura planejada, não uma exigência de construir todos os ambientes imediatamente.

O primeiro protótipo deve conter apenas uma pequena área conectada, com pelo menos uma mudança de andar.

## 3.3. Navegação

A mansão deve possuir caminhos alternativos sempre que possível.

Exemplos:

- Escadaria principal.
- Escadaria secundária.
- Corredores.
- Passagens entre quartos.
- Portas que conectam ambientes.
- Rotas que permitem evitar a bruxa.

As rotas devem ser compreensíveis e não depender de enigmas.

Portas trancadas podem exigir uma chave convencional ou um objetivo simples de exploração. Não criar puzzles para abrir portas.

---

# 4. PERSONAGENS JOGÁVEIS

## 4.1. Modos de jogo

O jogo deve permitir:

**Modo individual:**

- Um jogador controla um personagem.
- Os demais personagens não precisam existir como NPCs.

**Modo cooperativo:**

- Cada jogador escolhe um personagem.
- Todos compartilham o mesmo ambiente e objetivo.
- Os jogadores podem ajudar uns aos outros.

O número máximo de jogadores ainda deverá ser confirmado. Utilizar quatro jogadores como referência provisória de arquitetura, sem implementar sistemas complexos de lobby antes da necessidade.

## 4.2. Seleção de personagens

Criar personagens visualmente diferentes.

As diferenças iniciais devem ser predominantemente estéticas:

- Roupas.
- Cores.
- Cabelos.
- Acessórios.
- Expressões.

Não criar árvores de habilidades, classes, atributos complexos ou sistemas de progressão de personagens.

Todos devem conseguir realizar as mesmas ações fundamentais.

## 4.3. Movimentação

A movimentação precisa incluir:

- Andar.
- Correr.
- Agachar.
- Movimentar-se silenciosamente.
- Interagir com objetos.
- Pegar e soltar objetos.
- Entrar e sair de esconderijos.

A movimentação deve ser responsiva e não excessivamente realista.

## 4.4. Animações

Animações necessárias:

- Idle.
- Caminhada.
- Corrida.
- Agachamento.
- Interação.
- Pegar objetos.
- Soltar objetos.
- Entrar em esconderijos.
- Sair de esconderijos.
- Reações de susto.
- Captura ou derrota.

Utilizar animações reaproveitáveis sempre que possível.

---

# 5. MECÂNICA DE FURTIVIDADE

Esta é a mecânica central do jogo.

## 5.1. Sistema de ruído

As ações dos personagens podem produzir ruído.

Valores devem ser configuráveis, não espalhados diretamente pelos scripts.

Referência inicial:

| Ação                        | Intensidade |
| --------------------------- | ----------- |
| Andar                       | Baixa       |
| Agachar e andar             | Muito baixa |
| Correr                      | Média       |
| Abrir porta silenciosamente | Muito baixa |
| Abrir porta enferrujada     | Alta        |
| Derrubar objeto             | Alta        |
| Quebrar objeto              | Muito alta  |
| Gritar                      | Muito alta  |

O sistema deve registrar:

- Localização do ruído.
- Intensidade.
- Origem do ruído.
- Momento em que ocorreu.

A bruxa deve conseguir investigar ruídos conforme sua intensidade e distância.

Não é necessário simular propagação acústica realista. Utilizar distâncias e limites configuráveis.

## 5.2. Visibilidade

A bruxa deve conseguir perceber personagens que estejam dentro de seu campo de visão.

Considerar:

- Distância.
- Direção.
- Obstáculos entre os personagens.
- Iluminação, quando tecnicamente viável.

Não implementar visão realista complexa.

Uma verificação simples de distância, ângulo e linha de visão é suficiente.

## 5.3. Esconderijos

Esconderijos previstos:

- Armários.
- Embaixo de camas.
- Atrás de cortinas.
- Baús.
- Atrás de móveis grandes.

O sistema deve permitir:

- Entrar.
- Sair.
- Ocultar o personagem visualmente.
- Impedir que a bruxa o detecte normalmente enquanto estiver escondido.

Alguns esconderijos podem ser verificados pela bruxa em situações específicas.

Não criar um sistema complexo de inventário ou gerenciamento de esconderijos.

## 5.4. Objetos interativos

Objetos podem ser:

- Pegos.
- Soltos.
- Derrubados.
- Movimentados.
- Utilizados como distração.

Exemplos:

- Vasos.
- Livros.
- Garrafas.
- Pequenos objetos decorativos.

Não é necessário que todos os objetos da mansão sejam interativos.

Utilizar uma lista pequena de objetos configurados para interação.

## 5.5. Distrações

Os jogadores podem produzir ruídos intencionais para desviar a atenção da bruxa.

Exemplos:

- Arremessar um objeto.
- Derrubar alguma coisa.
- Ativar um aparelho barulhento.

A distração não deve funcionar como uma garantia de segurança. A bruxa deve investigar o local e retornar à rotina posteriormente.

---

# 6. INTELIGÊNCIA ARTIFICIAL DA BRUXA

A bruxa deve funcionar como uma NPC com estados de comportamento simples e previsíveis o suficiente para serem compreendidos pelo jogador.

Não utilizar inteligência artificial generativa ou serviços externos para controlar seu comportamento.

## 6.1. Estados

### Patrulhando

- Caminha por pontos predefinidos.
- Circula pelos ambientes.
- Sobe e desce escadas.
- Executa atividades da rotina.

### Investigando

- Reage a ruídos.
- Desloca-se até a origem do evento.
- Observa o ambiente.
- Pode procurar sinais de invasão.

### Procurando

- Ativado quando encontra indícios ou percebe um personagem.
- Procura nas proximidades.
- Verifica possíveis esconderijos quando apropriado.

### Perseguindo

- Ativado quando identifica um personagem.
- Tenta alcançá-lo.
- Deve respeitar a navegação física da mansão.

### Retornando

- Retorna ao ponto ou atividade anterior.
- Pode permanecer desconfiada temporariamente.

## 6.2. Rotina independente

A bruxa deve realizar atividades sem depender da presença dos jogadores.

Exemplos:

- Preparar poções.
- Caminhar pelos corredores.
- Ir à cozinha.
- Sentar-se.
- Dormir.
- Conversar com o gato.
- Subir e descer escadas.

As atividades devem ser implementadas com pontos e rotas predefinidas.

Não criar um sistema de comportamento excessivamente complexo.

## 6.3. Percepção

A bruxa não pode saber automaticamente onde os jogadores estão.

Ela deve reagir aos eventos que consegue perceber:

- Ruídos.
- Personagens visíveis.
- Portas abertas.
- Objetos deslocados.
- Objetos quebrados.

O conhecimento da bruxa sobre a posição dos jogadores deve ser limitado e coerente com as informações recebidas.

## 6.4. Captura

A captura deve representar uma consequência de falhar na furtividade.

A implementação exata da recuperação após captura ainda precisa ser definida.

Não implementar morte violenta, combate ou sistemas de dano.

---

# 7. EVENTOS CÔMICOS E IMPREVISTOS

O humor deve surgir das interações e acontecimentos inesperados.

Exemplos:

- Um gato aparece repentinamente e assusta os personagens.
- Um quadro cai.
- Uma armadura produz um ruído inesperado.
- Um rato atravessa o corredor.
- Uma porta range mesmo quando o jogador tenta abri-la cuidadosamente.
- Um personagem tropeça.
- Um objeto cai durante uma tentativa de esconder-se.
- Um jogador assusta outro involuntariamente.

Os eventos devem ser simples e reutilizáveis.

O gato pode:

- Circular por determinados ambientes.
- Dormir em locais inesperados.
- Atravessar corredores.
- Derrubar objetos ocasionalmente.
- Reagir aos personagens.

Não criar uma inteligência artificial complexa para o gato.

Os eventos aleatórios devem ter limites de frequência para não se tornarem irritantes.

---

# 8. OBJETIVO E PROGRESSÃO

O objetivo principal é escapar da mansão.

A progressão deve ser baseada em exploração e oportunidades de movimentação, não em enigmas.

Possíveis objetivos:

- Encontrar uma saída.
- Conseguir acesso a ambientes bloqueados por chaves comuns.
- Encontrar uma oportunidade para atravessar determinadas áreas.
- Evitar a bruxa durante deslocamentos importantes.

Não criar:

- Sistema de crafting.
- Árvore de habilidades.
- Missões secundárias complexas.
- Colecionáveis obrigatórios.
- Quebra-cabeças.
- Combate.
- Inventário com gerenciamento de peso.

A primeira versão deve ter um objetivo principal e uma condição clara de vitória.

A narrativa pode ser apresentada por pequenos acontecimentos ambientais, sem depender de longas sequências de diálogo.

---

# 9. ÁUDIO

O áudio é importante para a atmosfera e para a jogabilidade.

## 9.1. Sons ambientais

- Vento.
- Chuva, quando aplicável.
- Madeira rangendo.
- Relógios.
- Lareiras.
- Passos distantes.
- Sons ocasionais da casa.

## 9.2. Sons de interação

- Portas abrindo e fechando.
- Objetos caindo.
- Vidros quebrando.
- Passos dos personagens.
- Passos da bruxa.
- Armários.
- Interações com esconderijos.

## 9.3. Sons de personagens

- Reações de susto.
- Risadas ocasionais.
- Respiração.
- Pequenos grunhidos.

Evitar excesso de falas gravadas. Utilizar efeitos sonoros reaproveitáveis.

## 9.4. Música

A trilha deve ser atmosférica, com influência de Halloween e fantasia gótica.

A música pode variar de acordo com o nível de perigo, sem necessidade de uma trilha diferente para cada ambiente.

Todo áudio deverá ser original ou possuir licença compatível com distribuição comercial.

---

# 10. INTERFACE

A interface deve ser discreta e não ocupar excessivamente a tela.

Elementos necessários:

- Menu principal.
- Seleção de modo de jogo.
- Seleção de personagem.
- Interface de sessão cooperativa, quando implementada.
- Indicadores de interação.
- Indicador de perigo ou alerta.
- Configurações de áudio.
- Configurações gráficas básicas.
- Tela de vitória.
- Tela de captura ou derrota.

Não utilizar indicadores excessivos.

O jogador deve conseguir entender o perigo principalmente pelos sons, animações e comportamento da bruxa.

---

# 11. TECNOLOGIA E ARQUITETURA

## 11.1. Stack

- TypeScript.
- Babylon.js.
- HTML.
- CSS.
- Vite para desenvolvimento e build.
- Git para versionamento.
- Ambiente de desenvolvimento online.

Não utilizar Godot, Unity ou Unreal.

Não exigir instalação de ferramentas 3D pelo criador do projeto.

## 11.2. Plataforma

A primeira versão deve funcionar diretamente no navegador.

O desenvolvimento deve considerar uma possível versão futura para:

- PC.
- Android.
- iOS.

A implementação inicial deve priorizar navegadores desktop.

Não implementar simultaneamente todas as plataformas.

## 11.3. Compatibilidade futura

Evitar dependências desnecessárias do navegador.

Separar:

- Lógica do jogo.
- Renderização.
- Entrada de controles.
- Áudio.
- Comunicação multiplayer.
- Interface.

Criar uma camada de entrada que permita futuramente utilizar teclado, mouse, controles e toque sem reescrever a lógica dos personagens.

Não implementar controles mobile agora. Apenas evitar decisões que impeçam sua implementação futura.

## 11.4. Organização do código

A estrutura deve ser pequena e organizada por responsabilidade.

Exemplo de referência:

src/
core/
Game.ts
SceneManager.ts
Config.ts
player/
Player.ts
PlayerController.ts
witch/
Witch.ts
WitchAI.ts
world/
Interactable.ts
NoiseSystem.ts
HidingSpot.ts
audio/
AudioManager.ts
ui/
MainMenu.ts
HUD.ts
input/
InputManager.ts
multiplayer/
main.ts

Não criar arquivos adicionais sem necessidade.

A estrutura é uma referência, não uma obrigação de criar todos os arquivos antecipadamente.

## 11.5. Física e colisões

Utilizar os recursos nativos do Babylon.js sempre que possível.

Priorizar:

- Colisões simples.
- Detecção de obstáculos.
- Raycasts para percepção.
- Navegação por pontos ou caminhos predefinidos.

Não utilizar simulação física completa para objetos que não precisam dela.

A física deve ser aplicada apenas aos elementos necessários para a jogabilidade.

## 11.6. Multiplayer

O jogo deve ter arquitetura preparada para receber multiplayer.

O modo individual deve funcionar independentemente de servidor.

O multiplayer será implementado depois que o protótipo individual estiver funcional.

Requisitos futuros:

- Sincronização de personagens.
- Sincronização de objetos relevantes.
- Estado compartilhado da bruxa.
- Eventos de ruído.
- Entrada e saída de jogadores.
- Controle de sessão.

A implementação deve evitar que cada cliente controle independentemente a inteligência artificial da bruxa.

Não implementar servidores dedicados ou infraestrutura complexa na primeira versão.

A modalidade de conexão e a quantidade definitiva de jogadores ainda serão definidas.

---

# 12. ESCOPO DE DESENVOLVIMENTO

## Fase 1 — Protótipo funcional

Objetivo: validar a diversão da mecânica principal.

Implementar:

- Cena 3D simples.
- Um personagem.
- Câmera em terceira pessoa.
- Movimentação.
- Colisões.
- Uma sala e um corredor.
- Uma porta com som.
- Uma bruxa com patrulha simples.
- Sistema de ruído.
- Detecção de jogador.
- Um esconderijo.
- Captura.

Critério de conclusão: o jogador consegue movimentar-se, evitar a bruxa, esconder-se e ser capturado quando falha.

## Fase 2 — Furtividade completa

Implementar:

- Agachamento.
- Corrida.
- Diferentes intensidades de ruído.
- Visão da bruxa.
- Investigação.
- Perseguição.
- Retorno à rotina.
- Objetos de distração.

Critério de conclusão: as mecânicas de furtividade funcionam de maneira previsível e divertida.

## Fase 3 — Ambiente da mansão

Implementar:

- Estrutura conectada de vários andares.
- Escadarias.
- Portas.
- Ambientes principais.
- Esconderijos.
- Objetos interativos.
- Iluminação e ambientação.

Critério de conclusão: existe um pequeno percurso jogável pela mansão.

## Fase 4 — Personagens e acontecimentos

Implementar:

- Personagens selecionáveis.
- Animações.
- Gato.
- Eventos cômicos.
- Sons ambientais.
- Sons de interação.
- Interface.

Critério de conclusão: o jogo possui identidade visual e sonora consistente.

## Fase 5 — Multiplayer

Implementar:

- Sessões cooperativas.
- Sincronização.
- Jogadores compartilhando o ambiente.
- Estado compartilhado da bruxa.
- Interações sincronizadas.

Critério de conclusão: dois ou mais jogadores conseguem concluir uma partida juntos.

## Fase 6 — Finalização

Implementar:

- Objetivo completo de fuga.
- Vitória e derrota.
- Menu.
- Configurações.
- Otimização.
- Compatibilidade com navegadores suportados.

Critério de conclusão: existe uma experiência curta, completa e publicável.

---

# 13. DESEMPENHO

O jogo deve priorizar:

- Baixo consumo de memória.
- Carregamento rápido.
- Modelos reutilizáveis.
- Poucos materiais.
- Texturas otimizadas.
- Iluminação econômica.
- Limitação de efeitos visuais.
- Controle da quantidade de objetos ativos.

Não buscar realismo gráfico em detrimento do desempenho.

Criar uma configuração gráfica simples, permitindo reduzir sombras e efeitos quando necessário.

O jogo deve continuar funcional em computadores modestos.

---

# 14. COPYRIGHT E LICENCIAMENTO

O projeto deve possuir identidade visual, personagens, nomes, história e elementos narrativos próprios.

Jogos existentes podem ser utilizados como referência de gênero ou inspiração técnica, mas seus elementos criativos não devem ser copiados.

Regras:

1. Não copiar personagens, modelos, mapas, texturas ou animações de outros jogos.
2. Não utilizar músicas ou efeitos sonoros sem autorização ou licença adequada.
3. Verificar a licença comercial de todos os assets externos.
4. Registrar autor, origem e licença de cada asset.
5. Não utilizar marcas ou nomes de jogos existentes como identidade do projeto.
6. Criar uma identidade própria para a mansão, a bruxa e os personagens.
7. Manter histórico de desenvolvimento no Git.

Utilizar assets gratuitos somente quando suas licenças permitirem o uso pretendido.

Não assumir que um arquivo disponível gratuitamente pode ser utilizado comercialmente.

---

# 15. REGRAS DE TRABALHO PARA O CLAUDE

Estas regras são obrigatórias durante todo o desenvolvimento.

## 15.1. Consumo de tokens e limite diário

O projeto deve consumir no máximo aproximadamente 40% da cota diária disponível do Claude.

Regras:

- Monitorar o consumo disponível sempre que houver um indicador acessível.
- Emitir um alerta quando o consumo estimado atingir 30%.
- Interromper o trabalho ao atingir 40%.
- Não iniciar outra tarefa após atingir esse limite.
- Não tentar contornar o limite utilizando sessões adicionais ou outros modelos.
- Não continuar executando tarefas em segundo plano após a interrupção.
- Apresentar um resumo do trabalho realizado e do que ficou pendente.

O limite de 40% é um teto, não uma meta de consumo.

Se a interface não disponibilizar dados exatos de consumo, informar essa limitação e trabalhar com estimativas conservadoras. Nunca afirmar que está monitorando precisamente uma cota que não consegue consultar.

## 15.2. Economia de tokens

- Ler apenas os arquivos necessários para a tarefa atual.
- Não reler toda a documentação em cada interação se o contexto já estiver disponível.
- Não reproduzir arquivos inteiros nas respostas quando bastar apresentar um resumo.
- Evitar explicações extensas e repetitivas.
- Não realizar pesquisas externas sem necessidade.
- Não criar múltiplas propostas quando uma solução simples atende ao requisito.
- Não utilizar agentes auxiliares ou subagentes sem autorização.
- Não executar análises extensas sem justificativa.
- Não gerar documentação redundante.
- Não repetir testes que já passaram sem uma alteração relevante.
- Priorizar a implementação direta e simples.

## 15.3. Controle de escopo

- Implementar somente o que estiver previsto na especificação ou for autorizado pelo criador.
- Não adicionar funcionalidades por iniciativa própria.
- Não criar sistemas complexos para necessidades hipotéticas.
- Não implementar funcionalidades futuras antecipadamente.
- Não aumentar o número de dependências sem justificativa técnica.
- Não reescrever código funcional sem necessidade demonstrável.
- Não refatorar arquivos fora do escopo da tarefa.
- Não transformar soluções simples em arquiteturas genéricas.

Se uma funcionalidade exigir uma decisão não especificada, apresentar a dúvida antes de assumir uma solução que altere o projeto.

## 15.4. Forma de execução

Trabalhar em pequenas tarefas independentes.

Para cada tarefa:

1. Identificar os arquivos necessários.
2. Verificar o código existente.
3. Implementar a menor solução funcional.
4. Executar as verificações pertinentes.
5. Corrigir erros introduzidos pela alteração.
6. Informar o resultado e os arquivos modificados.

Não iniciar várias funcionalidades ao mesmo tempo.

Não avançar para a próxima etapa sem verificar a anterior.

## 15.5. Testes

Priorizar testes de funcionalidades críticas.

Não criar testes redundantes para cada variação trivial de uma mesma operação.

Testar principalmente:

- Movimentação.
- Colisões.
- Detecção da bruxa.
- Ruído.
- Esconderijos.
- Interações.
- Sincronização multiplayer, quando implementada.

Utilizar testes automatizados quando trouxerem benefício real.

A verificação visual no navegador também é obrigatória para funcionalidades gráficas.

Não afirmar que algo funciona sem ter executado uma verificação adequada.

## 15.6. Dependências

Antes de adicionar uma dependência:

- Verificar se o Babylon.js ou a plataforma já oferecem a funcionalidade.
- Avaliar o impacto no tamanho do projeto.
- Considerar manutenção e compatibilidade.
- Preferir soluções nativas.

Não adicionar bibliotecas apenas por conveniência.

## 15.7. Comunicação

As respostas devem ser objetivas.

Ao concluir uma tarefa, informar:

- O que foi implementado.
- Quais arquivos foram modificados.
- Quais testes ou verificações foram realizados.
- Se existe alguma pendência.
- Estimativa de consumo, quando disponível.

Não apresentar longos relatórios técnicos sem necessidade.

---

# 16. FUNCIONALIDADES FORA DO ESCOPO

Não implementar, salvo autorização expressa:

- Mundo aberto.
- Sistema de combate.
- Armas.
- Crafting.
- Inventário complexo.
- Árvores de habilidades.
- Progressão de níveis.
- Economia interna.
- Loja de itens.
- Customização avançada.
- Missões secundárias complexas.
- Geração procedural de mapas.
- Destruição generalizada de cenários.
- IA generativa.
- NPCs numerosos.
- Servidores dedicados na primeira versão.
- Sistemas sociais.
- Chat de voz próprio.
- Sistema de conquistas complexo.
- Campanha extensa.

---

# 17. CRITÉRIOS DE SUCESSO

A primeira versão publicável será considerada concluída quando:

1. O jogador conseguir explorar a mansão em terceira pessoa.
2. A mansão possuir vários ambientes conectados e circulação vertical.
3. A bruxa possuir uma rotina independente.
4. A bruxa reagir a ruídos e perceber personagens visíveis.
5. Os jogadores conseguirem se esconder.
6. Existirem objetos e situações capazes de produzir distrações.
7. A experiência possuir situações cômicas.
8. O objetivo de escapar estiver implementado.
9. O jogo funcionar individualmente.
10. O modo cooperativo estiver funcional na versão planejada para lançamento.
11. O jogo funcionar nos navegadores desktop definidos como suportados.
12. O desempenho for aceitável em computadores modestos.
13. Os assets e demais materiais possuírem licenciamento adequado.

O principal critério de qualidade não é a quantidade de conteúdo, mas a diversão produzida pelas mecânicas de furtividade e pelas situações imprevisíveis.

---

# 18. PRINCÍPIO FINAL DO PROJETO

Sempre escolher a solução mais simples que entregue a experiência desejada.

Não confundir quantidade de código com qualidade.

Não confundir quantidade de funcionalidades com diversão.

Não antecipar problemas que ainda não existem.

Não desenvolver funcionalidades futuras antes de validar as atuais.

O objetivo é construir uma experiência pequena, original, divertida, visualmente marcante e que possa ser expandida somente se houver necessidade.

**A prioridade é fazer um bom jogo, não construir uma arquitetura gigantesca para um jogo que ainda não existe.**


lembre-se, se tiver qualquer duvida sobre o jogo, me pergunte antes de prosseguir com o codigo, e quando tiver que parar por chegar perto do limite de 40% de tokens, deixe salvo onde parou, para podermos continuar no dia seguinte.



