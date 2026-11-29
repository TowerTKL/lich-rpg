# 🤝 Como contribuir

Obrigado por querer ajudar! O projeto é feito para mesas de RPG em português, então issues, textos e commits são em português.

## Ideias e problemas

Use as [issues](https://github.com/TowerTKL/lich-rpg/issues/new/choose):

- **🐞 Algo não funciona:** diga o aplicativo, o aparelho e o navegador, o que você fez e o que esperava.
- **💡 Ideia para a mesa:** conte a situação da sessão em que a ideia ajudaria.

## Mexendo no código

```bash
npm install
npm run dev:mundario   # ou dev:pokedex, dev:grimorio
npm test
```

- Sem frameworks: JavaScript puro, um módulo por tela.
- Módulos do Mundário não podem mexer em `document` nem no banco na hora do `import`. Coloque isso dentro de funções.
- Toda regra nova com lógica (cálculo, filtro, conversão) ganha um teste em `apps/mundario/testes`.
- Textos de tela em português simples e direto. Botões dizem o que fazem (“Revelar”, “Criar campanha”).
- Acessibilidade: botões de verdade (`<button>`), rótulos nos campos, foco visível e animações que respeitam `prefers-reduced-motion`.
- Nada que o jogador não deve ver pode sair do aparelho do Mestre. Filtre em `publicar.js`, nunca na página dos jogadores.

## Commits e envio

- Mensagens no imperativo e em português, dizendo o que muda para quem usa (“Pokédex: batalha ao vivo…”).
- A `main` publica o site sozinha depois dos testes. Confira `npm test` e `npm run build` antes de enviar.
- Se mudar as regras do Firebase, atualize `database.rules.json` e publique as regras no console.


## Testes

Antes de mandar uma mudança, rode `npm run test:tudo`. Veja [docs/testes-manuais.md](docs/testes-manuais.md).
