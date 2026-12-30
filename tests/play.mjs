import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import {mkdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {chapters,shift,locked} from '../src/puzzle.js';

const out='artifacts/checks';
mkdirSync(out,{recursive:true});
const solution=[[0,1,2],[2,1,0],[1,2],[1,0,2]];
for(let n=0;n<4;n++){
  let v=chapters[n].start;
  for(let i of solution[n])v=shift(n,v,i,-v[i],true);
  assert(locked(v),'No solution in group '+(n+1));
}
const args=process.platform==='win32'?['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader'];
const browser=await chromium.launch({args});
const errors=[];
const url=pathToFileURL('index.html').href;
const start=Date.now();
let passed=0;
function log(s){console.log('['+(Date.now()-start)/1000+'s]',s);passed++}
async function run(width,height,mobile=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1});
  page.setDefaultTimeout(12000);
  const cdp=mobile?await page.context().newCDPSession(page):null;
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|Program Info Log/.test(m.text()))errors.push(m.text())});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url())});
  await page.goto(url);
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const advance=async ms=>{await page.evaluate(n=>window.advanceTime(n),ms);return state()};
  const tap=async(sel)=>{let b=page.locator(sel);if(mobile)await b.tap();else await b.click();return advance(0)};
  const snap=id=>page.screenshot({path:out+'/'+width+'-'+id+'.jpg',quality:93,scale:'css'});
  const scrubTo=async t=>{
    await page.locator('#scrub').evaluate((b,t)=>{b.value=Math.round(t*10000);b.dispatchEvent(new Event('input',{bubbles:true}))},t);
    return advance(0);
  };
  const swipe=async(x,y,dx,dy=0)=>{
    if(!mobile){
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:4});await page.mouse.up();
    }else{
      const event=(type,v)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx*v,y:y+dy*v}]});
      await event('touchStart',0);await event('touchMove',.44);await event('touchMove',1);await event('touchEnd',1);
    }
    return advance(440);
  };
  const drag=async(i,raw=false)=>{
    let s=await state();
    let who=s.people[i],d=-who.offset*s.unitPixels;
    if(!raw)await tap('[data-slot="'+i+'"]');
    const [x,y]=raw?who.at:[width/2,height*.647];
    return swipe(x,y,d);
  };
  let s=await advance(0);
  assert.equal(s.mode,'home');
  await snap('home');
  log('Offline opening '+width+'x'+height);
  s=await tap('#audio');assert.equal(s.muted,true);await tap('#audio');
  await tap('#help');assert((await state()).help);await tap('#guide button');assert(!(await state()).help);
  s=await tap('#play');
  assert.equal(s.mode,'solve');assert.equal(s.selected,'Judas');
  await snap('group1');
  if(!mobile){
    await page.keyboard.down('Space');s=await advance(10);assert(s.study);
    await snap('study');await page.keyboard.up('Space');s=await advance(17);assert(!s.study);
    await page.keyboard.press('Digit3');await page.keyboard.down('ArrowRight');await advance(1240);await page.keyboard.up('ArrowRight');
    s=await advance(550);assert(s.people[2].matched,'Keyboard needs to snap');
    await tap('#reset');s=await advance(0);assert(!s.people[2].matched);
  }
  s=await swipe(width*.5,height*.657,-width*.241);
  assert.equal(s.people[0].offset,-1);
  await tap('#reset');
  await drag(0,true);
  s=await advance(420);assert(s.people[0].matched);assert.equal(s.selected,'Peter');
  await tap('#timeline');s=await advance(0);assert.equal(s.mode,'day');assert(!s.playing);
  s=await tap('#dayPuzzle');assert.equal(s.mode,'solve');assert(s.people[0].matched);
  await page.keyboard.press('Escape');s=await advance(0);assert.equal(s.mode,'day');
  await tap('#home');s=await advance(0);assert.equal(s.mode,'home');
  s=await tap('#play');
  assert(s.people[0].matched,'Timeline resume lost state');
  log('Choice, clamp, reset, snap, timeline and resume'+(mobile?' by touch':' by mouse and keyboard'));
  for(let n=0;n<4;n++){
    assert.equal(s.group,n+1);
    if(n>0)await snap('group'+(n+1));
    if(n===1){
      s=await drag(0);assert(s.people[0].matched);
      s=await drag(1);assert(!s.people[0].matched,'expected linked disturbance');
      await tap('#reset');
    }
    for(let i of solution[n].slice(n===0?1:0)){
      s=await drag(i);
      if(s.mode==='solve')assert(s.people[i].matched,'did not match '+s.people[i].name+' '+JSON.stringify(s));
    }
    assert.equal(s.mode,'move','solve stage '+n);
    if(n===3){await advance(5750);await snap('painting')}
    s=await advance(n===3?5200:3300);
    log('Solved '+(n+1)+' in '+width+'px');
  }
  assert.equal(s.mode,'finish');assert(s.finished);
  await snap('ending');
  await tap('#continue');s=await advance(7600);
  assert.equal(s.mode,'day');assert(s.playing&&s.time>.65);
  await snap('departure');
  s=await advance(40000);
  assert(!s.playing);assert.equal(s.time,1);await snap('garden');
  for(let i=0;i<3;i++){
    const [x,y]=s.interaction.people[i].at;
    assert(x>0&&x<width&&y>0&&y<height,'Sleeping disciple outside the viewport');
    s=await swipe(x,y,x>width*.55?-width*.29:width*.29);
    assert(s.interaction.people[i].lift>.93,'Drag needs to wake '+s.interaction.people[i].name);
    if(i===1)await snap('awake');
    s=await advance(2100);assert(s.interaction.people.every(p=>p.lift===0));
    assert.equal(s.time,1);
  }
  log('Three individual wake gestures, return to sleep and final hold');
  s=await tap('#pause');assert(s.playing&&s.time===0);
  await advance(2250);s=await tap('#pause');assert(!s.playing);
  for(let i=1;i<=6;i++){
    s=await tap('#events button:nth-child('+i+')');
    assert.equal(s.time,s.stops[i-1]);assert(!s.playing);
    await snap('day'+i);
  }
  s=await swipe(width*.095,height*.295,width*.33);assert.equal(s.time,1,'Missed drag must hold in the garden');
  s=await scrubTo(.849);assert(s.time<.9);
  await tap('#inspect');s=await swipe(width/2,height*.5,37,21);assert.equal(s.mode,'explore');
  if(!mobile){
    const first=s.pos;await page.keyboard.down('w');s=await advance(240);await page.keyboard.up('w');assert.notDeepEqual(s.pos,first);
  }
  await tap('#leave');s=await state();assert.equal(s.mode,'day');
  await tap('#home');await tap('#inspect');
  await page.mouse.wheel(0,-431);s=await advance(120);assert(s.zoom>1);
  await snap('zoom');
  await tap('#leave');assert.equal((await state()).mode,'home');
  log('Garden, six scene jumps, watch, pause, explore and zoom at '+width);
  await page.reload();await advance(0);
  await tap('#follow');s=await advance(4010);
  for(const [id,duration] of [['well',23300],['table',24100]]){
    assert.equal(s.interaction.id,id);
    let remaining=s.interaction.dragPixels;
    s=await swipe(width*.3,height*.51,remaining*.62);
    assert(Math.abs(s.interaction.progress-.62)<.028,id+' partial drag');
    const t=s.time;
    await scrubTo(t);
    await snap(id+'Gesture');
    const frame=()=>page.evaluate(()=>document.querySelector('#view').toDataURL());
    const mid=await frame();
    s=await swipe(width*.5,height*.51,-remaining*.32);
    assert(s.time<t);
    await scrubTo(t);assert.equal((await frame())===mid,true,id+' must rewind to same frame');
    s=await swipe(width*.31,height*.52,remaining*.54);
    assert(s.playing,id+' should continue when the action concludes');
    s=await advance(duration);
  }
  assert.equal(s.mode,'day');assert(!s.playing&&s.stop==='The supper');
  await tap('#pause');s=await advance(1600);assert(s.time>.565);
  await tap('#events button:first-child');await tap('#pause');s=await advance(25990);
  assert.equal(s.interaction.id,'table');await tap('#pause');s=await advance(25420);
  assert(!s.playing&&s.stop==='The supper');
  log('Well and table gestures, rewind, skips and optional puzzle at supper');
  await page.close();
}
try{
  if(!process.argv.includes('--touch-only'))await run(1366,768);
  if(!process.argv.includes('--desktop-only'))await run(393,852,true);
  assert.deepEqual(errors,[]);
  console.log('PASS',passed,'checkpoints, zero console or page errors, no network requests.');
}finally{
  if(errors.length)console.error(errors.slice(0,4));
  await browser.close();
}
