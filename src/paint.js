import * as T from 'three';
import light from './light.js';
import {rnd,clamp,tau,sin,cos,compactMeshes} from './form.js';

// Four scales of pigment. The last channel holds hairline cracks drawn by a
// branching walk. It stays fixed to the plaster as the scene comes to rest.
function ground(){
  const rand=rnd(92713),N=512,a=new Uint8Array(N*N*4);
  const index=(x,y)=>4*((x&511)+N*(y&511));
  for(let i=0;i<a.length;i+=4){a[i]=rand()*255;a[i+1]=rand()*255;a[i+2]=rand()*255}
  for(let [channel,dx,dy,k] of [[1,1,1,3],[2,1,0,9],[2,0,1,1],[1,1,-1,2]]){
    const orig=a.slice();
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      let total=0;
      for(let f=-k;f<=k;f++)total+=orig[index(x+f*dx,y+f*dy)+channel]-128;
      a[index(x,y)+channel]=clamp(128+total/Math.sqrt(2*k+1)*.92,0,255);
    }
  }
  function mark(x,y,angle,n,strength){
    let drift=0;
    for(let j=0;j<n;j++){
      if(j%8===0)drift=(rand()-.5)*.11;
      angle+=drift+(rand()-.5)*.68;
      x+=cos(angle)*.76;y+=sin(angle)*.76;
      let id=index(x+512,y+512)+3;
      a[id]=Math.max(a[id],strength*(.5+.5*rand())*clamp((n-j)/13));
      if(strength>110&&rand()<.035)mark(x,y,angle+(rand()<.5?1:-1)*1.3,15+rand()*55,strength*.59);
    }
  }
  for(let j=0;j<68;j++)mark(rand()*N,rand()*N,rand()*tau,32+rand()*137,105+rand()*150);
  let tex=new T.DataTexture(a,N,N);
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;
  return tex;
}

const vert=`
  attribute vec4 pigment;
  varying vec4 paint;
  varying vec3 pos,N;
  varying vec2 st;
  varying vec3 sunP;
  uniform mat4 sunMat;
  void main(){
    paint=pigment;st=uv;
    N=mat3(modelMatrix)*normal;
    vec4 world=modelMatrix*vec4(position,1.);
    pos=world.xyz;sunP=(sunMat*world).xyz*.5+.5;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const frag=`
  uniform highp sampler3D field;
  uniform highp sampler2D shade;
  uniform sampler2D grain,contacts;
  uniform vec3 key;
  varying vec4 paint;
  varying vec3 pos,N,sunP;
  varying vec2 st;
  vec3 probe(vec3 p,float axis){
    vec3 uvw=vec3(p.xy,(p.z+axis)/6.);
    vec3 c=texture(field,uvw).rgb;
    return c*c*4.;
  }
  vec3 bounce(vec3 p,vec3 n){
    vec3 uv=(clamp((p+vec3(6.,2.95,16.25))/vec3(12.,8.4,20.25),0.,1.)*vec3(16.,10.,22.)+.5)/vec3(17.,11.,23.);
    vec3 signN=step(n,vec3(0.))*3.;
    vec3 w=n*n;
    return w.x*probe(uv,signN.x)+w.y*probe(uv,signN.y+1.)+w.z*probe(uv,signN.z+2.);
  }
  float shadow(float nl){
    vec3 u=sunP;
    if(min(u.x,u.y)<.002||max(u.x,u.y)>.998||u.z>1.)return 1.;
    float z=u.z-.00029-.00058*(1.-nl);
    float s=0.;
    for(int i=0;i<9;i++){
      float r=sqrt(float(i))*.00054;
      float a=float(i)*2.39996;
      float d=textureLod(shade,u.xy+vec2(cos(a),sin(a))*r,0.).x;
      s+=smoothstep(-.00051,.00051,d-z);
    }
    return s/9.;
  }
  float band(float a,float freq,float width){
    float p=a*freq,w=fwidth(p)*.5;
    return (1.-smoothstep(width-w,width+w+.001,abs(fract(p)-.5)))*(1.-smoothstep(.2,.6,w));
  }
  void main(){
    int k=int(paint.w+.5);
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    vec3 v=normalize(cameraPosition-pos);
    vec2 pt=pos.xy+vec2(pos.z*.61,pos.z*.43);
    vec3 speck=texture2D(grain,pt*.11).rgb-.5;
    vec3 daub=texture2D(grain,pt*vec2(.048,.12)+.003*speck.xy).rgb-.5;
    float scuff=texture2D(grain,pt*.025+daub.xy*.001).g-.5;
    vec3 c=paint.rgb;
    if(k==5||k==6||k==11){
      gl_FragColor=vec4(c*(1.+daub.y*.042+speck.z*.052),1.);return;
    }
    if(k==10){
      // Alternating pomegranate and leaf repeats in the wall hangings.
      vec2 b=vec2(pos.z*1.13,pos.y*.83);
      float y=fract(b.y),x=abs(fract(b.x+floor(b.y)*.5)-.5);
      float vine=abs(x-.24-.135*cos(y*6.283));
      float m=1.-smoothstep(.018,.04,vine);
      vec2 h=vec2(x-.12,(y-.53)*.64);
      float leaf=length(vec2(h.x+h.y*.56,h.y*.49));
      m+=smoothstep(.088,.063,leaf)*smoothstep(.018,.05,leaf);
      m+=1.-smoothstep(.067,.098,length(vec2(x,(y-.2)*.75)));
      m+=1.-smoothstep(.025,.045,abs(x-.15*sin(y*3.14159)));
      c=mix(c,c*vec3(1.70,1.42,1.04),min(m,1.)*.74);
      c*=.81+.19*smoothstep(0.,.04,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    }
    if(k==8){
      float a=abs(pos.x);
      float stripe=abs(a-4.02);
      float edge=1.-smoothstep(.007,.015,abs(stripe-.194));
      edge+=1.-smoothstep(.009,.017,abs(stripe-.165));
      edge+=1.-smoothstep(.009,.015,abs(stripe-.114));
      float diamond=abs(abs(fract((pos.z-pos.y)*6.)-.5)-.49+stripe*5.1);
      edge+=step(stripe,.105)*(1.-smoothstep(.088,.142,diamond));
      c=mix(c,vec3(.31,.41,.42),.79*clamp(edge,0.,1.));
      c*=1.-.05*(band(pos.x+.11,2.1,.015)+band(pos.z-pos.y,3.8,.021));
    }
    if(k==13){
      float grout=max(band(pos.x,1.0,.008),band(pos.z,1.,.008));
      c*=1.-.23*grout;
    }
    if(k==7)c*=1.+.085*sin((pt.x+pt.y*2.+daub.x*.034)*104.)+.1*daub.z;
    if(k==2||k==8||k==10)c*=1.+.054*(band(pt.x+pt.y,92.,.16)+band(pt.y-pt.x,76.,.16));
    float tooth=(k==0||k==13?.23:k==1?.075:.13);
    c*=1.+tooth*(speck.z*.54+daub.y*.6+scuff*.6+speck.x*.4);
    vec3 indirect=bounce(pos,n);
    float nl=dot(n,key);
    float sun=shadow(max(nl,0.));
    float front=clamp((k==1?.255:.117)+.88*nl,0.,1.);
    float diffuse=front*(.13+.87*sun);
    float behind=smoothstep(.18,.98,dot(n,normalize(vec3(.18,.6,-1.))));
    float rim=pow(clamp(1.-dot(n,v),0.,1.),3.);
    // Broad light from the high opening at left. The plaster returns a
    // cooler, much weaker fill to the planes turned away from that opening.
    float across=smoothstep(-6.,6.,pos.x);
    vec3 fill=vec3(.315,.331,.358)+vec3(.245,.264,.291)*sqrt(indirect);
    vec3 warm=vec3(.751,.675,.566)*diffuse;
    vec3 reflectance=fill+warm+vec3(.13,.162,.187)*behind;
    if(k==0||k==10||k==13||k==7){
      float lateral=smoothstep(4.47,6.,abs(pos.x));
      float oblique=smoothstep(-.15,.84,-n.x);
      reflectance*=mix(.91,mix(.72,.925,across)*(.95+.22*oblique),lateral);
      reflectance*=.79+.21*smoothstep(-3.,.0,pos.y);
    }
    if(k==1){
      reflectance+=vec3(.138,.077,.046)*(1.-diffuse);
      reflectance+=vec3(.043,.061,.063)*sun;
    }
    if(k==2||k==3||k==10) {
      float value=dot(c,vec3(.32,.54,.14));
      c=mix(c,vec3(value)*vec3(1.055,1.,.906),k==3?.09:.20);
    }
    if(k==8){
      float face=smoothstep(.0,.94,n.y);
      reflectance=mix(reflectance,vec3(.812,.839,.857),.26);
      reflectance*=mix(.98,.86,across);
      float cover=texture2D(contacts,vec2(.5+pos.x*.1,(pos.z-.2)*.5)).r;
      reflectance*=1.-cover*face;
    }
    vec3 color=c*reflectance;
    float halfDot=clamp(dot(n,normalize(key+v)),0.,1.);
    if(k==1)color+=vec3(.054,.047,.041)*pow(halfDot,5.)*sun;
    if(k==4||k==9){
      color+=vec3(1.,.91,.73)*pow(halfDot,59.)*sun*(k==4?.69:.58);
      color+=rim*vec3(.42,.36,.25);
      color+=smoothstep(.97,.995,abs(sin(n.y*9.+n.x*2.7)))*.13;
    }
    // Diffuse reflected sky. Only glass and metal have hard highlights.
    if(k==1||k==3)color+=vec3(.095,.092,.084)*rim*behind;
    // Air between the table and the rear of the room.
    color=mix(color,vec3(.55,.53,.45),.15*smoothstep(2.,21.,-pos.z));
    float below=(1.-smoothstep(-2.51,-1.69,pos.y))*(1.-smoothstep(1.38,2.52,pos.z));
    color*=1.-below*.54;
    gl_FragColor=vec4(color,1.);
  }`;

const finish=`
  uniform sampler2D picture,grain,study;
  uniform highp sampler2D depthMap;
  uniform vec2 size;
  uniform float nearPlane,farPlane,focus,finishAmount,drawStudy,quick;
  varying vec2 tex;
  float zAt(vec2 uv){
    float z=texture2D(depthMap,uv).r;
    return nearPlane*farPlane/(farPlane-z*(farPlane-nearPlane));
  }
  void main(){
    vec2 u=tex,px=1./size;
    vec3 c=texture2D(picture,u).rgb;
    vec2 resolution=vec2(textureSize(depthMap,0));
    vec2 center=(floor(u*resolution)+.5)/resolution;
    float depth=zAt(center);
    vec2 paper=u*size/vec2(566.);
    vec4 a=texture2D(grain,paper);
    float ink=0.,ao=0.;
    float radius=clamp(size.y*.022*focus/depth,4.,32.);
    // Sample symmetrically around a real depth texel, including when the
    // colour buffer is downsampled. A half-sample error stripes sloping planes.
    for(int i=0;i<7;i++){
      if(quick>.5&&i>=4)break;
      float j=float(i)*(1.+quick*.71);
      vec2 off=vec2(cos(2.40*j),sin(2.40*j))*px*(1.+radius*j*j/36.);
      off=round(off*resolution)/resolution;
      float l=depth-zAt(center+off),r=depth-zAt(center-off);
      float q=depth*(.0011+.00018*j);
      float L=smoothstep(q,4.*q,l),R=smoothstep(q,4.*q,r);
      float w=1.-smoothstep(.025,.47,abs(l+r));
      ao+=w*(L+R)*smoothstep(q,2.*q,l+r);
      if(i<2)ink+=smoothstep(.006,.026,-(l+r)/depth);
    }
    c*=1.-(.055+.027*quick)*ao-.051*ink;
    vec4 b=texture2D(grain,paper*.391+vec2(.4,.13));
    c=(c-.42)*1.054+.424;
    c+=vec3(.013,.006,.003);
    float grainAmount=.7+finishAmount*.42;
    c+=grainAmount*((a.r-.5)*.059+(a.b-.5)*.037+(b.g-.5)*.026);
    c=mix(c,vec3(.68,.53,.355),grainAmount*.24*smoothstep(.88,.996,a.r)*smoothstep(.5,.91,b.g));
    c-=grainAmount*a.a*vec3(.114,.101,.083);
    float falloff=dot(u-.5,u-.5);
    c*=1.-falloff*falloff*.74;
    if(drawStudy>.001){
      vec2 uv=u+px*vec2(a.g-.5,b.r-.5)*.81;
      vec3 mark=texture2D(study,uv).rgb;
      float edge=0.,detail=0.,echo=0.,neighbor=0.;
      for(int i=0;i<6;i++){
        float angle=float(i)*1.0472;
        vec2 d=vec2(cos(angle),sin(angle))*px;
        vec3 other=texture2D(study,uv+d*1.26).rgb;
        edge=max(edge,abs(mark.r-other.r));
        neighbor=max(neighbor,abs(mark.b-other.b));
        detail=max(detail,abs(mark.g-other.g));
        echo=max(echo,abs(mark.r-texture2D(study,uv+d*4.6).r));
      }
      float line=clamp(.34*mark.r*smoothstep(.22,.6,detail)+edge+.16*echo*(.7+b.g),0.,1.);
      c=mix(c,vec3(1.,.945,.768),drawStudy*neighbor*.593);
      c=mix(c,c*vec3(.69,.54,.39),drawStudy*(echo*.82+mark.r*.36));
      c=mix(c,vec3(1.,.876,.60),drawStudy*line*(.82+.37*a.r));
    }
    gl_FragColor=vec4(c,1.);
  }`;

function target(n){
  let t=new T.WebGLRenderTarget(n,n,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  t.depthTexture=new T.DepthTexture(n,n,T.UnsignedIntType);
  return t;
}
export function atelier(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=!!info&&/swiftshader|llvmpipe|basic render|software rasterizer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  compactMeshes(software);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.155,322);
  camera.layers.enable(1);camera.layers.enable(2);camera.layers.enable(3);
  scene.background=new T.Color().setRGB(.76,.795,.771);
  const packed=new Uint8Array(light.length/3*4);
  for(let i=0,k=0;i<light.length;i+=3,k+=4){
    packed[k]=light[i];packed[k+1]=light[i+1];packed[k+2]=light[i+2];packed[k+3]=255;
  }
  const paper=ground(),field=new T.Data3DTexture(packed,17,11,23*6);
  field.format=T.RGBAFormat;field.type=T.UnsignedByteType;
  field.minFilter=field.magFilter=T.LinearFilter;field.unpackAlignment=1;field.needsUpdate=true;
  const sunCam=new T.OrthographicCamera(-7.7,7.7,6.1,-6.1,.8,37);
  const key=new T.Vector3(-1.09,.86,.716).normalize();
  sunCam.position.copy(key).multiplyScalar(15);sunCam.position.y-=.8;
  sunCam.lookAt(0,-.8,0);sunCam.updateMatrixWorld();
  const shadow=target(software?896:1792),film=target(2),moving=target(2),study=target(2);
  const tracing=new T.Scene(),ink=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:'varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 n;void main(){gl_FragColor=vec4(1.,abs(normalize(n).z),0.,1.);}'
  });
  tracing.background=new T.Color(0);
  const faint=new T.MeshBasicMaterial({color:0x0000ff,side:T.DoubleSide});
  const block=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,vertexShader:vert,fragmentShader:frag,uniforms:{
      field:{value:field},grain:{value:paper},shade:{value:shadow.depthTexture},key:{value:key},contacts:{value:null},
      sunMat:{value:new T.Matrix4().multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse)}
    }
  });
  const pp=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const uniform={
    picture:{value:film.texture},depthMap:{value:film.depthTexture},grain:{value:paper},
    size:{value:new T.Vector2()},nearPlane:{value:camera.near},farPlane:{value:camera.far},
    focus:{value:9},finishAmount:{value:0},study:{value:study.texture},drawStudy:{value:0},quick:{value:0}
  };
  const pass=new T.ShaderMaterial({
    uniforms:uniform,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:finish
  });
  pp.add(new T.Mesh(new T.PlaneGeometry(2,2),pass));
  function prepare(stone){
    // Let the driver compile the four programs while the CPU builds meshes.
    const warm=new T.Scene(),plane=pp.children[0].geometry;
    for(let m of [mat,ink,stone,block])warm.add(new T.Mesh(plane,m));
    renderer.setRenderTarget(film);
    renderer.compile(warm,camera);
    renderer.setRenderTarget(null);
    renderer.compile(pp,quadCam);
  }
  function resize(w,h){
    const s=Math.min(devicePixelRatio||1.25,2.25,Math.sqrt((software?644000:2850000)/(w*h)));
    const W=Math.round(w*s),H=Math.round(h*s);
    const ss=software?1:Math.min(1.65,Math.max(1,Math.sqrt(2270000/(W*H))));
    const quick=Math.min(1,Math.sqrt((software?214000:760000)/(W*H)));
    moving.setSize(Math.round(W*quick),Math.round(H*quick));
    renderer.setSize(W,H,false);film.setSize(Math.round(W*ss),Math.round(H*ss));uniform.size.value.set(W,H);
    study.setSize(W,H);lastSubject=null;
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  let dirty=true,lastSubject=null;
  function draw(change=true,finish=0,subject=null,opacity=1,others=[]){
    const key=(subject?.id??'-')+':'+others.map(s=>s.id).join(',');
    if((subject||others.length)&&key!==lastSubject){
      tracing.clear();
      function record(mesh,loc,ang,material=ink){
        let line=new T.Mesh(mesh.geometry,material);
        line.position.fromArray(loc);line.quaternion.copy(ang);
        tracing.add(line);
      }
      for(const {head,goal} of others)record(head,goal.head,goal.angle,faint);
      if(subject){
        const {head,goal,hands}=subject;
        record(head,goal.head,goal.angle);
        hands.forEach((h,i)=>record(h,goal.limbs[i].wrist,goal.limbs[i].angle));
      }
      renderer.setRenderTarget(study);renderer.render(tracing,camera);
      lastSubject=key;
    }
    uniform.drawStudy.value=subject||others.length?opacity:0;
    if(dirty||change){
      scene.overrideMaterial=block;renderer.setRenderTarget(shadow);
      renderer.render(scene,sunCam);scene.overrideMaterial=null;
      dirty=false;
    }
    uniform.focus.value=Math.min(11,Math.abs(camera.position.z));uniform.finishAmount.value=finish;
    const output=uniform.quick.value?moving:film;
    uniform.picture.value=output.texture;uniform.depthMap.value=output.depthTexture;
    renderer.setRenderTarget(output);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(pp,quadCam);
  }
  function quality(inMotion){
    uniform.quick.value=Number(inMotion);
  }
  return {renderer,scene,camera,mat,draw,resize,quality,prepare,software};
}
