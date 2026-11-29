# 🗄️ Dados no Firebase

Banco: `https://pokedex-lich-default-rtdb.firebaseio.com` (plano Spark). Regras em [`database.rules.json`](../database.rules.json). Todo `M` abaixo significa “só a conta do Mestre”.

## Mundário

| Caminho | Lê | Grava | Conteúdo |
| --- | --- | --- | --- |
| `/mund/data/<tabela>/<id>` | M | M | `{t, j}`: carimbo e registro em JSON (projetos, fichas, ligações, eventos, campanhas…) |
| `/mund/del/<tabela>/<id>` | M | M | carimbo da exclusão (lápide) |
| `/mundpub/<projeto>` | todos | M | `{name, t, j}`: pacote filtrado para os jogadores |

## Pokédex

| Caminho | Lê | Grava | Conteúdo |
| --- | --- | --- | --- |
| `/pkx/trainers/<id>` | todos | M | nome, sal e hash do PIN, insígnias, níveis |
| `/pkx/reg/<id>` | todos | M | registro compactado (visto/capturado) |
| `/pkx/dex`, `/pkx/cfg` | todos | M | o que está liberado e configurações |
| `/pkx/eqp/<id>` | todos | jogador* | equipe (até 6 números de 1 a 151) |
| `/pkx/trade/<id>` | todos | jogador* | propostas de troca (validadas) |
| `/pkx/bcmd/<id>` | todos | jogador* | golpe escolhido na batalha `{mv, ts}` |
| `/pkx/nick/<id>/<nº>` | todos | jogador* | apelido (até 20 letras) |
| `/pkx/live`, `/pkx/bat`, `/pkx/evo` | todos | M | encontro, batalha e evolução ao vivo |
| `/pkx/bag`, `/pkx/hp`, `/pkx/hist` | todos | M | mochila, Vida e jornada |
| `/pkxapp` | todos | M | a Pokédex em arquivo, em pedaços (autoatualização) |

\* Só se o treinador existir.

## Lord of Mysteries

| Caminho | Lê | Grava | Conteúdo |
| --- | --- | --- | --- |
| `/lotm/rev/<id>` | todos | M | revelações (pista, jornal, carta, imagem) |
| `/lotm/bey/<id>` | todos | M | ficha do Beyonder: Sanidade, Digestão, Sequência, atuações, ingredientes |
| `/lotm/mapa` | todos | M | imagem do mapa e pinos (`vis` diz se o jogador vê) |
| `/lotm/notas/<bey>/<id>` | todos | jogador* | anotações do jogador (até 1500 letras) |

\* Só se o Beyonder existir.
