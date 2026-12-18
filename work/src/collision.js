import * as T from 'three'
import {V,clamp} from './world.js'
export const RADIUS=.174,STANDING=1.749,LOW=.91
export const levelHeight=(z,onRoof=false)=>onRoof?31.5:clamp((z-3.045)*.72,0,2.7)
export function physics(w){
 let items=[],cache=new Map()
 function refresh(){
  cache.clear();items=[]
  let v=V()
  for(let rec of w.solids){
   let {p,x,y,z,w:width,h:height,d:depth}=rec
   if(!(width>1e-5&&height>1e-5&&depth>1e-5))continue
   let live=cache.get(p)
   if(live===undefined){
    live=true
    // Visibility used for render distance must never remove a structural collider.
    for(let a=p;a&&a!==w.scene&&!a.userData.room;a=a.parent)if(!a.visible&&!a.userData.cullOnly){live=false;break}
    cache.set(p,live);if(live)p.updateWorldMatrix(true,false)
   }
   if(!live)continue
   let m=p.matrixWorld.elements
   v.set(x,y,z).applyMatrix4(p.matrixWorld)
   let n=Math.hypot(m[0],m[2]),cx=n>.0001?m[0]/n:1,cz=n>.0001?m[2]/n:0
   let wh=(width*Math.abs(m[0]*cx+m[2]*cz)+height*Math.abs(m[4]*cx+m[6]*cz)+depth*Math.abs(m[8]*cx+m[10]*cz))*.5
   let dh=(width*Math.abs(m[2]*cx-m[0]*cz)+height*Math.abs(m[6]*cx-m[4]*cz)+depth*Math.abs(m[10]*cx-m[8]*cz))*.5
   let hh=(width*Math.abs(m[1])+height*Math.abs(m[5])+depth*Math.abs(m[9]))*.5
   let boundX=Math.abs(wh*cx)+Math.abs(dh*cz),boundZ=Math.abs(wh*cz)+Math.abs(dh*cx)
   let o={rec,x:v.x,z:v.z,b:v.y-hh,t:v.y+hh,cx,cz,wh,dh,boundX,boundZ}
   items.push(o)
  }
 }
 function solve(p,h,roof,test=false,radius=RADIUS){
  let blocked=false
  for(let iter=0;iter<(test?1:7);iter++){
   let floor=levelHeight(p.z,roof),top=floor+h,hit=false
   for(let i=0;i<items.length;i++){
    let o=items[i]
    if(top<o.b||floor+.018>=o.t)continue
    let px=p.x-o.x,pz=p.z-o.z
    if(Math.abs(px)>=o.boundX+radius||Math.abs(pz)>=o.boundZ+radius)continue
    let u=px*o.cx+pz*o.cz,v=pz*o.cx-px*o.cz
    let dx=u-clamp(u,-o.wh,o.wh),dz=v-clamp(v,-o.dh,o.dh)
    let sq=dx*dx+dz*dz
    if(sq>=radius*radius-1e-9)continue
    if(test)return true
    hit=blocked=true
    if(sq<.0000000001){
     if(o.wh-Math.abs(u)<o.dh-Math.abs(v)){dx=(u<0?-1:1)*(o.wh+radius)-u;dz=0}
     else{dz=(v<0?-1:1)*(o.dh+radius)-v;dx=0}
    }else{
     let scale=radius/Math.sqrt(sq)-1
     dx*=scale;dz*=scale
    }
    p.x+=dx*o.cx-dz*o.cz;p.z+=dx*o.cz+dz*o.cx
   }
   if(!hit)break
  }
  return blocked
 }
 function move(p,x,z,height,roof){
  // Limit the distance advanced per step to prevent tunnelling, even after a slow frame.
  let n=Math.max(1,Math.ceil(Math.hypot(x,z)/.036)),orig=p.clone()
  for(let i=0;i<n;i++){p.x+=x/n;p.z+=z/n;solve(p,height,roof)}
  p.y=levelHeight(p.z,roof)
  return Math.hypot(p.x-orig.x,p.z-orig.z)
 }
 function test(x,z,h,roof,r=RADIUS){return solve({x,z},h,roof,true,r)}
 function walkable(a,b,h,roof){
  let dx=b.x-a.x,dz=b.z-a.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.056))
  for(let i=1;i<=n;i++)if(test(a.x+dx*i/n,a.z+dz*i/n,h,roof))return false
  return true
 }
 // A short local flood search permits approach and wall-snap routes around furniture.
 function route(from,to,h,roof,{range=.095,prefer=.03,accept=null}={}){
  let step=.094
  let minX=roof?-5:-2.02,maxX=roof?5:2.02,minZ=roof?14.49:-2.52,maxZ=roof?27.52:18.52
  let key=(i,j)=>(i+128)*1024+j+320
  let start={x:from.x,z:from.z,i:0,j:0,cost:0},front=[start],opened=new Set([key(0,0)])
  let best=1e9,result=null
  for(let i=0;i<front.length;i++){
   let p=front[i],distance=Math.hypot(to.x-p.x,to.z-p.z)
   let score=p.cost*.67+Math.abs(distance-prefer)*1.6
   if(distance<range&&score<best&&(!accept||accept(p))){result=p;best=score}
   if(p.cost*.67>best||p.cost>Math.hypot(to.x-from.x,to.z-from.z)+5.1)continue
   for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){
    if(!di&&!dj)continue
    let a=p.i+di,b=p.j+dj,id=key(a,b)
    if(opened.has(id))continue
    let x=from.x+step*a,z=from.z+step*b
    if(x<minX||x>maxX||z<minZ||z>maxZ||test(x,z,h,roof,RADIUS+.004)){opened.add(id);continue}
    if(di&&dj&&test((x+p.x)*.5,(z+p.z)*.5,h,roof))continue
    opened.add(id)
    let q={x,z,i:a,j:b,parent:p,cost:p.cost+step*(di&&dj?1.414:1)}
    front.push(q)
   }
  }
  if(!result)return null
  let reverse=[]
  while(result!==start){
   reverse.push(result)
   let p=result.parent
   while(p.parent&&walkable(result,p.parent,h,roof))p=p.parent
   result=p
  }
  return reverse.reverse()
 }
 refresh()
 return {refresh,test,move,solve,route,walkable,get items(){return items}}
}
