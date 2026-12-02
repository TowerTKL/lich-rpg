// Regras da aventura (funções puras, testadas em testes/aventura.test.js):
// céu (hora do dia e clima) no Mato, MOs que abrem caminho, encontros na rota, rival, Equipe Rocket,
// conquistas da Pokédex e o resumo da sessão.

/* ======================= céu: hora do dia e clima ======================= */
export const HORAS = { manha: ['🌅', 'Manhã'], dia: ['☀️', 'Dia'], tarde: ['🌇', 'Fim de tarde'], noite: ['🌙', 'Noite'] };
export const CLIMAS = { limpo: ['🌤️', 'Tempo firme'], chuva: ['🌧️', 'Chuva'], tempestade: ['⛈️', 'Tempestade'], neblina: ['🌫️', 'Neblina'], neve: ['❄️', 'Neve'], sol: ['🔥', 'Sol forte'] };
/* quem aparece a mais em cada hora e clima, por terreno (grama, caverna, água) */
const CEU = {
  manha: { grama: ['Pidgey', 'Caterpie', 'Weedle', 'Bellsprout'] },
  tarde: { grama: ['Spearow', 'Ekans', 'Sandshrew', 'Pidgey'] },
  noite: { grama: ['Oddish', 'Venonat', 'Meowth', 'Drowzee', 'Zubat'], caverna: ['Zubat', 'Clefairy', 'Gastly'], agua: ['Staryu', 'Tentacool', 'Shellder'] },
  chuva: { grama: ['Poliwag', 'Psyduck', 'Slowpoke', 'Paras'], agua: ['Poliwag', 'Krabby', 'Horsea', 'Goldeen'] },
  tempestade: { grama: ['Pikachu', 'Voltorb', 'Magnemite'], agua: ['Tentacool', 'Magikarp'], caverna: ['Voltorb'] },
  neblina: { grama: ['Gastly', 'Venonat', 'Drowzee'], caverna: ['Gastly', 'Zubat'], agua: ['Shellder', 'Seel'] },
  neve: { grama: ['Seel', 'Shellder', 'Jynx'], caverna: ['Seel'], agua: ['Seel', 'Shellder'] },
  sol: { grama: ['Vulpix', 'Growlithe', 'Ponyta', 'Sandshrew'], caverna: ['Geodude', 'Sandshrew'], agua: ['Staryu'] },
};
export const CHANCE_CEU = 0.3;
/* lista dos Pokémon a mais para o céu atual (hora + clima) num terreno */
export function extrasDoCeu(ceu, ter) {
  const t = ter === 'noite' ? 'caverna' : ter, h = (ceu && ceu.h) || 'dia', c = (ceu && ceu.c) || 'limpo';
  return [...new Set([...((CEU[c] || {})[t] || []), ...((CEU[h] || {})[t] || [])])];
}
/* troca o resultado do Mato pelo Pokémon do céu (30% de chance; só nas faixas comum e incomum e sem shiny) */
export function trocaMato({ ter, ceu, col, shiny }, rnd = Math.random) {
  if (shiny || col > 2 || ter === 'cidade') return null;
  const ls = extrasDoCeu(ceu, ter); if (!ls.length) return null;
  if (rnd() >= CHANCE_CEU) return null;
  const nm = ls[Math.floor(rnd() * ls.length)];
  const h = HORAS[(ceu && ceu.h) || 'dia'], c = CLIMAS[(ceu && ceu.c) || 'limpo'];
  const por = (ceu && ceu.c && ceu.c !== 'limpo') ? c : h;
  return { nm, tx: `${por[0]} Por causa ${por === h ? 'da hora' : 'do tempo'} (${por[1].toLowerCase()}), apareceu ${nm} no lugar do esperado.` };
}
/* a batalha fica com o cenário da noite quando é noite num lugar aberto */
export const terrenoDoCeu = (ter, ceu) => (ceu && ceu.h === 'noite' && (ter === 'grama' || ter === 'cidade')) ? 'noite' : ter;

/* ======================= MOs que abrem caminho ======================= */
// Como em Red/Blue: cada MO precisa da insígnia certa para usar fora da batalha e de um Pokémon da equipe que
// consiga aprender (regra da mesa: pelo tipo).
export const MOS = {
  corte: { nm: 'Corte', ic: '🌳', ins: 1, tipos: ['Planta', 'Inseto', 'Normal', 'Terra'] },
  flash: { nm: 'Flash', ic: '💡', ins: 0, tipos: ['Elétrico', 'Psíquico', 'Normal'] },
  surf: { nm: 'Surf', ic: '🌊', ins: 4, tipos: ['Água'] },
  forca: { nm: 'Força', ic: '🪨', ins: 3, tipos: ['Lutador', 'Pedra', 'Terra', 'Normal'] },
  voar: { nm: 'Voar', ic: '🕊️', ins: 2, tipos: ['Voador'] },
};
export const BLOQUEIOS = {
  'Rotas 9 e 10': ['corte'], 'Túnel de Pedra': ['flash'], 'Mar (pescando e surfando)': ['surf'], 'Ilhas Seafoam': ['surf', 'forca'],
  'Mansão Pokémon (Cinnabar)': ['surf'], Cinnabar: ['surf'], 'Estrada da Vitória': ['surf', 'forca'], 'Caverna Cerulean': ['surf'],
};
/* o que falta para usar uma MO. ctx: { mos:{corte:1}, ins: máscara das insígnias do grupo, tipos: [tipos da equipe] } */
export function faltaMO(mo, ctx) {
  const M = MOS[mo]; if (!M) return [];
  const f = [];
  if (!(ctx.mos || {})[mo]) f.push(`o grupo ainda não tem a MO ${M.nm}`);
  if (!(((ctx.ins | 0) >> M.ins) & 1)) f.push(`falta a insígnia que libera ${M.nm}`);
  if (!(ctx.tipos || []).some(t => M.tipos.includes(t))) f.push(`ninguém na equipe consegue usar ${M.nm} (tipo ${M.tipos.join(', ')})`);
  return f;
}
export const podeMO = (mo, ctx) => faltaMO(mo, ctx).length === 0;
/* bloqueios de um lugar: [{mo, falta:[...]}] (vazio = pode ir) */
export function bloqueiosDe(lugar, ctx, by) {
  const out = (BLOQUEIOS[lugar] || []).map(mo => ({ mo, falta: faltaMO(mo, ctx) })).filter(x => x.falta.length);
  if (by === 'voo') { const f = faltaMO('voar', ctx); if (f.length) out.push({ mo: 'voar', falta: f }); }
  if (by === 'surf') { const f = faltaMO('surf', ctx); if (f.length && !out.some(x => x.mo === 'surf')) out.push({ mo: 'surf', falta: f }); }
  return out;
}

/* ======================= encontros na rota ======================= */
const NOMES = ['Rafael', 'Bia', 'Caio', 'Lívia', 'Téo', 'Nina', 'Davi', 'Malu', 'Enzo', 'Clara', 'Joca', 'Duda', 'Igor', 'Lara', 'Beto', 'Íris'];
const CLASSES = {
  grama: [['Caçador de Insetos', ['Caterpie', 'Weedle', 'Metapod', 'Kakuna', 'Paras', 'Venonat']], ['Jovem', ['Rattata', 'Spearow', 'Ekans', 'Sandshrew']], ['Moça do Campo', ['Oddish', 'Bellsprout', 'Pidgey', 'Nidoran♀']], ['Observador de Pássaros', ['Pidgey', 'Spearow', 'Doduo', "Farfetch'd"]]],
  caverna: [['Alpinista', ['Geodude', 'Onix', 'Machop', 'Sandshrew']], ['Super Nerd', ['Magnemite', 'Voltorb', 'Grimer', 'Koffing']], ['Explorador', ['Zubat', 'Geodude', 'Paras', 'Clefairy']]],
  agua: [['Nadador', ['Tentacool', 'Staryu', 'Horsea', 'Shellder', 'Goldeen']], ['Pescador', ['Magikarp', 'Goldeen', 'Poliwag', 'Krabby']]],
  cidade: [['Jovem', ['Rattata', 'Pidgey', 'Meowth', 'Spearow']], ['Cavalheiro', ['Growlithe', 'Ponyta', 'Nidoran♂']], ['Moça', ['Jigglypuff', 'Clefairy', 'Pikachu', 'Oddish']]],
};
const ITENS = [['pb', 1, 3, 30], ['pot', 1, 2, 25], ['gb', 1, 2, 14], ['spot', 1, 1, 10], ['rev', 1, 1, 6], ['ub', 1, 1, 4], ['money', 100, 600, 11]];
const sorteia = (ls, rnd) => ls[Math.floor(rnd() * ls.length)];
const peso = (ls, rnd) => { const tot = ls.reduce((s, x) => s + x[x.length - 1], 0); let r = rnd() * tot; for (const x of ls) { r -= x[x.length - 1]; if (r < 0) return x; } return ls[ls.length - 1]; };
/* sorteia um acontecimento. ctx: { ter, tabela:[nm×5] | null, faixa:'2–5' | null, nvGrupo } */
export function sortearEncontro(ctx, rnd = Math.random) {
  const ter = CLASSES[ctx.ter] ? ctx.ter : ctx.ter === 'noite' ? 'caverna' : 'grama';
  const [lo, hi] = String(ctx.faixa || '').split('–').map(Number);
  const nv = Math.max(2, Math.round(ctx.nvGrupo || (lo && hi ? (lo + hi) / 2 : 5)));
  const tipos = [['trein', 40], ['item', 25], ...(ctx.tabela ? [['raro', 20]] : []), ['nada', 15]];
  const k = peso(tipos, rnd)[0];
  if (k === 'trein') {
    const [cl, pool] = sorteia(CLASSES[ter], rnd), q = 1 + Math.floor(rnd() * 3), tm = [];
    for (let i = 0; i < q; i++) tm.push(`${sorteia(pool, rnd)} ${Math.max(2, nv - 2 + Math.floor(rnd() * 4))}`);
    return { k, nm: `${cl} ${sorteia(NOMES, rnd)}`, tm: tm.join(', '), tx: `Um treinador cruza o caminho de vocês e desafia o grupo!` };
  }
  if (k === 'item') {
    const [it, a, b] = peso(ITENS, rnd), q = it === 'money' ? Math.round((a + rnd() * (b - a)) / 10) * 10 : a + Math.floor(rnd() * (b - a + 1));
    return { k, it, q, tx: it === 'money' ? `Tem dinheiro perdido no chão!` : `Tem um item brilhando no chão!` };
  }
  if (k === 'raro') {
    const nm = ctx.tabela[3], sh = rnd() < 1 / 20, lv = hi || nv + 3;
    return { k, nm, lv, sh, tx: sh ? `Um ${nm} brilhante surge do nada!` : `Um ${nm} raro aparece no meio do caminho!` };
  }
  return { k: 'nada', tx: sorteia(['O caminho está tranquilo. Só o vento nas folhas.', 'Vocês acham pegadas de algum Pokémon grande, mas ele já foi embora.', 'Um velhinho acena e diz que o tempo vai mudar.', 'Um bando de Pidgey passa voando bem alto.', 'Vocês param para descansar à sombra. Nada acontece.'], rnd) };
}

/* ======================= rival ======================= */
// A equipe cresce a cada encontro e evolui com o nível, como o rival de Red/Blue.
const LINHAS = {
  1: [['Bulbasaur', 0], ['Ivysaur', 16], ['Venusaur', 32]], 4: [['Charmander', 0], ['Charmeleon', 16], ['Charizard', 36]], 7: [['Squirtle', 0], ['Wartortle', 16], ['Blastoise', 36]],
  25: [['Pikachu', 0], ['Raichu', 30]], 133: [['Eevee', 0], ['Jolteon', 25]],
  pidgey: [['Pidgey', 0], ['Pidgeotto', 18], ['Pidgeot', 36]], abra: [['Abra', 0], ['Kadabra', 16], ['Alakazam', 36]], rhyhorn: [['Rhyhorn', 0], ['Rhydon', 42]],
  growlithe: [['Growlithe', 0], ['Arcanine', 30]], exeggcute: [['Exeggcute', 0], ['Exeggutor', 30]], magikarp: [['Magikarp', 0], ['Gyarados', 20]],
};
/* como no jogo: as duas últimas vagas dependem do inicial do rival */
const EXTRAS = { 1: ['magikarp', 'growlithe'], 4: ['exeggcute', 'magikarp'], 7: ['growlithe', 'exeggcute'], 25: ['growlithe', 'magikarp'], 133: ['exeggcute', 'magikarp'] };
export const INICIAIS_RIVAL = [[1, 'Bulbasaur'], [4, 'Charmander'], [7, 'Squirtle'], [25, 'Pikachu'], [133, 'Eevee']];
export const formaNoNivel = (linha, lv) => linha.reduce((a, [nm, l]) => (lv >= l ? nm : a), linha[0][0]);
/* equipe do rival no encontro enc (1, 2, 3…) com o grupo no nível nv: texto no formato "Pidgeotto 18, Ivysaur 20" */
export function rivalEquipe(ini, enc, nv) {
  const ordem = [String(ini), 'pidgey', 'abra', 'rhyhorn', ...(EXTRAS[ini] || EXTRAS[7])];
  const vagas = Math.max(1, Math.min(6, enc + (enc >= 3 ? 1 : 0)));
  const base = Math.max(5, Math.round(nv) + Math.min(4, enc));
  return ordem.slice(0, vagas).map((k, i) => {
    const lv = Math.max(3, i === 0 ? base + 2 : base - Math.min(3, i)), linha = LINHAS[k] || LINHAS[7];
    return `${formaNoNivel(linha, lv)} ${lv}`;
  }).reverse().join(', ');
}

/* ======================= Equipe Rocket ======================= */
export const ROCKET = {
  dupla: { nm: 'Dupla da Equipe Rocket', pool: ['Ekans', 'Koffing', 'Meowth', 'Arbok', 'Weezing'], fala: ['Ora, ora… que Pokémon interessante vocês têm aí.', 'A Equipe Rocket vai levar esse aí para o chefe!'] },
  recruta: { nm: 'Recruta da Equipe Rocket', pool: ['Rattata', 'Zubat', 'Grimer', 'Koffing', 'Ekans', 'Raticate', 'Golbat'], fala: ['Parados aí! Isto é um assalto da Equipe Rocket!', 'Passem esse Pokémon para cá e ninguém se machuca!'] },
  chefe: { nm: 'Chefe da Equipe Rocket', pool: ['Rhyhorn', 'Kangaskhan', 'Nidoking', 'Nidoqueen', 'Persian', 'Rhydon'], fala: ['Então são vocês que andam atrapalhando os meus planos.', 'Vou mostrar por que eu comando a Equipe Rocket.'] },
};
export function rocketEquipe(tipo, nv, rnd = Math.random) {
  const R = ROCKET[tipo] || ROCKET.recruta, q = tipo === 'chefe' ? 4 : tipo === 'dupla' ? 3 : 2, lv0 = Math.max(4, Math.round(nv) + (tipo === 'chefe' ? 6 : tipo === 'dupla' ? 2 : 0));
  const pool = [...R.pool], tm = [];
  for (let i = 0; i < q && pool.length; i++) tm.push(`${pool.splice(Math.floor(rnd() * pool.length), 1)[0]} ${lv0 + (i === q - 1 ? 2 : 0)}`);
  return tm.join(', ');
}

/* ======================= conquistas da Pokédex ======================= */
// Ao capturar 10, 25, 50, 75, 100 e 151 espécies, o Professor avalia a Pokédex e dá um prêmio.
export const CONQUISTAS = [
  { q: 10, nm: 'Pesquisador iniciante', p: { pb: 5, pot: 3 }, fala: 'Dez espécies! É um começo honesto. Continue andando pelo mato alto.' },
  { q: 25, nm: 'Pesquisador de campo', p: { gb: 5, money: 2000 }, fala: 'Vinte e cinco! Você já reconhece um Pokémon pelo barulho no mato.' },
  { q: 50, nm: 'Pesquisador dedicado', p: { ub: 5, rev: 2 }, fala: 'Cinquenta espécies. Isso já é um trabalho que dá orgulho a qualquer laboratório.' },
  { q: 75, nm: 'Especialista de Kanto', p: { hpot: 5, money: 10000 }, fala: 'Metade de Kanto registrada! Os outros pesquisadores vão querer ler as suas anotações.' },
  { q: 100, nm: 'Mestre da pesquisa', p: { mb: 1, money: 20000 }, fala: 'Cem espécies! Eu mesmo demorei anos para chegar nisso.' },
  { q: 151, nm: 'Pokédex completa', p: { mb: 2, rev: 10, money: 50000 }, fala: 'Todas as 151! A Pokédex está completa. Você fez história em Kanto!' },
];
export const conquistasNovas = (n, feitas) => CONQUISTAS.filter(c => n >= c.q && !(feitas || {})[c.q]);
export const proximaConquista = n => CONQUISTAS.find(c => n < c.q) || null;

/* ======================= resumo da sessão ======================= */
export const ICONE = { cap: '🎯', evo: '✨', bat: '⚔️', ins: '🏅', loc: '📍', tro: '🔁', lv: '⬆️', est: '📦' };
const ordemK = ['cap', 'evo', 'ins', 'bat', 'tro', 'lv', 'est', 'loc'];
/* hist: { t: { id: {k, tx, t} } }; nomes: { t: 'Ana' } → texto pronto para o WhatsApp */
export function resumoTexto(hist, nomes, { desde = 0, titulo = 'Resumo da sessão', lugar = '' } = {}) {
  const linhas = [`*${titulo}*`]; if (lugar) linhas.push(`📍 O grupo está em ${lugar}`);
  const viagens = []; let algum = false;
  const ids = Object.keys(nomes).sort((a, b) => String(nomes[a]).localeCompare(String(nomes[b])));
  for (const t of ids) {
    const es = Object.values((hist || {})[t] || {}).filter(e => e && e.t >= desde && typeof e.tx === 'string');
    const meus = es.filter(e => e.k !== 'loc').sort((a, b) => (ordemK.indexOf(a.k) - ordemK.indexOf(b.k)) || a.t - b.t);
    for (const e of es) if (e.k === 'loc' && !viagens.some(v => v.tx === e.tx)) viagens.push(e);
    if (!meus.length) continue; algum = true;
    linhas.push('', `*${nomes[t]}*`, ...meus.map(e => `${ICONE[e.k] || '•'} ${e.tx}`));
  }
  if (viagens.length) { algum = true; linhas.splice(lugar ? 2 : 1, 0, '', '*Viagem*', ...viagens.sort((a, b) => a.t - b.t).map(e => `📍 ${e.tx}`)); }
  if (!algum) linhas.push('', 'Nada registrado neste período.');
  return linhas.join('\n');
}
