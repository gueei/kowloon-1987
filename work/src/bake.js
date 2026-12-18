import * as T from 'three'
import {makeWorld} from './world.js'
import {newState} from './bootstrap.js'
import {loadAssets} from './surface.js'
import {roomShell,stairs} from './architecture.js'
import {buildStall} from './stall.js'
import {buildClinic} from './clinic.js'
async function bake(){
 const scene=new T.Scene()
 const assets=await loadAssets(JSON.parse(document.querySelector('#assets').textContent))
 const w=makeWorld(scene,newState(),assets)
 let S=w.room('stall');roomShell(w,S);buildStall(w,S)
 stairs(w,w.room('stairs',-.45,0,2.5))
 let C=w.room('clinic',0,2.7,10.5);roomShell(w,C,true);buildClinic(w,C)
 w.initMotions()
 scene.updateMatrixWorld(true)
 let triangles=[],v=new T.Vector3(),q=new T.Vector3(),l=new T.Vector3()
 scene.traverseVisible(o=>{
  if(!o.isMesh||o.material?.transparent||o.material?.transmission||o.material?.emissiveIntensity>1.1||o.userData.fx||o.isInstancedMesh)return
  let p=o
  while(p){
   if(['shrine','cabinet','drawer','medicine','chair','tile0','tile1','tile2','tile3','gate','shutter','slot','trowel','xray'].includes(p.userData.hot))return
   p=p.parent
  }
  let a=o.geometry?.attributes.position
  if(!a)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  let size=o.geometry.boundingBox.getSize(q)
  if(Math.max(...size)<.085)return
  let indices=o.geometry.index
  let count=indices?indices.count:a.count
  const sample=(vec,i)=>vec.fromBufferAttribute(a,indices?indices.getX(i):i).applyMatrix4(o.matrixWorld)
  for(let i=0;i<count;i+=3){
   sample(v,i);sample(q,i+1);sample(l,i+2)
   if(v.distanceToSquared(q)<.00015&&v.distanceToSquared(l)<.00015)continue
   triangles.push(v.x,v.y,v.z,q.x,q.y,q.z,l.x,l.y,l.z)
  }
 })
 let bytes=new Uint8Array(new Float32Array(triangles).buffer)
 let s=''
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
 window.output=btoa(s)
}
bake().catch(e=>console.error(e.stack))
