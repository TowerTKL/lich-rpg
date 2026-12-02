// Regras da loja e dos itens fora da batalha (funções puras, testadas em testes/eventos.test.js).
// Preços do Poké Mart de Red/Blue. A Master Ball não é vendida.
export const LOJA = [['pb', 'Pokébola', 200], ['gb', 'Great Ball', 600], ['ub', 'Ultra Ball', 1200], ['pot', 'Poção', 300], ['spot', 'Super Poção', 700], ['hpot', 'Hiper Poção', 1500], ['rev', 'Reviver', 1500]];
export const CURA = { pot: 20, spot: 50, hpot: 200 };

/* confere e calcula uma compra: { ok, total, bag (nova), erro } */
export function comprar(bag, pedido) {
  const b = { ...(bag || {}) }; let total = 0, itens = 0;
  for (const [k, q0] of Object.entries(pedido || {})) {
    const q = Math.floor(+q0 || 0); if (q <= 0) continue;
    const it = LOJA.find(x => x[0] === k); if (!it) return { ok: false, erro: 'Esse item não está à venda.' };
    if (q > 99) return { ok: false, erro: 'No máximo 99 de cada item.' };
    total += it[2] * q; itens += q; b[k] = (b[k] || 0) + q;
  }
  if (!itens) return { ok: false, erro: 'Escolha o que comprar.' };
  if (total > (b.money || 0)) return { ok: false, erro: `Faltam ₽ ${total - (b.money || 0)} para essa compra.` };
  b.money = (b.money || 0) - total;
  return { ok: true, total, bag: b };
}

/* usa um item da mochila num Pokémon fora da batalha: { ok, hp (novo), bag, erro } */
export function usarItem(bag, it, hp, max) {
  const b = { ...(bag || {}) };
  if (!(b[it] > 0)) return { ok: false, erro: 'Você não tem esse item.' };
  if (it === 'rev') { if (hp > 0) return { ok: false, erro: 'O Reviver só funciona em quem está sem Vida.' }; b.rev--; return { ok: true, hp: Math.ceil(max / 2), bag: b }; }
  if (!CURA[it]) return { ok: false, erro: 'Esse item não serve aqui.' };
  if (hp <= 0) return { ok: false, erro: 'Sem Vida: só o Reviver ou o Centro Pokémon.' };
  if (hp >= max) return { ok: false, erro: 'A Vida já está cheia.' };
  b[it]--; return { ok: true, hp: Math.min(max, hp + CURA[it]), bag: b };
}
