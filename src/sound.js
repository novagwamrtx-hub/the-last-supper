// Hybrid foley engine: verified CC0 field recordings & foley (see src/audio/CREDITS.md)
// embedded offline as compact mono MP3s, paired with Web Audio synthesis where
// continuous control works better (gesture drag friction & quiet room air).
import {clamp,ease} from './form.js';
import manifest from './audio/manifest.json';
import sfxB64 from './audio/sfx.mp3';
import marketB64 from './audio/market.mp3';
import wellB64 from './audio/well.mp3';
import cricketsB64 from './audio/crickets.mp3';
import windB64 from './audio/wind.mp3';

const LOOP_DATA={market:marketB64,well:wellB64,crickets:cricketsB64,wind:windB64};
const GROUPS={
  dust:['dust0','dust1','dust2'],
  stone:['stone0','stone1','stone2'],
  tile:['tile0','tile1','tile2'],
  grass:['grass0','grass1','grass2'],
  drop:['drop0','drop1','drop2'],
  creak:['creak0','creak1'],
  cloth:['cloth0','cloth1','cloth2'],
  cup:['cup0','cup1','cup2','cup3'],
  wood:['wood0','wood1']
};

function b64ToBytes(b64){
  const bin=atob(b64),len=bin.length,out=new Uint8Array(len);
  for(let i=0;i<len;i++)out[i]=bin.charCodeAt(i);
  return out;
}

function decodeBuf(ac,b64){
  const arr=b64ToBytes(b64).buffer;
  return new Promise((resolve,reject)=>{
    try{
      const p=ac.decodeAudioData(arr,resolve,reject);
      if(p&&typeof p.then==='function')p.then(resolve,reject);
    }catch(e){reject(e)}
  });
}

// Trim the 0.10s pre/post padding encoded around each seamless loop and apply
// a tiny 16ms safety crossfade at the seam so MP3 frame jitter can never click.
function trimLoop(ac,buf,targetDur){
  const sr=buf.sampleRate,src=buf.getChannelData(0);
  const pad=Math.round(.10*sr);
  const len=Math.min(Math.round(targetDur*sr),Math.max(1,src.length-pad*2));
  const out=ac.createBuffer(1,len,sr),dst=out.getChannelData(0);
  const start=Math.min(pad,Math.max(0,src.length-len));
  for(let i=0;i<len;i++)dst[i]=src[start+i];
  const xf=Math.min(Math.round(.016*sr),Math.floor(len/8));
  for(let i=0;i<xf;i++){
    const u=i/xf,tailIdx=start+len+i;
    if(tailIdx<src.length){
      dst[i]=dst[i]*Math.sin(u*Math.PI*.5)+src[tailIdx]*Math.cos(u*Math.PI*.5);
    }
  }
  return out;
}

// Measure browser-specific MP3 encoder priming delay against our silent sync pulse.
function measureShift(buf){
  const data=buf.getChannelData(0),sr=buf.sampleRate;
  const lim=Math.min(data.length,Math.floor(.13*sr));
  let best=0,idx=Math.round(manifest.sprites._sync*sr);
  for(let i=0;i<lim;i++){
    const a=Math.abs(data[i]);
    if(a>best){best=a;idx=i}
  }
  if(best<.15)return 0;
  return clamp(idx/sr-manifest.sprites._sync,-.04,.08);
}

export function foley(){
  let ac,master,bed,noise,rubGain,rubBand,rubWarm,roomBed;
  let sfxBuf=null,sfxShift=0,sfxLoading=false;
  let loops={}; // name -> {loading, level, f, node}
  let muted=false,state='quiet',lastT=-1,lastMix=-1;
  let nextDrop=0,nextRoom=0,lastCreak=-9,lastPour=-9,lastSpill=-9,activePour=null;
  let feet=new Map(),quiet=true,lastPick={};
  const rand=Math.random;
  try{muted=localStorage.getItem('supper-quiet')==='yes'}catch{}

  const vol=(g,v,t)=>g&&g.gain.setTargetAtTime(v,ac.currentTime,t);
  const pick=key=>{
    const arr=GROUPS[key];
    let i=Math.floor(rand()*arr.length);
    if(arr.length>1&&i===lastPick[key])i=(i+1+Math.floor(rand()*(arr.length-1)))%arr.length;
    lastPick[key]=i;
    return arr[i];
  };

  function loadSfx(){
    if(!ac||sfxBuf||sfxLoading)return;
    sfxLoading=true;
    decodeBuf(ac,sfxB64).then(buf=>{
      sfxBuf=buf;
      sfxShift=measureShift(buf);
    }).catch(()=>{sfxLoading=false});
  }

  function ensureLoop(name,filterType,hz,q){
    if(!ac)return null;
    if(loops[name])return loops[name];
    const f=ac.createBiquadFilter();
    f.type=filterType;f.frequency.value=hz;f.Q.value=q;
    const level=ac.createGain();level.gain.value=0;
    f.connect(level);level.connect(bed);
    const entry={level,f,ready:false};
    loops[name]=entry;
    decodeBuf(ac,LOOP_DATA[name]).then(raw=>{
      if(!ac)return;
      const clean=trimLoop(ac,raw,manifest.loops[name]);
      const src=ac.createBufferSource();
      src.buffer=clean;src.loop=true;
      src.connect(f);
      src.start(0,rand()*clean.duration);
      entry.node=src;entry.ready=true;
    }).catch(()=>{});
    return entry;
  }

  function open(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC||muted)return;
    if(ac){
      if(ac.state==='suspended')ac.resume().catch(()=>{});
      loadSfx();
      return;
    }
    try{ac=new AC()}catch{return}
    master=ac.createGain();master.gain.value=.72;master.connect(ac.destination);
    bed=ac.createGain();bed.gain.value=0;bed.connect(master);

    // Filtered noise buffer for continuous drag friction & quiet stone-room air.
    noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
    const a=noise.getChannelData(0);
    for(let i=0;i<a.length;i++)a[i]=rand()*2-1;

    // Continuous chalk-on-plaster / linen drag brush (synthesis is smoother than samples here).
    rubBand=ac.createBiquadFilter();rubBand.type='bandpass';rubBand.frequency.value=520;rubBand.Q.value=.75;
    rubWarm=ac.createBiquadFilter();rubWarm.type='lowpass';rubWarm.frequency.value=1480;rubWarm.Q.value=.5;
    rubGain=ac.createGain();rubGain.gain.value=0;
    const rn=ac.createBufferSource();rn.buffer=noise;rn.loop=true;
    rn.connect(rubBand);rubBand.connect(rubWarm);rubWarm.connect(rubGain);rubGain.connect(master);
    rn.start(0,rand()*noise.duration);

    // Quiet Upper Room air tone (subdued stone hall presence).
    const rf=ac.createBiquadFilter();rf.type='lowpass';rf.frequency.value=285;rf.Q.value=.55;
    const rl=ac.createGain();rl.gain.value=0;rl.connect(bed);
    const rm=ac.createBufferSource();rm.buffer=noise;rm.loop=true;
    rm.connect(rf);rf.connect(rl);rm.start(0,rand()*noise.duration);
    roomBed={level:rl,f:rf};

    loadSfx();
  }

  // Fallback soft filtered-noise impulse (used only if user clicks in the first ~15ms before decode finishes).
  function tap(freq,q,duration,gain,delay=0,pan=0,attack=.003,target=master,endFreq=0){
    if(!ac||muted||gain<.00015)return;
    const t=ac.currentTime+delay;
    const n=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();
    n.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
    if(endFreq){
      f.frequency.setValueAtTime(freq,t);
      f.frequency.exponentialRampToValueAtTime(endFreq,t+duration*.76);
    }
    n.connect(f);f.connect(v);
    if(pan&&ac.createStereoPanner){
      const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);v.connect(p);p.connect(target);
    }else v.connect(target);
    v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(gain,t+attack);
    v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    n.start(t,rand()*1.7);n.stop(t+duration+.01);
  }

  // Play a named slice from the decoded CC0 sprite sheet with optional pitch, LPF, pan, delay.
  function playSprite(name,{gain=.25,rate=1,pan=0,delay=0,lpf=0,hpf=0,target=master,fadeOut=0}={}){
    if(!ac||muted||!sfxBuf||gain<.0004)return null;
    const spec=manifest.sprites[name];
    if(!spec)return null;
    const t=ac.currentTime+delay;
    const offset=Math.max(0,spec[0]+sfxShift);
    const dur=spec[1];
    const src=ac.createBufferSource();
    src.buffer=sfxBuf;
    src.playbackRate.value=rate;
    let node=src;
    if(hpf>0){
      const hf=ac.createBiquadFilter();hf.type='highpass';hf.frequency.value=hpf;
      node.connect(hf);node=hf;
    }
    if(lpf>0){
      const lf=ac.createBiquadFilter();lf.type='lowpass';lf.frequency.value=lpf;
      node.connect(lf);node=lf;
    }
    const g=ac.createGain();
    g.gain.setValueAtTime(gain,t);
    const playDur=dur/Math.max(.25,rate);
    if(fadeOut>0&&fadeOut<playDur){
      g.gain.setValueAtTime(gain,t+playDur-fadeOut);
      g.gain.linearRampToValueAtTime(.0001,t+playDur);
    }
    node.connect(g);
    if(pan&&ac.createStereoPanner){
      const p=ac.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(target);
    }else g.connect(target);
    src.start(t,offset,dur);
    return {src,gain:g};
  }

  function rub(speed){
    if(!ac||muted)return;
    const t=ac.currentTime,s=Math.min(1,speed);
    rubGain.gain.cancelScheduledValues(t);
    vol(rubGain,.028*s,.02);
    rubBand.frequency.setTargetAtTime(380+s*540,t,.025);
    rubWarm.frequency.setTargetAtTime(1150+s*850,t,.03);
    rubGain.gain.setTargetAtTime(0,t+.055,.075);
  }

  function toggle(){
    muted=!muted;
    if(!muted)open();
    if(ac)vol(master,muted?0:.72,.025);
    try{localStorage.setItem('supper-quiet',muted?'yes':'no')}catch{}
    if(!muted)click();
  }

  function click(){
    if(!ac||muted)return;
    if(!playSprite('click',{gain:.22,rate:.95+rand()*.08,lpf:2600})){
      tap(920,2.2,.06,.11);tap(340,3.8,.09,.18);
    }
  }

  function tick(){
    if(!ac||muted)return;
    if(!playSprite('click',{gain:.105,rate:1.06+rand()*.07,lpf:2100})){
      tap(1080,2.6,.042,.055);
    }
  }

  // Grounded tactile settle when a disciple's gesture matches the chalk sketch.
  function seat(){
    if(!ac||muted)return;
    if(sfxBuf){
      playSprite(pick('wood'),{gain:.21,rate:.84+rand()*.08,lpf:1700});
      playSprite('cloth0',{gain:.13,rate:.92+rand()*.1,lpf:2500,delay:.018});
    }else{
      tap(310,4.5,.18,.24);tap(680,6,.11,.14,.012);
    }
  }

  // Subtle linen breath when transitioning between puzzle groups (not on final painting).
  function turn(){
    if(!ac||muted)return;
    if(sfxBuf){
      playSprite('cloth1',{gain:.12,rate:.90+rand()*.08,lpf:2400});
    }
  }

  // Judas knocking over the saltcellar: soft wooden vessel tip + granular salt scatter on linen.
  function spill(){
    if(!ac||muted)return;
    const now=ac.currentTime;
    if(now-lastSpill<.42)return;
    lastSpill=now;
    if(sfxBuf){
      playSprite('wood0',{gain:.26,rate:1.26+rand()*.08,lpf:2400,pan:-.18});
      playSprite('salt',{gain:.32,rate:.96+rand()*.08,lpf:7000,pan:-.14,delay:.035});
    }else{
      tap(720,9,.14,.28);
      for(let i=0;i<14;i++)tap(2200+rand()*3000,1.6,.04,.04/(1+i*.18),.045+.01*i);
    }
  }

  function cloth(gain=.7,pan=0,target=master){
    if(!ac||muted)return;
    if(!playSprite(pick('cloth'),{gain:.24*gain,rate:.93+rand()*.14,lpf:3600,pan,target})){
      tap(640,1.1,.42,.06*gain,0,pan,.06,target,980);
    }
  }

  function dish(gain=1,pan=0,target=master){
    if(!ac||muted)return;
    if(!playSprite(pick('cup'),{gain:.26*gain,rate:.94+rand()*.12,lpf:5400,pan,target})){
      const f=1420+rand()*360;
      tap(450,3,.11,.18*gain,0,pan,.004,target);
      tap(f,36,.24,.18*gain,.002,pan,.002,target);
    }
  }

  // Soft bread / platter placement on the linen-draped table.
  function bread(gain=1,pan=0,target=master){
    if(!ac||muted)return;
    if(sfxBuf){
      playSprite(pick('wood'),{gain:.17*gain,rate:.78+rand()*.1,lpf:1300,pan,target});
      playSprite('cloth0',{gain:.12*gain,rate:.92+rand()*.14,lpf:2400,pan,delay:.015,target});
    }else{
      cloth(.55*gain,pan,target);
    }
  }

  function creak(pan=-.16){
    if(!ac||muted)return;
    const now=ac.currentTime;
    if(now-lastCreak<.48)return;
    lastCreak=now;
    playSprite(pick('creak'),{gain:.17,rate:.92+rand()*.14,lpf:2100,pan});
  }

  function pour(){
    if(!ac||muted)return;
    const now=ac.currentTime;
    if(now-lastPour<1.1)return;
    lastPour=now;
    if(activePour){
      try{
        activePour.gain.gain.setTargetAtTime(.0001,now,.04);
        activePour.src.stop(now+.18);
      }catch{}
      activePour=null;
    }
    if(sfxBuf){
      activePour=playSprite('pour',{gain:.36,rate:.96+rand()*.06,lpf:5200,pan:-.14,fadeOut:.16});
    }else{
      tap(820,.9,.75,.10,0,-.14,.12,master,1320);
    }
  }

  // Gethsemane sleeper waking slightly on drag, then settling back into rest.
  function wake(pan=0){
    if(!ac||muted)return;
    if(sfxBuf){
      playSprite(rand()<.5?'cloth1':'cloth2',{gain:.22,rate:.92+rand()*.1,lpf:3000,pan});
      playSprite('grassStir',{gain:.14,rate:.92+rand()*.12,lpf:2600,pan,delay:.04});
    }else{
      cloth(.62,pan);
    }
  }

  function settle(pan=0){
    if(!ac||muted)return;
    if(sfxBuf){
      playSprite('settle',{gain:.19,rate:.88+rand()*.1,lpf:2400,pan});
      playSprite('grassStir',{gain:.085,rate:.82+rand()*.08,lpf:1800,pan,delay:.08});
    }else{
      cloth(.4,pan);
    }
  }

  function drop(gain,delay,pan,target){
    if(!ac||muted)return;
    if(!playSprite(pick('drop'),{gain:.15*gain,rate:.88+rand()*.24,lpf:4200,pan,delay,target})){
      const f=700+rand()*900;
      tap(f,12,.12,.09*gain,delay,pan,.008,target,f*1.45);
    }
  }

  function foot(surface,gain,pan){
    const g=gain*(.84+.26*rand());
    const rate=.90+rand()*.20;
    if(sfxBuf){
      const cfg=surface==='tile'?{k:'tile',v:.24,lpf:3600}:
        surface==='stone'?{k:'stone',v:.30,lpf:3900}:
        surface==='grass'?{k:'grass',v:.27,lpf:2400}:
        {k:'dust',v:.33,lpf:3100};
      playSprite(pick(cfg.k),{gain:cfg.v*g,rate,lpf:cfg.lpf,pan,target:bed});
      return;
    }
    const stone=surface==='stone',grass=surface==='grass',tile=surface==='tile';
    tap((tile?251:stone?175:132)*rate,1.36,.15,(grass?.22:.32)*g,0,pan,grass?.02:.008,bed);
    tap((tile?1060:stone?740:440)*rate,1.29,.12,(grass?.05:.085)*g,.012,pan,.01,bed);
  }

  function walk(world,camera,t,reset){
    if(!world?.visible){feet.clear();return}
    const eye=camera.position,right=camera.matrixWorld.elements,arr=[];
    for(const o of world.children){
      if(!o.visible||o.userData.pace<.065){feet.delete(o);continue}
      const count=Math.floor(o.userData.step/Math.PI+.5);
      const old=feet.get(o);feet.set(o,count);
      if(reset||old===undefined||old===count)continue;
      const p=o.position,d=eye.distanceTo(p);
      if(d>15.5)continue;
      const pan=((p.x-eye.x)*right[0]+(p.y-eye.y)*right[1]+(p.z-eye.z)*right[2])/Math.max(1,d);
      const type=p.x>69.7?'grass':p.z>5.3&&p.x<7?'tile':p.z>-16.4&&p.z<9.5||p.x>40&&p.z<0?'stone':'dust';
      arr.push({d,pan,type,gain:o.userData.pace*clamp((16-d)/11)});
    }
    arr.sort((a,b)=>a.d-b.d).slice(0,3).forEach(({type,gain,pan},i)=>foot(type,gain/(1+i*.81),pan));
  }

  function scene(mode,t,world,camera){
    if(!ac)return;
    if(muted)mode='quiet';
    const now=ac.currentTime;
    const moving=mode==='walk',atTable=mode==='room',pause=mode==='pause';
    const silent=mode==='quiet'||pause;
    const change=mode!==state,reset=change||t<lastT||t-lastT>.012;
    state=mode;
    if(moving&&t!==lastT)walk(world,camera,t,reset);
    lastT=t;
    if(quiet!==silent){quiet=silent;vol(bed,quiet?0:1,quiet?.045:.12)}
    if(silent)return;
    if(!change&&now-lastMix<.057)return;
    lastMix=now;

    // Spatial acoustic curves across the day's timeline:
    // market fades and muffles as the camera ascends the stone stairs into the Upper Room.
    const market=atTable?0:(1-ease((t-.127)/.115))*.96+ease((t-.322)/.033)*(1-ease((t-.375)/.078))*.42;
    const water=atTable?0:ease((t-.006)/.026)*(1-ease((t-.054)/.055));
    const inside=atTable?1:ease((t-.215)/.052)*(1-ease((t-.307)/.028))+ease((t-.465)/.048)*(1-ease((t-.643)/.032));
    const field=atTable?0:ease((t-.795)/.145);
    const stairsMuffle=atTable?1:clamp(inside+ease((t-.155)/.085)*.65*(1-ease((t-.315)/.025)));

    // Room air tone (restrained stone hall interior).
    vol(roomBed.level,.032*inside,.16);

    // Market murmur: lazily decoded only on the day timeline, lowpass-swept up the stairs.
    if(market>.01||loops.market){
      const m=ensureLoop('market','lowpass',1650,.55);
      vol(m.level,.155*market,.22);
      m.f.frequency.setTargetAtTime(1650-stairsMuffle*1290,now,.25);
    }

    // Well water lap & occasional stone-well drops.
    if(water>.01||loops.well){
      const w=ensureLoop('well','lowpass',1550,.6);
      vol(w.level,.15*water,.18);
    }
    if(water>.04&&now>=nextDrop){
      nextDrop=now+.52+rand()*1.35;
      drop(water*.95,0,-.22+.18*rand(),bed);
    }

    // Outdoor breeze & Gethsemane evening wind through olive leaves.
    const gust=.62+.25*Math.sin(now*.68)+.13*Math.sin(now*1.53+.4);
    const windAmt=(.032+.125*field)*gust*(1-inside);
    if(windAmt>.008||loops.wind){
      const w=ensureLoop('wind','lowpass',780,.55);
      vol(w.level,windAmt,.35);
      w.f.frequency.setTargetAtTime(480+640*gust*(.55+.45*field),now,.45);
    }

    // Gethsemane evening crickets / insects.
    if(field>.015||loops.crickets){
      const c=ensureLoop('crickets','lowpass',6400,.5);
      vol(c.level,.135*field,.28);
    }

    // Occasional quiet linen/tableware movement while sitting in the Upper Room.
    if(inside>.25&&now>=nextRoom){
      nextRoom=now+2.8+rand()*4.6;
      const pan=rand()*1.2-.6;
      if(rand()<.34)dish(.28*inside,pan,bed);
      else cloth(.45*inside,pan,bed);
    }
  }

  return {open,click,tick,seat,turn,spill,rub,toggle,scene,dish,bread,cloth,creak,pour,wake,settle,get muted(){return muted}};
}
