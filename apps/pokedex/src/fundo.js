// Fundo da Pokédex: cenários de floresta que vão trocando, com transição suave e movimento lento.
import f1 from './assets/fundo/floresta-1.webp';
import f2 from './assets/fundo/floresta-2.webp';
import f3 from './assets/fundo/floresta-3.webp';
import f4 from './assets/fundo/floresta-4.webp';
import f5 from './assets/fundo/floresta-5.webp';
export const FUNDOS = [f1, f2, f3, f4, f5];
export function startFundo(every = 15000) {
  const box = document.createElement('div'); box.className = 'bgslides'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<i></i><i></i>'; document.body.prepend(box);
  const ls = box.querySelectorAll('i'); let k = Math.floor(Math.random() * FUNDOS.length), on = 0;
  const next = () => {
    k = (k + 1) % FUNDOS.length; on = 1 - on; const el = ls[on];
    el.style.backgroundImage = `url("${FUNDOS[k]}")`; el.classList.remove('pan'); void el.offsetWidth; el.classList.add('pan', 'on'); ls[1 - on].classList.remove('on');
  };
  next(); setInterval(() => { if (!document.hidden) next(); }, every);
}
