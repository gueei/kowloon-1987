import * as T from 'three'
import { makeWorld } from './world.js'
import { newState } from './bootstrap.js'
import { loadAssets } from './surface.js'
import { rendering,rendererFor } from './render.js'
import { buildMap } from './assemble.js'
import { soundtrack } from './audio.js'
async function init(){
 const r=rendererFor(document.querySelector('#world'))
 const [a]=await Promise.all([loadAssets(JSON.parse(document.getElementById('assets').textContent)),document.fonts.load('24px Kowloon','九龍'),document.fonts.load('24px Ming','九龍')])
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.027,28)
 let w=makeWorld(scene,newState(),a)
 w.quality='high'
 buildMap(w)
 const vp=rendering(w,camera,r)
 vp.resize('high')
 function view(x,y,z,tx,ty,tz,fov=66,t=2,exposure=1){
  camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.fov=fov;camera.updateProjectionMatrix()
  vp.toggleRooms()
  w.update(t,.016)
  vp.refresh();vp.render(t,.016,{exposure})
  return [r.info.render.triangles,r.info.render.calls]
 }
 Object.assign(window,{r,renderer:r,w,scene,camera,vp,view,T,soundtrack})
 view(.71,1.6,1.44,-.26,1.04,-1.93)
 window.ready=true
}
init().catch(e=>{console.error(e.stack);document.body.innerText=e.stack})
