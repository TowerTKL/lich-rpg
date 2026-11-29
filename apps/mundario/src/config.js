

/* ============ identidade (renomeie aqui) ============ */
export const APP_NAME = 'Mundário';

/* ============ tipos de entidade ============ */
export const TYPES = {
  character:{label:'Personagens', one:'Personagem', icon:'🧑', color:'#b98bd1', svg:'user'},
  location:{label:'Locais', one:'Local', icon:'🗺️', color:'#6fb58f', svg:'pin'},
  faction:{label:'Facções', one:'Facção', icon:'⚔️', color:'#d9756b', svg:'shield'},
  item:{label:'Itens & Artefatos', one:'Item', icon:'💎', color:'#d6a75c', svg:'gem'},
  lore:{label:'Lore & Wiki', one:'Nota', icon:'📖', color:'#6f9fd8', svg:'book'},
};
/* ícones da interface: traços simples desenhados à mão (24×24, contorno) */
export const ICONS={
  home:'<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
  user:'<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.4-3.8 4.3-5.8 7.5-5.8s6.1 2 7.5 5.8"/>',
  pin:'<path d="M12 21s-6.5-5.8-6.5-10.6a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.4"/>',
  shield:'<path d="M12 3.2 5 5.8v5.6c0 4.3 3 7.7 7 9.4 4-1.7 7-5.1 7-9.4V5.8z"/><path d="M12 8v8M8.5 11.5h7"/>',
  gem:'<path d="M7 4.5h10l3.5 4.8L12 20 3.5 9.3z"/><path d="M3.5 9.3h17M10 4.5 8.2 9.3 12 20l3.8-10.7L14 4.5"/>',
  book:'<path d="M5 4.5h11.5a2 2 0 0 1 2 2V19.5H7a2 2 0 0 1-2-2z"/><path d="M5 17.5a2 2 0 0 1 2-2h11.5M9 8.5h6"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.2V12l3.2 2"/>',
  nodes:'<circle cx="6" cy="6.5" r="2.3"/><circle cx="18" cy="8" r="2.3"/><circle cx="9.5" cy="18" r="2.3"/><path d="M8.3 6.8 15.7 7.7M6.6 8.7l2.3 7.1M16.4 9.8l-5.2 6.6"/>',
  tree:'<rect x="9" y="3" width="6" height="4.2" rx="1.2"/><rect x="3" y="16.8" width="6" height="4.2" rx="1.2"/><rect x="15" y="16.8" width="6" height="4.2" rx="1.2"/><path d="M12 7.2V12M6 16.8V13.5h12v3.3"/>',
  threads:'<path d="M3 7.5c4.2 0 4.8 4 9 4s4.8-4 9-4"/><path d="M3 16.5c4.2 0 4.8-4 9-4s4.8 4 9 4"/><circle cx="12" cy="12" r="1.2"/>',
  image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.2"/><circle cx="9" cy="10" r="1.8"/><path d="m20.5 16-4.8-4.8L7 19.5"/>',
  feather:'<path d="M19.5 4.5c-8 .3-12.6 5-13.7 12.8L4.5 19.5"/><path d="M19.5 4.5c-.2 6.6-4 11.4-10.8 12.5"/><path d="M8.6 13.2h5.2"/>',
  speech:'<path d="M4.5 5h15v10.5h-9.2L5.5 19.5v-4H4.5z"/><path d="M8.5 9h7M8.5 12h4.5"/>',
  d20:'<path d="M12 3 20 7.6v8.8L12 21l-8-4.6V7.6z"/><path d="M12 3v5.5M4 7.6l8 .9 8-.9M12 8.5 7 16.4h10zM4 16.4l3 0M20 16.4h-3M12 21l-5-4.6M12 21l5-4.6"/>',
  check:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.1" fill="currentColor"/><circle cx="15" cy="15" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15" cy="9" r="1.1" fill="currentColor"/><circle cx="9" cy="15" r="1.1" fill="currentColor"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.8 12h2.6M18.6 12h2.6M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  help:'<circle cx="12" cy="12" r="8.8"/><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.5"/><circle cx="12" cy="16.8" r=".9" fill="currentColor"/>',
  search:'<circle cx="11" cy="11" r="6.3"/><path d="m19.5 19.5-3.9-3.9"/>',
  sun:'<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
  moon:'<path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.2 6.2 0 0 0 10.1 10.1z"/>',
  dots:'<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>',
  folder:'<path d="M3.5 7.5a2 2 0 0 1 2-2h3.8l2 2h7.2a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  globe:'<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.7 2.6 2.7 14.6 0 17.2M12 3.4c-2.7 2.6-2.7 14.6 0 17.2"/><path d="M5.2 7.5h13.6M5.2 16.5h13.6" opacity=".55"/>',
};
export const ic=(name,size=18)=>`<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;
export const TYPE_KEYS = Object.keys(TYPES);
