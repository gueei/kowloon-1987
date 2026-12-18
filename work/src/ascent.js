import * as T from 'three'
import {V,group,rng,tex,dynamic,clamp} from './world.js'
import {wall,slab,block,paintSign,script,notice,electric,fluorescent} from './architecture.js'
const pi=Math.PI,half=pi/2,rand=rng(317)
function kit(w){
 const b=w.mat(0xae7833,'brass'),g=w.mat(0xe5b257,'gold'),fe=w.mat(0x434641,'iron'),ox=w.mat(0x6e351b,'rust'),c=w.mat(0x858170,'concrete'),bk=w.mat(0x231c16,'rubber'),red=w.mat(0x861f16,'lacquer'),wood=w.mat(0x643821,'wood'),sl=w.mat(0xa1aea6,'zinc'),paper=w.mat(0xf4d69c,'paper'),bamboo=w.mat(0xbc843b,'bamboo')
 return {b,g,fe,ox,c,bk,red,wood,sl,paper,bamboo}
}
function face(w,p,m,x,y,z,r,d,n=20){let o=w.cyl(p,m,x,y,z,r,r,d,n);o.rotation.x=half;return o}
function loop(w,p,m,x,y,z,r,d){let o=w.ring(p,m,x,y,z,r,d);o.rotation.x=half;return o}
export function lanternModel(w,p,held=false){
 const {g,b,fe,red,bk,bamboo}=kit(w)
 const a=group(p)
 const skin=tex(1024,384,(ctx,W,H)=>{
  let grad=ctx.createLinearGradient(0,0,0,H)
  for(let [n,c] of [[0,'#9e1408'],[.22,'#ed6227'],[.5,'#f58432'],[.86,'#e74911'],[1,'#912109']])grad.addColorStop(n,c)
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#ffcd65'
  for(let y of [22,31,H-22,H-31])ctx.fillRect(0,y,W,4)
  for(let j=0;j<4;j++){
   ctx.strokeStyle='#f9b243';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(j*256+128,181,108,115,0,0,pi*2);ctx.stroke()
   script(ctx,j%2?'安':'福',j*256+128,180,176,'#591008',194)
  }
  for(let y=3;y<H;y+=14){ctx.fillStyle='#49190336';ctx.fillRect(0,y,W,2)}
  for(let k=0;k<10015;k++){ctx.fillStyle=rand()>.5?'#58180713':'#fff0c120';ctx.fillRect(rand()*W,rand()*H,rand()*3,1)}
 })
 let pts=[]
 for(let i=0;i<=30;i++){let y=(i/30-.5)*.23;pts.push(new T.Vector2(.062+.042*Math.sin(i/30*pi)**.69+(i%2?.0025:0),y))}
 const body=w.mat(0xffffff,'paper',{map:skin,emissiveMap:skin,emissive:0xffec98,emissiveIntensity:held?2.95:0,side:T.DoubleSide})
 w.mesh(a,body,new T.LatheGeometry(pts,40))
 for(let j=0;j<16;j++){
  let t=j*pi/8
  let path=pts.filter((_,i)=>i%3===0).map(v=>[(v.x+.0015)*Math.sin(t),v.y,(v.x+.0015)*Math.cos(t)])
  w.tube(a,red,path,.00127,4)
 }
 for(let y of [-1,1]){
  w.ring(a,g,0,y*.109,0,.071,.0036)
  w.cyl(a,red,0,y*.121,0,.066,.066,.018,28)
  for(let n of [-1,1])w.ring(a,b,0,y*.121+n*.0075,0,.066,.0029,30)
 }
 w.cyl(a,b,0,.145,0,.043,.054,.034,20)
 w.cyl(a,bk,0,.16,0,.032,.031,.005,16)
 for(let i=0;i<12;i++){
  let n=i/6*pi
  w.ball(a,bk,.049*Math.cos(n),.144,.049*Math.sin(n),.0055,.009,.005,6)
 }
 w.tube(a,fe,[[-.061,.117,0],[-.085,.213,0],[-.065,.269,0],[0,.28,0],[.065,.269,0],[.085,.213,0],[.061,.117,0]],.0042)
 w.line(a,bamboo,[-.041,.28,0],[.041,.28,0],.0105,12)
 w.ball(a,g,0,-.137,0,.012)
 for(let i=0;i<13;i++){
  let d=pi*i*2/13
  w.line(a,red,[0,-.139,0],[Math.sin(d)*.018,-.206-.012*rand(),Math.cos(d)*.014],.0023,5)
 }
 if(held)w.fx('glow',a,0,.004,0,.396,0xff8b16)
 return a
}
export function carry(w,camera){
 const rig=group(camera,.25,-.157,-.459)
 rig.scale.setScalar(.63)
 const lantern=lanternModel(w,rig,true)
 lantern.position.y=-.24
 const hand=group(rig,0,.04,0)
 // Palm behind the wooden grip and four individually curled fingers in front.
 let skin=w.mat(0x9f6040,'paint',{roughness:.63}), nails=w.mat(0xc98964,'paint'),sleeve=w.mat(0x1d3939,'cloth'),thread=w.mat(0x998451,'cloth')
 let palm=group(hand,.056,.009,.018)
 w.ball(palm,skin,-.009,.007,.005,.064,.044,.047)
 for(let i=0;i<4;i++){
  let x=.030-i*.023,h=1-i*.045,y=.011-Math.abs(1.5-i)*.006
  let joints=[[x+.026,y+.005,.032],[x+.005,y+.016,-.004],[x,y+.01,-.024],[x-.001,y-.013,-.022],[x+.001,y-.025,.001]]
  for(let k=0;k<4;k++){
   w.line(hand,skin,joints[k],joints[k+1],(.013-k*.00084)*h,10)
   w.ball(hand,skin,...joints[k+1],(.012-k*.00081)*h)
  }
 }
 w.tube(hand,skin,[[.079,.019,.035],[.044,.028,.045],[.016,.006,.042],[-.009,-.011,.03]],.016,12)
 w.ball(hand,skin,-.009,-.011,.03,.016,.015,.015)
 w.ball(hand,nails,-.013,-.01,.044,.009,.007,.002)
 let arm=group(hand,.084,-.008,.044)
 w.line(arm,skin,[0,0,0],[.11,-.048,.112],.041,16)
 w.line(arm,sleeve,[.045,-.015,.043],[.31,-.179,.334],.075,24)
 for(let i=0;i<5;i++){
  let a=.044+i*.008
  w.line(arm,i===1?thread:sleeve,[a,-a*.34,a],[a+.005,-a*.34-.001,a+.005],.077,20)
 }
 const materials=new Map()
 rig.traverse(o=>{
  o.castShadow=false;o.receiveShadow=false;o.raycast=()=>{}
  if(!o.material?.isMeshStandardMaterial)return
  const src=o.material
  if(!materials.has(src)){
   const copy=src.clone()
   copy.onBeforeCompile=shader=>{
    src.onBeforeCompile(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight=max(vec3(.0),outgoingLight-totalEmissiveRadiance)*.0085+totalEmissiveRadiance*.5+diffuseColor.rgb*vec3(.15,.078,.032);
     #include <opaque_fragment>`)
   }
   copy.customProgramCacheKey=()=>src.customProgramCacheKey()+'-sleeve'
   materials.set(src,copy)
  }
  o.material=materials.get(src)
 })
 rig.userData.fx=true
 return {rig,lantern}
}
function lockKey(w,p){
 let a=group(p),{b,g,fe}=kit(w)
 loop(w,a,b,0,.052,0,.026,.006)
 face(w,a,g,0,.028,0,.011,.013)
 w.box(a,b,0,-.018,0,.016,.099,.012,.003)
 for(let i of [0,1,3])w.box(a,g,-.013,-.062+.01*i,.001,.015,.008,.01,.001)
 w.box(a,fe,.003,-.021,.006,.002,.062,.001)
 return a
}
function buildBurner(w,p){
 let {b,g,fe,ox,bk,wood,red,paper}=kit(w)
 let a=group(p)
 for(let s of [-1,1])for(let v of [-1,1])w.box(a,wood,.388*s,.398,.147*v,.071,.796,.071,.009)
 for(let v of [.178,.695,.805])w.box(a,v===.805?red:wood,0,v,0,.91,.072,.462,.009)
 w.box(a,b,0,.783,.233,.827,.009,.011)
 w.solid(a,0,.415,0,.921,.852,.476)
 const drawer=group(a,0,.744,.134)
 dynamic(drawer)
 w.box(drawer,red,0,.021,.095,.568,.089,.048,.005)
 w.box(drawer,wood,0,-.003,-.035,.522,.022,.27)
 for(let s of [-1,1])w.box(drawer,b,s*.272,.021,-.035,.016,.074,.268)
 face(w,drawer,g,0,.021,.13,.022,.025)
 loop(w,drawer,b,0,-.006,.141,.021,.004)
 const key=lockKey(w,drawer)
 key.position.set(0,.023,.015);key.rotation.x=-half;key.rotation.z=.42
 w.hot('hatchKey',key,{small:true})
 w.motion('burner',t=>{drawer.position.z=.135+t*.319;key.parent.userData.keyShowing=t>.45})
 w.solid(drawer,0,.018,0,.57,.089,.28)
 let cen=group(a,-.128,.859,.03)
 w.hot('burner',cen,{point:[0,.131,.013]})
 w.mesh(cen,b,new T.LatheGeometry([[0,0],[.082,.004],[.124,.039],[.133,.096],[.089,.128],[.124,.156],[.1,.159],[.076,.057],[0,.042]].map(p=>new T.Vector2(...p)),32))
 for(let i=0;i<3;i++)w.ring(cen,g,0,.147+i*.005,0,.116+i*.004,.0036,32)
 for(let s of [-1,1])loop(w,cen,b,s*.13,.132,.006,.046,.009)
 const ash=w.mat(0x8c8069,'dirt')
 w.cyl(cen,ash,0,.14,0,.102,.09,.017,32)
 for(let i=0;i<21;i++){
  let x=(rand()-.5)*.143,z=(rand()-.5)*.091,H=i<4?.276+.066*rand():.02+rand()*.066
  w.line(cen,i<4?ox:bk,[x,.146,z],[x*1.43,.146+H,z*1.55],.0028,6)
  if(i<4){
   let light=w.mat(0x5a311b,'plain',{emissive:0xff5111,emissiveIntensity:3.5})
   w.ball(cen,light,x*1.43,.146+H,z*1.55,.0038)
   if(i<2)w.fx('smoke',cen,x*1.43,.148+H,z*1.55,.92)
  }
 }
 for(let i=0;i<50;i++){
  w.ball(a,ash,(rand()-.5)*.31-.126,.844,.08+rand()*.13,.002+rand()*.01,.001,.001+rand()*.007,6)
 }
 const cards=group(a,.197,.859,.024,.15)
 for(let j=0;j<9;j++){
  let slip=group(cards,.015*rand(),j*.0045,rand()*.009,rand()*.075)
  w.box(slip,paper,0,0,0,.161,.004,.211)
  w.box(slip,g,0,.0021,-.025,.096,.0006,.094)
  w.box(slip,red,0,.0022,.068,.072,.0007,.014)
 }
 w.hot('joss',cards,{title:'Gold joss paper',note:'A square of foil glints on each sheet. The paper smells of sandalwood.'})
 return a
}
function hingedDoor(w,parent,rooftop=false){
 const {b,g,fe,ox,c,bk,sl,red,wood}=kit(w)
 const id=rooftop?'roofDoor':'hatch',width=rooftop?1.18:1.071,H=rooftop?2.093:2.008
 // Door surface facing -Z. +X jamb pivot swings out towards +Z.
 let hinge=group(parent,width*.5,.009,0),door=group(hinge,-width*.5,0,0,pi)
 dynamic(hinge)
 let paint=w.mat(rooftop?0x415e54:0x38463f,'paint')
 w.box(door,paint,0,H*.5,0,width,H,.058,.005)
 for(let s of [-1,1]){
  w.box(door,fe,s*(width*.5-.028),H*.5,0,.058,H,.088,.006)
  w.box(door,ox,0,.044+(H-.088)*(s*.5+.5),0,width,.061,.089,.004)
  for(let j=0;j<5;j++){
   let y=.156+j*.407
   w.box(door,j%2?fe:sl,0,y,s*.033,width-.038,.051,.022,.004)
   for(let v of [-1,1])face(w,door,ox,v*width*.41,y,s*.049,.012,.018,8)
  }
  for(let j=0;j<5;j++)w.box(door,sl,0,1.659+j*.043,s*.04,width*.56,.036,.035).rotation.x=.423
  for(let i=0;i<67;i++)w.box(door,ox,(rand()-.5)*width*.91,.072+rand()**2*1.84,s*.029,.004+rand()**3*.081,.011*rand(),.002)
  w.tube(door,sl,[[.276,.93,.039*s],[.27,.94,.102*s],[.27,1.087,.102*s],[.27,1.1,.04*s]],.017,9)
 }
 for(let t of [.218,1.071,1.831]){
  w.cyl(door,ox,-width*.5,t,-.043,.023,.023,.155,10)
  w.box(door,fe,-width*.424,t,-.051,.159,.088,.02)
 }
 paintSign(w,door,0,1.414,.044,.582,.191,rooftop?'天　台':'天　井',rooftop?'#e5cf98':'#163e37',rooftop?'#992713':'#f3deb7')
 if(!rooftop){
  let pad=group(door,.422,.976,.082)
  dynamic(pad)
  w.box(pad,fe,0,.064,-.019,.208,.051,.053,.005)
  loop(w,pad,sl,0,.058,.014,.033,.009)
  w.box(pad,b,0,0,.017,.118,.091,.064,.011)
  face(w,pad,g,0,.005,.053,.024,.019)
  face(w,pad,bk,0,.006,.065,.008,.006)
  w.box(pad,bk,0,-.005,.066,.007,.022,.003)
  w.motion('hatch',t=>{pad.position.y=.976-t*.24;pad.rotation.z=t*1.4;pad.visible=t<.4})
 }else{
  let pad=group(door,.369,1.092,.089)
  w.box(pad,b,0,0,0,.259,.347,.067,.017)
  w.box(pad,bk,0,.118,.035,.212,.061,.007)
  for(let i=0;i<4;i++){
   let x=(i%2-.5)*.104,y=.02-Math.floor(i/2)*.108
   face(w,pad,fe,x,y,.053,.046,.033)
   const map=tex(128,128,c=>{c.fillStyle='#d3af6a';c.fillRect(0,0,128,128);script(c,String(i+1),64,65,88,'#151913',101,'Condensed')})
   w.panel(pad,w.mat(0xffffff,'plain',{map}),x,y,.071,.055,.055)
  }
  w.hot('roofLock',pad,{point:[0,0,.063],small:true})
 }
 w.hot(id,door,{point:[.182,1.058,.087]})
 w.solid(door,0,H*.5,0,width,H,.101)
 w.solid(door,.278,1,0,.048,.19,.237)
 w.motion(id,t=>{hinge.rotation.y=t*(rooftop?1.77:1.576)})
}
export function backRoom(w,root){
 let {b,g,ox,fe,wood,sl,red,c,bk}=kit(w),D=2.71,W=2.67,h=2.54
 let m=w.materials.finish('stair-wall','wall',[.65,1])
 slab(w,root,w.materials.finish('mosaic','wall',[2,2.1],.6),0,0,D*.5,W,D)
 w.box(root,c,0,-.077,D*.5,W,.151,D)
 slab(w,root,w.materials.finish('ceiling-wall','ceiling',[1,1]),0,h,D*.5,W,D,null,false)
 let left=wall(w,root,-W*.5,0,D*.5,half,D,h,m,[[ -.69,.146,1.45,2.195]])
 let right=wall(w,root,W*.5,0,D*.5,-half,D,h,m)
 wall(w,root,0,0,D,pi,W,h,m,[[-.55,.55,0,2.04]])
 // Return face of the shared party wall. Both rooms have a real opening.
 wall(w,root,0,0,.145,0,W,h,m,[[-.61,.61,0,2.18]],.058)
 buildBurner(w,group(right,0,0,.284))
 paintSign(w,right,0,1.791,.029,.711,.201,'香火長明','#91241a','#f6c966')
 let lamp=lanternModel(w,group(left,.34,1.216,.227))
 w.hot('lantern',lamp,{point:[0,0,.02],small:true})
 w.box(left,wood,.34,1.53,.145,.071,.056,.36,.005)
 w.tube(left,fe,[[.34,1.523,.217],[.34,1.491,.224],[.34,1.483,.254],[.34,1.517,.265]],.007,7)
 w.solid(left,.34,1.34,.227,.216,.404,.232)
 for(let x of [-.693,.146])w.box(left,fe,x,1.818,.01,.041,.764,.093)
 for(let y of [1.45,2.195])w.box(left,sl,-.27,y,.015,.881,.046,.102)
 for(let i=0;i<9;i++)w.cyl(left,ox,-.653+i*.096,1.818,.005,.007,.008,.74,8)
 w.solid(left,-.26,1.83,0,.84,.798,.065)
 const pane=w.mat(0xbbcbd6,'glass',{transmission:.9,roughness:.15})
 w.box(left,pane,-.27,1.81,-.065,.779,.712,.012)
 let brick=w.materials.finish('shaft-wall','wall')
 w.panel(left,brick,-.23,1.76,-1.02,3.49,5.11)
 for(let v of [-1,1])w.box(left,c,.896*v,1.54,-.55,.196,4,1.1)
 for(let j=0;j<3;j++)w.cyl(left,fe,-.524+j*.119,1.63,-.71,.037,.037,4)
 w.fx('dust',left,-.11,1.5,.678,1.39,0xe7efff)
 electric(w,root,-.32,2.423,1.46,half,2.59,10)
 for(let v of [-1,1]){
  w.box(root,fe,v*.582,1.037,D-.031,.064,2.087,.134)
  w.line(root,v>0?fe:ox,[v*1.238,0,2.573],[v*1.238,h,2.573],.047)
  w.solid(root,v*1.238,1.23,2.573,.108,2.46,.108)
 }
 notice(w,left,-.597,.982,.011,.339,.458,'天井',['修理中','上落時','小心安全'],'#f2bd7f','#9a2513',.071)
 hingedDoor(w,group(root,0,0,D-.014))
}
export function shaft(w,root){
 const {b,g,fe,ox,c,bk,sl,wood}=kit(w)
 const floor=w.materials.finish('mosaic','wall',[1.58,1.676])
 slab(w,root,floor,0,0,1.145,2.18,2.29)
 const wallMat=w.materials.finish('shaft-wall','wall',[.795,1],1.34)
 const segments=[],airborne=[]
 // A continuous structural liner backs the detailed riser modules, even on a long look down.
 const lining=new T.MeshBasicMaterial({color:0x070705})
 for(let sign of [-1,1]){
  w.box(root,lining,sign*1.233,14.4,1.145,.06,28.8,2.62)
  let bottom=sign===-1?2.88:0
  w.box(root,lining,0,(28.8+bottom)/2,1.145+sign*1.303,2.5,28.8-bottom,.06)
 }
 // Make each storey separate so only the band lit by the hand lantern needs drawing.
 for(let j=0;j<10;j++){
  let t=group(root,0,j*2.88,0)
  t.userData.cullOnly=true
  segments.push(t)
  dynamic(t)
  for(let i of [-1,1]){
   wall(w,t,i*1.09,0,1.145,-i*half,2.29,2.88,wallMat)
   if(i===1||j!==0)wall(w,t,0,0,i===1?2.29:0,i===1?pi:0,2.18,2.88,wallMat)
   w.box(t,c,i*1.015,2.769,1.145,.15,.196,2.29)
  }
  // Stiffening slab lips, iron pipe hangers and inaccessible ventilators.
  for(let k=0;k<7;k++){
   let x=(k%2?-.905:.913)+((k===6||k===2)?.063:0),z=.331+(k%4)*.418+.026*k
   let r=[.071,.024,.05,.015,.042,.08,.031][k]
   w.cyl(t,k%2===0?fe:ox,x,1.44,z,r,r,2.88,9)
   w.cyl(t,k%2===1?fe:ox,x,.26+.236*(k%4),z,r+.012,r+.012,.079,9)
   w.box(t,ox,Math.sign(x)*.97,.26+.236*(k%4),z,.186,.044,.031)
   if(j===0)w.solid(t,x,1.44,z,r*2,2.88,r*2)
  }
  let vent=group(t,(j%2?.41:-.39),1.375,.061)
  w.box(vent,bk,0,0,.005,.862,.67,.108)
  for(let k=0;k<9;k++)w.box(vent,sl,0,.266-.067*k,.066,.811,.046,.11).rotation.x=-.62
  for(let v of [-1,1])w.box(vent,fe,v*.413,0,.014,.064,.688,.21)
  if(j===0)vent.removeFromParent()
  for(let k=0;k<6;k++){
   let r=rand()*.11
   w.tube(t,k%2?bk:ox,[[.673+rand()*.17,.03,.12],[.755,.917,.214+r],[.79,1.416,.111+r],[.616,2.73,.104+r],[.737,2.897,.143]],.009+k*.00073,5)
  }
  if(j>0){
   w.box(t,c,0,.071,2.24,2.12,.151,.175)
   for(let k=0;k<2;k++)w.tube(t,bk,[[-.941,2.33,1.88],[.02,1.98-k*.13,2.09],[.881,2.592,1.948]],.017,6)
   for(let u of [-1,1])w.box(t,ox,u*.82,.128,2.126,.031,.202,.101)
  }
  airborne.push(w.fx('dust',t,.06,1.405,1.29,1.88,0xd4925d))
 }
 w.tick(()=>{
  const y=(w.eye?.y??2.7)-2.7
  for(let i=0;i<segments.length;i++)segments[i].visible=Math.abs(y-(i+.5)*2.88)<5.84
  for(let dust of airborne)dust.visible=!!w.state.flags.lanternLit
 })
 const coir=w.mat(0xaf824f,'bamboo')
 const rope=group(root,.224,0,1.154)
 dynamic(rope);rope.userData.hot='rope'
 w.cyl(rope,coir,0,15.473,0,.0187,.0187,30.946,10)
 const lay=Array.from({length:11},(_,i)=>{
  let piece=dynamic(group(rope,0,i*2.88,0))
  for(let j=0;j<3;j++){
   let path=[]
   let span=i===10?2.145:2.88
   for(let n=0;n<=171;n++){
    let h=span*n/171,v=(i*2.88+h)*41.11+j*pi*2/3
    path.push(V(.015*Math.cos(v),h,.015*Math.sin(v)))
   }
   w.mesh(piece,coir,new T.TubeGeometry(new T.CatmullRomCurve3(path),174,.0093,5))
  }
  return piece
 })
 for(let j=0;j<61;j++){
  let y=.443+j*.505,part=Math.floor(y/2.88)
  for(let n=0;n<3;n++){let a=w.ring(lay[part],coir,0,y%2.88+n*.013,0,.028,.0093,9);a.rotation.z=rand()-.5}
 }
 w.tick(()=>{let y=(w.eye?.y??2.7)-2.7;lay.forEach((part,i)=>part.visible=Math.abs(y-(i+.5)*2.88)<4.34)})
 w.solid(rope,0,15.5,0,.052,31,.052)
 let anchor=group(rope,0,.886,0)
 w.cyl(anchor,coir,0,0,0,.03,.026,.461,11)
 for(let n=0;n<12;n++)w.ring(anchor,sl,0,-.116+n*.021,0,.029,.0037,12)
 w.hot('rope',anchor,{reach:2.71,point:[0,.167,0],small:true})
 // The four metal plates are genuinely in the shaft, in order of ascent.
 for(let i=0;i<4;i++){
  let plate=group(root,-.073,5.22+i*6.01,2.241,pi)
  w.box(plate,fe,0,0,0,.584,.638,.061,.018)
  let map=tex(384,432,(c,a,b)=>{
   c.fillStyle='#d7b361';c.fillRect(0,0,a,b)
   c.strokeStyle='#5a371c';c.lineWidth=9;c.strokeRect(10,10,a-20,b-20)
   script(c,'天台',a*.5,60,56,'#46301b',180)
   script(c,'3142'[i],a*.5,242,309,'#211c16',300,'Condensed')
  })
  w.panel(plate,w.mat(0xffffff,'paint',{map}),0,0,.032,.549,.61)
  for(let d of [-1,1])for(let e of [-1,1])face(w,plate,ox,d*.229,e*.257,.035,.013,.01,7)
 }
}
export function roofHouse(w,p){
 const {fe,b,g,c,bk,ox,sl}=kit(w),shell=w.mat(0x68695a,'concrete')
 const plaster=w.materials.finish('stair-wall','wall',[.73,1])
 const wideRoof=w.materials.finish('shaft-wall','wall',[.75,.99])
 const fl=w.materials.finish('mosaic','wall',[.88,.69],.72)
 const deck=(x,z,width,depth)=>{
  slab(w,p,fl,x,.0008,z,width,depth)
  w.box(p,c,x,-.069,z,width,.134,depth)
 }
 deck(0,-.516,2.441,1.034)
 deck(0,-2.31,2.441,.39)
 for(let i of [-1,1])deck(i*.9,-1.575,.642,1.09)
 wall(w,p,0,0,-.105,pi,2.199,2.56,plaster,[[-.602,.602,0,2.13]],.091)
 wall(w,p,0,0,-2.386,0,2.204,2.56,plaster)
 for(let s of [-1,1]){
  wall(w,p,s*1.096,0,-1.253,-s*half,2.313,2.56,plaster,[],.124)
  w.panel(p,wideRoof,s*1.243,1.28,-1.247,2.54,2.56,s*half)
  w.panel(p,wideRoof,s*.911,1.28,.009,.61,2.56)
  w.box(p,fe,s*.61,1.079,-.072,.057,2.163,.168)
  w.box(p,sl,s*.607,.051,-1.585,.067,.1,1.116)
  for(let z of [-2.135,-1.06]){
   w.cyl(p,fe,s*.629,.47,z,.028,.031,.938,10)
   w.cyl(p,ox,s*.629,.03,z,.066,.066,.053,10)
  }
  for(let y of [.42,.91])w.line(p,fe,[s*.629,y,-2.12],[s*.629,y,-1.033],.023,8)
  w.solid(p,s*.629,.485,-1.58,.059,.945,1.142)
 }
 for(let y of [.42,.91])w.line(p,fe,[-.63,y,-2.12],[.63,y,-2.12],.023,8)
 w.solid(p,0,.484,-2.12,1.263,.947,.051)
 w.panel(p,wideRoof,0,2.351,.009,1.24,.437)
 w.panel(p,wideRoof,0,1.28,-2.54,2.483,2.56,pi)
 w.box(p,shell,0,2.612,-1.24,2.706,.153,2.778,.015)
 w.box(p,fe,0,2.239,-1.316,2.197,.156,.106)
 w.box(p,fe,0,2.191,-1.316,2.204,.088,.248)
 w.box(p,fe,.224,2.207,-1.164,.118,.119,.267,.009)
 face(w,p,sl,.224,2.207,-1.026,.028,.033,8)
 loop(w,p,ox,.224,2.125,-1.136,.074,.013)
 let pipe=group(p,1.34,0,-1.86)
 w.cyl(pipe,ox,0,1.178,0,.056,.059,2.496)
 w.solid(pipe,0,1.178,0,.132,2.395,.131)
 for(let j=0;j<3;j++){
  w.cyl(pipe,fe,0,.371+j*.86,0,.068,.068,.082)
  w.box(pipe,fe,-.061,.371+j*.86,0,.134,.041,.02)
 }
 paintSign(w,p,0,2.329,.034,.864,.253,'小心關門','#18352f','#f3d392')
 notice(w,p,-.892,1.54,.034,.323,.424,'住戶注意',['天台保持清潔','不准棄置雜物'],'#cfba90','#66362b',.06)
 // A steel guard rail borders the upper loading hatch. Its centre grip starts a descent.
 let back=group(p,0,.446,-1.043)
 for(let x of [-.59,.59]){
  w.cyl(back,ox,x,.001,0,.021,.021,.91,10)
  for(let y of [-.38,.4])w.cyl(back,sl,x,y,0,.024,.024,.064,8)
 }
 const bar=dynamic(group(back,-.587,.4,0))
 w.line(bar,sl,[.001,0,0],[1.182,0,0],.024)
 w.line(bar,ox,[.047,-.41,0],[1.138,-.41,0],.018)
 for(let x of [.047,1.138])w.line(bar,ox,[x,0,0],[x,-.41,0],.015)
 face(w,back,b,-.587,.4,.012,.051,.069)
 face(w,back,fe,-.587,.4,.053,.023,.026,6)
 w.solid(bar,.59,-.22,0,1.19,.48,.061)
 for(let x of [.491,.682])w.box(bar,fe,x,-.074,-.013,.022,.15,.016)
 paintSign(w,bar,.59,-.173,.012,.411,.193,'落','#5d160d','#efce84')
 w.motion('liftRail',t=>{bar.rotation.z=t*1.567})
 w.hot('descend',back,{point:[0,.233,.026]})
 hingedDoor(w,group(p,0,0,-.067),true)
}
