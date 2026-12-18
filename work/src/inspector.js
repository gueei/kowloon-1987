import * as T from 'three'
import {V,clamp,rng,group,getBounds,tex} from './world.js'
import {locks} from './story.js'
import {script} from './architecture.js'
const PI=Math.PI,H=PI/2,TAU=2*PI
function paintIcon(c,n,x,y,r,ink='#ecd497'){
 c.save();c.translate(x,y);c.scale(r,r)
 c.lineCap='round';c.lineJoin='round';c.lineWidth=.083;c.strokeStyle=ink;c.fillStyle=ink
 c.beginPath()
 switch(n){
  case 'Fish':
   c.moveTo(-.91,0);c.quadraticCurveTo(-.31,-1,.53,-.09);c.lineTo(.97,-.46);c.lineTo(.89,.44);c.lineTo(.53,.09)
   c.quadraticCurveTo(-.27,.96,-.91,0);c.stroke()
   c.beginPath();c.arc(-.53,-.08,.077,0,TAU);c.fill()
   c.beginPath();c.moveTo(-.28,-.425);c.quadraticCurveTo(.018,0,-.28,.42);c.stroke()
   break
  case 'Coin':
   c.arc(0,0,.816,0,TAU);c.stroke();c.beginPath();c.arc(0,0,.666,0,TAU);c.stroke();c.strokeRect(-.24,-.24,.48,.48);break
  case 'Leaf':
   c.moveTo(-.681,.451);c.quadraticCurveTo(-.97,-.31,.814,-.711);c.quadraticCurveTo(.51,.978,-.61,.49);c.moveTo(-.877,.748);c.lineTo(.384,-.335)
   c.moveTo(.046,-.02);c.lineTo(.297,.011);c.moveTo(-.353,.315);c.lineTo(-.34,.025);c.stroke();break
  case 'Bowl':
   c.moveTo(-.827,-.072);c.lineTo(.827,-.072);c.bezierCurveTo(.612,.88,-.612,.88,-.827,-.072);c.stroke()
   c.beginPath();c.moveTo(-.223,.716);c.lineTo(.223,.716)
   for(let i=-1;i<=1;i++){let u=i*.381;c.moveTo(u,-.258);c.bezierCurveTo(u+.21,-.528,u-.142,-.694,u+.024,-.865)}
   c.stroke();break
  case 'Knot':
   c.save();c.rotate(PI*.25)
   for(let j=0;j<2;j++){
    for(let i of [-1,1]){c.beginPath();c.roundRect(-.66,i*.153-.126,1.32,.252,.14);c.stroke()}
    c.rotate(H)
   }
   c.restore()
   c.beginPath();c.arc(0,-.804,.116,0,TAU);c.stroke()
   for(let i of [-1,0,1]){c.beginPath();c.moveTo(0,.633);c.lineTo(i*.114,.956);c.stroke()}
   break
  case 'Up':
   c.moveTo(0,-.77);c.lineTo(.65,-.076);c.lineTo(.27,-.076);c.lineTo(.27,.753);c.lineTo(-.27,.753);c.lineTo(-.27,-.076);c.lineTo(-.65,-.076);c.closePath();c.fill();break
 }
 c.restore()
}
function lockModel(w,id,root,changed){
 const {mat,box,cyl,panel,mesh,ring}=w,values=w.state.dials[id],def=locks[id]
 const chest=id==='chestL',roof=id==='roofLock',arrow=id==='medicine',moon=id==='moonLock',slider=id==='xray',color=id==='drawer'
 const brass=mat(0xc89546,'brass'),gilt=mat(0xf1bd5b,'gold'),iron=mat(0x35382f,'iron'),ivory=mat(0xf3dca5,'ceramic')
 const base=mat(arrow?0xd2d7c7:color||chest?0x922317:0x254941,arrow?'paint':'lacquer')
 const dark=mat(0x141d1d,'rubber'),chrome=mat(0xd3d7c8,'steel'),bezel=arrow||slider?chrome:brass
 let W=chest?2.18:roof?1.85:3.059,L=chest?1.54:slider?1.69:roof?1.79:1.146
 const batch=group(root)
 const circular=(p,m,x,y,z,r,h,n=48)=>{let q=cyl(p,m,x,y,z,r,r,h,n);q.rotation.x=H;return q}
 const rim=(p,m,x,y,z,r,h,n=48)=>{let q=ring(p,m,x,y,z,r,h,n);q.rotation.x=H;return q}
 let paint=[]
 const enamels=color?[0xff2681,0xffad18,0x16da64,0x208dff].map(tint=>
  mat(tint,'ceramic',{emissive:tint,emissiveIntensity:.25})): []
 paint.push(...enamels)
 function transfer(draw,kind='paint',W=256,H=256,emissive=false){
  let map=tex(W,H,draw);paint.push(map)
  let m=mat(0xffffff,kind,{map,roughness:.46,transparent:true,alphaTest:.25,...(emissive?{emissiveMap:map,emissive:0xffffff,emissiveIntensity:.36}:{})})
  paint.push(m);return m
 }
 function faceMark(p,x,y,z,N,r,ink,bg){
  let m=transfer((c,a,b)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,a,b)}
   paintIcon(c,N,128,128,116,ink)})
  panel(p,m,x,y,z,r,r)
 }
 box(batch,iron,0,0,-.109,W+.044,L+.044,.174,.051)
 box(batch,bezel,0,0,-.058,W+.009,L+.01,.116,.037)
 box(batch,base,0,0,.003,W-.089,L-.089,.033,.029)
 for(let i of [-1,1])for(let j of [-1,1]){
  let x=i*(W/2-.117),y=j*(L/2-.119)
  circular(batch,iron,x,y,.022,.048,.017,14)
  circular(batch,bezel,x,y,.036,.038,.024,12)
  box(batch,dark,x,y,.05,.059,.007,.003).rotation.z=i*j*1.21+x
 }
 const order=['Bowl','Fish','Leaf','Coin']
 let hits=[],slides=[],update=[],motor=Array(6).fill(0),visual=Array(6).fill(0)
 let grid=group(batch)
 if(arrow){
  for(let i of [-1,1]){
   box(grid,iron,i*1.441,0,-.044,.289,.282,.094)
   box(grid,chrome,i*1.406,0,.05,.064,.494,.108,.018)
   box(grid,iron,i*1.461,0,.096,.477,.145,.076,.019)
   box(grid,chrome,i*1.461,0,.13,.466,.12,.041,.014)
  }
 }
 if(roof){
  box(grid,dark,0,.563,.042,1.23,.339,.044,.02)
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.274
   box(grid,iron,x,.563,.07,.229,.289,.021,.012)
   let glyphs=[]
   for(let j=0;j<=4;j++){
    let t=transfer((c,a,b)=>script(c,j?String(j):'–',128,137,222,j?'#ffca6d':'#806644',199,'Condensed'),'plain',256,256,true)
    glyphs.push(panel(grid,t,x,.563,.089,.258,.259))
   }
   update.push(()=>glyphs.forEach((o,j)=>o.visible=j===(values[i]||0)))
  }
 }
 if(slider){
  for(let i=0;i<4;i++){
   let x=(i-1.5)*.655
   let s=group(grid,x,0,0)
   box(s,iron,0,0,.038,.49,1.306,.04,.014)
   box(s,chrome,0,0,.067,.463,1.28,.022,.008)
   box(s,dark,0,0,.084,.126,1.101,.021,.012)
   for(let k=0;k<4;k++){
    let y=(k-1.5)*.281
    box(s,dark,.12,y,.082,.069,.013,.011)
    const l=transfer(c=>script(c,String(k+1),128,128,219,'#222521',194,'Condensed'))
    panel(s,l,-.157,y,.09,.141,.157)
   }
   const sliderKnob=group(s,0,0,.157)
   box(sliderKnob,dark,0,0,-.041,.295,.144,.084,.015)
   box(sliderKnob,ivory,0,0,0,.319,.113,.074,.016)
   box(sliderKnob,mat(0xbf2713,'paint'),0,0,.042,.316,.021,.012)
   for(let j=-1;j<=1;j++)box(sliderKnob,brass,j*.078,0,.048,.003,.095,.004)
   hits.push({x,y:0,i,W:.61,L:1.51});slides.push(sliderKnob)
   visual[i]=values[i];update.push(dt=>{visual[i]+=(values[i]-visual[i])*Math.min(1,dt*23);sliderKnob.position.y=(visual[i]-1.5)*.281})
  }
 }else if(chest){
  for(let i=0;i<6;i++){
   let x=(i%3-1)*.603,y=(.5-Math.floor(i/3))*.574
   let seat=group(grid,x,y,.041)
   box(seat,dark,0,0,0,.55,.535,.039,.014)
   let drum=group(seat,0,0,-.009)
   for(let j=0;j<3;j++){
    let h=group(drum);h.rotation.x=j*TAU/3
    box(h,brass,0,0,.141,.507,.481,.038,.013)
    box(h,mat(0x192921,'lacquer'),0,0,.167,.458,.43,.023,.019)
    faceMark(h,0,0,.182,def.values[j],.385,'#ffd58b')
   }
   hits.push({x,y,i,W:.57,L:.548})
   visual[i]=motor[i]=values[i]
   update.push(dt=>{visual[i]+=(motor[i]-visual[i])*Math.min(1,dt*19);drum.rotation.x=-TAU*visual[i]/3})
  }
 }else{
  for(let i=0;i<4;i++){
   let x=roof?(i%2-.5)*.65:(i-1.5)*.663,y=roof?.073-Math.floor(i/2)*.561:color?-.122:0
   let r=roof?.207:.248
   let bezelGroup=group(grid,x,y,.03)
   if(color)faceMark(bezelGroup,0,.421,.01,order[i],.307,'#ffdf98')
   circular(bezelGroup,dark,0,0,.01,r+.049,.064)
   rim(bezelGroup,bezel,0,0,.039,r+.025,.019)
   let disk=group(bezelGroup,0,0,.073)
   circular(disk,bezel,0,0,0,r,.093)
   for(let a=0;a<32;a++){
    let v=a*TAU/32
    box(disk,iron,r*Math.sin(v),r*Math.cos(v),-.003,.007,.004,.06).rotation.z=-v
   }
   rim(disk,bezel,0,0,.053,r*.82,.021)
   let marks=[]
   if(roof){
    circular(disk,dark,0,0,.049,.158,.014)
    panel(disk,transfer(c=>script(c,String(i+1),128,132,212,'#edc46e',162,'Condensed')),0,0,.058,.265,.265)
   }else if(color){
    for(let enamel of enamels)marks.push(circular(disk,enamel,0,0,.062,.181,.028))
    box(disk,dark,0,r-.021,.052,.023,.042,.007)
   }else if(moon){
    for(let j=0;j<4;j++){
     let m=transfer((c)=>{
      c.fillStyle='#162b2c';c.fillRect(0,0,256,256)
      if(j){c.fillStyle='#ffe6a4';c.beginPath();if(j===2)c.arc(128,128,118,0,TAU);else c.arc(128,128,118,j===1?-H:H,j===1?H:H*3);c.closePath();c.fill()}
     })
     marks.push(mesh(disk,m,new T.CircleGeometry(.181,48),0,0,.063))
    }
   }else{
    circular(disk,ivory,0,0,.055,.199,.033)
    faceMark(disk,0,0,.072,'Up',.388,'#9f170e')
   }
   hits.push({x,y:y+(color?.144:0),i,W:roof?.63:.654,L:roof?.55:color?.99:.746})
   visual[i]=motor[i]=values[i]||0
   update.push((dt,time)=>{
    visual[i]+=(motor[i]-visual[i])*Math.min(1,dt*18)
    if(roof)disk.position.z=(performance.now()-(disk.userData.stamp||-1000)<94)?.036:.073
    else disk.rotation.z=-visual[i]*H
    marks.forEach((o,j)=>o.visible=j===values[i])
    if(moon)for(let q of marks)q.rotation.z=-disk.rotation.z
   })
   hits[i].disk=disk
  }
 }
 function input(i,dir=1,fixed){
  if(roof){if(values.length>=4)values.length=0;values.push(i+1);hits[i].disk.userData.stamp=performance.now()}
  else {values[i]=fixed??((values[i]+dir+def.values.length)%def.values.length);motor[i]+=dir}
  changed();return i
 }
 function hit(u,v,dragIndex=-1){
  const h=hits.find(q=>dragIndex!==-1?q.i===dragIndex:Math.abs(q.x-u)<q.W*.5&&Math.abs(q.y-v)<q.L*.5)
  if(!h)return false
  if(slider){
   let to=clamp(Math.round(v/.281+1.5),0,3)
   if(values[h.i]!==to)input(h.i,1,to)
   return h.i
  }
  return input(h.i)
 }
 const step=(dt,time)=>update.forEach(fn=>fn(dt,time))
 step(1,0)
 return {batch,W,L,slider,step,hit,input,cleanup:()=>{for(let m of paint)m.dispose()}}
}

export function inspector(w,r,worldCamera,onChange){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.001,90)
 const rig=group(scene),centre=group(rig)
 let hit=new T.Raycaster(),onPlane=new T.Plane(V(0,0,1),0)
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 u;void main(){float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));float t=1.-smoothstep(.0,.78,distance(u,vec2(.446,.63)));vec3 c=mix(vec3(.028,.041,.04),vec3(.147,.193,.181),t);gl_FragColor=vec4(c+(n-.5)*.017,1.);}`,depthWrite:false,depthTest:false}))
 bg.renderOrder=-5000;bg.frustumCulled=false;scene.add(bg)
 scene.add(new T.HemisphereLight(0xfff1d9,0xc8e2df,1.149))
 for(let [x,y,z,c,n] of [[-3,6,3,0xffeed2,2.34],[2,-2,3,0xe9f9ff,1.11],[1,3,-3,0x92f5ec,2.51]]){
  let l=new T.DirectionalLight(c,n);l.position.set(x,y,z);scene.add(l)
 }
 let key=null,lock=null,zoom=1,fit=1,size=V(),object=null,home=new T.Quaternion(),moved=false
 let dispose=[]
 function resize(){
  camera.aspect=innerWidth/innerHeight
  let wide=camera.aspect>1.13,usable=Math.max(.305,1-(wide?248:251)/innerHeight)
  if(innerHeight<460)usable=.53
  let halfAngle=Math.tan(camera.fov*PI/360)
  let h=size.y*1.15,wid=size.x*1.18
  fit=Math.max(h/usable,wid/(camera.aspect*(wide?.81:.89)),.011)/(2*halfAngle)+size.z*.51
  camera.position.set(0,0,fit/zoom)
  // Keep the full depth buffer focused on the object, even for a tiny key or a tall phone.
  camera.near=camera.position.z*.023
  camera.far=camera.position.z*4
  camera.clearViewOffset()
  let offset=innerHeight<450?17:Math.min(58,innerHeight*.072)
  camera.setViewOffset(innerWidth,innerHeight,0,offset,innerWidth,innerHeight)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function clear(){
  lock?.cleanup()
  if(lock){
   const geom=new Set()
   lock.batch.traverse(o=>{if(o.geometry&&o.geometry.type==='CircleGeometry')geom.add(o.geometry)})
   for(let g of geom)g.dispose()
  }
  lock=null;key=null;object=null;centre.clear()
  rig.rotation.set(0,0,0);rig.position.set(0,0,0);centre.position.set(0,0,0)
  for(let o of dispose)o.dispose();dispose=[]
 }
 function load(id,whichLock=null){
  clear();key=id;zoom=1;moved=false
  if(whichLock){
   lock=lockModel(w,whichLock,centre,onChange)
   size.set(lock.W,lock.L,.38)
   home.identity();resize();return
  }
  let source=w.nodes[id]
  object=source.clone(true)
  object.visible=true
  const kill=[]
  object.traverse(o=>{
   if(o.userData.fx)kill.push(o)
   if(o.isInstancedMesh){o.instanceMatrix=o.instanceMatrix.clone();dispose.push(o)}
  })
  kill.forEach(o=>o.removeFromParent())
  object.position.set(0,0,0)
  // Assemble against local axes for paper faces, tilting bulkier objects towards the viewer.
  object.rotation.set(0,0,0)
  object.quaternion.identity()
  centre.add(object)
  let rotations={
   jar:[.31,.21],trowel:[.059,-.21],crank:[.33,.31],pot:[.54,.12],strainers:[.52,-.26],block:[.72,-.36],oranges:[.68,.085],
   drawer:[.116,-.09],tray:[.83,.16],chair:[.246,.57],cabinet:[.124,.09],lionA:[.19,.36],lionB:[.29,-.26],altar:[.198,.12],
   offering:[.597,.07],planter:[.49,-.039],burner:[.51,.31],matches:[.39,.24],joss:[.92,.14],
   'clinic-book':[1.19,0],chestL:[.28,.19],chestR:[.33,-.19],bucket:[.463,.29],cub:[.24,.321],
   'clinic-bowl':[.51,-.447],shrine:[.17,.231],lantern:[.16,.28],gate:[.04,-.11],hatch:[.08,.15],roofDoor:[.06,-.13],rope:[.114,.158]
  }
  let ro=rotations[id]||[0,0]
  object.rotation.set(ro[0],ro[1],0,'XYZ')
  object.updateMatrixWorld(true)
  let bounds=getBounds(object)
  if(bounds.isEmpty())bounds=new T.Box3(V(-.25,-.25,-.25),V(.25,.25,.25))
  centre.position.copy(bounds.getCenter(V())).negate();bounds.getSize(size)
  home.copy(rig.quaternion);resize()
 }
 function project(x,y){
  hit.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  return hit.ray.intersectPlane(onPlane,V())
 }
 function touch(x,y,index=-1,dir=1){
  if(!lock)return false
  let p=project(x,y)
  if(!p)return false
  let i=lock.hit(p.x,p.y,index)
  if(dir<0&&i!==false&&!lock.slider){lock.input(i,-1);lock.input(i,-1)}
  return i
 }
 function drag(x,y,pan=false){
  if(!key||lock)return
  if(pan){
   let f=fit*.64/innerHeight/zoom
   rig.position.x=clamp(rig.position.x+x*f,-size.x*.59,size.x*.59)
   rig.position.y=clamp(rig.position.y-y*f,-size.y*.59,size.y*.59)
  }else{
   let n=Math.min(innerWidth,innerHeight)
   rig.rotateOnWorldAxis(V(0,1,0),x*5/n);rig.rotateOnWorldAxis(V(1,0,0),y*5/n)
  }
  moved=true
 }
 function magnify(factor){
  if(!key||lock)return
  zoom=clamp(zoom*factor,.53,Math.min(5.1,fit/Math.max(.01,size.length()*.526)))
  resize()
 }
 function reset(){zoom=1;rig.position.set(0,0,0);rig.quaternion.copy(home);resize()}
 function render(dt,t){
  let u=w.materials.common
  u.uInspection.value=1;u.uRoomMix.value=.72;u.uPlaneMix.value=0;u.uSteelMix.value=0;u.uLanternPower.value=0
  lock?.step(dt,t)
  r.setRenderTarget(null);r.render(scene,camera)
  u.uInspection.value=0
 }
 return {load,clear,render,resize,reset,drag,magnify,touch,project,select:i=>lock?.input(i),get lock(){return lock},get id(){return key}}
}
