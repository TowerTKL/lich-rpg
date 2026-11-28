# LICH RPG · Ferramentas do Mestre

Site: https://towertkl.github.io/lich-rpg/

- **Pokédex** (`apps/pokedex`): campanha Pokémon Clássico. Jogadores entram com nome e PIN; o Mestre libera Pokémon ao vivo pelo Firebase (`pokedex-lich`).
- **Grimório do Mestre** (`apps/grimorio`): campanha Lord of Mysteries. Botão 🎭 Mesa revela pistas, jornais e cartas aos jogadores e cuida da ficha de cada Beyonder.
- **Mesa dos jogadores** (`apps/grimorio/mesa.html`): o que o Mestre revelou e a ficha (Sanidade, Digestão) de cada jogador.

Na Pokédex com Firebase: encontro ao vivo com captura animada, mochila, Vida da equipe e Centro Pokémon, trocas entre jogadores e sons 8-bit.

Cada ferramenta sai em duas versões:

| Versão | Onde | Para quê |
| --- | --- | --- |
| Site (aplicativo instalável) | `dist/<app>/` | Abrir pelo link ou instalar no celular; atualiza sozinho |
| Arquivo único | `dist/<app>/<app>-arquivo.html` | Abrir sem internet ou mandar pelo WhatsApp |

## Como mexer

```bash
npm install
npm run dev:pokedex     # ou dev:grimorio
npm run build           # gera dist/
```

Cada envio para a branch `main` publica o site sozinho (GitHub Actions → Pages).

Quando o Mestre abre a Pokédex pelo site já conectado, a versão em arquivo também é enviada ao Firebase, e quem usa o arquivo recebe a atualização ao abrir.
