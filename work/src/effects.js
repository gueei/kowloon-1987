import * as T from 'three'

export const dripCycle=.984,bucketFall=.787,dropImpact=Math.sqrt(bucketFall/4.905)

export function createEffects(){
 const fns=[],emitters=[],smokeV=`
  uniform float uTime,uScale,uPixels,seed;
  varying vec2 angle;
  varying float alpha;
  attribute vec4 randoms;
  uniform int mode;
  void main(){
   vec3 p=position;
   float t=uTime;
   float w=uScale;
   float life=fract(randoms.x+t*(mode==1?.36:.251));
   float a=6.283*randoms.z;
   float scale;
   if(mode==2){
    p+=vec3(sin(randoms.z*55.+t*.25),sin(randoms.w*17.+t*.35),cos(t*.39+randoms.y*33.))*.09*w;
    scale=.0022+randoms.w*.003;
    alpha=.18+.16*sin(randoms.z*33.+t);
   } else {
    float velocity=mode==1?.83:1.13;
    float drift=(mode==1?.12+life*.085:.002+life*life*.044)*randoms.y;
    p.y=life*velocity;
    p.x=(sin(life*7.+t*1.21+seed)*.043+cos(life*14.-t*.96)*.033)*sin(life*4.15)+cos(a)*drift+life*life*.164;
    p.z=sin(a)*drift+life*sin(t*.74+life*8.+seed)*.067;
    p*=w;
    alpha=smoothstep(.0,.065,life)*(1.-smoothstep(.09,.95,life))*(mode==1?.078:.051);
    scale=(mode==1?.099+.35*life:.012+.22*life*life)*w;
   }
   vec4 mv=modelViewMatrix*vec4(p,1.);
   gl_PointSize=clamp(scale*uPixels/max(.01,-mv.z),1.,436.);
   alpha*=smoothstep(.045,.3,-mv.z);
   angle=vec2(cos(a*.13+t*.3),sin(a*.13+t*.3));
   gl_Position=projectionMatrix*mv;
  }`
 const smokeF=`
  varying vec2 angle;
  varying float alpha;
  uniform vec3 tint;
  uniform int mode;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;
    vec2 uv=mat2(angle.x,-angle.y,angle.y,angle.x)*p;
    float v=1.-smoothstep(.0,1.,dot(p,p));
    if(mode<2)v*=.58+.24*sin(uv.x*5.+sin(uv.y*4.5))+.15*sin(uv.y*8.+cos(uv.x*7.));
    gl_FragColor=vec4(tint,alpha*v);
  }`
 let seed=0
 function add(kind,p,x,y,z,s=1,c=0xffe1c1){
  let el
  if(kind==='drip'){
   let drop=new T.Mesh(new T.SphereGeometry(.005,9,6),new T.MeshStandardMaterial({color:0xa7d7ce,roughness:.13,metalness:.39,emissive:0x345667,emissiveIntensity:.36}))
   let r=new T.Mesh(new T.TorusGeometry(.075,.0015,4,24),new T.MeshBasicMaterial({color:0x9fcccc,transparent:true,opacity:.41,depthWrite:false}))
   let grp=new T.Group();grp.add(drop,r);r.rotation.x=-Math.PI/2;r.position.y=-s+.006
   fns.push(time=>{
    let v=time%dripCycle
    let d=Math.min(1,4.905*v*v/s)
    drop.position.y=-s*d
    drop.scale.set(1,1+4*d,1)
    drop.visible=d<1
    let after=Math.max(.001,v-Math.sqrt(s/4.905))*4.8
    r.visible=d>=1&&after<2.05;r.scale.setScalar(after);r.material.opacity=Math.max(0,.51-after*.25)
   })
   el=grp
  }else if(kind==='glow'){
    el=new T.Mesh(new T.SphereGeometry(s*.5,10,8),new T.ShaderMaterial({
     uniforms:{tint:{value:new T.Color(c)}},
     vertexShader:`varying vec3 n,v;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}`,
     fragmentShader:`varying vec3 n,v;uniform vec3 tint;void main(){float a=max(0.,dot(normalize(n),normalize(v)));gl_FragColor=vec4(tint,.15*a*a*a*a*a);}`,
     transparent:true,blending:T.AdditiveBlending,depthWrite:false
    }))
  }else{
    let mode=kind==='dust'?2:kind==='steam'?1:0,count=[93,121,160][mode]
    let g=new T.BufferGeometry(),pos=new Float32Array(count*3),r=new Float32Array(count*4)
    let rseed=54+(++seed)*137,rnd=()=>((rseed=Math.imul(rseed,1664525)+1013904223|0)>>>0)/4294967296
    for(let i=0;i<count;i++){
     for(let j=0;j<3;j++)pos[i*3+j]=mode===2?(rnd()-.5)*s:0
     r.set([i/count,rnd(),rnd(),rnd()],i*4)
    }
    g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('randoms',new T.BufferAttribute(r,4))
    let u={uTime:{value:0},uScale:{value:s},uPixels:{value:600},mode:{value:mode},seed:{value:rnd()*6.28},tint:{value:new T.Color(mode===2?c:mode===1?0xc8e4dc:0xc5c0b8)}}
    el=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:smokeV,fragmentShader:smokeF}))
    el.frustumCulled=false
    el.onBeforeRender=(rend,scene,cam)=>{u.uPixels.value=rend.getCurrentViewport(tmp).w*cam.projectionMatrix.elements[5]*.5}
    fns.push(time=>u.uTime.value=time)
  }
  el.position.set(x,y,z)
  el.userData.fx=true;el.userData.dynamic=true
  el.traverse(o=>{o.userData.fx=true;o.raycast=()=>{}})
  p.add(el);emitters.push(el)
  return el
 }
 const tmp=new T.Vector4()
 function update(time){for(let fn of fns)fn(time)}
 return {add,update,emitters}
}
