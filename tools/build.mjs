import {build} from 'esbuild';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const r=f=>read(f,'utf8');
let bundle=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',target:'es2020',loader:{'.mp3':'base64'},legalComments:'none',minify:true,write:false});
const license=r('node_modules/three/LICENSE');
const js=bundle.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script');
const game=r('src/page.html').replace('/*STYLE*/',()=>r('src/style.css')).replace('/*CODE*/',()=> '/*! Three.js\n'+license+'*/\n'+js);
write('index.html',game);
console.log('Offline index.html',Math.round(Buffer.byteLength(game)/1024),'KiB');
