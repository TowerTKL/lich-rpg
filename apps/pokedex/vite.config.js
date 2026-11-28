import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const here=p=>fileURLToPath(new URL(p,import.meta.url));

// No arquivo único, as 151 imagens e o vídeo de fundo vão embutidos no próprio HTML.
function inlinePokedex(){
  const id='virtual:pokedex-inline';
  return {name:'pokedex-inline',
    resolveId:s=>s===id?'\0'+id:null,
    load(s){if(s!=='\0'+id)return null;
      const b=(f,m)=>`data:${m};base64,`+readFileSync(here('./public/img/'+f)).toString('base64');
      const imgs={};for(let n=1;n<=151;n++)imgs[n]=b(String(n).padStart(3,'0')+'.webp','image/webp');
      return `export const imgs=${JSON.stringify(imgs)};export const video=${JSON.stringify(b('bg.mp4','video/mp4'))};`}};
}

export default defineConfig(({mode})=>{
  const arquivo=mode==='arquivo';
  return {
    root:here('.'),
    base:arquivo?'./':'/lich-rpg/pokedex/',
    publicDir:arquivo?false:'public',
    resolve:{alias:{'@assets':here(arquivo?'./src/assets.arquivo.js':'./src/assets.web.js')}},
    build:{outDir:here(arquivo?'../../.arquivo/pokedex':'../../dist/pokedex'),emptyOutDir:true,
      assetsInlineLimit:arquivo?1e9:4096,chunkSizeWarningLimit:12000},
    plugins:arquivo?[inlinePokedex(),viteSingleFile()]:[VitePWA({
      registerType:'autoUpdate',
      includeAssets:['icon.svg','icon-192.png','icon-512.png'],
      manifest:{name:'Pokédex · Pokémon Clássico',short_name:'Pokédex',lang:'pt-BR',
        description:'Pokédex da campanha Pokémon Clássico (LICH RPG).',
        theme_color:'#d8232a',background_color:'#1b2b33',display:'standalone',
        icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},
      workbox:{globPatterns:['**/*.{js,css,html,svg,png}','assets/*.webp'],globIgnores:['pokedex-arquivo.html'],
        navigateFallbackDenylist:[/pokedex-arquivo\.html$/],
        runtimeCaching:[{urlPattern:/\/img\/\d{3}\.webp$/,handler:'CacheFirst',options:{cacheName:'pokemon',expiration:{maxEntries:200}}},
          {urlPattern:/fonts\.(googleapis|gstatic)\.com/,handler:'StaleWhileRevalidate',options:{cacheName:'fontes'}}]}
    })]
  };
});
