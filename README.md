<div align="center">

# 🎲 LICH RPG · Ferramentas do Mestre

**O mundo, a mesa e as campanhas do LICH RPG em três aplicativos que conversam entre si, funcionam no celular e se atualizam sozinhos.**

[![Publicar no GitHub Pages](https://github.com/TowerTKL/lich-rpg/actions/workflows/deploy.yml/badge.svg)](https://github.com/TowerTKL/lich-rpg/actions/workflows/deploy.yml)
![Testes](https://img.shields.io/badge/testes-117%20passando-3f8a5c)
![Feito com Vite](https://img.shields.io/badge/Vite-6-646cff)
![Sem servidor](https://img.shields.io/badge/servidor-nenhum-555)
![Idioma](https://img.shields.io/badge/idioma-português%20(BR)-d6a75c)

**[🌐 Abrir o site](https://towertkl.github.io/lich-rpg/)** ·
[Mundário](https://towertkl.github.io/lich-rpg/mundario/) ·
[Pokédex](https://towertkl.github.io/lich-rpg/pokedex/) ·
[Grimório](https://towertkl.github.io/lich-rpg/grimorio/) ·
[Guia do Mestre](docs/guia-do-mestre.md)

<img src="docs/img/site.webp" alt="Página inicial com os três aplicativos: Mundário, Pokédex e Grimório do Mestre" width="860">

</div>

---

## Sumário

- [O que tem aqui](#o-que-tem-aqui)
- [Mundário: o mundo e as campanhas](#-mundário-o-mundo-e-as-campanhas)
- [Pokédex: Pokémon Clássico ao vivo](#-pokédex-pokémon-clássico-ao-vivo)
- [Grimório do Mestre: Lord of Mysteries](#-grimório-do-mestre-lord-of-mysteries)
- [Como os jogadores entram](#como-os-jogadores-entram)
- [Como funciona por dentro](#como-funciona-por-dentro)
- [Rodar no seu computador](#rodar-no-seu-computador)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Documentação](#documentação)
- [Créditos e avisos](#créditos-e-avisos)

## O que tem aqui

| | Para quem | O que faz | Link |
| --- | --- | --- | --- |
| 🌍 **Mundário** | Mestre | Wiki do mundo, campanhas, preparo de sessão, pistas, relógios de ameaça, encontros, diário, linha do tempo com calendário, relações e manuscritos | [abrir](https://towertkl.github.io/lich-rpg/mundario/) |
| 📜 **Mundo dos jogadores** | Jogadores | Só o que o Mestre liberou: fichas, pistas descobertas, missões, linha do tempo e diário, ao vivo | [abrir](https://towertkl.github.io/lich-rpg/mundario/jogadores.html) |
| 🔴 **Pokédex** | Mestre e jogadores | Campanha Pokémon Clássico: 151 espécies, encontro e captura animados, batalha ao vivo, evolução, mochila, trocas | [abrir](https://towertkl.github.io/lich-rpg/pokedex/) |
| 📕 **Grimório do Mestre** | Mestre | Campanha Lord of Mysteries: regras, os 22 Caminhos, bestiário, tabelas, presságios e o painel da Mesa | [abrir](https://towertkl.github.io/lich-rpg/grimorio/) |
| 🕯️ **Mesa de Lord of Mysteries** | Jogadores | Ficha do Beyonder (Sanidade, Digestão, como atuar), revelações, mapa e anotações | [abrir](https://towertkl.github.io/lich-rpg/grimorio/mesa.html) |

Tudo roda no navegador, sem servidor próprio. Cada aplicativo sai em duas versões:

- **Site instalável (PWA):** abre pelo link e pode ir para a tela inicial do celular. As atualizações chegam sozinhas.
- **Arquivo único:** um `.html` que abre com dois cliques e funciona sem internet. Dá para mandar pelo WhatsApp.

As fichas de personagem e as rolagens continuam no [LICH](https://lichrpg.com.br). O Mundário conversa com ele: exporta personagens no formato de importação do LICH e importa as fichas que você baixa de lá.

---

## 🌍 Mundário: o mundo e as campanhas

<img src="docs/img/mundario-visao-geral.webp" alt="Visão geral do Mundário com o painel Sua mesa, as campanhas e os números do mundo" width="100%">

### Campanhas que se preparam sozinhas (quase)

Cada campanha tem um **painel** com a premissa, o tom, a próxima sessão e quanto do preparo já está feito. Também mostra o grupo, as missões ativas, as ameaças em andamento e as pistas ainda escondidas.

<img src="docs/img/mundario-campanha.webp" alt="Painel da campanha Sombras de Tingen" width="100%">

| Recurso | Como funciona |
| --- | --- |
| **Assistente de nova campanha** | Nome, sistema, tom, premissa, jogadores (“Ana: Klein”) e a primeira ameaça. Ele cria os personagens dos jogadores, o grupo, o relógio e a Sessão 1. |
| **Preparo de sessão** | Sete passos curtos: começo forte, cenas possíveis, segredos e pistas, NPCs, lugares, encontros e recompensas. Um contador mostra quanto falta. |
| **Modo mesa** | A sessão aberta durante o jogo: o começo forte, as cenas (com caixa de marcar), as pistas para revelar com um clique, os NPCs e lugares com retrato, e anotações que viram o diário. |
| **Segredos e pistas** | Frases soltas que os jogadores podem descobrir de vários jeitos. As pistas ainda não descobertas passam de uma sessão para a próxima. Quando você revela uma, ela aparece para os jogadores. |
| **Relógios de ameaça** | O que acontece se o grupo não agir. Têm 4 a 12 fatias, a facção por trás e o que acontece quando enchem. Você escolhe se os jogadores veem. |
| **Grupo** | Os personagens dos jogadores com retrato, jogador e atributos. |
| **Geradores** | NPC, lugar, gancho e reviravolta. O tema segue a campanha: Loen, Kanto ou fantasia em geral. O resultado vira ficha com um clique. |
| **Encontros** | Iniciativa, Vida, turnos e rodadas. Adicione combatentes direto de uma ficha ou de uma espécie Pokémon, já no nível certo. |
| **Diário** | Resumo, tesouros e ganchos. “Ganchos → missões” e “Copiar para o Jornal” (Markdown). |

<table><tr>
<td><img src="docs/img/mundario-sessao.webp" alt="Preparo da sessão com começo forte, cenas e pistas"></td>
<td><img src="docs/img/mundario-modo-mesa.webp" alt="Modo mesa durante o jogo"></td>
</tr><tr>
<td align="center"><sub>Preparo da sessão</sub></td><td align="center"><sub>Modo mesa</sub></td>
</tr><tr>
<td><img src="docs/img/mundario-relogios.webp" alt="Relógios de ameaça"></td>
<td><img src="docs/img/mundario-assistente.webp" alt="Assistente de nova campanha"></td>
</tr><tr>
<td align="center"><sub>Relógios de ameaça</sub></td><td align="center"><sub>Assistente de nova campanha</sub></td>
</tr></table>

### O mundo

<img src="docs/img/mundario-ficha-npc.webp" alt="Ficha de personagem em página: Na mesa, O que move, Num relance e Na ficha de jogo" width="100%">

- **Fichas que se leem como uma página**, cada tipo com o próprio modelo (veja o [ensaio da Sessão 1](docs/ensaio-sessao-1.md)): personagem com voz, maneirismo, o que quer e o segredo; lugar com “leia em voz alta” e sentidos; facção com objetivos, força e atitude com o grupo; item com efeito e custo. Clique no texto para editar; `CD 12` e `1d6` viram rolagens; **espiada lateral** abre a ficha sem sair do modo mesa; **Aparece em** mostra as sessões, missões e pistas.
- **Fichas** de personagens, locais, facções, itens e lore. Têm retrato, campos livres, modelos e `[[links]]` entre fichas, além de histórico de versões e menções (onde a ficha é citada). Podem ser vistas em lista ou em **galeria**.
- **Segredos do Mestre:**
  - 👁 escolhe se a ficha aparece para os jogadores;
  - 🔒 esconde um campo;
  - `%%assim%%` esconde um trecho do texto.
- **Linha do tempo** com calendário do mundo (Loen · Quinta Época, Kanto · Ano da Jornada ou um próprio), causa e efeito, e “hoje na campanha”, que você avança com +1d, +7d e +30d.
- **Relações** num mapa que se organiza sozinho, com filtros por tipo e por grupo e foco nos vizinhos de uma ficha.
- **Árvores genealógicas, quadro de tramas, moodboard, idiomas inventados e manuscritos** com metas de escrita e exportação para Word.

<table><tr>
<td><img src="docs/img/mundario-galeria.webp" alt="Galeria de fichas"></td>
<td><img src="docs/img/mundario-relacoes.webp" alt="Mapa de relações"></td>
</tr><tr>
<td><img src="docs/img/mundario-ficha.webp" alt="Editor de ficha"></td>
<td><img src="docs/img/mundario-linha-do-tempo.webp" alt="Linha do tempo com calendário"></td>
</tr></table>

### Campanhas prontas

Em **Visão geral → Carregar campanha pronta**:

- **Lord of Mysteries — Loen, 1349–1350:**
  - fichas: os 15 NPCs das três partes, 13 locais, 10 facções, os 22 Caminhos com o método de atuação de cada Sequência, 17 criaturas e os 8 Artefatos Selados;
  - mais o calendário de Loen, a linha do tempo e os arcos como missões ocultas.
- **Pokémon Clássico — Kanto:**
  - fichas: os 14 NPCs (líderes, Elite dos Quatro, Blue e Professor Carvalho), 34 locais com a tabela do mato e as facções;
  - mais a jornada em 11 atos e as 8 insígnias como missões.

Os dados são gerados a partir dos guias da campanha por [`scripts/campanhas-mundario.mjs`](scripts/campanhas-mundario.mjs).

### Na nuvem e para os jogadores

Com **☁ Entrar** (conta do Mestre), o Mundário fica igual em todos os seus aparelhos. Com **👥 Jogadores → Publicar**, eles recebem um link só de leitura, que mostra só o que você liberou e avisa o que é novo.

<table><tr>
<td><img src="docs/img/jogadores-inicio.webp" alt="Mundo dos jogadores: início"></td>
<td><img src="docs/img/jogadores-pistas.webp" alt="Mundo dos jogadores: pistas descobertas"></td>
</tr></table>

---

## 🔴 Pokédex: Pokémon Clássico ao vivo

<table><tr>
<td><img src="docs/img/pokedex-batalha.webp" alt="Batalha ao vivo na Pokédex"></td>
<td><img src="docs/img/pokedex-evolucao.webp" alt="Evolução animada"></td>
</tr></table>

- **Pokédex:** as 151 espécies com status por nível, golpes reais por nível, fraquezas, evolução, captura por espécie e experiência (a experiência, só o Mestre vê).
- **Entrada:**
  - o Mestre entra com a conta do Firebase;
  - cada jogador entra com nome e PIN e vê só o que o Mestre liberou para ele.
- **Mato e captura:**
  - o mato (d100 + Busca) pode ser rolado pela aba Mato ou direto no mapa de Kanto (“Rolar o mato aqui”);
  - **encontro ao vivo:** o Pokémon aparece na tela de todos;
  - a captura é animada (bola, balançadas, fuga).
- **Batalha ao vivo:** todos assistem. Na vez do Pokémon do jogador, ele escolhe o golpe no celular, e o aparelho do Mestre rola d20 + atributo contra a CD, com dano pelo poder do golpe e efetividade de tipo.
- **Na aba Treinador:**
  - evolução com animação;
  - apelidos;
  - PC de Bill;
  - **jornada do treinador**: capturas, insígnias, trocas, evoluções e vitórias.
- **Mochila, Vida e Centro Pokémon. Trocas** entre jogadores, que o Mestre aprova. Sons 8-bit.

## 📕 Grimório do Mestre: Lord of Mysteries

<table><tr>
<td><img src="docs/img/grimorio-livro.webp" alt="Grimório do Mestre"></td>
<td><img src="docs/img/grimorio-beyonders.webp" alt="Painel da Mesa: Beyonders"></td>
</tr><tr>
<td><img src="docs/img/grimorio-mapa.webp" alt="Mapa com pinos"></td>
<td><img src="docs/img/grimorio-mesa-jogadores.webp" alt="Mesa dos jogadores"></td>
</tr></table>

- **O livro:**
  - encontros, iniciativa, condições, regras e os 22 Caminhos, com poderes, **método de atuação** e **fórmula da poção** de cada Sequência;
  - bestiário, artefatos, tabelas aleatórias e presságios (tarô);
  - som de página virando.
- **Painel 🎭 Mesa:**
  - revela pistas, jornais, cartas e imagens;
  - cuida da Sanidade, da Digestão e da Sequência de cada Beyonder, com botões de atuação e a lista de ingredientes da próxima poção;
  - mapa com pinos que você revela aos poucos;
  - diário escrito pelos jogadores.
- **Perda de Sanidade:** a tabela aplica a perda direto na ficha do jogador.

## Como os jogadores entram

| Campanha | Link | O que o jogador faz |
| --- | --- | --- |
| Qualquer uma (Mundário) | `…/mundario/jogadores.html?m=<projeto>`, que o Mestre copia em 👥 Jogadores | Lê o mundo: fichas, pistas, missões, linha do tempo |
| Pokémon Clássico | `…/pokedex/` | Entra com nome e PIN, monta a equipe, escolhe golpes na batalha, propõe trocas, dá apelidos |
| Lord of Mysteries | `…/grimorio/mesa.html` | Escolhe o Beyonder, vê a ficha e o que foi revelado, escreve anotações |

---

## Como funciona por dentro

```mermaid
flowchart LR
  subgraph Navegador do Mestre
    MU[Mundário<br/>IndexedDB]:::app
    PK[Pokédex]:::app
    GR[Grimório]:::app
  end
  subgraph Firebase Realtime Database
    mund[(/mund<br/>só o Mestre)]
    mundpub[(/mundpub<br/>leitura pública)]
    pkx[(/pkx)]
    lotm[(/lotm)]
  end
  subgraph Jogadores
    J1[Mundo dos jogadores]:::pl
    J2[Pokédex do jogador]:::pl
    J3[Mesa LotM]:::pl
  end
  MU <-->|sincroniza| mund
  MU -->|publica filtrado| mundpub --> J1
  PK <--> pkx <--> J2
  GR <--> lotm <--> J3
  classDef app fill:#2b2f3a,stroke:#d9a85b,color:#fff
  classDef pl fill:#f4efe4,stroke:#7a3e1d,color:#2b2520
```

- **Sem servidor próprio.** O site é estático (GitHub Pages) e os dados ao vivo usam o Firebase Realtime Database por REST e *Server-Sent Events*, sem SDK.
- **Uma conexão por aplicativo.** O navegador limita cerca de 6 conexões por site, então cada aplicativo abre uma só e distribui as mudanças internamente.
- **Segredos nunca saem do Mestre.** `/mund` só o Mestre lê. O que os jogadores veem é montado no aparelho do Mestre, já sem os segredos, e gravado em `/mundpub`.
- **Regras de segurança versionadas** em [`database.rules.json`](database.rules.json). Os jogadores só conseguem gravar a própria equipe, propostas de troca, o golpe escolhido, apelidos e anotações, e sempre com validação.
- **Funciona sem internet.** O Mundário guarda tudo no IndexedDB e sincroniza quando a conexão volta, decidindo pelo carimbo de tempo de cada registro e com lápides para o que foi apagado.

Mais detalhes em [docs/arquitetura.md](docs/arquitetura.md) e [docs/dados-firebase.md](docs/dados-firebase.md).

## Rodar no seu computador

Precisa de [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
git clone https://github.com/TowerTKL/lich-rpg.git
cd lich-rpg
npm install

npm run dev:mundario    # http://localhost:5173 — também: dev:pokedex, dev:grimorio
npm test                # 117 testes (Vitest)
npm run build           # gera dist/ (site + arquivos únicos)
npm run preview         # serve o dist/ em /lich-rpg/
```

Cada envio para a `main` roda os testes, gera o site e publica no GitHub Pages ([`deploy.yml`](.github/workflows/deploy.yml)).

## Estrutura do projeto

```
apps/
  mundario/         o mundo e as campanhas (Vite + JS puro, módulos por tela)
    src/app/        nuvem, publicar para jogadores, backup, campanhas do LICH
    src/views/      fichas, campanha (painel/sessões/pistas/relógios), encontros, linha do tempo…
    src/data/       campanhas prontas (LotM e Pokémon)
    jogadores.html  página só de leitura para os jogadores
    testes/         Vitest
  pokedex/          Pokédex (src/main.js, extras.js = mesa ao vivo, batalha.js, sfx.js)
  grimorio/         Grimório do Mestre (livro, painel da Mesa, mesa.html dos jogadores)
scripts/
  build.mjs                 gera as duas versões de cada app
  campanhas-mundario.mjs    monta as campanhas prontas a partir dos guias
site/index.html     página inicial
database.rules.json regras do Firebase
docs/               guias e imagens
```

## Documentação

- 📘 [Guia do Mestre](docs/guia-do-mestre.md): como usar cada ferramenta numa sessão de verdade.
- 🎬 [Ensaio da Sessão 1 de LotM](docs/ensaio-sessao-1.md): o que travou na mesa e como cada tipo de ficha se organiza.
- 🧱 [Arquitetura](docs/arquitetura.md): como os aplicativos são montados e sincronizam.
- 🗄️ [Dados no Firebase](docs/dados-firebase.md): cada caminho do banco, quem lê e quem grava.
- 🤝 [Como contribuir](CONTRIBUTING.md) · 📝 [Histórico de mudanças](CHANGELOG.md)

## Créditos e avisos

Projeto de fã, feito para mesas de RPG entre amigos e sem fins comerciais. *Pokémon* e seus personagens são marcas da Nintendo, Game Freak e The Pokémon Company. *Lord of Mysteries* é uma obra de Cuttlefish That Loves Diving. Os nomes são usados só como referência para as campanhas. As regras, textos e adaptações para mesa são originais.

Feito com carinho para as mesas do [LICH RPG](https://lichrpg.com.br).


## Testes

`npm test` roda os testes de unidade. `npm run build && npm run test:e2e` roda os testes de ponta a ponta no navegador, com um Firebase de mentira. O roteiro manual para antes das sessões está em [docs/testes-manuais.md](docs/testes-manuais.md).
