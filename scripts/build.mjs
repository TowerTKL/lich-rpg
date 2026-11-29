// Gera as duas versões de cada ferramenta:
//  - dist/<app>/            site com instalação como aplicativo (GitHub Pages)
//  - dist/<app>/<app>-arquivo.html   arquivo único para abrir sem internet / mandar pelo WhatsApp
import {build} from 'vite';
import {copyFileSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
process.env.VITE_APPV=String(Math.floor(Date.now()/1000));
rmSync('dist',{recursive:true,force:true});
for(const app of ['mundario','pokedex','grimorio']){
  const configFile=`apps/${app}/vite.config.js`;
  await build({configFile,mode:'production',logLevel:'warn'});
  await build({configFile,mode:'arquivo',logLevel:'warn'});
  copyFileSync(`.arquivo/${app}/index.html`,`dist/${app}/${app}-arquivo.html`);
}
mkdirSync('dist',{recursive:true});
copyFileSync('site/index.html','dist/index.html');
writeFileSync('dist/.nojekyll','');
console.log('Versão',process.env.VITE_APPV);
