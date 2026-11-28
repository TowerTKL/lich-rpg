import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {fileURLToPath} from 'node:url';
const here=p=>fileURLToPath(new URL(p,import.meta.url));
export default defineConfig(({mode})=>{
  const arquivo=mode==='arquivo';
  return {
    root:here('.'),
    base:arquivo?'./':'/lich-rpg/grimorio/',
    publicDir:arquivo?false:'public',
    build:{outDir:here(arquivo?'../../.arquivo/grimorio':'../../dist/grimorio'),emptyOutDir:true,assetsInlineLimit:arquivo?1e9:4096},
    plugins:arquivo?[viteSingleFile()]:[VitePWA({
      registerType:'autoUpdate',
      includeAssets:['icon.svg','icon-192.png','icon-512.png'],
      manifest:{name:'Grimório do Mestre · Lord of Mysteries',short_name:'Grimório',lang:'pt-BR',
        description:'Livro do Mestre da campanha Lord of Mysteries (LICH RPG).',
        theme_color:'#2a1a10',background_color:'#120c08',display:'standalone',
        icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]},
      workbox:{globPatterns:['**/*.{js,css,html,svg,png,webp}'],globIgnores:['grimorio-arquivo.html'],navigateFallbackDenylist:[/grimorio-arquivo\.html$/],
        runtimeCaching:[{urlPattern:/fonts\.(googleapis|gstatic)\.com/,handler:'StaleWhileRevalidate',options:{cacheName:'fontes'}}]}
    })]
  };
});
