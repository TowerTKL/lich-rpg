// Gera as campanhas prontas do Mundário (Lord of Mysteries e Pokémon Clássico) a partir dos
// guias e fichas da pasta "LICH RPG". Rode só quando os guias mudarem:
//   node scripts/campanhas-mundario.mjs "<pasta LICH RPG>"
// Saída: apps/mundario/src/data/campanhas/{lotm,pokemon}.json (no formato "exportar projeto").
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fromLich } from '../apps/mundario/src/lich.js';
import { TERRESTRE } from '../apps/mundario/src/views/calendario.js';

const SRC = process.argv[2]; if (!SRC) { console.error('Informe a pasta LICH RPG.'); process.exit(1); }
const OUT = 'apps/mundario/src/data/campanhas'; mkdirSync(OUT, { recursive: true });
const T0 = Date.UTC(2026, 10, 28);
let n = 0; const id = p => `${p}${(++n).toString(36)}`;
const rd = p => readFileSync(join(SRC, p), 'utf8');
const jsons = dir => readdirSync(join(SRC, dir)).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(rd(join(dir, f))));
const section = (md, start, stop = /^## /m) => { const i = md.search(start); if (i < 0) return ''; const rest = md.slice(i); const j = rest.slice(3).search(stop); return j < 0 ? rest : rest.slice(0, j + 3); };
const table = md => md.split('\n').filter(l => /^\|/.test(l) && !/^\|[-\s|]+\|$/.test(l)).slice(1).map(l => l.split('|').slice(1, -1).map(c => c.trim()));

function project(name, description, calendar, cats) {
  const pid = id('p');
  const P = { app: 'Mundário', kind: 'project', version: 6, exportedAt: new Date(T0).toISOString(),
    projects: [{ id: pid, name, description, calendar, wikiCats: cats, createdAt: T0, updatedAt: T0 }],
    entities: [], links: [], events: [], manuscripts: [], docnodes: [], sessions: [], snapshots: [], todos: [], templates: [],
    trees: [], plots: [], moodboards: [], mooditems: [], groups: [], langs: [], lexicon: [], campaigns: [] };
  const ent = (type, title, x = {}) => { const e = { id: id('e'), projectId: pid, type, title, summary: '', body: '', tags: [], fields: [], createdAt: T0, updatedAt: T0, ...x }; P.entities.push(e); return e; };
  const byTitle = t => P.entities.find(e => e.title.toLowerCase() === String(t).toLowerCase());
  const link = (a, b, label) => { if (a && b && a !== b) P.links.push({ id: id('l'), projectId: pid, fromId: a.id, toId: b.id, label }); };
  const event = (title, x = {}) => { const ev = { id: id('v'), projectId: pid, title, when: '', sort: (P.events.length + 1) * 10, description: '', entityIds: [], ...x }; P.events.push(ev); return ev; };
  const group = (name, color, members) => P.groups.push({ id: id('g'), projectId: pid, name, color, memberIds: members.map(e => e.id), createdAt: T0 });
  return { P, pid, ent, byTitle, link, event, group };
}
const BASECATS = [{ id: 'historia', name: 'História', icon: '📜' }, { id: 'religiao', name: 'Religião', icon: '🕯️' }, { id: 'magia', name: 'Magia', icon: '✨' }, { id: 'geografia', name: 'Geografia', icon: '⛰️' }, { id: 'cultura', name: 'Cultura', icon: '🎭' }, { id: 'politica', name: 'Política', icon: '👑' }, { id: 'criaturas', name: 'Criaturas', icon: '🐉' }, { id: 'tecnologia', name: 'Tecnologia', icon: '⚙️' }];
const fmt = (d, m, y, era) => `${d} de ${TERRESTRE[m - 1][0].toLowerCase()} de ${y}${era ? ', ' + era : ''}`;

/* ================= Lord of Mysteries ================= */
{
  const G = 'LotM';
  const { P, pid, ent, byTitle, link, event, group } = project('Lord of Mysteries — Loen, 1349–1350',
    'A campanha do LICH inspirada em Lord of Mysteries: Tingen (Parte I), Backlund (Parte II) e o Mar de Sonia (Parte III). Quinta Época, Reino de Loen.',
    { name: 'Calendário de Loen', era: 'Quinta Época', months: TERRESTRE, today: { y: 1349, m: 6, d: 28 } },
    [...BASECATS, { id: 'caminhos', name: 'Caminhos', icon: '🃏' }, { id: 'regras', name: 'Regras', icon: '🎲' }]);
  const guia = n => rd(join('1 - Lord of Mysteries/Guias do Mestre/Versão em texto (.md)', n));
  const rot = guia('4 - Roteiro do Mestre (ambientes e arcos).md');
  // locais (ambientes do roteiro)
  for (const m of rot.matchAll(/^### (\d+)\. (.+)\n([\s\S]*?)(?=^###? )/gm)) {
    const [, , name, txt] = m; const clima = (txt.match(/\*\*Clima:\*\*\s*(.+)/) || [])[1] || '';
    const quem = (txt.match(/\*\*Quem está lá:\*\*\s*(.+)/) || [])[1] || '', cena = (txt.match(/\*\*Cena forte:\*\*\s*(.+)/) || [])[1] || '', testes = (txt.match(/\*\*Testes:\*\*\s*(.+)/) || [])[1] || '', leva = (txt.match(/\*\*Leva a:\*\*\s*(.+)/) || [])[1] || '';
    const title = name.replace(/\s*\(.*\)$/, '').trim();
    ent('location', title, { summary: clima.split('.')[0] + '.', body: `${clima}\n\n**Quem está lá:** ${quem}\n\n%%**Cena forte:** ${cena}\n\n**Testes:** ${testes}%%`, fields: [{ k: 'Leva a', v: leva, s: true }], tags: [Number(m[1]) <= 8 ? 'Tingen' : 'fora de Tingen'] });
  }
  // facções
  for (const [nome, quem, quer, contato] of table(section(rot, /^## Facções e antagonistas/m)))
    ent('faction', nome, { summary: quem, fields: [{ k: 'O que querem', v: quer, s: true }, { k: 'Primeiro contato', v: contato, s: true }], body: '' });
  // NPCs (fichas do LICH)
  const parts = [['NPCs - Parte I - Tingen', 'Falcões Noturnos de Tingen', '#6366f1', 'Parte I'], ['NPCs - Parte II - Backlund', 'Backlund, 1350', '#b45309', 'Parte II'], ['NPCs - Parte III - Mar de Sonia', 'Mar de Sonia, 1350', '#0e7490', 'Parte III']];
  for (const [dir, gname, color, tag] of parts) {
    const members = [];
    for (const d of jsons(join('1 - Lord of Mysteries/Fichas para importar no LICH', dir))) {
      if (/^Arquivo/.test(d.character.name)) { // Portão de Chanis: os artefatos viram itens
        for (const it of d.character_items || []) ent('item', it.name, { summary: (it.description || '').split('.')[0] + '.', body: '%%' + (it.description || '') + '%%', tags: ['Artefato Selado', 'Portão de Chanis'] });
        continue;
      }
      const e = fromLich(d); e.tags = [tag, 'NPC']; members.push(ent('character', e.title, e));
    }
    group(gname, color, members);
  }
  // Caminhos (dados do Grimório)
  const CAM = JSON.parse(readFileSync('apps/grimorio/src/data/caminhos.json', 'utf8'));
  for (const c of CAM) {
    const seqs = c.s.map(s => `### Sequência ${s.n} — ${s.t}\n- **Atributos:** ${s.a}\n- **Método de atuação:** ${s.act}\n${(s.p || []).map(p => `- **${p[1]}**${p[2] ? ' (' + p[2] + ')' : ''}: ${p[3]}`).join('\n')}`).join('\n\n');
    ent('lore', 'Caminho do ' + c.n, { category: 'caminhos', summary: c.lore, fields: [{ k: 'Origem das fórmulas', v: c.deus }, { k: 'Sequências altas', v: c.altos, s: true }, ...(c.papel ? [{ k: 'Papel no grupo', v: c.papel }] : [])], body: seqs, tags: ['Caminho'] });
  }
  // bestiário do Grimório
  const gm = readFileSync('apps/grimorio/src/main.js', 'utf8');
  const arr = name => { const i = gm.indexOf(`const ${name}=[`); let d = 0, j = i + name.length + 7; for (; j < gm.length; j++) { if (gm[j] === '[') d++; else if (gm[j] === ']') { d--; if (d === 0) break; } } return Function('return ' + gm.slice(i + name.length + 7, j + 1))(); };
  for (const b of arr('B')) ent('lore', b.n, { category: 'criaturas', summary: b.lo || '', tags: ['criatura', 'Parte ' + b.p],
    fields: [{ k: 'Ameaça', v: b.th }, { k: 'Vida', v: String(b.hp), s: true }, { k: 'Defesa', v: String(b.d), s: true }, { k: 'Ataque', v: '+' + b.a, s: true }],
    body: `%%### Ataques\n${(b.at || []).map(a => `- **${a[0]}:** ${a[1]}`).join('\n')}\n\n**Especial:** ${b.sp || '—'}\n\n**Fraqueza:** ${b.fr || '—'}\n\n**Espólio:** ${b.dr || '—'}%%` });
  // ligações principais
  const falc = byTitle('Falcões Noturnos'); for (const t of ['Dunn Smith', 'Velho Neil', 'Leonard Mitchell', 'Frye', 'Rozanne']) link(byTitle(t), falc, 'membro de');
  link(falc, byTitle('Segurança Espinho Negro'), 'base em'); link(byTitle('Diaconisa Soren Vale'), falc, 'chefia em Backlund');
  link(byTitle('Gideon Price'), byTitle('Ordem Aurora'), 'financia em segredo'); link(byTitle('Padre Elias Thorne'), byTitle('Igreja do Senhor das Tempestades'), 'capelão de');
  link(byTitle('Capitã Isolde Wrenn'), byTitle('Doutor Basil Crane'), 'capitã de');
  // linha do tempo (calendários das três partes)
  const E = (d, m, y, t, desc) => event(t, { date: { y, m, d }, when: fmt(d, m, y, 'Quinta Época'), sort: y * 10000 + m * 100 + d, description: desc });
  E(28, 6, 1349, 'Sessão 1 — O Caderno da Família Antigonus', 'Os personagens viram Beyonders de Sequência 9 e são recrutados pelos Falcões Noturnos.').pub = true;
  E(10, 1, 1350, 'Parte II — Rostos na Névoa', 'O grupo é transferido para Backlund. Corpos sem rosto aparecem na névoa.');
  E(14, 2, 1350, 'Baile em Hillston', 'Lady Cecilia convida o grupo para um baile de máscaras.');
  E(20, 3, 1350, 'A Névoa Negra', 'A névoa de East Borough fica negra e mata quem dorme na rua.');
  E(1, 5, 1350, 'Lua Vermelha', 'A noite em que o Bispo Sombrio tenta completar o ritual.');
  E(2, 6, 1350, 'Parte III — A Viúva Cinzenta parte', 'O grupo embarca de Backlund rumo ao Mar de Sonia.');
  E(10, 7, 1350, 'Rota das Brumas', 'Marinheiros somem à noite: a Cantora das Profundezas.');
  E(15, 8, 1350, 'Chegada a Bayam', 'Governador corrupto, a rainha pirata Morwen Kesh e o mercado negro.');
  E(13, 10, 1350, 'A Maré Vermelha', 'O ritual de Gideon Price na Ilha do Olho Fechado.');
  // missões: aventura inicial + arcos (ocultos até você revelar)
  const quests = [{ id: id('q'), title: 'O Caderno da Família Antigonus', status: 'ativa', giver: byTitle('Dunn Smith')?.id || '', place: byTitle('Universidade de Khoy e Universidade de Tingen')?.id || '', reward: '3 libras por semana e um lugar nos Falcões Noturnos', desc: 'Um professor de história da Universidade de Khoy comprou um caderno da Quarta Época no mercado subterrâneo, e coisas estranhas começaram a acontecer.', objectives: [{ id: id('o'), text: 'Descobrir o que aconteceu com o professor', done: false }, { id: id('o'), text: 'Encontrar o caderno', done: false }] }];
  for (const m of rot.matchAll(/^### (Arco [ABC]) — (.+)\n\n([^\n]+)\n\n([\s\S]*?)(?=^### )/gm))
    quests.push({ id: id('q'), title: `${m[1]}: ${m[2].replace(/\s*\(.*\)$/, '')}`, status: 'oculta', giver: '', place: '', reward: '', desc: m[3], objectives: [...m[4].matchAll(/^\d+\. (.+)$/gm)].map(x => ({ id: id('o'), text: x[1], done: false })) });
  for (const [, parte, file] of [[0, 'Parte II', '2 - Parte II - Backlund, 1350.md'], [0, 'Parte III', '3 - Parte III - O Mar de Sonia, 1350.md']])
    for (const [arco, quando, sess, oque, vilao] of table(section(guia(file), /^## Arcos da Parte/m)).filter(r => r.length >= 5))
      quests.push({ id: id('q'), title: `${parte} · ${arco}`, status: 'oculta', giver: '', place: '', reward: '', desc: `${oque}\n\n%%Vilão: ${vilao}. ${quando}, ${sess} sessões.%%`, objectives: [] });
  const enc = { id: id('n'), title: 'Sessão 1 — Armazém das Docas', place: byTitle('Docas do Rio Tussock')?.id || '', diff: 'difícil', played: false, notes: 'O Lobisomem fica oculto até o segundo turno.', round: 1, turn: 0,
    combatants: [1, 2, 3].map(i => ({ id: id('k'), name: 'Cultista da Ordem Aurora ' + i, bonus: 2, init: null, hp: 26, max: 26 })).concat([{ id: id('k'), name: 'Lobisomem Fora de Controle', bonus: 3, init: null, hp: 65, max: 65 }]) };
  P.campaigns.push({ id: id('c'), projectId: pid, name: 'Lord of Mysteries RPG', system: '1d20 + ATR + BONUS', notes: 'Sistema e regras no Grimório do Mestre. Fichas dos jogadores no LICH.', quests, encounters: [enc], logs: [], createdAt: T0, updatedAt: T0 });
  writeFileSync(join(OUT, 'lotm.json'), JSON.stringify(P));
  console.log(G, P.entities.length, 'fichas,', P.events.length, 'eventos,', quests.length, 'missões');
}

/* ================= Pokémon Clássico ================= */
{
  const { P, pid, ent, byTitle, link, event, group } = project('Pokémon Clássico — Kanto',
    'A jornada de Red/Blue em Kanto: 151 Pokémon, 8 ginásios, a Equipe Rocket, a Elite dos Quatro e o Campeão. Use junto com a Pokédex do LICH.',
    { name: 'Calendário de Kanto', era: 'Ano da Jornada', months: TERRESTRE, today: { y: 1, m: 6, d: 2 } },
    [...BASECATS.filter(c => !['religiao', 'magia'].includes(c.id)), { id: 'regras', name: 'Regras', icon: '🎲' }]);
  const md = rd('2 - Pokémon Clássico/Versão em texto (.md)/Guia do Mestre - Pokémon Clássico.md');
  // cidades e locais do mato
  const cities = ['Pallet', 'Viridian', 'Pewter', 'Cerulean', 'Vermilion', 'Lavender', 'Celadon', 'Saffron', 'Fuchsia', 'Cinnabar', 'Platô Indigo'];
  for (const c of cities) ent('location', c === 'Platô Indigo' ? c : 'Cidade de ' + c, { summary: '', tags: ['cidade'] });
  for (const [loc, nivel, a, b, c2, d, e] of table(section(md, /^## Rotas e o mato/m)).filter(r => r.length >= 7))
    ent('location', loc, { summary: `Níveis ${nivel}.`, tags: ['mato'], fields: [{ k: 'Níveis', v: nivel }, { k: 'Mato 01–45', v: a, s: true }, { k: 'Mato 46–75', v: b, s: true }, { k: 'Mato 76–92', v: c2, s: true }, { k: 'Mato 93–97', v: d, s: true }, { k: 'Mato 98–99', v: e, s: true }] });
  // facções
  const rocket = ent('faction', 'Equipe Rocket', { summary: 'Organização criminosa que rouba e explora Pokémon.', body: 'Recrutas com Rattata, Zubat, Ekans, Koffing e Grimer, no nível da região. %%O chefe é Giovanni, que aparece no Esconderijo de Celadon, na Silph Co. e como oitavo líder.%%' });
  const liga = ent('faction', 'Liga Pokémon', { summary: 'Os oito Ginásios, a Elite dos Quatro e o Campeão no Platô Indigo.' });
  const silph = ent('faction', 'Silph Co.', { summary: 'A empresa que fabrica as Pokébolas, sediada em Saffron.', body: '%%A Rocket toma o prédio no Ato 7. O presidente dá a Master Ball a quem salvar a empresa.%%' });
  const lab = ent('faction', 'Laboratório do Professor Carvalho', { summary: 'Em Pallet. Entrega os iniciais e a Pokédex.' });
  // NPCs
  const lideres = [], elite = [], outros = [];
  for (const d of jsons('2 - Pokémon Clássico/Fichas para importar no LICH/NPCs')) {
    const e = fromLich(d); const r = (e.fields.find(f => f.k === 'Papel') || {}).v || '';
    e.tags = ['NPC']; const x = ent('character', e.title, e);
    if (/Líder/.test(r)) lideres.push(x); else if (/Elite/.test(r)) elite.push(x); else outros.push(x);
    const city = (r.match(/(?:Líder (?:do Ginásio )?de|Pallet)\s*(\w+)?/) || [])[1] || (/Pallet/.test(r) ? 'Pallet' : '');
    if (city) link(x, byTitle('Cidade de ' + city), /Pallet/.test(r) ? 'mora em' : 'líder do ginásio de');
  }
  group('Líderes de Ginásio', '#ef4444', lideres); group('Elite dos Quatro', '#8b5cf6', elite);
  for (const x of lideres.concat(elite)) link(x, liga, 'faz parte da');
  link(byTitle('Giovanni'), rocket, 'chefe secreto da'); link(byTitle('Professor Carvalho'), lab, 'dirige o'); link(byTitle('Blue'), byTitle('Professor Carvalho'), 'neto do');
  // regras (resumo)
  ent('lore', 'Regras de Captura e do Mato', { category: 'regras', summary: 'Como achar e capturar Pokémon na mesa.', body: 'Mato: 1d100 + Busca (até 99). 01–45, 46–75, 76–92, 93–97 e 98–99 são as cinco colunas da tabela do local. **100 natural = shiny.**\n\nCaptura: d20 + HAB + Captura + bola (+0/+3/+6) + situação (≤50% de Vida +3, ≤20% +6, dormindo ou paralisado +3) contra 8 + nível/2 + raridade. 1 natural: o Pokémon foge.\n\nObediência: acima do nível permitido pelas insígnias, rola 1d6 a cada ordem; com 1 ou 2 ignora.' });
  // a jornada: atos como eventos, insígnias como missões
  const atos = [...section(md, /^## A jornada/m).matchAll(/^\*\*(Ato \d+|Epílogo) · (.+?)(?: \((?:níveis )?(\d+[–-]\d+|\d+\+)\))?\.\*\*\s*(.+)$/gm)];
  atos.forEach((m, i) => { event(`${m[1]} · ${m[2]}`, { when: m[3] ? 'Níveis ' + m[3] : '', sort: (i + 1) * 10, description: m[4] }); });
  P.events[0].pub = true; P.events[0].date = { y: 1, m: 6, d: 2 }; P.events[0].when = fmt(2, 6, 1, 'Ano da Jornada') + ' · Níveis 5–12';
  const quests = [];
  table(section(md, /^## Líderes, Elite/m)).filter(r => r.length === 5 && !/Elite|Membro/.test(r[0])).forEach(([lider, cidade, tipo, time, premio], i) =>
    quests.push({ id: id('q'), title: `Insígnia de ${cidade}`, status: i === 0 ? 'ativa' : 'oculta', giver: byTitle(lider)?.id || '', place: byTitle('Cidade de ' + cidade)?.id || '', reward: premio, desc: `Vencer ${lider}, especialista em ${tipo}.\n\n%%Time: ${time}.%%`, objectives: [] }));
  quests.push({ id: id('q'), title: 'A Pokédex do Professor Carvalho', status: 'ativa', giver: byTitle('Professor Carvalho')?.id || '', place: byTitle('Cidade de Pallet')?.id || '', reward: 'O registro no Hall da Fama', desc: 'Registrar cada espécie encontrada em Kanto.', objectives: [{ id: id('o'), text: 'Ver 10 espécies', done: false }, { id: id('o'), text: 'Capturar 30 espécies', done: false }, { id: id('o'), text: 'Completar a Pokédex (150)', done: false }] });
  quests.push({ id: id('q'), title: 'Derrubar a Equipe Rocket', status: 'oculta', giver: '', place: '', reward: '', desc: 'Mt. Moon, o Cassino de Celadon, a Torre Pokémon e a Silph Co.', objectives: ['Mt. Moon: o cientista dos fósseis', 'Esconderijo sob o Cassino de Celadon', 'Libertar o Sr. Fuji na Torre Pokémon', 'Retomar a Silph Co.'].map(t => ({ id: id('o'), text: t, done: false })) });
  P.campaigns.push({ id: id('c'), projectId: pid, name: 'Pokémon Clássico', system: 'Pokémon d20 (1d20 + ATR + BONUS)', notes: 'Treinadores no LICH; Pokémon na Pokédex do LICH. No encontro, use “+ Pokémon” para trazer a espécie no nível certo.', quests, encounters: [], logs: [], createdAt: T0, updatedAt: T0 });
  writeFileSync(join(OUT, 'pokemon.json'), JSON.stringify(P));
  console.log('Pokémon', P.entities.length, 'fichas,', P.events.length, 'eventos,', quests.length, 'missões');
}
