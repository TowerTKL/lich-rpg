# LICH RPG · Ferramentas do Mestre

Site: https://towertkl.github.io/lich-rpg/

- **Pokédex** (`apps/pokedex`): campanha Pokémon Clássico. Jogadores entram com nome e PIN; o Mestre libera Pokémon ao vivo pelo Firebase (`pokedex-lich`).
- **Grimório do Mestre** (`apps/grimorio`): campanha Lord of Mysteries.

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
