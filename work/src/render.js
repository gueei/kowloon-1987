import * as T from 'three'
import {V,clamp,lerp} from './world.js'
import {compositor} from './grade.js'
import {sky} from './sky.js'
import {carry} from './ascent.js'

export function rendererFor(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false})
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.info.autoReset=false
 return renderer
}
function mirror(r,scene,u,name){
 const target=new T.WebGLRenderTarget(512,310,{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
 target.texture.generateMipmaps=true;target.texture.minFilter=T.LinearMipMapLinearFilter
 const reflection=new T.PerspectiveCamera(),cp=new T.Plane(),face=V(0,1,0),axis=V(),clip=new T.Vector4(),h=new T.Vector4()
 const map=u['u'+name+'Map'],amount=u['u'+name+'Mix'],matrix=u['u'+name+'Matrix']
 let last=-100,old=V(),rot=new T.Quaternion(),band=-999
 function update(cam,height,time,period,force){
  amount.value=0
  if(height===null||cam.position.y<height+.015)return
  const moved=old.distanceToSquared(cam.position)>.0001||Math.abs(rot.dot(cam.quaternion))<.99996
  if(band!==height||time-last>(moved?period*.78:.66)||force){
   band=height;last=time;old.copy(cam.position);rot.copy(cam.quaternion)
   reflection.position.copy(cam.position)
   reflection.position.y=height*2-cam.position.y
   reflection.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(face)
   cam.getWorldDirection(axis).reflect(face).add(reflection.position)
   reflection.lookAt(axis);reflection.updateMatrixWorld()
   reflection.near=cam.near;reflection.far=cam.far
   const proj=reflection.projectionMatrix.copy(cam.projectionMatrix),e=proj.elements
   matrix.value.multiplyMatrices(proj,reflection.matrixWorldInverse)
   cp.set(face,-height-.0028).applyMatrix4(reflection.matrixWorldInverse)
   clip.set(cp.normal.x,cp.normal.y,cp.normal.z,cp.constant)
   h.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14])
   clip.multiplyScalar(2/clip.dot(h));e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
   reflection.projectionMatrixInverse.copy(proj).invert()
   map.value=null;r.setRenderTarget(target)
   r.render(scene,reflection)
   r.setRenderTarget(null);map.value=target.texture
  }
  amount.value=1
 }
 return {target,update,off:()=>{amount.value=0}}
}
export function rendering(w,camera,r){
 const scene=w.scene,common=w.materials.common,post=compositor(r),air=sky(w)
 w.eye=camera.position;scene.add(camera)
 const hand=carry(w,camera)
 let ambient=new T.HemisphereLight(0xb4cec2,0x926044,.185)
 scene.add(ambient)
 let sun=new T.DirectionalLight(0xffcf99,.16)
 sun.position.set(140,16,350);scene.add(sun,sun.target)
 sun.shadow.camera.near=1;sun.shadow.camera.far=111;sun.shadow.bias=-.00022;sun.shadow.normalBias=.019
 Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-7})
 sun.shadow.camera.updateProjectionMatrix()
 let points=Array.from({length:4},()=>{let l=new T.PointLight(0xffffff,0,3.5,1.79);scene.add(l);return l})
 points[0].shadow.mapSize.set(512,512);points[0].shadow.camera.near=.045
 points[0].shadow.camera.far=4.7;points[0].shadow.bias=-.0019;points[0].shadow.normalBias=.025
 points[0].shadow.camera.updateProjectionMatrix()
 const plane=mirror(r,scene,common,'Plane'),steel=mirror(r,scene,common,'Steel')
 let probes={},stale=0,beam=V(),ambientFog=new T.FogExp2(0x62736d,.047),darkFog=new T.FogExp2(0x020202,.184),roofFog=new T.FogExp2(0xffc69a,.00145)
 let size=new T.Vector2(),pixelScale=1,frames=0,dirty=true
 function resize(q=w.quality,resolution=pixelScale){
  w.quality=q;pixelScale=resolution;dirty=true
  let maxDimensions=q==='high'?[2304,1580]:q==='balanced'?[1750,1120]:[1220,826]
  let wide=innerWidth>innerHeight,dpr=Math.min(devicePixelRatio,q==='high'?1.7:q==='balanced'?1.25:1)
  let ratio=Math.min(dpr,maxDimensions[+!wide]/innerWidth,maxDimensions[+wide]/innerHeight)*pixelScale
  let W=Math.round(innerWidth*ratio),H=Math.round(innerHeight*ratio)
  r.setSize(W,H,false);r.transmissionResolutionScale=q==='high'?1:q==='low'?.42:.72
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  post.resize(W,H,w.quality)
  let width=q==='high'?748:q==='balanced'?526:302
  plane.target.setSize(width,Math.round(width*H/W))
  steel.target.setSize(width,Math.round(width*H/W))
  sun.shadow.mapSize.setScalar(q==='high'?2048:1024)
  if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
  const pointShadow=points[0].shadow
  pointShadow.mapSize.setScalar(q==='low'?256:512)
  if(pointShadow.map){pointShadow.map.dispose();pointShadow.map=null}
 }
 function lamp(i,color,x,y,z,power,distance,decay=1.74){
  let l=points[i]
  l.color.set(color);l.position.set(x,y,z);l.intensity=power;l.distance=distance;l.decay=decay
 }
 const frustum=new T.Frustum(),viewProjection=new T.Matrix4()
 const opening=(x0,x1,y,h,z)=>new T.Box3(V(x0-.06,y-.06,z-.12),V(x1+.06,y+h+.06,z+.12))
 const lower=opening(-1.17,.27,0,2.15,2.5),upperStep=opening(-1.17,.27,2.7,2.15,7.5)
 const secret=opening(-.61,.61,2.7,2.18,13.5),hatch=opening(-.55,.55,2.7,2.04,16.21)
 function toggleRooms(){
  const {z,y}=camera.position,{rooms:m,state:s}=w
  let upper=y>29.68
  m.stall.visible=(z<5.25||s.flags.gate&&z<8.3)&&!upper
  m.stairs.visible=z>1.92&&z<8.66&&!upper
  m.clinic.visible=(z>5.15||s.flags.gate&&z>1.31)&&z<15.95&&!upper
  m.back.visible=z>10.88&&z<18.1&&y<6.59
  m.well.visible=z>14.02&&y<33.61&&(z<18.65||upper&&z<27.5&&Math.abs(camera.position.x)<4.9&&camera.getWorldDirection(V()).z<.28)
  m.house.visible=y>27.74
  m.roof.visible=y>30.06&&!!(s.flags.roofDoor||z>18.5||Math.abs(camera.position.x)>1.24)
  // Portal culling. A view straight through an open doorway must remain complete.
  if(z>7.1&&z<13.5)m.stairs.visible=true
  if(z<2.53)m.stairs.visible=!!(s.flags.gate||s.flags.shutter||z>1.85)
  if(z>=13.45&&y<6.76){m.clinic.visible=z<16.46;m.back.visible=z<18.56}
  // Distance bands handle adjacent spaces. Preserve longer lines of sight
  // through opened portals, including at the wide portrait wall-snap FOV.
  if(y<6.76&&(s.flags.gate||s.flags.shrine)){
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const sees=box=>frustum.intersectsBox(box)
   if(s.flags.shrine){
    if(z>6.2&&z<13.51&&sees(secret))m.back.visible=true
    if(z>=13.45&&sees(secret)){
     m.clinic.visible=true
     if(sees(upperStep))m.stairs.visible=true
    }
    if(s.flags.hatch&&m.back.visible&&sees(hatch))m.well.visible=true
   }
   if(s.flags.gate&&m.stairs.visible&&sees(upperStep)&&sees(lower)){
    if(z<2.53)m.clinic.visible=true
    if(z>7.42)m.stall.visible=true
   }
  }
 }
 function lights(time){
  let {x,y,z}=camera.position,s=w.state,f=s.flags
  let roof=y>=30.25,well=y>6.61||z>16.17,inside=y>29.51&&Math.abs(x)<1.206&&z<18.548&&z>15.96
  let lantern=!!f.lanternLit&&z>13.17&&(!roof||inside)&&z<18.48
  hand.rig.visible=!!lantern
  if(lantern){
   const lower=clamp((y-32.02)/.91)
   const tuck=clamp((y-30.26)/.78)*clamp((32.59-y)/.78)
   hand.rig.position.z=-.459+.116*tuck
   hand.rig.position.x=.265*Math.min(1,camera.aspect*1.12)+Math.sin(time*2.5)*.008
   hand.rig.position.y=-.047+Math.sin(time*2.75)*.012-lower*.284
   hand.rig.scale.setScalar((.63-.138*tuck)*Math.min(1,.57+camera.aspect*.46))
   hand.lantern.rotation.z=Math.sin(time*3.4)*.048
   hand.lantern.rotation.x=Math.cos(time*2.6)*.053
  }
  scene.background=new T.Color(roof?0xffcfad:well?0x000000:0x111816)
  scene.fog=roof?roofFog:well?darkFog:ambientFog
  let flicker=1+.012*Math.sin(93*time)-((Math.sin(time*7.35)>.94&&Math.sin(time*22.32)>.57)?.154:0)
  common.uTubes.value=w.steady?1:flicker;common.uTime.value=time
  common.uLanternPower.value=0
  for(let l of points)l.intensity=0
  points[0].castShadow=!!lantern
  sun.castShadow=!!(roof&&w.quality!=='low'&&w.rooms.roof.visible)
  air(camera,time,roof)
  ambient.color.set(roof?0xcfd6fa:0xabcbbc);ambient.groundColor.set(roof?0xb27961:0x896447)
  ambient.intensity=roof?(inside?.56:1.31):well?0:.184
  sun.intensity=roof?(w.rooms.roof.visible?2.77:0):well?0:.047
  sun.position.set(14,33.1,53.5);sun.target.position.set(0,31.5,18.5)
  beam.set(0,0,0)
  if(z<6.17){
   let neon=(Math.sin(time*24.412+Math.sin(time*31))>.795&&Math.sin(time*4.33)>.8)?.23:1+.048*Math.sin(83*time)
   if(w.steady)neon=1
   lamp(0,0xff0b6c,-1.068,1.823,-1.952,2.23*neon,3.84)
   lamp(1,0x168fff,1.052,1.87,-1.943,2.83*neon,3.83)
   lamp(2,0xff8a18,-.35,1.86,-2.076,.37,1.87)
   lamp(3,0x11fe9d,.35,1.85,-2.074,.41*neon,2.093)
   beam.set(1.21,1.57,2.36)
  }else if(!well){
   if(z<14.37){
    lamp(0,0x98dfff,1.51,4.114,10.94,f.filmPlaced?1.11:1.45,3.1)
    lamp(1,0xffc887,-.004,4.435,10.129,.45,1.89)
    if(f.lampsLit)for(let i=0;i<2;i++)lamp(2+i,0xff6521,(i-.5)*1.69,3.88,12.54,1.35,2.46)
    beam.set(1.19,4.49,7.711)
   }else{
    lamp(1,0xff5e1a,.91,3.856,14.884,.28,1.6)
    beam.set(-1.185,4.52,14.519)
   }
  }
  if(lantern){
   let pos=V(hand.rig.position.x*.86,hand.rig.position.y-.205,-.377).applyQuaternion(camera.quaternion).add(camera.position)
   pos.x=clamp(pos.x,-.78,.78);pos.z=clamp(pos.z,13.73,18.34)
   lamp(0,0xff9b43,pos.x,pos.y,pos.z,(roof?1.32:2.97)*(w.steady?1:.96+.04*Math.sin(time*9)+.028*Math.cos(time*17.6)),4.89,1.72)
   common.uLantern.value.copy(pos);common.uLanternPower.value=.93
  }
  return {roof,well,inside,lantern}
 }
 function environment(zone){
  if(!zone){common.uRoomMix.value=0;return}
  if(!probes[zone]){
   let rt=new T.WebGLCubeRenderTarget(128,{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
   let cc=new T.CubeCamera(.093,9,rt)
   cc.position.set(...(zone==='stall'?[.11,1.216,-.998]:[.684,4.22,10.32]))
   common.uRoomMap.value=null;common.uRoomMix.value=0
   cc.update(r,scene);probes[zone]=rt
  }
  common.uRoomMap.value=probes[zone].texture;common.uRoomMix.value=.79
 }
 const glass=[]
 for(let room of Object.values(w.rooms))room.traverse(o=>{if(o.material?.transmission)glass.push(o)})
 // Upload the other rooms and compile the shadow/light combinations while the loader is on screen.
 // The tiny offscreen passes do not advance gameplay or move any puzzle mechanism.
 async function warmup(frame){
  const pos=camera.position.clone(),rot=camera.quaternion.clone(),far=camera.far
  const before=w.state.flags,ft=w.state.roofTime
  const tiny=new T.WebGLRenderTarget(96,60,{type:post.target.texture.type,samples:post.target.samples})
  const poses=[
    [.63,1.6,1.35,-.29,1.03,-1.91,28],
    [.216,1.6,-.965,0,1.08,2.38,28],
    [-.48,2.24,3.72,-.431,4.5,7.82,28],
    [-.48,4.3,8.41,0,3.97,11.2,28],
    [1.02,4.23,11.5,-.42,3.86,7.922,28],
    [0,4.3,14.29,0,4.1,16.9,41],
    [0,8.2,16.953,0,8.5,18.38,41],
    [0,13.65,16.958,0,14.08,18.38,41],
    [0,19.71,16.958,0,20.14,18.38,41],
    [0,25.66,16.958,0,26.09,18.38,41],
    [0,33.1,17.74,0,32.7,18.51,41],
    // With the door open the moving lamp and sun can both cast shadows.
    [0,33.1,17.87,0,33.43,21.96,1200],
    [0,33.1,20.951,.51,34.51,24.44,1200],
    [0,33.1,21.8,0,32.94,18.33,1200]
  ]
  try{
   for(const [x,y,z,tx,ty,tz,range] of poses){
    w.state.flags={...before,lanternLit:z>=13,roofDoor:range===1200}
    w.state.roofTime=7.52
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.far=range
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    toggleRooms();w.update(0,0);lights(0)
    if(z===8.41||z===1.35){
     let list=glass.filter(o=>o.visible)
     for(let o of list)o.visible=false
     environment(z===8.41?'clinic':'stall')
     for(let o of list)o.visible=true
    }else environment(null)
    r.setRenderTarget(tiny);r.render(scene,camera)
    r.setRenderTarget(null)
    await frame()
   }
  }finally{
   r.setRenderTarget(null);tiny.dispose()
   w.state.flags=before;w.state.roofTime=ft
   camera.position.copy(pos);camera.quaternion.copy(rot)
   camera.far=far;camera.updateProjectionMatrix();camera.updateMatrixWorld()
   toggleRooms()
  }
 }
 function render(t,dt,settings={}){
  r.info.reset()
  camera.updateMatrixWorld()
  const {roof,well,inside,lantern}=lights(t)
  let {y,z}=camera.position,zone=(!well)?(z<3.75?'stall':z>6.63&&z<13.82?'clinic':null):null
  let inStall=zone==='stall'&&z<2.63
  let far=roof&&w.rooms.roof.visible?1200:well?41:28
  if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix()}
  plane.off();steel.off()
  let shown=[]
  for(let o of glass)if(o.visible){o.visible=false;shown.push(o)}
  r.shadowMap.autoUpdate=false
  environment(zone)
  if(zone){
   let low=w.quality==='low',period=low?.205:w.quality==='balanced'?.102:.043
   let d=camera.getWorldDirection(V())
   if(d.y<.28)plane.update(camera,inStall?0:zone==='clinic'?2.7:null,t,period,dirty)
   if(inStall&&d.z<.44&&d.y<.43)steel.update(camera,.905,t,period*1.21,dirty)
  }
  for(let o of shown)o.visible=true
  r.shadowMap.autoUpdate=true
  dirty=false
  r.setRenderTarget(post.target);r.render(scene,camera)
  let exposure=(settings.exposure??1)*(roof?.92:well?1.18:1.18)
  post.show(camera,t,w.quality,exposure,beam,roof?.42:1)
  frames++
 }
 return {render,resize,lights,toggleRooms,post,hand,warmup,refresh:()=>{dirty=true},get scale(){return pixelScale}}
}
