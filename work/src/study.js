import * as T from 'three'
import { makeWorld, batch } from './world.js'
import { loadAssets } from './surface.js'
import { newState } from './bootstrap.js'
import { roomShell, stairs } from './architecture.js'
import { buildStall } from './stall.js'
import { buildClinic } from './clinic.js'
import { buildRoof } from './roof.js'

async function init(){
 const params=new URLSearchParams(location.search),where=params.get('room')||'stall'
 const renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),powerPreference:'high-performance',antialias:true,preserveDrawingBuffer:true})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.19
 renderer.setSize(innerWidth,innerHeight)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,innerWidth/innerHeight,.026,1200)
 const [assets]=await Promise.all([loadAssets(JSON.parse(document.querySelector('#assets').textContent)),...['Kowloon','Ming'].map(f=>document.fonts.load('24px '+f,'九龍城寨'))])
 const w=makeWorld(scene,newState(),assets)
 Object.assign(window,{w,scene,camera,renderer,T})
 const view=(x,y,z,tx,ty,tz,fov=68)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.fov=fov;camera.updateProjectionMatrix();draw()}
 const off=where==='roof'
 const point=(color,p,l,d=4)=>{let o=new T.PointLight(color,l,d,1.7);o.position.set(...p);scene.add(o)}
 if(where==='stall'||where==='stair'){
  let g=w.room('stall');roomShell(w,g);buildStall(w,g)
  if(where==='stair')stairs(w,w.room('stairs',-.45,0,2.5))
  point(0xff1166,[-.98,1.78,-1.99],2,3.3)
  point(0x159cff,[1.02,1.87,-1.97],2.2,3.5)
  point(0xff6634,[-1.44,1.16,.03],.94,2.73)
  point(0x92d5db,[1.11,1.47,2.22],.89,2.82)
 }else if(off){buildRoof(w,w.room('roof',0,31.5,18.5));w.state.roofTime=7.4;scene.background=new T.Color(0xfbc48b);scene.fog=new T.FogExp2(0xffc69a,.00145)}
 else {let g=w.room('clinic',0,2.7,10.5);roomShell(w,g,true);buildClinic(w,g);point(0xa6eaff,[1.46,4.1,10.9],1.64);point(0xffedb2,[.08,4.33,10.21],.9);point(0xff7432,[0,4.1,12.69],.81)}
 let sun=new T.DirectionalLight(off?0xffc18a:0xd7ece0,off?2.45:.51)
 sun.position.set(...(off?[140,16,350]:[2,3,1]))
 scene.add(sun,new T.HemisphereLight(off?0xc5d5fe:0xc4e2ce,off?0xbb9d92:0xbe937a,off?1.56:.62))
 w.initMotions()
 for(let g of Object.values(w.rooms))batch(g)
 function draw(t=3){w.update(t,.016);renderer.render(scene,camera)}
 Object.assign(window,{view,draw})
 view(...(off?[0,33.1,18.9,0,33.35,23]:where==='clinic'?[-.51,4.3,8.12,.07,3.99,10.75]:where==='stair'?[-.4,2.4,4,-.4,4.75,8]:[.71,1.6,1.44,-.26,1.04,-1.93]))
 window.ready=true
}
init().catch(e=>{console.error(e);document.body.innerText=e.stack})
