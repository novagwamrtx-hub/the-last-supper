import {clamp} from './form.js';

// Each row describes the effect of moving one person on all three poses.
// A zero on the timeline is the exact instant in the painting.
export const chapters=[
  {ids:[3,4,5],x:-2.28,span:3.71,start:[-.92,-.91,-.83],name:'I',links:[[1,0,0],[0,1,0],[0,0,1]]},
  {ids:[0,1,2],x:-4.38,span:3.67,start:[-.92,.74,-.87],name:'II',links:[[1,0,0],[.63,1,0],[0,.58,1]]},
  {ids:[7,8,9],x:1.75,span:3.76,start:[.612,-.90,-.91],name:'III',links:[[1,.56,0],[-.68,1,.474],[0,0,1]]},
  {ids:[10,11,12],x:4.49,span:3.86,start:[.98,-.57,.48],name:'IV',links:[[1,.72,0],[-.58,1,.45],[0,-.63,1]]}
];
export const atRest=x=>Math.abs(x)<.001;
export const locked=v=>v.every(atRest);
export const threshold=.071;
export function shift(chapter,base,i,dx,commit=false){
  const limit=clamp(base[i]+dx,-1,1);
  let stop=Math.abs(limit)<=threshold?0:limit;
  return base.map((value,j)=>{
    let n=clamp(value+(stop-base[i])*chapters[chapter].links[i][j],-1,1);
    if(commit&&Math.abs(n)<(atRest(value)?.092:.061))n=0;
    return n;
  });
}
export function closestUnfinished(v,selected){
  for(let n=1;n<4;n++){
    let i=(selected+n)%3;
    if(!atRest(v[i]))return i;
  }
  return selected;
}
