import KANTO from './assets/kanto.webp';
import POSTER from './assets/bgposter.webp';
const B=import.meta.env.BASE_URL;
export {KANTO,POSTER};
export const VIDEO=B+'img/bg.mp4';
export const pokeImg=n=>B+'img/'+String(n).padStart(3,'0')+'.webp';
