import { describe, it, expect } from 'vitest';
import { classify } from '../src/musica.js';

const casos = {
  '001 - Wild Pokémon Battle - Pokémon Red⧸Blue⧸Yellow Soundtrack.mp3': 'selvagem',
  '012 - Wild Pokémon Battle (Kanto) - Pokémon Gold⧸Silver⧸Crystal Soundtrack.mp3': 'selvagem',
  '030 - Pokemon FireRed⧸LeafGreen Music- Wild Pokemon Battle.mp3': 'selvagem',
  '056 - Pokémon Black & White - Rare Wild Pokemon Battle Music (HQ).mp3': 'raro',
  '075 - Pokémon Sun & Moon - Totem Pokémon Battle Music (HQ).mp3': 'raro',
  '002 - Trainer Battle - Pokémon Red⧸Blue⧸Yellow Soundtrack.mp3': 'treinador',
  '058 - Pokémon Black & White - Subway Trainer Battle Music (HQ).mp3': 'treinador',
  '008 - Rival Battle - Pokémon Gold⧸Silver⧸Crystal Soundtrack.mp3': 'rival',
  '110 - Pokémon Sword & Shield - Hop Battle Music (HQ).mp3': 'rival',
  '033 - Pokémon Black & White - N Final Battle Music (HQ).mp3': 'rival',
  '003 - Gym Leader Battle - Pokémon Red⧸Blue⧸Yellow Soundtrack.mp3': 'lider',
  '078 - Pokémon Sun & Moon - Kahuna Battle Music (HQ).mp3': 'lider',
  '032 - Pokemon FireRed⧸LeafGreen Music- Gym⧸Elite 4 Battle.mp3': 'elite',
  '004 - Champion Battle - Pokémon Red⧸Blue⧸Yellow Soundtrack.mp3': 'elite',
  '001 - Pokémon Sun & Moon - Battle Legend Red & Blue Battle Music (HQ).mp3': 'elite',
  '024 - Frontier Brain Battle - Pokémon Ruby⧸Sapphire⧸Emerald Soundtrack.mp3': 'elite',
  '118 - Pokémon Sword & Shield - Elite Leader Battle Music (HQ).mp3': 'elite',
  '010 - Team Rocket Battle - Pokémon Gold⧸Silver⧸Crystal Soundtrack.mp3': 'vilao',
  '103 - Pokémon UltraSun & UltraMoon - Rocket Boss Giovanni Battle Music (HQ).mp3': 'vilao',
  '050 - Pokémon Diamond, Pearl & Platinum - Team Galactic Commander Battle Music (HQ).mp3': 'vilao',
  '035 - Pokemon FireRed⧸LeafGreen Music- Mewtwo Battle.mp3': 'lendario',
  '027 - Mew Battle - Pokémon Ruby⧸Sapphire⧸Emerald Soundtrack.mp3': 'lendario',
  '034 - Pokemon FireRed⧸LeafGreen Music- Legendary Battle.mp3': 'lendario',
  '043 - Pokémon X⧸Y - Kanto Legendary Battle Music (HQ).mp3': 'lendario',
  '026 - Super-Ancient Pokémon Battle - Pokémon Ruby⧸Sapphire⧸Emerald Soundtrack.mp3': 'lendario',
  '153 - Vs. Arceus Battle Theme - Pokemon Brillant Diamond & Shining Pearl OST.mp3': 'lendario',
  '062 - Pokémon Black & White - Critical Health Music (HQ).mp3': 'vida',
};
describe('trilha sonora: classificação pelo nome do arquivo', () => {
  for (const [n, c] of Object.entries(casos)) it(`${c}: ${n.slice(6, 60)}`, () => expect(classify(n)).toBe(c));
});
