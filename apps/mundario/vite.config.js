import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {viteSingleFile} from 'vite-plugin-singlefile';
import {fileURLToPath} from 'node:url';
const here=p=>fileURLToPath(new URL(p,import.meta.url));
export default defineConfig(({mode})=>{
  const arquivo=mode==='arquivo';
  return {
    root:here('.'),
    base:arquivo?'./':'/lich-rpg/mundario/',
    publicDir:arquivo?false:'public',
    resolve:{alias:{'@pokedata':here('../pokedex/src/data'),...(arquivo?{'virtual:pwa-register':here('./src/pwa-stub.js')}:{})}},
    test:{include:[here('testes/**/*.test.js')],environment:'node'},
    build:{outDir:here(arquivo?'../../.arquivo/mundario':'../../dist/mundario'),emptyOutDir:true,target:'es2022',assetsInlineLimit:arquivo?1e9:4096,
      rollupOptions:{input:arquivo?here('./index.html'):{app:here('./index.html'),jogadores:here('./jogadores.html')}}},
    plugins:arquivo?[viteSingleFile()]:[VitePWA({
      registerType:'autoUpdate',
      includeAssets:['icon.svg','icon-192.png','icon-512.png','app.webmanifest','jogadores.webmanifest'],
      manifest:false,
      workbox:{globPatterns:['**/*.{js,css,html,svg,png,webmanifest}'],globIgnores:['mundario-arquivo.html'],navigateFallbackDenylist:[/mundario-arquivo\.html$/,/jogadores\.html/],ignoreURLParametersMatching:[/^m$/,/^utm_/],maximumFileSizeToCacheInBytes:6e6}
    })]
  };
});
