// Compilação do manuscrito: numeração de capítulos, ornamento entre cenas, folha de rosto,
// exportar só um capítulo e o nome do arquivo.
import { describe, it, expect, beforeEach } from 'vitest';
import { S } from '../src/state.js';
import { toRoman, chapterHeading, exportPlan, planToText } from '../src/manuscritos/compilar.js';
import { san } from '../src/manuscritos/manuscritos.js';

const pr = (o) => ({ chapterTitles: true, numbering: 'none', sep: '', titlePage: false, onlyReady: false, ...o });

describe('numeração dos capítulos', () => {
  it('romanos', () => expect([1, 4, 9, 14, 40, 1999].map(toRoman).join(',')).toBe('I,IV,IX,XIV,XL,MCMXCIX'));
  it('sem número fica só o título', () => expect(chapterHeading(0, 'A noite', pr())).toBe('A noite'));
  it('arábico + título', () => expect(chapterHeading(2, 'A noite', pr({ numbering: 'arabic' }))).toBe('Capítulo 3 — A noite'));
  it('romano sem o título do capítulo', () => expect(chapterHeading(3, 'A noite', pr({ numbering: 'roman', chapterTitles: false }))).toBe('IV'));
  it('por extenso', () => expect(chapterHeading(1, '', pr({ numbering: 'words' }))).toBe('Dois'));
  it('por extenso além de 20 cai pra número', () => expect(chapterHeading(24, 'X', pr({ numbering: 'words' }))).toBe('25 — X'));
  it('sem número e sem título, sem cabeçalho', () => expect(chapterHeading(0, 'A noite', pr({ chapterTitles: false }))).toBeNull());
});

describe('texto compilado', () => {
  const plan = { title: 'O Véu', author: 'Ana', titlePage: true, sep: '⁂',
    sections: [{ h: 'Um — A noite', scenes: [{ body: 'Cena A.' }, { body: '  ' }, { body: 'Cena B.' }] }, { h: null, scenes: [{ body: 'Solta.' }] }] };
  it('folha de rosto com autor', () => expect(planToText(plan, true).startsWith('# O Véu\n\n*por Ana*\n\n')).toBe(true));
  it('ornamento entre cenas, e cena vazia ignorada', () => expect(planToText(plan, true)).toContain('Cena A.\n\n⁂\n\nCena B.'));
  it('nunca 3 quebras de linha seguidas', () => expect(planToText(plan, true)).not.toMatch(/\n{3,}/));
  it('.txt: título em maiúsculas, sem autor nem ornamento quando desligados', () => {
    const txt = planToText({ ...plan, titlePage: false, sep: '' }, false);
    expect(txt).toContain('UM — A NOITE');
    expect(txt).not.toContain('por Ana');
    expect(txt).toContain('Cena A.\n\nCena B.');
  });
});

describe('exportar manuscrito inteiro ou um capítulo', () => {
  const ms = { id: 'M', title: 'Rascunho sem título' };
  beforeEach(() => {
    S.settings = { author: '' };
    S.docnodes = [
      { id: 'C1', manuscriptId: 'M', kind: 'folder', parentId: null, order: 0, title: 'Capítulo 1' },
      { id: 'C2', manuscriptId: 'M', kind: 'folder', parentId: null, order: 10, title: 'Capítulo 2' },
      { id: 'a', manuscriptId: 'M', kind: 'scene', parentId: 'C1', order: 0, body: 'TEXTO-DO-CAP-1', status: 'pronto' },
      { id: 'b', manuscriptId: 'M', kind: 'scene', parentId: 'C2', order: 0, body: 'TEXTO-DO-CAP-2', status: 'rascunho' },
    ];
  });
  it('o manuscrito inteiro tem os 2 capítulos', () => {
    const t = planToText(exportPlan(ms, null, pr()), true);
    expect(t).toContain('TEXTO-DO-CAP-1');
    expect(t).toContain('TEXTO-DO-CAP-2');
  });
  it('exportar o Cap. 1 traz só o Cap. 1, com o nome dele no título', () => {
    const p = exportPlan(ms, 'C1', pr());
    const t = planToText(p, true);
    expect(t).toContain('TEXTO-DO-CAP-1');
    expect(t).not.toContain('TEXTO-DO-CAP-2');
    expect(t.startsWith('# Capítulo 1')).toBe(true);
  });
  it('"só cenas prontas" deixa de fora o rascunho', () => {
    const t = planToText(exportPlan(ms, null, pr({ onlyReady: true })), true);
    expect(t).toContain('TEXTO-DO-CAP-1');
    expect(t).not.toContain('TEXTO-DO-CAP-2');
  });
  it('nome do arquivo mantém acentos', () => {
    expect(exportPlan(ms, 'C1', pr()).file).toBe('Rascunho sem título - Capítulo 1');
    expect(exportPlan(ms, null, pr()).file).toBe('Rascunho sem título');
  });
  it('caracteres proibidos no Windows somem do nome', () => expect(san('A/B:C*D?"E<F>G|H')).toBe('ABCDEFGH'));
});
