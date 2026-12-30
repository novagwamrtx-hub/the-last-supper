import {stage} from './stage.js';
import {play} from './game.js';
const canvas=document.getElementById('view');
function problem(){
  document.getElementById('loading').hidden=true;
  document.getElementById('message').textContent='The room could not open. Enable WebGL 2 and hardware acceleration, then reload.';
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();problem()});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
try{play(stage(canvas))}catch(e){problem();throw e}
