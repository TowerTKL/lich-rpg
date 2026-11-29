# Mundário — código-fonte

O app que você abre é `..\index.html`, um arquivo só que funciona com duplo-clique e sem internet.
Ele é **gerado** a partir desta pasta. Mexa sempre aqui, em `src/`, nunca no `index.html` lá fora:
a próxima publicação sobrescreve o que for editado à mão nele.

## Comandos (rodar dentro desta pasta)

| Comando | O que faz |
|---|---|
| `npm install` | só na primeira vez (ou se apagar `node_modules`) |
| `npm run dev` | abre o app em `http://localhost:5173`, que recarrega a cada arquivo salvo |
| `npm test` | roda os testes de lógica |
| `npm run build` | gera `dist/index.html` |
| `npm run publicar` | testa, gera e copia por cima do `..\index.html`, guardando o anterior em `..\versoes-anteriores\` |

**Atenção aos dados:** o navegador guarda os dados por endereço. O que você cria no `npm run dev`
(localhost) **não** aparece no `index.html` aberto com duplo-clique, e vice-versa. Use o dev só pra
testar; pra levar dados de um lado pro outro, exporte e importe o backup.

## Onde mora cada coisa

```
src/
  main.js            liga o app na página: atalhos, colar imagem, autosave, abre o banco
  styles.css         todo o visual ("tinta e pergaminho")
  config.js          nome do app, tipos de ficha, ícones
  db.js              IndexedDB (banco local, versão em DB_VER)
  util.js            utilitários, toast, modal
  state.js           estado do app (S), carregar projeto, tabelas por projeto
  markdown.js        markdown com [[links]] entre fichas
  ui/shell.js        cabeçalho, barra lateral e qual tela mostrar
  views/             uma tela por arquivo: fichas, linha do tempo, relações, árvores,
                     quadro de tramas, moodboard, idiomas, campanhas, tarefas, nomes
  manuscritos/       editor, arrastar cenas, versões, compilação e .docx
  app/               boot, backup, configurações, ajuda, boas-vindas, compartilhar, sons
testes/              Vitest — importa as funções direto de src/
```

Os módulos não podem mexer em `document` ou no banco na hora do `import`. Só o `main.js` faz isso.
É por isso que os testes rodam fora do navegador, e `testes/modulos.test.js` confere essa regra.

Variáveis que mais de um módulo reatribui ficam no objeto `V` (em `state.js`), porque um `import`
é só leitura.
