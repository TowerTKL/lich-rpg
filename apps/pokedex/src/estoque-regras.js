// Regras do estoque de Pokémon, do sacrifício e das essências (funções puras, testadas em testes/estoque.test.js).
// Cada Pokémon é único: { n (espécie), lv, sh (0/1), at: 'eu' (com o treinador) | 'prof' (com o Professor), ativo (0/1), hp? }.
// "ativo" é o exemplar daquela espécie que vale na equipe e nas batalhas (um por espécie).

export const LIMITE = 20;          // vagas com o treinador, contando a equipe
export const MAX_SACRIFICIO = 5;   // até 5 iguais de uma vez

/* níveis que uma essência dá (regra do Mestre, não aparece para os jogadores):
   porcentagem = 5% + metade do nível da essência, até o nível 50 (30%); acima disso fica em 30%. */
export function ganhoEssencia(nivel) {
  const L = Math.max(0, Math.floor(+nivel || 0));
  const pct = L >= 50 ? 30 : 5 + L / 2;
  return Math.floor(L * pct / 100);
}

export const comTreinador = E => Object.values(E || {}).filter(x => x && x.at !== 'prof').length;
export const comProfessor = E => Object.values(E || {}).filter(x => x && x.at === 'prof').length;
export const ativoDe = (E, n) => Object.entries(E || {}).find(([, x]) => x && x.n === n && x.ativo);

/* confere um sacrifício: 1 a 5 Pokémon, todos da mesma espécie, nenhum em uso. Devolve { ok, n, lv, erro } */
export function validarSacrificio(E, ids) {
  const u = [...new Set(ids || [])];
  if (!u.length) return { ok: false, erro: 'Escolha os Pokémon do sacrifício.' };
  if (u.length > MAX_SACRIFICIO) return { ok: false, erro: `No máximo ${MAX_SACRIFICIO} de uma vez.` };
  const xs = u.map(id => (E || {})[id]);
  if (xs.some(x => !x)) return { ok: false, erro: 'Algum desses Pokémon não está mais com você.' };
  if (xs.some(x => x.ativo)) return { ok: false, erro: 'O Pokémon que você usa na equipe não pode ir para o altar.' };
  if (new Set(xs.map(x => x.n)).size > 1) return { ok: false, erro: 'Só Pokémon iguais (da mesma espécie).' };
  return { ok: true, n: xs[0].n, lv: xs.reduce((s, x) => s + (+x.lv || 1), 0) };
}

/* a essência só serve para a mesma espécie (ou a família de evolução dela) */
export const mesmaFamilia = (P, a, b) => !!(P[a - 1] && P[b - 1] && (a === b || P[a - 1].r === P[b - 1].r));

export const novoId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
