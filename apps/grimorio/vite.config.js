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
    resolve:{alias:arquivo?{'virtual:pwa-register':here('./src/pwa-stub.js')}:{}},
    build:{outDir:here(arquivo?'../../.arquivo/grimorio':'../../dist/grimorio'),emptyOutDir:true,assetsInlineLimit:arquivo?1e9:4096,
      rollupOptions:{input:arquivo?here('./index.html'):{livro:here('./index.html'),mesa:here('./mesa.html')}}},
    plugins:arquivo?[viteSingleFile()]:[VitePWA({
      registerType:'autoUpdate',
      includeAssets:['icon.svg','icon-192.png','icon-512.png','livro.webmanifest','mesa.webmanifest'],
      manifest:false,
      workbox:{globPatterns:['**/*.{js,css,html,svg,png,webp,webmanifest}'],globIgnores:['grimorio-arquivo.html'],navigateFallbackDenylist:[/grimorio-arquivo\.html$/],
        runtimeCaching:[{urlPattern:/fonts\.(googleapis|gstatic)\.com/,handler:'StaleWhileRevalidate',options:{cacheName:'fontes'}}]}
    })]
  };
});
