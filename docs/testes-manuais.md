# Testes: automáticos e roteiro manual

## Automáticos

| Comando | O que faz | Tempo |
|---|---|---|
| `npm test` | 119 testes de unidade do Mundário (vitest): segredos, markdown, relações, calendário, ponte com o LICH, campanhas | ~10 s |
| `npm run build && npm run test:e2e` | 12 testes de ponta a ponta (Playwright) no site gerado, com um Firebase de mentira | ~2 min |
| `npm run test:tudo` | os dois acima em sequência | ~2,5 min |

Primeira vez num computador novo: `npx playwright install chromium`. Se já tiver o Chrome, pode usar `CHROME_PATH=/caminho/do/chrome npm run test:e2e`.
Quando um teste falha, o relatório fica em `playwright-report/` (abra `index.html`) com print e gravação passo a passo.

No GitHub, o workflow **Testes de ponta a ponta** roda a cada push e pull request. Ele não trava a publicação do site, mas fica vermelho na aba Actions.

### O que os testes de ponta a ponta cobrem

`tests/e2e/firebase-falso.js` imita o Realtime Database, guardando os dados no navegador e seguindo as mesmas regras de escrita de `database.rules.json`. Assim os testes nunca tocam no banco de verdade.

- **site.spec**: página inicial com os três cartões; todas as páginas e versões “arquivo” respondem.
- **mundario.spec**:
  - todas as telas abrem sem erro, inclusive a galeria;
  - ficha do Dunn com modelo de personagem, citação, segredo, estatísticas e “Aparece em”;
  - edição no lugar que sobrevive ao recarregar, e Esc cancela;
  - lugar com “leia em voz alta” e rolagem `CD 13` clicável;
  - Sessão 1 completa: preparo 6/6, modo mesa, espiada lateral, revelar pista, encerrar sessão;
  - assistente de campanha com jogadores, ameaça e relógio;
  - publicar para os jogadores: só o liberado aparece, e segredos não vazam;
  - nuvem: aparelho novo recebe o mundo;
  - exportação de personagem para o LICH.
- **pokedex.spec**:
  - mesa com Mestre e duas jogadoras em abas separadas: login do Mestre, cadastro de treinadores, registro, mochila;
  - encontro ao vivo e captura (gasta a Poké Bola);
  - troca proposta, aceita e aprovada;
  - batalha ao vivo com golpe escolhido no aparelho da jogadora;
  - evolução e apelido;
  - mapa rolando o mato no lugar.
- **grimorio.spec**:
  - livro abre na seção de Caminhos com fórmulas;
  - Mestre cadastra Beyonder, atuação e ingredientes;
  - jogador vê a ficha e escreve anotações, que chegam no Diário do Mestre;
  - revelação de jornal;
  - mapa com pino revelado;
  - tabela de Perda de Sanidade aplicada na ficha.

## Roteiro manual (antes de cada sessão ou depois de mudanças grandes)

Coisas que os testes automáticos não conseguem ver: aparência, som, celular de verdade e o Firebase real. Leva uns 15 minutos. Marque ✅ ou anote o problema.

### 1. Site e instalação
- [ ] https://towertkl.github.io/lich-rpg/ abre com os três cartões e as imagens.
- [ ] No celular: “Adicionar à tela inicial” no Mundário, na Pokédex e no Grimório. Os ícones aparecem certos.
- [ ] Com o celular em modo avião, as três abrem (offline) depois de terem sido abertas uma vez.
- [ ] Depois de uma atualização, aparece o aviso de versão nova e o botão de recarregar funciona.

### 2. Mundário (Mestre, no computador)
- [ ] Entrar na nuvem com a conta do Mestre. O botão mostra “Sincronizado”.
- [ ] Abrir no celular, logado. O mesmo mundo aparece em até 10 s.
- [ ] Editar um campo no computador. Ele muda no celular sem recarregar.
- [ ] Ficha de personagem, lugar, facção, item e lore: o layout de cada uma faz sentido e nada fica cortado nem no tema claro nem no escuro.
- [ ] Retrato: subir uma imagem grande (5 MB ou mais). Ela é reduzida e aparece na lista, na galeria e na ficha.
- [ ] Relações: o grafo não amontoa nem corta nomes. Arrastar um nó funciona.
- [ ] Modo mesa em tela cheia: letras legíveis a 1 m. A espiada abre e fecha com Esc.
- [ ] Rolar `2d6+1` e `CD 15` pelos botões. O resultado aparece e faz sentido.
- [ ] Encerrar uma sessão. O diário fica com as notas e a data do calendário de Loen.
- [ ] Backup: exportar e importar num navegador anônimo. Tudo volta.
- [ ] Versão arquivo (`Mundário (abrir no navegador).html` na Área de Trabalho) abre sem internet.

### 3. Página dos jogadores (celular de um jogador)
- [ ] Ligar a publicação e mandar o link. Ele abre no celular sem login.
- [ ] Só aparecem as fichas marcadas como públicas. Nenhum texto entre `%%` nem campo 🔒 aparece.
- [ ] Revelar uma pista ou fechar um relógio no Mestre. Aparece para o jogador em até 10 s.

### 4. Pokédex
- [ ] Mestre: palavra secreta e login no Firebase.
- [ ] Jogador entra com PIN no celular dele.
- [ ] Encontro ao vivo: a animação aparece para todos e o grito do Pokémon toca.
- [ ] Batalha de treinador (aba Captura → ⚔️ Batalha): a tela cheia abre no celular do jogador.
  - [ ] O jogador escolhe Lutar, Mochila, Pokémon e Fugir.
  - [ ] O Mestre controla o adversário pelo menu de baixo.
- [ ] Batalha selvagem: a Poké Bola usada na batalha sai da mochila, e o Pokémon capturado aparece na Pokédex do jogador.
- [ ] Quando um Pokémon desmaia, o jogador escolhe o próximo. No fim, o Mestre sobe o nível do vencedor.
- [ ] Batalha em grupo contra BOSS: dois jogadores em celulares diferentes.
  - [ ] Cada um age na sua vez, e o ▼ vermelho mostra de quem é a vez.
  - [ ] O Mestre escolhe em quem o BOSS bate.
  - [ ] Quem perde todos os Pokémon sai, e o grupo continua.
- [ ] Equipe: só o jogador consegue montar e mudar a equipe dele; na tela do Mestre, ela aparece só para ver.
- [ ] O fundo da Pokédex troca de imagem a cada ~15 s.
- [ ] Captura, troca, batalha e evolução com duas pessoas reais em aparelhos diferentes.
- [ ] Desconectar o Wi-Fi do jogador por 30 s e reconectar. Ele volta a receber os eventos.
- [ ] Música: Mestre e dois celulares ouvem a mesma faixa, quase no mesmo ponto.
  - [ ] Ao mudar o lugar, o tema muda em todos.
  - [ ] Ao começar uma batalha, toca o tema de batalha; ao vencer, a fanfarra; depois volta o tema do lugar.
- [ ] Música no celular: com o som bloqueado aparece "🔊 Toque para ouvir a música", e um toque resolve.
- [ ] Ao trocar de faixa (para todos e no ⏭), o volume continua o mesmo.
- [ ] Volumes de música e de efeitos em Configurações, no celular e no computador.
- [ ] Jogador novo, num celular real: aparece a cena do Professor, ele escolhe o inicial e o Pokémon entra na equipe.
  - [ ] Isso funciona com o Mestre conectado e também com o Mestre entrando depois.
  - [ ] A cena não aparece de novo.
- [ ] Notebook com tela baixa: sem barra de rolagem em nenhuma aba.
- [ ] Estoque: capturar um shiny de uma espécie que o jogador já tem. Os dois aparecem no estoque, e o antigo continua.
- [ ] "Usar este": a equipe e a batalha passam a usar o nível e o shiny do exemplar escolhido.
- [ ] Com 20 Pokémon: a próxima captura vai para o Professor, com o aviso.
- [ ] O Mestre abre o Laboratório na aba Estoque: o jogador vê a cena do Professor, guarda e busca Pokémon. Quando o Mestre fecha, os botões e o altar somem.
- [ ] Altar: levar 2 iguais e conferir a essência (soma dos níveis); dá-la a um da mesma espécie e conferir o nível novo.
  - [ ] Com outra espécie, a essência não aparece como opção.
- [ ] Mochila na área azul, embaixo da equipe, no computador. No celular, aparece embaixo da Pokédex.
- [ ] Mato: o Local fica travado no lugar do grupo.
- [ ] Mundo: pôr Noite e Chuva. O fundo escurece nos jogadores e o chip do lugar mostra 🌙🌧️. Rolar o Mato algumas vezes: às vezes vem um Pokémon da noite ou da chuva, com a frase explicando.
- [ ] MOs: viajar para as Ilhas Seafoam sem Surf. O primeiro toque avisa o que falta, o segundo vai mesmo assim. Voar para uma cidade onde o grupo nunca foi também avisa.
- [ ] Mapa da jornada: depois de 3 viagens, o mapa mostra o caminho tracejado e apaga os lugares não visitados.
- [ ] Encontro na rota: sortear até sair item, entregar a um jogador e conferir a cena "Você achou" e a mochila.
- [ ] Rival: o jogador vê a cena, e a preparação da batalha vem com a equipe pronta.
- [ ] Equipe Rocket: o Pokémon escolhido some da equipe e do estoque do jogador. Vencer a batalha devolve com 💪+1 no estoque. Perder (ou "O grupo perdeu" no painel) deixa o jogador sem ele.
- [ ] Duelo entre jogadores com aposta: cada um joga no próprio celular. No fim, "Pagar a aposta" passa o dinheiro.
- [ ] Conquistas: ao chegar em 10 espécies capturadas, o jogador vê o Professor com o prêmio, e a medalha aparece na aba Treinador.
- [ ] Resumo da sessão: "Começar a sessão", jogar um pouco e abrir o resumo. Ele mostra as capturas e as viagens de cada um, e o botão Copiar funciona.
- [ ] Backup: baixar o arquivo e abrir para ver que tem os treinadores. Restaurar só em teste.

### 5. Grimório
- [ ] Virar páginas: toca o som de página e **não** toca mais nenhum áudio de ambiente.
- [ ] Painel da Mesa: revelar um jornal, um mapa com pino, Beyonder com atuação e ingredientes.
- [ ] Na `mesa.html` de um jogador: aparece a revelação, a ficha mostra o Método de Atuação e as anotações chegam ao Mestre.
- [ ] Tabela de Perda de Sanidade: aplicar na ficha e conferir o valor no celular do jogador.

### 6. Segurança (uma vez por mês)
- [ ] Numa aba anônima, abrir `https://pokedex-lich-default-rtdb.firebaseio.com/mund.json`. A resposta deve ser **Permission denied**.
- [ ] Conferir no console do Firebase que as regras publicadas são iguais a `database.rules.json`.

## Quando achar um problema

Abra uma issue em https://github.com/TowerTKL/lich-rpg/issues/new/choose (modelo “Bug”). Se der, diga qual item deste roteiro falhou e anexe um print. Se o problema puder ser repetido, vale virar um teste novo em `tests/e2e/`.
