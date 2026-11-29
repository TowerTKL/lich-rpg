# 🧱 Arquitetura

## Visão geral

Três aplicativos Vite independentes em `apps/`, publicados juntos no GitHub Pages. Não há servidor próprio. O estado compartilhado fica no Firebase Realtime Database (projeto `pokedex-lich`), acessado por REST e *Server-Sent Events* (`EventSource`), sem SDK.

```mermaid
flowchart TB
  subgraph build[npm run build — scripts/build.mjs]
    V1[vite build<br/>modo produção] --> D1[dist/&lt;app&gt;/ + service worker]
    V2[vite build<br/>modo arquivo] --> D2[dist/&lt;app&gt;/&lt;app&gt;-arquivo.html]
  end
  D1 & D2 --> GH[GitHub Pages]
```

| Modo | Plugins | Para quê |
| --- | --- | --- |
| produção | `vite-plugin-pwa` (autoUpdate) | Site instalável; o service worker baixa a versão nova sozinho |
| arquivo | `vite-plugin-singlefile` + imagens embutidas | Um `.html` só, que abre sem internet |

A versão de cada build (`VITE_APPV`, timestamp) vai num `<meta name="pkx-version">`. A Pokédex em arquivo compara essa versão com a guardada em `/pkxapp` e se atualiza sozinha.

## Mundário

- **Módulos por tela** (`src/views/*`), sem framework. Os módulos não tocam em `document` nem no banco na hora do `import` (há um teste que garante isso), e por isso a lógica é testável no Node.
- **Banco local:** IndexedDB (`mundario_db`), uma tabela por tipo de registro, indexada por `projectId`.
- **Sincronização** (`src/app/nuvem.js`):
  - toda gravação local carimba `_t` e entra numa fila que sobe em lote (`PATCH /mund`);
  - cada registro vai como `{t, j}` (JSON em texto), porque o Firebase descarta listas vazias e não aceita certos caracteres em chaves;
  - apagar grava uma lápide em `/mund/del`;
  - na conexão, a mesclagem fica com o registro de `_t` maior e sobe o que só existe no aparelho;
  - as mudanças que chegam esperam o Mestre parar de digitar antes de redesenhar a tela.
- **Publicação para jogadores** (`src/app/publicar.js`): o pacote é montado no aparelho do Mestre a partir do projeto aberto, já filtrado:
  - só fichas com 👁 e campos sem 🔒;
  - texto sem `%%…%%`;
  - pistas reveladas, relógios com 👁 e missões não ocultas.

  Ele é gravado em `/mundpub/<projeto>` alguns segundos depois de cada mudança.
- **Campanha** (`src/views/campanhas.js` + `campanha-mesa.js`): painel, sessões com preparo e modo mesa, missões, encontros, pistas, relógios e grupo. Tudo fica no registro da campanha.
- **Ponte com o LICH** (`src/lich.js`): `fromLich` e `toLich` convertem entre a ficha do Mundário e o formato `lich-character-backup`.

## Pokédex

- `src/main.js`: núcleo (dados das 151 espécies, telas, treinadores, registro, conta do Mestre).
- `src/extras.js`: mesa ao vivo (encontro, captura, mochila, Vida, trocas).
- `src/batalha.js`: batalha, evolução, apelidos e PC, jornada, mato pelo mapa.
- Os módulos se ligam ao núcleo por ganchos (`H.capExtra`, `H.trainerExtra`, `H.start`…) e um contexto `X`.
- **Uma conexão só** (`FB.stream` vira um *hub*): uma `EventSource` em `/pkx` e assinantes por caminho que só disparam quando aquele pedaço muda. Abrir uma por caminho esbarrava no limite de cerca de 6 conexões do navegador.
- Na batalha, o jogador grava só o golpe escolhido (`/pkx/bcmd/<treinador>`). O aparelho do Mestre rola e grava o resultado (`/pkx/bat`).

## Grimório

- O livro (`src/main.js`) é estático, com dados em `src/data/caminhos.json` (Caminhos, Sequências, método de atuação e fórmula da poção).
- `src/mestre.js`: painel da Mesa com abas, usando uma conexão só em `/lotm`.
- `src/mesa.js` + `mesa.html`: página dos jogadores.
- `src/ambiente.js`: o som de página virando, gerado com Web Audio (sem arquivo de áudio).

## Testes

`npm test` roda o Vitest em `apps/mundario/testes`. Os testes cobrem markdown e segredos, a ponte com o LICH, o calendário, os geradores, o preparo de sessão, os relógios, o layout de relações, a importação das campanhas prontas, a compilação de manuscritos e o `.docx`. O workflow de deploy roda os testes antes do build.

Os fluxos com várias telas (Mestre e jogadores ao mesmo tempo) são verificados com Playwright e um Firebase simulado em `localStorage` durante o desenvolvimento.
