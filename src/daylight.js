import * as T from 'three';
import {clamp,mix,ease} from './form.js';

const vertex=`
  attribute vec4 pigment;
  varying vec4 paint;
  varying vec3 pos,N,sunP;
  varying vec2 st;
  uniform mat4 outsideMatrix;
  void main(){
    paint=pigment;st=uv;
    N=mat3(modelMatrix)*normal;
    vec4 world=modelMatrix*vec4(position,1.);
    pos=world.xyz;sunP=(outsideMatrix*world).xyz*.5+.5;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const fragment=`
  varying vec4 paint;
  varying vec3 pos,N,sunP;
  varying vec2 st;
  uniform vec3 sunlight;
  uniform float dusk,night,inside;
  uniform sampler2D sunMap,grain;
  float hash(vec2 p){return fract(sin(dot(mod(p,101.),vec2(36.17,87.39)))*761.11);}
  float shade(float nl){
    vec3 q=sunP;
    if(min(q.x,q.y)<.003||max(q.x,q.y)>.997)return 1.;
    float light=0.;
    for(int i=0;i<8;i++){
      float a=float(i)*2.399963;
      vec2 tex=q.xy+vec2(cos(a),sin(a))*sqrt(float(i))*.00036;
      float z=textureLod(sunMap,tex,0.).r;
      light+=smoothstep(-.00079,.00024,z-q.z+.00062+.00061*(1.-nl));
    }
    return light*.125;
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  vec3 horizon(){
    return mix(mix(vec3(1.,.844,.621),vec3(1.,.596,.332),dusk),vec3(.362,.4,.518),night);
  }
  vec3 zenith(){
    return mix(mix(vec3(.248,.535,.738),vec3(.31,.36,.594),dusk),vec3(.055,.105,.209),night);
  }
  vec3 distanceColor(){
    return mix(mix(vec3(.953,.807,.623),vec3(.847,.544,.376),dusk),vec3(.215,.273,.369),night);
  }
  void main(){
    int k=int(paint.w+.5);
    vec3 rd=normalize(pos-cameraPosition);
    float d=distance(pos,cameraPosition);
    if(k==21){
      float y=clamp(rd.y+.054,0.,1.);
      vec3 sky=mix(horizon(),zenith(),1.-exp(-y*3.1));
      vec2 xz=rd.xz/(max(.027,rd.y)+.11)*vec2(1.48,2.1);
      float cumulus=noise(xz)*.59+.24*noise(xz*2.83)+.115*noise(xz*6.28)+.055*noise(xz*13.9);
      float cloud=smoothstep(.488,.699,cumulus)*smoothstep(.0,.11,y);
      sky=mix(sky,mix(vec3(1.,.926,.778),vec3(1.,.636,.383),dusk),cloud*.68*(1.-night));
      float a=clamp(dot(rd,sunlight),0.,1.);
      sky+=vec3(.48,.272,.095)*(pow(a,24.)+.56*pow(a,204.))*(1.-night);
      sky=mix(sky,vec3(1.,.969,.768),smoothstep(.99934,.99954,a)*(1.-night));
      sky=mix(sky,mix(vec3(1.,.959,.799),vec3(.542,.727,.882),smoothstep(.0,.152,rd.y)),inside);
      gl_FragColor=vec4(sky,1.);return;
    }
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    vec3 c=paint.rgb;
    vec2 ground=pos.xz,wall=vec2(pos.x+pos.z,pos.y);
    vec2 p=abs(n.y)>.64?ground:wall;
    vec3 tooth=texture2D(grain,p*.059).rgb-.5;
    float broad=texture2D(grain,p*.009).g-.5;
    float sun=max(dot(n,sunlight),0.);
    float occlusion=inside==1.?1.:shade(sun);
    float l=sun*(.12+.88*occlusion);
    if(k==14||k==15||k==16){
      vec2 coord=p;
      if(k==15)coord=ground+vec2(.285*ground.y,-.08*ground.x);
      float seam=k==14?.032:.026;
      vec2 cell=coord*(k==15?vec2(1.09,1.94):k==16?vec2(.562,1.27):vec2(.92,2.04));
      cell+=(tooth.xy*.033)+broad*.022;
      cell.x+=floor(cell.y)*.536;
      vec2 st=fract(cell),tile=floor(cell);
      vec2 gap=min(st,1.-st)*vec2(1.75,1.);
      float join=min(gap.x,gap.y);
      float soften=min(.17,fwidth(join));
      float mortar=1.-smoothstep(.004,seam+soften,join);
      float lip=1.-smoothstep(.0,seam*1.35+soften,abs(st.y-.945));
      float w=smoothstep(0.,.75,noise(coord*1.6)+.25*broad);
      float eroded=k==14?.46+.43*w:.89;
      c*=1.+eroded*(.128*(hash(tile)-.49)-mortar*.24+lip*.098);
      c*=1.+broad*.142+.085*tooth.y+.051*tooth.x;
      c*=1.-.12*(1.-smoothstep(-8.68,-7.39,pos.y))*(1.-abs(n.y));
    }
    if(k==17)c*=.92+.113*sin(p.x*62.+tooth.y*.68)+.17*tooth.g;
    if(k==18)c*=.93+.18*tooth.y+.08*tooth.b;
    if(k==19)c*=1.08+.219*tooth.z;
    if(k==20)c*=.9+.08*cos(46.*st.x)+.11*broad;
    // Diffuse bounce from the limestone below and skylight above.
    vec3 ambient=mix(vec3(.572,.59,.63),vec3(.54,.467,.49),dusk);
    ambient=mix(ambient,vec3(.205,.281,.398),night);
    vec3 direct=mix(vec3(.554,.461,.292),vec3(.785,.393,.138),dusk);
    direct=mix(direct,vec3(.185,.242,.305),night);
    vec3 light=ambient*(.87+.165*n.y+.09*occlusion)+direct*l;
    light+=vec3(.144,.076,.029)*clamp(-n.y,0.,1.)*(1.-night);
    if(k==19)light+=vec3(.075,.067,.034)*(.73+.38*occlusion);
    if(k==22){
      float across=fract(st.x*8.);
      c*=mix(1.,.64,smoothstep(.48,.49,across));
      light+=vec3(.22,.136,.049)*(1.-night);
    }
    if(k==23)light=mix(vec3(.42,.309,.229),vec3(1.33,1.12,.84),clamp(dusk*.42+night,0.,1.));
    if(k==24){
      c=mix(vec3(.287,.369,.366),vec3(.597,.659,.631),.28+tooth.x*.185+.088*cos(pos.x*8.+pos.z*10.));
      light+=vec3(.083);
    }
    if(k==25){light=mix(vec3(1.06,.908,.773),vec3(.46,.51,.61),night);}
    if(k==26)light=vec3(1.14,1.06,.96);
    if(k==1||k==2||k==3)light+=vec3(.12,.092,.063)*(.76+.24*night);
    if(k==1)light+=vec3(.114,.077,.037);
    // Warm pools on the landing, by the well and at the gate.
    if(night>.001||dusk>.18){
      vec3 A=pos-vec3(6.7,.1,6.17),B=pos-vec3(9.,-5.,-14.),C=pos-vec3(39.2,-4.7,-26.);
      vec3 D=pos-vec3(14.8,-5.7,-32.6),E=pos-vec3(50.7,-6.12,-26.4),F=pos-vec3(68.,-7.34,-21.);
      float glow=1./(1.+.205*dot(A,A))+1./(1.+.218*dot(B,B))+1./(1.+.135*dot(C,C))+
        1./(1.+.13*dot(D,D))+1./(1.+.191*dot(E,E))+1./(1.+.13*dot(F,F));
      light+=vec3(1.,.513,.138)*glow*(.21*dusk+.96*night);
    }
    c*=light;
    float air=1.-exp(-max(0.,d-8.)*.008);
    c=mix(c,distanceColor(),clamp(air*1.04,0.,.92));
    if(inside>.0&&pos.z<-16.42){
      vec3 cold=mix(vec3(1.,.94,.76),vec3(.657,.774,.823),smoothstep(38.,124.,d));
      c=mix(c*1.23,cold,.675*inside);
      if(k==25)c=mix(c,vec3(.549,.671,.774),.36*inside);
    }
    gl_FragColor=vec4(c,1.);
  }`;
export function daylight(art){
  const {scene,renderer,mat}=art;
  const sun=new T.OrthographicCamera(-50,50,45,-45,.65,192);
  sun.layers.set(2);
  const res=art.software?768:1536;
  const target=new T.WebGLRenderTarget(res,res,{depthTexture:new T.DepthTexture(res,res,T.UnsignedIntType)});
  const block=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});
  const u={grain:mat.uniforms.grain,sunlight:{value:new T.Vector3()},
    sunMap:{value:target.depthTexture},outsideMatrix:{value:new T.Matrix4()},
    dusk:{value:0},night:{value:0},inside:{value:0}};
  const stone=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,vertexShader:vertex,fragmentShader:fragment});
  let previous=-99,stage=-1;
  function set(t,inside=false,force=false){
    u.inside.value=+inside;
    const town=inside?.32:t;
    if(!force&&previous===town&&stage===+inside)return;
    previous=town;stage=+inside;
    const late=ease((town-.08)/.53),night=ease((town-.559)/.298);
    u.dusk.value=late;u.night.value=night;
    const a=town*1.61+2.07;
    const light=u.sunlight.value.set(Math.cos(a),.901-.68*late+.58*night,Math.sin(a)).normalize();
    if(inside===true)return;
    const targetPos=new T.Vector3(10+ease((t-.615)/.34)*45,-4,-19);
    sun.position.copy(targetPos).addScaledVector(light,94);
    sun.lookAt(targetPos);sun.updateMatrixWorld();
    u.outsideMatrix.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    scene.overrideMaterial=block;renderer.setRenderTarget(target);renderer.render(scene,sun);
    scene.overrideMaterial=null;
  }
  return {stone,set};
}
