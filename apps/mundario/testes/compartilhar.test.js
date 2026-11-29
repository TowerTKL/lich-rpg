// Importar um projeto compartilhado troca TODOS os ids, sem quebrar nenhuma ligação entre as tabelas.
import { describe, it, expect } from 'vitest';
import { remapIds, PROJECT_STORES } from '../src/app/compartilhar.js';

const dados = () => ({
  projects: [{ id: 'P', name: 'Mundo' }, { id: 'Q', name: 'Outro' }],
  entities: [{ id: 'e1', projectId: 'P', title: 'Lyra' }, { id: 'e2', projectId: 'P', title: 'Forte' }, { id: 'eq', projectId: 'Q', title: 'De outro' }],
  links: [{ id: 'l1', projectId: 'P', fromId: 'e1', toId: 'e2' }],
  events: [{ id: 'v1', projectId: 'P', entityIds: ['e1'], leadsTo: ['v2'] }, { id: 'v2', projectId: 'P', entityIds: [], leadsTo: [] }],
  manuscripts: [{ id: 'm1', projectId: 'P' }],
  docnodes: [{ id: 'c1', projectId: 'P', manuscriptId: 'm1', parentId: null }, { id: 's1', projectId: 'P', manuscriptId: 'm1', parentId: 'c1', povId: 'e1', body: 'texto e1 aqui' }],
  sessions: [{ id: 'P|2026-11-28', projectId: 'P', day: '2026-11-28', words: 10 }],
  snapshots: [{ id: 'z1', projectId: 'P', sceneId: 's1' }, { id: 'z2', projectId: 'P', entityId: 'e1' }],
  todos: [],
  trees: [{ id: 't1', projectId: 'P', members: [{ id: 'mb1', entityId: 'e1' }], edges: [] }],
  plots: [{ id: 'p1', projectId: 'P', source: 'm1', cards: [{ id: 'k1', sceneId: 's1' }] }],
  moodboards: [{ id: 'b1', projectId: 'P' }],
  mooditems: [{ id: 'i1', projectId: 'P', boardId: 'b1', data: 'data:image/webp;base64,AAAA' }],
  groups: [{ id: 'g1', projectId: 'P', memberIds: ['e1', 'e2'] }],
  langs: [{ id: 'L1', projectId: 'P' }],
  lexicon: [{ id: 'w1', projectId: 'P', langId: 'L1' }],
  campaigns: [{ id: 'C1', projectId: 'P', quests: [{ id: 'q1', giver: 'e1', place: 'e2' }] }],
});

describe('importar projeto compartilhado', () => {
  let n = 0;
  const data = dados();
  const o = remapIds(data, 'P', () => 'N' + (++n));
  const E1 = o.entities.find((e) => e.title === 'Lyra').id;
  const E2 = o.entities.find((e) => e.title === 'Forte').id;
  const cena = o.docnodes.find((d) => d.povId);

  it('cobre todas as tabelas do projeto', () => {
    for (const s of PROJECT_STORES) expect(o[s], s).toBeDefined();
  });
  it('só o projeto escolhido vem junto', () => {
    expect(o.entities).toHaveLength(2);
    expect(o.entities.some((e) => e.title === 'De outro')).toBe(false);
  });
  it('nenhum id antigo sobrou', () => {
    const json = JSON.stringify(o);
    for (const x of ['P', 'e1', 'e2', 'l1', 'v1', 'v2', 'm1', 'c1', 's1', 't1', 'p1', 'b1', 'i1', 'g1', 'L1', 'w1', 'C1']) expect(json).not.toContain('"' + x + '"');
  });
  it('relação aponta pras fichas novas', () => expect([o.links[0].fromId, o.links[0].toId]).toEqual([E1, E2]));
  it('POV e capítulo da cena remapeados', () => {
    expect(cena.povId).toBe(E1);
    expect(cena.parentId).toBe(o.docnodes.find((d) => !d.povId).id);
  });
  it('causa→efeito e envolvidos remapeados', () => {
    expect(o.events[0].leadsTo[0]).toBe(o.events[1].id);
    expect(o.events[0].entityIds[0]).toBe(E1);
  });
  it('árvore, grupo, campanha, léxico, moodboard e quadro', () => {
    expect(o.trees[0].members[0].entityId).toBe(E1);
    expect(o.groups[0].memberIds).toEqual([E1, E2]);
    expect(o.campaigns[0].quests[0].giver).toBe(E1);
    expect(o.lexicon[0].langId).toBe(o.langs[0].id);
    expect(o.mooditems[0].boardId).toBe(o.moodboards[0].id);
    expect(o.plots[0].source).toBe(o.manuscripts[0].id);
    expect(o.plots[0].cards[0].sceneId).toBe(cena.id);
  });
  it('versões de cena e de ficha remapeadas', () => {
    expect(o.snapshots.find((z) => z.sceneId).sceneId).toBe(cena.id);
    expect(o.snapshots.find((z) => z.entityId).entityId).toBe(E1);
  });
  it('sessão de escrita ganha id novo projeto|dia', () => expect(o.sessions[0].id).toBe(o.project.id + '|2026-11-28'));
  it('texto e imagem intactos: só ids exatos mudam', () => {
    expect(cena.body).toBe('texto e1 aqui');
    expect(o.mooditems[0].data).toBe('data:image/webp;base64,AAAA');
  });
  it('ids internos (membro da árvore, cartão) preservados', () => {
    expect(o.trees[0].members[0].id).toBe('mb1');
    expect(o.plots[0].cards[0].id).toBe('k1');
  });
  it('os dados originais não foram alterados', () => {
    expect(data.entities[0].id).toBe('e1');
    expect(data.links[0].fromId).toBe('e1');
  });
});
