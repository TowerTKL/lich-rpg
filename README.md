# LICH RPG · Ferramentas do Mestre

Site: https://towertkl.github.io/lich-rpg/

- **Mundário** (`apps/mundario`): o mundo das campanhas (fichas, locais, facções, linha do tempo com calendário, relações, missões, encontros, diário, manuscritos). Sincroniza pela conta do Mestre (`/mund`, só o Mestre lê) e publica o que os jogadores podem ver em `/mundpub`. Campanhas prontas de Lord of Mysteries e Pokémon em `src/data/campanhas` (geradas por `scripts/campanhas-mundario.mjs`). Testes: `npm test`.
- **Mundo dos jogadores** (`apps/mundario/jogadores.html`): só leitura, ao vivo, com aviso do que foi revelado.
- **Pokédex** (`apps/pokedex`): campanha Pokémon Clássico. Jogadores entram com nome e PIN; o Mestre libera Pokémon ao vivo pelo Firebase (`pokedex-lich`).
- **Grimório do Mestre** (`apps/grimorio`): campanha Lord of Mysteries. Botão 🎭 Mesa revela pistas, jornais e cartas aos jogadores e cuida da ficha de cada Beyonder.
- **Mesa dos jogadores** (`apps/grimorio/mesa.html`): o que o Mestre revelou e a ficha (Sanidade, Digestão) de cada jogador.

Na Pokédex com Firebase: encontro ao vivo com captura animada, batalha ao vivo (o jogador escolhe o golpe), evolução animada, apelidos e PC, jornada do treinador, mochila, Vida da equipe e Centro Pokémon, trocas e sons 8-bit.

No Grimório: painel da Mesa com abas (revelar, Beyonders com método de atuação e ingredientes da próxima poção, mapa com pinos, diário que os jogadores escrevem) e som de página virando.

Cada ferramenta sai em duas versões:

| Versão | Onde | Para quê |
| --- | --- | --- |
| Site (aplicativo instalável) | `dist/<app>/` | Abrir pelo link ou instalar no celular; atualiza sozinho |
| Arquivo único | `dist/<app>/<app>-arquivo.html` | Abrir sem internet ou mandar pelo WhatsApp |

## Como mexer

```bash
npm install
npm run dev:mundario    # ou dev:pokedex, dev:grimorio
npm test                # testes do Mundário
npm run build           # gera dist/
```

Cada envio para a branch `main` publica o site sozinho (GitHub Actions → Pages).

Quando o Mestre abre a Pokédex pelo site já conectado, a versão em arquivo também é enviada ao Firebase, e quem usa o arquivo recebe a atualização ao abrir.
