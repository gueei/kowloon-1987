import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createMaterials } from './surface.js'
import { createEffects } from './effects.js'
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(x,max))
export const smooth=x=>x*x*(3-2*x)
export const lerp=(a,b,v)=>a+(b-a)*v
export const V=(...a)=>new T.Vector3(...a)
export function rng(seed){ return ()=>{let t=seed+=0x6d2b79f5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296} }
export function visible(o){while(o){if(!o.visible)return false;o=o.parent}return true}
export function group(p,x=0,y=0,z=0,ry=0){let g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p?.add(g);return g}
export function tex(w,h,draw){
 const c=document.createElement('canvas')
 c.width=Math.round(w);c.height=Math.round(h)
 draw(c.getContext('2d'),c.width,c.height)
 let m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4
 return m
}
const geom=new Map()
function cached(key,f){let g=geom.get(key);if(!g){g=f();geom.set(key,g)}return g}
export function dynamic(g){g.userData.dynamic=true;return g}
export function coords(g,pos){return g.localToWorld(V(...pos))}
export function getBounds(g,onlyVisible=true){
 const b=new T.Box3(),tmp=new T.Box3()
 g.updateWorldMatrix(true,true)
 const f=o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!o.userData.fx){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))}}
 if(onlyVisible)g.traverseVisible(f);else g.traverse(f)
 return b
}
export function makeWorld(scene,state,assets){
 const materials=createMaterials(assets),{mat}=materials
 const motions=new Map(),ticks=[],nodes={},solids=[],hots={},rooms={}
 let building, serial=0
 const effects=createEffects(scene)
 function mesh(p,m,g,x=0,y=0,z=0){
  let o=new T.Mesh(g,m?.isMaterial||Array.isArray(m)?m:mat(m))
  o.position.set(x,y,z)
  o.receiveShadow=true;o.castShadow=!(m?.transparent||m?.transmission||m?.isMeshBasicMaterial)
  p?.add(o);return o
 }
 function box(p,m,x,y,z,w,h,d,r=0){
  let keys=['b',w,h,d,r].join('_')
  const geom=cached(keys,()=>r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d))
  return mesh(p,m,geom,x,y,z)
 }
 function cyl(p,m,x,y,z,r,b,h,n=20){
  return mesh(p,m,cached(['c',r,b,h,n].join('_'),()=>new T.CylinderGeometry(r,b,h,n)),x,y,z)
 }
 function ball(p,m,x,y,z,rx,ry=rx,rz=rx,n=16){
  let o=mesh(p,m,cached(['s',n].join('_'),()=>new T.SphereGeometry(1,n,Math.max(4,Math.round(n*.66)))),x,y,z)
  o.scale.set(rx,ry,rz);return o
 }
 function ring(p,m,x,y,z,r,a,n=24){
  let o=mesh(p,m,cached(['r',r,a,n].join('_'),()=>new T.TorusGeometry(r,a,a<.006?5:7,n).rotateX(-Math.PI/2)),x,y,z)
  return o
 }
 function line(p,m,a,b,r,n=8){
  let va=V(...a),vb=V(...b),delta=vb.clone().sub(va),len=delta.length(),center=va.lerp(vb,.5)
  let o=cyl(p,m,center.x,center.y,center.z,r,r,len,n)
  o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o
 }
 function tube(p,m,array,r,n=7,smooth=true){
  if(array.length===2)return line(p,m,...array,r,n)
  let points=array.map(pt=>pt.isVector3?pt:V(...pt))
  if(!smooth){
    let g=group(p)
    for(let i=1;i<array.length;i++)line(g,m,array[i-1],array[i],r,n)
    return g
  }
  let curve=new T.CatmullRomCurve3(points,false,'centripetal',.35)
  return mesh(p,m,new T.TubeGeometry(curve,Math.max(6,(points.length-1)*4),r,n,false))
 }
 function panel(p,m,x,y,z,w,h,ry=0){let o=mesh(p,m,cached('p'+w+'_'+h,()=>new T.PlaneGeometry(w,h)),x,y,z);o.rotation.y=ry;return o}
 function room(name,x=0,y=0,z=0){
  let p=rooms[name]=group(scene,x,y,z)
  p.name=name;p.userData.room=name;building=name;return p
 }
 function hot(id,obj,options={}){
  if(nodes[id])console.warn('Duplicate prop',id)
  let data={id,obj,room:building,...options}
  nodes[id]=obj;hots[id]=data;obj.userData.hot=id
  dynamic(obj);return obj
 }
 function solid(p,x,y,z,w,h,d){
  let ob={p,x,y,z,w,h,d,room:building,id:serial++}
  solids.push(ob);return ob
 }
 function motion(name,fn){let m=motions.get(name);if(!m)motions.set(name,m={name,fns:[],v:0,goal:0});m.fns.push(fn)}
 function setMotion(name,on,instant=false){
  let m=motions.get(name);if(!m)return
  m.goal=+on
  if(instant){m.v=m.goal;m.fns.forEach(f=>f(m.goal))}
 }
 function initMotions(){for(let [name,m] of motions)setMotion(name,!!state.flags[name],true)}
 function tick(fn){ticks.push({fn,room:building})}
 const speeds={gate:.75,shutter:.72,shrine:.67,lionA:.9,lionB:.9,chair:1.05,roofDoor:.89,hatch:.97,plaster:1.6,planter:1.3}
 function update(time,dt){
  let moving=false
  for(let m of motions.values())if(m.v!==m.goal){
   moving=true
   m.v=clamp(m.v+(m.v<m.goal?1:-1)*dt*(speeds[m.name]||(m.name.startsWith('tile')?6:2.3)))
   for(let fn of m.fns)fn(smooth(m.v))
  }
  for(let t of ticks)if(rooms[t.room].visible)t.fn(time,dt)
  effects.update(time,dt)
  return moving
 }
 function fx(k,p,x,y,z,s,c){return effects.add(k,p,x,y,z,s,c)}
 return {scene,state,assets,materials,rooms,lights:{},room,solids,nodes,hots,motions,ticks,mat,group,mesh,box,cyl,ball,ring,tube,line,tex,panel,rng,solid,hot,motion,dynamic,tick,fx,effects,setMotion,initMotions,update}
}
// Batch only rigid parts of each movable assembly, without changing interaction roots.
// Vertex colours allow painted sections to share the same metallic / roughness response.
export function batch(room){
 const bases=new Map(), local=new T.Matrix4(),nm=new T.Matrix3(),pt=V()
 room.updateWorldMatrix(true,true)
 function collect(scope){
  let parts=new Map(),inverse=scope.matrixWorld.clone().invert(),next=[]
  function scan(g){
   if(g.userData.fx||g.isLOD||g.userData.noBatch)return
   if(g.userData.dynamic){next.push(g);return}
   let m=g.material
   if(g.isMesh&&g.visible&&m?.isMeshStandardMaterial&&!m.transparent&&!m.transmission&&!m.emissiveMap&&!m.normalMap&&m.emissive.getHex()===0&&g.geometry.attributes.normal&&!g.isInstancedMesh&&!g.children.length&&g.geometry.attributes.position.count<15000){
    const key=[m.map?.uuid,m.userData.kind,m.roughness,m.metalness,m.side,m.flatShading,m.vertexColors,m.polygonOffset,g.castShadow,g.receiveShadow].join('|')
    if(!parts.has(key))parts.set(key,[])
    parts.get(key).push(g)
   }
   for(let c of g.children)scan(c)
  }
  for(let c of scope.children)scan(c)
  for(let [key,set] of parts){
   if(set.length<2)continue
   let count=0,icount=0
   for(let o of set){let a=o.geometry.attributes.position.count;count+=a;icount+=o.geometry.index?.count??a}
   let pos=new Float32Array(count*3),norm=new Float32Array(count*3),col=new Float32Array(count*3),uv=new Float32Array(count*2),index=new (count>=65535?Uint32Array:Uint16Array)(icount)
   let start=0,n=0
   for(let o of set){
    let g=o.geometry,a=g.attributes,color=o.material.color
    local.multiplyMatrices(inverse,o.matrixWorld);nm.getNormalMatrix(local)
    let j=start
    for(let i=0;i<a.position.count;i++,j++){
     pt.fromBufferAttribute(a.position,i).applyMatrix4(local).toArray(pos,j*3)
     pt.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm).toArray(norm,j*3)
     col[j*3]=color.r*(a.color?a.color.getX(i):1)
     col[j*3+1]=color.g*(a.color?a.color.getY(i):1)
     col[j*3+2]=color.b*(a.color?a.color.getZ(i):1)
     if(a.uv){uv[j*2]=a.uv.getX(i);uv[j*2+1]=a.uv.getY(i)}
    }
    if(g.index){for(let i=0;i<g.index.count;i++)index[n++]=g.index.getX(i)+start}
    else for(let i=start;i<j;i++)index[n++]=i
    start=j;o.removeFromParent()
   }
   let geometry=new T.BufferGeometry()
   for(let [k,v,size] of [['position',pos,3],['normal',norm,3],['color',col,3],['uv',uv,2]])geometry.setAttribute(k,new T.BufferAttribute(v,size))
   geometry.setIndex(new T.BufferAttribute(index,1))
   if(!bases.has(key)){
    let src=set[0].material,m=src.clone()
    m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey
    m.vertexColors=true;m.color.set(0xffffff);bases.set(key,m)
   }
   let merged=new T.Mesh(geometry,bases.get(key));merged.receiveShadow=set[0].receiveShadow;merged.castShadow=set[0].castShadow
   scope.add(merged)
  }
  next.forEach(collect)
 }
 collect(room)
 room.updateWorldMatrix(true,true)
}
