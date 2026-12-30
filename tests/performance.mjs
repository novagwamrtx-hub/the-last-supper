import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
// Use real elapsed browser time and count submitted screen draws, excluding
// idle callbacks. The rest of the test suite uses a deterministic clock.
const browser=await chromium.launch({args:process.platform==='win32'?['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist']:['--enable-unsafe-swiftshader']});
const errors=[];
try {
 for(const [width,height,dpr] of [[1440,810,1],[393,852,2]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:dpr>1,isMobile:dpr>1});
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{
    const gl=WebGL2RenderingContext.prototype,original=gl.drawElements;
    let active=false,n=0;
    gl.drawElements=function(type,count,...args){
      if(count===6&&active)n++;
      return original.call(this,type,count,...args);
    };
    window.measure=(milliseconds,input=false)=>new Promise(resolve=>{
      let start=0,last=0,steps=[],prev=0;
      const canvas=document.querySelector('#view');
      function draw(t){
        if(!start){start=last=t;n=0;active=true}
        if(input)canvas.dispatchEvent(new PointerEvent('pointermove',{pointerId:1,buttons:1,clientX:innerWidth*(.47+.076*Math.sin((t-start)/272)),clientY:innerHeight*.59}));
        if(n>prev){steps.push(t-last);last=t;prev=n}
        if(t-start<milliseconds)return requestAnimationFrame(draw);
        active=false;
        steps.sort((a,b)=>a-b);
        resolve({fps:+(steps.length*1000/(t-start)).toFixed(1),p90:Math.round(steps[Math.floor(.90*steps.length)]),frames:steps.length});
      }
      requestAnimationFrame(draw);
    })
  });
  const began=Date.now();await page.goto(pathToFileURL('index.html').href);
  const load=Date.now()-began;
  await page.waitForTimeout(620);
  await page.click('#play');assert.equal(await page.evaluate(()=>JSON.parse(render_game_to_text()).mode),'solve');
  await page.waitForTimeout(280);
  await page.mouse.move(width*.47,height*.59);await page.mouse.down();
  const drag=await page.evaluate(()=>measure(3400,true));
  await page.mouse.up();await page.click('#home');await page.click('#follow');
  const tour=async time=>{
    await page.evaluate(time=>{
      const b=document.getElementById('scrub');
      b.value=time*10000;b.dispatchEvent(new Event('input'));
      document.getElementById('pause').click();
    },time);
    await page.waitForTimeout(240);
    const metric=await page.evaluate(()=>measure(3850));
    const s=await page.evaluate(()=>JSON.parse(render_game_to_text()));
    assert(s.playing&&s.time>time,'Timeline was paused during measurement');
    return metric;
  };
  const town=await tour(.077),garden=await tour(.85);
  console.log(JSON.stringify({width,height,dpr,load,drag,town,garden}));
  await page.close();
 }
 assert.deepEqual(errors,[]);
}finally {await browser.close()}