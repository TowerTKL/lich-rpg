// Regras de XP (funções puras, testadas em testes/xp.test.js).
// O Mestre decide quanta XP cada Pokémon ganha. Para subir do nível L para L+1 são precisos base × L pontos
// (base 10 por padrão, o Mestre muda em Configurações). Nível máximo 100.

export const XP_BASE = 10;
export const xpPara = (lv, base = XP_BASE) => Math.max(1, Math.round((+base || XP_BASE) * Math.max(1, +lv || 1)));

/* soma a XP ganha e sobe quantos níveis couberem. Devolve { lv, xp, subiu } */
export function aplicarXP(lv, xp, ganho, base = XP_BASE) {
  let L = Math.max(1, Math.min(100, Math.round(+lv || 1))), X = Math.max(0, Math.round(+xp || 0) + Math.round(+ganho || 0)), subiu = 0;
  while (L < 100 && X >= xpPara(L, base)) { X -= xpPara(L, base); L++; subiu++; }
  if (L >= 100) X = 0;
  return { lv: L, xp: X, subiu };
}

/* sugestão de XP no fim de uma batalha vencida: os níveis do lado adversário × um peso por tipo de luta */
export function sugestaoXP(b) {
  if (!b || !b.B) return 0;
  const team = (b.B.team || []).length ? b.B.team : [b.B];
  const soma = team.reduce((s, x) => s + (+x.lv || 1), 0);
  const peso = b.kind === 'boss' ? 3 : b.kind === 'trein' ? 2 : 1.5;
  return Math.max(1, Math.round(soma * peso));
}

/* evoluções que o Pokémon alcançou ao passar do nível `de` para o `para` */
export const evolucoesAlcancadas = (evos, de, para) => (evos || []).filter(e => e.lv && de < e.lv && para >= e.lv);
