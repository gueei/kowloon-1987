import * as T from 'three'
import {V,clamp,smooth,lerp,visible,getBounds} from './world.js'
import {physics,STANDING,LOW,levelHeight} from './collision.js'
const PI=Math.PI,H=PI/2,delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const angle=(x,z)=>Math.atan2(-x,-z)
export function makePlayer(w,camera,api,saved){
 const world=physics(w),state=w.state
 let p=V(.698,0,1.443),yaw=.302,pitch=-.178,crouch=false,eye=1.6,roof=false,snap=false
 if(camera.aspect<.75){p.set(.16,0,1.665);yaw=.042;pitch=-.141}
 let keys=new Set(),stick={x:0,y:0},v=V(),climb=null,heading=null,path=null,follow=false,activeFlight=false,walking=0
 let ray=new T.Raycaster(),mouse=new T.Vector2(),hotspots=[],hitz=[],viewDirection=V(),stepPhase=0,drawDistance=0
 const fov=()=>{
  let free=api.fov()+(camera.aspect<.94?Math.min(17,(.94-camera.aspect)*37):0)
  return snap?Math.max(free,Math.min(111,Math.atan(.584/camera.aspect)*360/PI)):free
 }
 if(saved){
  p.fromArray(saved.p);yaw=saved.yaw;pitch=saved.pitch;crouch=saved.crouch;roof=saved.roof;snap=saved.snap||false
  p.y=levelHeight(p.z,roof);eye=crouch?.685:1.6
 }
 camera.rotation.order='YXZ'
 let departure=null,wallView=null
 function loc(){
  if(climb)return 'Light-well'
  if(roof)return Math.abs(p.x)<1.22&&p.z<18.51&&p.z>15.97?'Upper Landing':'Rooftop'
  return p.z<2.53?'Noodle Stall':p.z<7.47?'Tiled Stair':p.z<13.57?'Dental Clinic':p.z<16.23?'Incense Room':'Light-well'
 }
 const groupOf=()=>roof?'roof':p.z<2.56?'stall':p.z<7.41?'steps':p.z<13.56?'clinic':p.z<16.19?'back':'well'
 function saveState(){
  if(climb)return climb.save
  return {p:p.toArray(),yaw,pitch,crouch,roof,snap}
 }
 function height(){return crouch?LOW:STANDING}
 function stop(){keys.clear();stick.x=stick.y=0;v.set(0,0,0)}
 function point(id){
  let o=w.hots[id]
  if(!o)return null
  if(o.point)return o.obj.localToWorld(V(...o.point))
  if(!o.anchor)o.anchor=o.obj.worldToLocal(getBounds(o.obj,false).getCenter(V()))
  return o.obj.localToWorld(o.anchor.clone())
 }
 function available(id){
  return w.hots[id]&&visible(w.nodes[id])&&api.live(id)&&!(id==='rope'&&!state.flags.hatch)
 }
 function getId(obj){
  for(let a=obj;a;a=a.parent)if(a.userData.hot)return roof&&a.userData.hot==='rope'?'descend':a.userData.hot
  return null
 }
 function rays(){
  hitz.length=0
  for(let g of Object.values(w.rooms)){
   if(!g.visible||g===w.rooms.roof&&p.z<18.13&&Math.abs(p.x)<1.08)continue
   g.traverseVisible(o=>{
    if(!o.isMesh||o.userData.fx||o.material?.transparent&&o.material.opacity<.22)return
    if(o.geometry?.attributes?.position?.count>52000&&g===w.rooms.roof&&!getId(o))return
    if(o.userData.noHit)return
    o.raycast(ray,hitz)
   })
  }
  if(!hitz.length)return null
  let first=hitz[0]
  for(let h of hitz)if(h.distance<first.distance)first=h
  return first
 }
 function clearSight(id,from,tgt){
  let dir=tgt.clone().sub(from),d=dir.length()
  ray.set(from,dir.normalize());ray.far=d+.012;ray.near=.016
  let h=rays()
  if(!h||h.distance>d-.059)return true
  let seen=getId(h.object)
  if(id===seen)return true
  if(seen&&w.nodes[seen]?.getObjectById(w.nodes[id]?.id)&&d-h.distance<.251)return true
  return false
 }
 function targets(){
  camera.updateMatrixWorld()
  let from=camera.position,list=[]
  for(let {id,obj,small} of Object.values(w.hots)){
   if(!available(id))continue
   const t=point(id),d=t.distanceTo(from)
   if(d>5.82||d<.073)continue
   const ndc=t.clone().project(camera)
   if(ndc.z>1||ndc.z< -1||Math.abs(ndc.x)>.984||Math.abs(ndc.y)>.96)continue
   list.push({id,t,d,x:(1+ndc.x)*innerWidth*.5,y:(1-ndc.y)*innerHeight*.5,small})
  }
  return list
 }
 function pick(x=innerWidth/2,y=innerHeight/2,touch=false){
  if(climb||activeFlight)return null
  mouse.set(x/innerWidth*2-1,1-y/innerHeight*2)
  ray.setFromCamera(mouse,camera);ray.far=5.8;ray.near=.025
  const h=rays(),id=h?getId(h.object):null
  // Resolve very small exposed handles and keys before large parent assemblies.
  const candidates=targets().map(o=>({...o,dist:Math.hypot(x-o.x,y-o.y)})).filter(o=>o.dist<(touch?28:13)+(o.small?9:0)).sort((a,b)=>a.dist-b.dist)
  for(let o of candidates){
   if(h&&o.d>h.distance+.229&&!clearSight(o.id,camera.position,o.t))continue
   if(o.small||!id||o.dist<7)return {...o,point:o.t}
  }
  if(id&&available(id))return {id,d:h.distance,point:h.point}
  return null
 }
 function align(a,b=0,time=.35,then){
  heading={a:yaw,b:pitch,ya:delta(yaw,a),pi:b-pitch,t:0,duration:time,then}
 }
 function go(pos,then,opts={}){
  let route=world.route(p,pos,height(),roof,opts)
  if(!route){api.notify('No clear path. Move around the obstruction.');return false}
  stop();heading=null;path={route,then,elapsed:0};return true
 }
 function approach(h,force=false){
  if(!h||climb||activeFlight)return
  let id=h.id,tar=h.point||point(id)
  if(!available(id))return
  stop();path=null;heading=null
  function examine(){if(available(id))api.inspect(id)}
  let wish=force||snap,reach=w.hots[id].reach||1.97
  if(!wish&&h.d<reach){examine();return}
  let target=h.alternate?tar:point(id)
  if(!target||target.distanceTo(tar)>.85)target=tar
  let needLow=['trowel','cabinetKey','phoenix'].includes(id)
  if(needLow&&!crouch)setCrouch(true)
  const finish=()=>{
   let t=target.clone().sub(camera.position)
   align(angle(t.x,t.z),Math.atan2(t.y,Math.hypot(t.x,t.z)),.24,examine)
  }
  if(h.d<1.09&&wish){finish();return}
  const limit=wish?1.19:1.46
  // Don't walk behind a drawer front or gate lattice when approaching a visible clue.
  let visibleFrom=q=>clearSight(id,V(q.x,levelHeight(q.z,roof)+(crouch?.679:1.6),q.z),target)
  let route=world.route(p,target,height(),roof,{range:limit,prefer:.88})
  if(route?.length&&!visibleFrom(route.at(-1))){
   route=world.route(p,target,height(),roof,{range:Math.max(limit,1.66),prefer:1,accept:visibleFrom})
  }
  if(route){stop();heading=null;path={route,then:finish,elapsed:0}}
  else if(h.d<reach+.21||clearSight(id,camera.position,tar))finish()
  else api.notify('Move until you can see the object clearly.')
 }
 function setCrouch(on){
  if(climb||activeFlight)return
  if(!on&&world.test(p.x,p.z,STANDING,roof)){
   api.notify('There is too little headroom to stand here.');return
  }
  crouch=on;api.crouch(crouch)
 }
 function manual(){
  if(activeFlight){follow=false;activeFlight=false;departure=null;api.follow(false)}
  path=null;heading=null;wallView=null
 }
 function look(dx,dy){
  if(climb)return
  manual()
  yaw-=dx;pitch=clamp(pitch-dy,-1.565,1.565)
 }
 const wallIndex=()=>wallView?.room===groupOf()?wallView.idx:((Math.round(-yaw/H)%4)+4)%4
 function wallName(){
  let idx=wallIndex()
  return ({
   stall:['Counter','Pipes','Gate','Altar'],clinic:['Stair','Cabinets','Guan Yu','Birdcages'],
   back:['Clinic','Incense','Hatch','Lantern'],well:['Hatch','Pipework','Rope','Vent'],
   steps:['Downstairs','Handbills','Upstairs','Handrail'],roof:['Rope landing','East','Roof door','West']
  })[groupOf()]?.[idx]
 }
 // Stand across the room from each wall so even a portrait screen can show its clues.
 // Each position is reached using the same obstacle-avoiding path as a tapped object.
 const views={
  stall:[[.016,1.46,-.178],[-1.176,-.01,-.178],[-.147,-.983,-.158],[1.091,.095,-.19]],
  clinic:[[-.63,11.36,-.152],[-1.15,9.91,-.209],[.179,8.866,-.165],[1.411,10.255,-.123]],
  back:[[0,15.58,-.219],[-.497,14.908,-.398],[.015,14.234,-.243],[.447,14.58,-.201]]
 }
 function turn(side){
  if(climb)return
  let idx=(wallIndex()+side+4)%4,room=groupOf()
  manual();stop()
  let view=snap?views[room]?.[idx]:null
  if(view){
   if(crouch&&!world.test(p.x,p.z,STANDING,roof))setCrouch(false)
   let [x,z]=view
   let route=world.route(p,{x,z},height(),roof,{range:.25,prefer:0})
   if(route){
    if(world.walkable(route.at(-1)||p,{x,z},height(),roof))route.push({x,z})
    path={route,elapsed:0}
   }
  }
  wallView={room,idx}
  align(-idx*H,view?.[2]??(room==='roof'?(idx===0?-.91:idx===2?-.49:-.12):room==='well'?-.365:-.178),.48)
 }
 function snapMode(on){
  snap=on;stop();manual();api.snap(on)
  if(on)turn(0)
 }
 function facingDoors(){
  let a=groupOf(),u=[]
  const open=id=>state.flags[id]&&w.motions.get(id)?.v>=.95
  const add=(title,x,y,z,tx,tz,yaw,yoff=0)=>u.push({id:'route-'+title,title,t:V(x,y,z),go:()=>{
   if(crouch)setCrouch(false)
   wallView=null
   go({x:tx,z:tz},()=>{
    if(snap&&views[groupOf()]){
     wallView={room:groupOf(),idx:yaw===PI?2:0}
     turn(0)
    }else align(yaw,-.134,.59)
   },{range:.235,prefer:.06})
  }})
  if(open('gate')){
   if(a==='stall'||a==='steps')add('Go upstairs',-.455,1.57+Math.max(0,(p.z-2.81)*.72),Math.max(2.74,p.z+1),-.44,8.01,PI)
   if(a==='clinic'||a==='steps')add('Return to the stall',-.454,Math.min(4.14,1.53+Math.max(0,(p.z-3.2)*.72)),Math.min(7.23,p.z-1),-.458,1.92,0)
  }
  if(a==='clinic'&&open('shrine'))add('Enter incense room',0,3.84,13.72,-.12,14.57,PI)
  if(a==='back'){
   add('Return to clinic',0,3.92,13.5,0,12.54,0)
   if(open('hatch'))add('Enter light-well',-.037,4.1,16.336,-.136,16.86,PI)
  }
  if(a==='well')add('Return to burner',0,4,16.14,0,15.104,0)
  if(roof&&open('roofDoor')&&loc()==='Upper Landing')add('Step onto roof',0,32.97,18.57,0,19.67,PI)
  return u
 }
 function markers(){
  let entries=targets().filter(o=>!o.id.match(/^(stall-|clinic-)/)&&o.d<5.47&&clearSight(o.id,camera.position,o.t))
  // If the centre of a broad prop is masked, try a visible part of its actual mesh.
  for(let [id,obj] of Object.entries(w.hots)){
   if(!obj.edges||!available(id)||entries.some(e=>e.id===id))continue
   for(let q of obj.edges){
    let t=obj.obj.localToWorld(V(...q)),dir=t.clone().sub(camera.position),d=dir.length()
    if(d>5.47||d<.065)continue
    let n=t.clone().project(camera)
    if(n.z< -1||n.z>1||Math.abs(n.x)>.951||Math.abs(n.y)>.947)continue
    ray.set(camera.position,dir.normalize());ray.near=.02;ray.far=d+.133
    let h=rays()
    if(!h||getId(h.object)!==id)continue
    entries.push({id,t,point:h.point,alternate:true,d:h.distance,x:(n.x+1)*innerWidth/2,y:(1-n.y)*innerHeight/2})
    break
   }
  }
  for(let o of entries)o.select=()=>approach(o,true)
  for(let h of facingDoors()){
   let t=h.t.clone().project(camera)
   if(t.z<1&&t.z>=-1&&Math.abs(t.x)<.99&&Math.abs(t.y)<.97)entries.unshift({id:h.id,x:(t.x+1)*innerWidth*.5,y:(1-t.y)*innerHeight*.5,title:h.title,select:h.go})
  }
  return entries
 }
 function startClimb(sign,staged=false){
  if(climb)return
  // Board the rope from the opening, even if selected from across the incense room.
  const grip=sign>0?{x:-.038,z:16.903}:{x:-.03,z:17.81}
  if(!staged&&Math.hypot(grip.x-p.x,grip.z-p.z)>.242){
   if(crouch)setCrouch(false)
   go(grip,()=>startClimb(sign,true),{range:.137,prefer:.04})
   return
  }
  const was=saveState()
  stop();manual();crouch=false;api.crouch(false)
  climb={sign,save:was,from:p.clone(),t:0,a:yaw,b:pitch,seconds:sign===1?14:7.25}
  api.climbing(true,0)
 }
 function beginFlight(replay=false){
  if(!roof)return
  stop();path=null;heading=null
  if(replay){p.set(0,31.5,19.583);yaw=PI;pitch=.144}
  if(crouch)setCrouch(false)
  departure={x:p.x,z:p.z}
  state.roofTime=0;state.flags.escaped=true;state.endingSeen=false
  activeFlight=true;follow=true;snap=false;api.snap(false);api.follow(true)
  api.save()
 }
 function updateClimb(dt){
  const step=climb;step.t+=dt
  let f=clamp(step.t/step.seconds),up=step.sign>0
  let t=up?clamp((f-.053)/.87):clamp((f-.168)/.755)
  if(!up)t=1-t
  const openRail=up?f>.83&&f<.98:f<.204
  w.setMotion('liftRail',openRail)
  let y=2.7+28.8*t,z=16.958
  const dest=V(-.031+.057*smooth(clamp((t-.959)/.04)),y,z)
  if(t>.98){let a=smooth((t-.98)/.02);dest.z+=a*.346}
  if(t<.036)dest.z=16.903+t/.036*.055
  let blend=smooth(clamp(up?f/.074:(f-.062)/.106))
  p.copy(step.from).lerp(dest,blend)
  yaw=step.a+delta(step.a,PI)*blend
  pitch=lerp(step.b,lerp(up?.27:-.18,up?-.49:-.304,smooth(clamp((f-.882)/.118))),blend)
  if(f>.923){
   p.z=lerp(up?17.304:16.903,up?17.728:16.811,smooth(clamp((f-.923)/.077)))
   if(!up)yaw=PI*(1-smooth(clamp((f-.923)/.077)))
  }
  if(!w.steady)p.x+=.012*Math.sin(t*56)
  camera.position.set(p.x,p.y+1.6+(w.steady?0:Math.sin(t*104)*.019),p.z)
  camera.rotation.set(pitch,yaw,0)
  let count=clamp(Math.floor((t*28.8-2.93)/6.01)+1,0,4)
  state.recorded=Math.max(state.recorded||0,count);api.climbing(true,count)
  if(f>=1){
   roof=up
   p.set(up?.026:-.031,up?31.5:2.7,up?17.728:16.81)
   climb=null;eye=1.6;api.climbing(false,count);world.refresh()
   api.save()
  }
 }
 function update(dt,anim=false){
  let start=p.clone()
  if(anim)world.refresh()
  if(climb){updateClimb(dt);return start.distanceTo(p)}
  let forward=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-stick.y
  let right=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stick.x
  if(!snap){
   forward+=(keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0)
   right+=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0)
  }
  if(forward||right)manual()
  if(heading){
   let h=heading
   h.t+=dt
   let a=smooth(clamp(h.t/h.duration))
   yaw=h.a+h.ya*a;pitch=h.b+h.pi*a
   if(a>=1){heading=null;h.then?.()}
  }
  let speed=(crouch?.998:keys.has('ShiftLeft')?2.47:1.74)
  if(activeFlight&&departure&&state.roofTime<2.09){
   const u=smooth(clamp(state.roofTime/1.94))
   world.move(p,lerp(departure.x,-.018,u)-p.x,lerp(departure.z,20.92,u)-p.z,height(),roof)
  }else if(path){
   let a=path,next=a.route[0]
   if(!next){path=null;a.then?.()}
   else{
    let x=next.x-p.x,z=next.z-p.z,len=Math.hypot(x,z)
    let dist=Math.min(len,dt*2.12),dx=x*dist/(len||1),dz=z*dist/(len||1)
    let moved=world.move(p,dx,dz,height(),roof)
    a.elapsed+=dt
    if(len<=dist+.0001||moved<.00018){a.route.shift()}
    if(a.elapsed>10)path=null
   }
  }else{
   let mag=Math.max(1,Math.hypot(forward,right))
   let dx=(right*Math.cos(yaw)-forward*Math.sin(yaw))*speed/mag
   let dz=(-right*Math.sin(yaw)-forward*Math.cos(yaw))*speed/mag
   v.x=lerp(v.x,dx,1-Math.exp(-dt*24));v.z=lerp(v.z,dz,1-Math.exp(-dt*24))
   world.move(p,v.x*dt,v.z*dt,height(),roof)
  }
  let dist=p.distanceTo(start)
  stepPhase+=dist*8.18;walking=lerp(walking,Math.min(1,dist/(dt*1.31+.000001)),1-Math.exp(-dt*9))
  eye=lerp(eye,crouch?.679:1.6,1-Math.exp(-dt*12))
  camera.position.set(p.x,p.y+eye+(w.steady?0:Math.sin(stepPhase)*.018*walking),p.z)
  if(roof&&p.z>18.65&&state.roofTime<0)beginFlight()
  let targetFov=fov()
  if(state.roofTime>=0){
   let t=state.roofTime
   if(w.jet){let jet=w.jet.getWorldPosition(V());state.jetPos=jet
    if(follow&&t>=0){
     let dir=jet.clone().sub(camera.position)
     let a=angle(dir.x,dir.z),b=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
     const land=smooth(clamp((t-9.93)/3.19))
     a+=delta(a,PI+.249)*land;b=lerp(b,-.021,land)
     yaw+=delta(yaw,a)*(1-Math.exp(-dt*(t>7?13:5)))
     pitch=lerp(pitch,b*(t<7?.936:1),1-Math.exp(-dt*10))
     targetFov-=16*smooth(clamp(t/2.4))*(1-smooth(clamp((t-5.98)/2.38)))
    }
   }
   if(t>13.27&&follow){follow=false;activeFlight=false;departure=null;api.follow(false)}
   if(t>13.39&&!state.endingSeen&&roof&&loc()==='Rooftop'){state.endingSeen=true;api.end();api.save()}
  }
  if(Math.abs(camera.fov-targetFov)>.01){camera.fov=lerp(camera.fov,targetFov,1-Math.exp(-dt*7));camera.updateProjectionMatrix()}
  camera.rotation.set(pitch,yaw,0);camera.updateMatrixWorld(true)
  return dist
 }
 function teleport(x,z,a,b=-.19,top=false,low=false){
  p.set(x,levelHeight(z,top),z);yaw=a;pitch=b;roof=top;crouch=low;eye=low?.679:1.6;stop();manual();update(0,true)
 }
 if(roof&&state.roofTime>=0&&state.roofTime<13.27&&!state.endingSeen){
  activeFlight=follow=true;api.follow(true)
 }
 camera.fov=fov();camera.updateProjectionMatrix();update(0)
 return {p,keys,stick,world,point,available,clearSight,pick,targets,markers,approach,turn,wallName,snapMode,startClimb,beginFlight,go,align,stop,look,manual,loc,update,saveState,setCrouch,teleport,
  get yaw(){return yaw},get pitch(){return pitch},get roof(){return roof},get climbing(){return !!climb},get crouch(){return crouch},get snap(){return snap},get moving(){return !!path||!!heading||walking>.19},get follow(){return activeFlight}}
}
