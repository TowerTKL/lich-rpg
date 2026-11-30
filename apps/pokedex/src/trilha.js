// Trilha sonora para TODOS os aparelhos, tocada pelo YouTube (as faixas de Pokémon Red/Blue/Yellow e
// FireRed/LeafGreen do canal Daintii Music). Nada de música vai para o site: cada aparelho toca o vídeo
// direto do YouTube. A escolha da faixa sai do que todos já veem (lugar do grupo, batalha, Centro), então
// todos ouvem a mesma coisa; o Mestre pode forçar uma faixa para todos em /pkx/musica.
import { BATALHAS_YT } from './batalhas-yt.js';

/* ---------- classificar faixas de batalha pelo nome (também usado na pasta local do Mestre) ---------- */
export const CATS = {
  selvagem: 'Pokémon selvagem', raro: 'Selvagem raro / shiny', treinador: 'Treinador', rival: 'Rival',
  lider: 'Líder de Ginásio', elite: 'Elite 4 e Campeão', vilao: 'Equipe Rocket e vilões', lendario: 'Lendário e BOSS', vida: 'Vida baixa (opcional)',
};
const KANTO = /Red[⧸/ ]Blue|Yellow|FireRed|LeafGreen|\(Kanto\)|Kanto |Let'?s Go|Origins|Rocket/i;
const RX = [
  ['vida', /Critical Health|Low HP/i],
  ['raro', /Rare Wild|Totem/i],
  ['selvagem', /Wild Pok|Wild Battle/i],
  ['lendario', /Legend(?!.*Red & Blue)|Legendary|Titan|Mewtwo|Mew Battle|Deoxys|Suicune|Raikou|Entei|Ho-?oh|Rayquaza|Kyogre|Groudon|Giratina|Arceus|Reshiram|Zekrom|Solgaleo|Lunala|Necrozma|Eternatus|Eternamax|Zacian|Zamazenta|Calyrex|Dynamax|Ultra Beast|Guardian Deities|Cobalion|Palkia|Dialga|Uxie|Heatran|Regigigas|Spectrier|Legendary Birds|Superboss|Super.?Ancient|Mother Beast/i],
  ['vilao', /Team Rocket|Rocket Boss|Giovanni|Rainbow Rocket|Team Aqua|Magma|Maxie|Archie|Galactic|Cyrus|Team Plasma|Ghetsis|Team Flare|Lysandre|Team Skull|Guzma|Lusamine|Oleana|Chairman Rose|Zinnia|Aether/i],
  ['elite', /Elite|Champion|Battle Legend|World Champion|Frontier|Battle Tower|Anabel|Mustard|Peony|Royal/i],
  ['lider', /Gym Leader|Gym⧸Elite|Kahuna|Piers|Leader Battle/i],
  ['rival', /Rival|Wally|Hau|Gladion|Hop|Bede|Marnie|N Battle|N Final|Klara|Avery|Barry/i],
  ['treinador', /Trainer|Subway|Grunt|Admin|Employee|Recon|Commander|Towers of/i],
];
export function classify(name) {
  const n = String(name).replace(/\.[^.]+$/, '');
  for (const [c, rx] of RX) if (rx.test(n)) return c;
  return 'treinador';
}
export const isKanto = n => KANTO.test(n) && !/Rainbow/i.test(n);
export const REPERTORIO = BATALHAS_YT.map(([id, nm]) => ({ id, nm, cat: classify(nm), kanto: isKanto(nm) }));

export const FAIXAS = {
  abertura: ['kJNuL_ebJMA', 'Abertura'],
  pallet: ['kO09V19wwlE', 'Pallet Town'],
  oak: ['PBGz9zkrPl8', 'Professor Oak'],
  lab: ['mAZSdITC5fw', 'Laboratório do Oak'],
  rota1: ['UCzsAM8myys', 'Rota 1'],
  rota3: ['dGad5zo197A', 'Rotas 3 e 4'],
  rota24: ['ap4UpeatILU', 'Rotas 24 e 25'],
  rota6: ['ubFEqxrVWlk', 'Rota 6'],
  pewter: ['nKEGjCgjDDc', 'Pewter City'],
  cerulean: ['7cNrqdPk0CA', 'Cerulean City'],
  vermilion: ['6cWa4eNB5Jc', 'Vermilion City'],
  lavender: ['rfDPaCoH-Fs', 'Lavender Town'],
  celadon: ['9ENNKVoDmYg', 'Celadon City'],
  cinnabar: ['ru_mtMDTFTw', 'Cinnabar Island'],
  indigo: ['IGV3-vMsQiU', 'Planalto Índigo'],
  floresta: ['easI5Jcy3bE', 'Floresta de Viridian'],
  caverna: ['3tjHIczAQE4', 'Mt. Moon'],
  torre: ['B-EQhnUYbFQ', 'Torre Pokémon'],
  mansao: ['WZb83GqAe-c', 'Mansão Pokémon'],
  surf: ['_2STgEDZXs4', 'Surfando'],
  bike: ['Y1T8qWNWTB4', 'De bicicleta'],
  stanne: ['NEOV1OAv_QE', 'S.S. Anne'],
  cassino: ['D3pDxLa9ElA', 'Cassino Rocket'],
  esconderijo: ['YyDzZAy3ZSA', 'Esconderijo Rocket'],
  silph: ['QUK07P45m2A', 'Silph Co.'],
  centro: ['I_pRfIE6PgQ', 'Centro Pokémon'],
  ginasio: ['x6Nc4voDSak', 'Ginásio Pokémon'],
  rocketAparece: ['XEmPC6s-VEA', 'A Equipe Rocket aparece'],
  vitoria: ['hZZGXMAmomE', 'Vitória'],
  vitoriaLider: ['Z2NRU83AxNg', 'Vitória contra o Líder'],
  captura: ['b3ay7CmkDr8', 'Pokémon capturado'],
  evolucao: ['3dD4RyxqH5Q', 'Evolução'],
  hallfama: ['E3O-YUY2yQw', 'Hall da Fama'],
};
/* faixas curtas que tocam uma vez só (as outras repetem) */
export const UMA_VEZ = new Set(['vitoria', 'vitoriaLider', 'captura']);

/* o tema de cada lugar do mapa (nomes iguais aos da Pokédex) */
export const LUGAR = {
  'Pallet': 'pallet', 'Viridian': 'pewter', 'Pewter': 'pewter', 'Saffron': 'pewter',
  'Cerulean': 'cerulean', 'Fuchsia': 'cerulean', 'Vermilion': 'vermilion', 'Lavender': 'lavender',
  'Celadon': 'celadon', 'Cinnabar': 'cinnabar', 'Planalto Índigo': 'indigo',
  'Rota 1': 'rota1', 'Rota 2': 'rota1', 'Rota 22': 'rota3', 'Rota 3': 'rota3', 'Rota 4': 'rota3',
  'Floresta de Viridian': 'floresta', 'Mt. Moon': 'caverna', 'Caverna do Diglett': 'caverna', 'Túnel de Pedra': 'caverna',
  'Caverna Cerulean': 'caverna', 'Ilhas Seafoam': 'caverna', 'Estrada da Vitória': 'caverna',
  'Rotas 24 e 25': 'rota24', 'Rotas 5 e 6': 'rota6', 'Rotas 9 e 10': 'rota3', 'Rotas 11 e 12': 'rota6',
  'Rotas 13, 14 e 15': 'rota6', 'Rotas 16, 17 e 18': 'bike', 'Zona Safari': 'rota6',
  'Torre Pokémon': 'torre', 'Usina Elétrica': 'mansao', 'Mansão Pokémon (Cinnabar)': 'mansao', 'Mar (pescando e surfando)': 'surf',
};

const LIDER = /l[ií]der|gin[aá]sio|gym|brock|misty|surge|erika|koga|sabrina|blaine/i;
const ELITE = /elite|campe[aã]o|lance|lorelei|bruno|agatha|champion/i;
const RIVAL = /rival|blue|gary/i;
const ROCKET = /rocket|giovanni|equipe|chefe|team|jessie|james|recruta|executiv/i;

/* categoria da luta: [categoria, nome a preferir (o BOSS)] */
export function catDaLuta(b, nomeDoBoss, shiny) {
  if (!b) return null;
  if (b.kind === 'boss') return ['lendario', nomeDoBoss || ''];
  if (b.kind === 'selv') return [shiny ? 'raro' : 'selvagem', ''];
  const nm = (b.B && b.B.nm) || '';
  if (ELITE.test(nm)) return ['elite', ''];
  if (/giovanni/i.test(nm)) return ['vilao', 'Giovanni'];
  if (LIDER.test(nm)) return ['lider', ''];
  if (RIVAL.test(nm)) return ['rival', ''];
  if (ROCKET.test(nm)) return ['vilao', 'Rocket'];
  return ['treinador', ''];
}
const FALLBACK = { raro: 'selvagem', rival: 'treinador', vilao: 'treinador', lider: 'elite', vida: 'treinador' };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/**
 * Escolhe a faixa do repertório. modo: 'kanto' (padrão: só Kanto quando existe), 'todos' (qualquer jogo)
 * ou o id de um vídeo. A "sorte" vem da semente (o id da batalha), então todos os aparelhos tiram a mesma.
 */
export function faixaDoRepertorio(cat, { prefer = '', modo = 'kanto', semente = '' } = {}) {
  if (modo && modo !== 'kanto' && modo !== 'todos') { const f = REPERTORIO.find(x => x.id === modo); if (f) return f; }
  const kanto = modo !== 'todos';
  const deCat = c => REPERTORIO.filter(x => x.cat === c);
  // no modo Kanto, uma categoria sem faixa de Kanto usa a de reserva de Kanto (o rival de Red/Blue usa a de treinador)
  let c = cat, list = deCat(c);
  while (FALLBACK[c] && (!list.length || (kanto && !list.some(x => x.kanto)))) { const n = deCat(FALLBACK[c]); if (!n.length) break; if (!list.length || n.some(x => x.kanto)) { c = FALLBACK[c]; list = n; } else break; }
  const soKanto = l => { const k = l.filter(x => x.kanto); return kanto && k.length ? k : l; };
  if (prefer) {
    const rx = new RegExp(String(prefer).replace(/[^\wÀ-ú]/g, '.?'), 'i');
    const p = list.filter(x => rx.test(x.nm));
    if (p.length) { const q = soKanto(p); return q[hash(semente) % q.length]; }
    // BOSS sem faixa própria: só as faixas genéricas de lendário (sem Mewtwo, Mew, Suicune…)
    if (c === 'lendario') { const g = list.filter(x => /Legendary|Titan|Legend /i.test(x.nm)); if (g.length) list = g; }
  }
  list = soKanto(list);
  return list[hash(semente + cat) % list.length] || null;
}
/* o que toca depois que a luta acaba */
export function faixaFim(b) {
  if (!b || b.st !== 'fim') return null;
  if (b.end === 'cap') return 'captura';
  if (b.end !== 'P') return null;
  const c = catDaLuta(b);
  return c && (c[0] === 'lider' || c[0] === 'elite') ? 'vitoriaLider' : 'vitoria';
}

/* id do vídeo a partir de um link colado (ou do próprio id) */
export function idDoLink(s) {
  s = String(s || '').trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/);
  return m ? m[1] : '';
}

/**
 * Decide a faixa do momento. Prioridade: escolha do Mestre > batalha > fanfarra do fim > Centro > lugar > Pallet.
 * bat: a batalha em andamento; sel: escolhas do Mestre por categoria. Retorna { k, id, nm, loop } ou null (silêncio).
 */
export function escolher({ forcada, bat, nomeDoBoss, shiny, vidaBaixa, sel = {}, fim, centro, lugar } = {}) {
  const de = (k, loop = !UMA_VEZ.has(k)) => FAIXAS[k] ? { k, id: FAIXAS[k][0], nm: FAIXAS[k][1], loop } : null;
  if (forcada && forcada.id === '-') return null;
  if (forcada && forcada.id) {
    if (FAIXAS[forcada.id]) return de(forcada.id);
    const r = REPERTORIO.find(x => x.id === forcada.id);
    return { k: 'link', id: idDoLink(forcada.id), nm: forcada.nm || (r && r.nm) || 'Escolhida pelo Mestre', loop: true };
  }
  if (bat) {
    const [cat, prefer] = catDaLuta(bat, nomeDoBoss, shiny);
    const f = (vidaBaixa && faixaDoRepertorio('vida', { modo: 'todos' })) || faixaDoRepertorio(cat, { prefer, modo: sel[cat] || 'kanto', semente: bat.id });
    if (f) return { k: 'bat:' + cat, id: f.id, nm: f.nm, loop: true };
  }
  if (fim) return de(fim, false);
  if (centro) return de('centro');
  if (lugar && LUGAR[lugar]) return de(LUGAR[lugar]);
  return de('pallet');
}
