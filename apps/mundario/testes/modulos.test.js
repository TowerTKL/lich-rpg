// Todo módulo (menos o main.js, que liga o app na página) tem que carregar sem navegador:
// nada de mexer em document/indexedDB na hora do import. É isso que deixa os testes importarem direto.
import { test, expect } from 'vitest';

const modulos = import.meta.glob(['../src/**/*.js', '!../src/main.js', '!../src/jogadores.js']);

test.each(Object.keys(modulos))('%s carrega sem navegador', async (caminho) => {
  const m = await modulos[caminho]();
  expect(Object.keys(m).length).toBeGreaterThan(0);
});
