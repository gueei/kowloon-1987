import * as T from 'three'
import { V,group,rng,tex,clamp } from './world.js'
const PI=Math.PI,H=PI/2, R=rng(3337)
const dark=0x252725
export const brush='"Kowloon","Ming","PingFang TC",serif'
const serif='"Ming","Kowloon",serif'
export function script(ctx,text,x,y,px,c,limit,face=brush){
 ctx.font=px+'px '+face;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(text,x,y,limit||px*text.length*1.1)
}
function oldpaper(c,W,L,tone='#482a18'){
 c.save()
 for(let i=0;i<13;i++){
  let x=R()*W,y=R()*L,r=(.12+R()*.61)*Math.min(W,L)
  let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,tone+'36');g.addColorStop(1,tone+'00')
  c.fillStyle=g;c.fillRect(0,0,W,L)
 }
 for(let i=0;i<W*L*.028;i++){
  c.fillStyle=R()>.5?'#36241119':'#efe9c322'
  c.fillRect(W*R(),L*R(),R()*2,R()*4)
 }
 c.restore()
}
export function notice(w,p,x,y,z,W,L,title,lines=[],bg='#e8d5ae',ink='#8a2714',rot=0){
 let o=group(p,x,y,z)
 o.rotation.z=rot
 let map=tex(480,Math.round(480*L/W),(c,a,b)=>{
  c.fillStyle=bg;c.fillRect(0,0,a,b)
  c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(17,16,a-34,b-32)
  c.lineWidth=1;c.strokeRect(24,24,a-48,b-48)
  const top=lines.length?.23*b:b*.51
  script(c,title,a/2,top,Math.min(.72*b,b*.87/(lines.length*.66+1),455/title.length),ink,405)
  if(lines.length){
   c.fillStyle=ink;c.fillRect(34,b*.388,a-68,2)
   for(let j=0;j<lines.length;j++){
    let l=lines[j]
    script(c,l,a/2,b*(.407+.50*(j+.5)/lines.length),Math.min(386/l.length,b*.393/lines.length),j===lines.length-1?ink:'#272824',396,j===lines.length-1?brush:serif)
   }
  }
  oldpaper(c,a,b)
 })
 let g=new T.PlaneGeometry(W,L,8,12)
 let pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
  let u=pos.getX(i)/W,v=pos.getY(i)/L
  pos.setZ(i,.001+.006*(.5-v)**6+.014*(Math.abs(u)+.5-v)**5*.075+R()*.001)
 }
 g.computeVertexNormals()
 let page=w.mesh(o,w.mat(0xffffff,'paper',{map,side:T.DoubleSide}),g)
 for(let u of [-.41,.41])w.ball(o,w.mat(0x633318,'rust'),u*W,L*.432,.004,.006,.006,.004,7)
 return o
}
function paintSign(w,p,x,y,z,W,L,t,bg,fg){
 let g=group(p,x,y,z)
 let map=tex(840,Math.round(840*L/W),(c,a,b)=>{
  c.fillStyle=bg;c.fillRect(0,0,a,b)
  c.lineWidth=6;c.strokeStyle=fg;c.strokeRect(17,17,a-34,b-34)
  script(c,t,a/2,b*.489,b*.7,fg,a*.86)
  oldpaper(c,a,b)
 })
 w.box(g,w.mat(0x4a4332,'rust'),0,0,0,W,L,.02,.005)
 w.panel(g,w.mat(0xffffff,'paint',{map}),0,0,.0104,W-.004,L-.004)
 for(let u of [-.45,.45])w.ball(g,w.mat(0x797560,'zinc'),u*W,0,.012,.005,.005,.004,7)
 return g
}
function slab(w,p,m,x,y,z,W,L,tiling,up=true){
 let g=w.mesh(p,m,new T.PlaneGeometry(W,L),x,y,z)
 g.rotation.x=up?-H:H
 return g
}
function block(w,p,m,x,y,z,a,b,d,r=0){
 w.solid(p,x,y,z,a,b,d)
 return w.box(p,m,x,y,z,a,b,d,r)
}
// Working in a wall-local frame keeps the plaster, reveal and sheet metal in registration.
function wall(w,p,x,y,z,r,width,h,m,openings=[],thick=.128){
 let g=group(p,x,y,z,r),raw=w.mat(0x737266,'concrete')
 function fragment(x0,x1,y0,y1){
  if(x1-x0<=.00001||y1-y0<=.00001)return
  const W=x1-x0,L=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2
  // Recess the two cut ends where a return wall meets a finished plaster face.
  const left=x0===-width/2?.006:0,right=x1===width/2?.006:0
  w.box(g,raw,cx+(left-right)/2,cy,-thick*.5-.014,W-left-right,L,thick)
  w.solid(g,cx,cy,-thick*.5-.014,W,L,thick)
  let geo=new T.PlaneGeometry(W,L)
  let uv=geo.attributes.uv
  for(let i=0;i<4;i++)uv.setXY(i,.5+(x0+uv.getX(i)*W)/width,(y0+uv.getY(i)*L)/h)
  w.mesh(g,m,geo,cx,cy,0)
 }
 let left=-width/2
 for(let [x0,x1,y0,y1] of openings){
  fragment(left,x0,0,h);fragment(x0,x1,0,y0);fragment(x0,x1,y1,h);left=x1
 }
 fragment(left,width/2,0,h)
 return g
}
export function fluorescent(w,g,x,y,z,angle=0,len=1.24,glow=1){
 let a=group(g,x,y,z,angle),enamel=w.mat(0xb2b7a5,'paint'),iron=w.mat(0x333c38,'iron'),zinc=w.mat(0x939287,'zinc'),old=w.mat(0x7e542f,'rust')
 w.box(a,enamel,0,.056,0,len+.1,.065,.169,.012)
 for(let i of [-1,1]){
  w.box(a,iron,(len*.5+.012)*i,.013,0,.04,.079,.127,.008)
  let b=w.box(a,zinc,0,.041,.089*i,len+.085,.012,.068)
  b.rotation.x=i*.54
  for(let v of [-1,1])w.line(a,iron,[v*len*.306,.087,i*.052],[v*len*.306,.27,i*.052],.004)
  for(let j=0;j<7;j++)w.box(a,old,(R()-.5)*len,.045,.113*i,.052*R(),.006,.017)
 }
 const b=w.mat(0xcfdad5,'plain',{emissive:0xdcfff0,emissiveIntensity:3.38*glow})
 for(let d of [-.038,.038]){
  w.line(a,b,[-len/2,0,d],[len/2,0,d],.017,16)
  for(let v of [-1,1]){
   w.line(a,zinc,[v*(len*.5-.008),0,d],[v*(len*.5+.018),0,d],.0185,12)
   w.line(a,iron,[v*(len*.5-.012),0,d],[v*(len*.5-.008),0,d],.0177,12)
  }
 }
 w.tick(t=>{b.emissiveIntensity=glow*(w.steady?3.4:3.4+.12*Math.sin(t*91.8)+((Math.sin(t*7.35)>.94&&Math.sin(t*22.32)>.57)?-.68:0))})
 return a
}
export function electric(w,p,x,y,z,angle,length,n=7,width=.114){
 let g=group(p,x,y,z,angle),colors=[0x2b2019,0x222724,0x352822,0x373a32,0x712712,0x1e2e30,0x6d6348,0x877553]
 let brace=w.mat(0x685543,'iron'),rand=(m)=>m*(R()-.5)
 let count=Math.ceil(length/.61),span=length/count
 const offsets=Array.from({length:count+1},(_,i)=>rand(.091)+Math.sin(i)*.056)
 for(let i=0;i<n;i++){
  let start=-length/2,offset=width*(i/n-.5)
  let pts=[]
  for(let j=0;j<count;j++){
   let x0=start+j*span,x1=x0+span
   let drop=R()**3*(i===0?.184:.077)
   pts.push([x0,.007*R(),offset+offsets[j]])
   pts.push([(x0+x1)*.5+rand(.14),-(.014+drop),offset+(offsets[j]+offsets[j+1])*.5+rand(.03)])
  }
  pts.push([length/2,0,offset+offsets[count]])
  w.tube(g,w.mat(colors[i%colors.length],'rubber'),pts,.004+R()*.0065,6,true)
 }
 for(let j=0;j<=count;j++){
  let x=-length/2+j*span,o=offsets[j]
  w.box(g,brace,x,-.013,o,.031,.007,width+.025)
  for(let d of [-1,1])w.box(g,brace,x,.08,o+d*width*.53,.031,.195,.009)
 }
 for(let v of [-1,1]){
  let z=offsets[v<0?0:count]
  w.box(g,brace,v*length*.5,.033,z,.105,.098,width+.086,.008)
  w.box(g,brace,v*length*.5,.104,z,.064,.094,width+.048,.008)
 }
 return g
}
function ceiling(w,root,h,D,clinic=false){
 const beam=w.mat(clinic?0x9a9986:0x807f6b,'concrete'),metal=w.mat(0x504836,'iron'),oxid=w.mat(0x7c573d,'copper'),rust=w.mat(0x5b321f,'rust'),rope=w.mat(0x25201a,'rubber')
 slab(w,root,w.materials.finish('ceiling-wall','ceiling',[1,1],.8),0,h,0,4,D,null,false)
 w.box(root,beam,0,h+.074,0,4.1,.145,D+.18)
 for(let v of [-1,1]){
  w.box(root,beam,v*1.915,h-.063,0,.171,.136,D,.009)
  w.box(root,beam,0,h-.059,v*(D*.5-.063),3.88,.121,.126,.009)
  electric(w,root,v*1.62,h-.055,0,H,D-.31,v<0?12:8,v<0?.184:.12)
 }
 for(let u of [-1.44,.94]){
  let z=u+(clinic?-.25:.13)
  w.box(root,beam,0,h-.055,z,3.81,.115,.159,.01)
  electric(w,root,0,h-.156,z-.02,0,3.8,6)
 }
 for(let i=0;i<4;i++){
  let x=-1.23+.111*i,y=h-.125-.027*(i%2)
  let r=[.039,.024,.017,.016][i]
  w.line(root,i<2?metal:oxid,[x,y,-D*.5],[x,y,D*.5],r,12)
  for(let j=0;j<5;j++){
   let z=(j-2)*D*.202
   w.line(root,j===2?rust:metal,[x,y,z],[x,y,z+.055],r+.008,12)
   w.box(root,metal,x,y*.5+h*.5,z+.027,.016,h-y,.027)
   if(i<2)w.line(root,rust,[x,y,z+.051],[x,y,z+.068],r+.003,10)
  }
 }
 for(let side of [-1,1]){
  const z=side*(D*.5-.063)
  w.box(root,metal,-1.061,h-.102,z,.497,.188,.113,.012)
  for(let i=0;i<4;i++){
   let x=-1.23+.111*i,y=h-.125-.027*(i%2)
   let r=[.039,.024,.017,.016][i]
   w.line(root,rust,[x,y,z-side*.048],[x,y,z-side*.081],r+.011,12)
   w.line(root,metal,[x,y,z-side*.081],[x,y,z-side*.09],r+.006,12)
  }
 }
 for(let s of [-1,1]){
  let off=s===1?1.22:-.65
  let a=group(root,s*1.34,h-.078,off)
  w.box(a,metal,0,0,0,.234,.144,.203,.01)
  w.box(a,oxid,0,-.077,0,.197,.012,.182,.006)
  for(let j=0;j<5;j++)w.tube(a,j<3?rope:metal,[[.03*j,0,.072],[.24*s+.007*j,-.11-.037*j,.188],[.4*s,-.038,.19-.012*j],[.44*s,-.052,-.26]],.005+.001*j)
 }
 if(clinic){
  fluorescent(w,root,-.344,h-.19,-.49,H,1.63)
  fluorescent(w,root,.214,h-.2,1.489,0,.984,.72)
 }else{
  fluorescent(w,root,.12,h-.194,-.506,.035,1.43)
  fluorescent(w,root,.926,h-.196,1.393,H,1.144,.72)
 }
}
function alley(w,g,mid,base,W,L,clinic){
 let p=group(g,mid,base,0)
 let frame=w.mat(0x30463e,'iron'),old=w.mat(0x874524,'rust'),trim=w.mat(0x97977e,'zinc'),green=w.mat(0x59867a,'paint')
 let glass=w.mat(0xd9e2d8,'glass',{transmission:.982,roughness:.052,thickness:.024,ior:1.496})
 block(w,p,trim,0,0,.028,W+.17,.064,.454,.007)
 w.box(p,green,0,.009,.251,W+.19,.058,.034,.006)
 for(let v of [-1,1]){
  w.box(p,frame,v*(W*.5-.016),L*.5,-.028,.046,L,.117,.004)
  w.box(p,frame,0,(L-.041)*(.5+v*.5)+.024,-.036,W,.045,.105,.003)
  w.box(p,old,v*(W*.5-.012),L*.16,-.011,.039,.16,.072)
 }
 let gdesk=group(p,0,L*.5,-.039)
 w.box(gdesk,glass,0,0,-.005,W-.054,L-.048,.012)
 w.solid(p,0,L*.5,-.021,W,L,.083)
 for(let j=0;j<6;j++){
  let x=(j/5-.5)*(W-.082)
  w.box(gdesk,j%2===0?frame:old,x,0,-.072,.017,L-.02,.018,.002)
 }
 for(let j=1;j<3;j++)w.box(gdesk,frame,0,L*(j/3-.5),.01,W,.023,.048,.004)
 w.box(gdesk,frame,0,0,.018,.031,L,.058,.005)
 let streak=w.mat(0xc2c7b2,'plain',{transparent:true,opacity:.16,roughness:.49})
 for(let i=0;i<25;i++){
  let u=(R()-.5)*(W-.135),v=(R()-.5)*(L-.21)
  w.ball(p,streak,u,L*.5+v,-.031,.001+.004*R(),.02+R()**4*.11,.002,6)
 }
 // Across the gap are actual walls, louvres, railings, recesses, pipes and another tenancy.
 let far=group(p,clinic?.89:-.89,0,-1.32,PI), concrete=w.mat(0x586662,'concrete')
 far.scale.x=.625
 const bit=clinic?1:-1
 w.box(p,concrete,-.803*bit,.5,-.94,.117,7,1.64)
 w.box(p,concrete,2.49*bit,.5,-.94,.123,7,1.64)
 w.box(p,concrete,.8*bit,-1.55,-.94,3.38,.15,1.64)
 w.box(p,concrete,.8*bit,3.13,-.94,3.38,.15,1.64)
 let fac=w.materials.finish('shaft-wall','wall',[1,1.5])
 w.box(far,concrete,0,1,.53,5.2,7,.25)
 for(let j=-1;j<=1;j++){
  w.panel(far,fac,0,j*2.28-.11,.39,5.05,2.28,PI)
  w.box(far,concrete,0,j*2.28+1.12,.227,5.14,.15,.53)
  for(let a of [-1,1]){
   let win=group(far,.8*a,j*2.28,.15)
   w.box(win,frame,0,0,.13,1.03,1.22,.156)
   let glow=w.mat(0xe7deac,'plain',{emissive:a===1?0xffb962:0x76aeaf,emissiveIntensity:j===0?.31:.18})
   w.box(win,glow,0,0,.021,.94,1.13,.08)
   for(let k=-2;k<=2;k++){
    w.box(win,frame,.197*k,0,-.15,.018,1.256,.021)
    w.box(win,trim,0,k*.21,-.073,.98,.029,.115).rotation.x=k*.017+.46
   }
   w.box(win,concrete,0,-.628,-.013,1.23,.09,.55)
  }
 }
 for(let j=0;j<6;j++){
  let x=(j-2.59)*.113-(clinic?.4:0)
  w.cyl(far,j===3?old:trim,x,.22,-.24,.021+.004*j,.021+.004*j,5,12)
  for(let a of [-1,1])w.cyl(far,frame,x,.62*a,-.24,.036+.004*j,.036+.004*j,.082,12)
 }
 for(let i=0;i<8;i++)w.tube(far,frame,[[-1.81,.36+i*.051,-.4],[.43,-.4+R()*.56,-.52],[1.76,.69,-.35]],.009,6)
 w.fx('dust',p,0,.7,.28,1.34,0xb6cbc7)
}
export function roomShell(w,root,clinic=false){
 let h=clinic?2.55:2.4,D=clinic?6:5
 let floor=w.materials.finish(clinic?'clinic-floor':'stall-floor','floor',[1,1],.79)
 slab(w,root,floor,0,0,0,4,D)
 w.box(root,w.mat(0x544f42,'concrete'),0,-.085,0,4.16,.166,D)
 let m=w.materials.finish(clinic?'clinic-wall':'stall-wall')
 let W=wall(w,root,-2,0,0,H,D,h,m),E=wall(w,root,2,0,0,-H,D,h,m),F,B
 if(clinic){
  F=wall(w,root,0,0,-D*.5,0,4,h,m,[[-1.17,.27,0,2.15],[.7,1.73,1.3,2.1]])
  B=wall(w,root,0,0,D*.5,PI,4,h,m,[[-.61,.61,0,2.18]])
  alley(w,F,1.215,1.3,1.03,.8,true)
  paintSign(w,F,-.462,2.274,.013,.704,.178,'小心梯級','#16453d','#e6dbbb')
  notice(w,F,-1.56,1.51,.008,.36,.565,'街坊通告',['十月七日　星期三','今晚恭賀中秋','請勿阻塞通道','街坊會啟'],'#e5ca91','#962815',-.028)
  w.fx('dust',root,.41,1.68,-1.76,1.9,0xefdfb7)
 }else{
  F=wall(w,root,0,0,-D*.5,0,4,h,m)
  B=wall(w,root,0,0,D*.5,PI,4,h,m,[[-1.75,-.65,1,2],[ -.27,1.17,0,2.15]])
  alley(w,B,-1.2,1,1.1,1,false)
  w.fx('dust',root,.4,1.34,1.14,2.09,0xffdfad)
 }
 let kick=w.mat(0x234b42,'ceramic'),stripe=w.mat(0x87926f,'ceramic')
 for(let [f,l,r] of [[W,-D*.5,D*.5],[E,-D*.5,D*.5],...[clinic?[[F,-2,-1.17],[F,.27,2],[B,-2,-.61],[B,.61,2]]:[[F,-2,2],[B,-2,-.27],[B,1.17,2]]].flat()]){
  w.box(f,kick,(l+r)*.5,.047,.009,r-l,.094,.019,.003)
  w.box(f,stripe,(l+r)*.5,.094,.012,r-l,.007,.023)
 }
 ceiling(w,root,h,D,clinic)
}
export function stairs(w,g){
 // Positioned at the stall gate centre. Fifteen risers, 180 mm rise on 250 mm treads.
 let trim=w.mat(0x394543,'iron'),rail=w.mat(0x75452a,'wood'),rust=w.mat(0x723717,'rust'),iron=w.mat(0x625f4b,'iron'),bar=w.mat(0x6b8076,'paint'),back=w.mat(0xb6ad93,'concrete'),dark=w.mat(0x404e49,'stone')
 let m=w.materials.finish('stair-wall','wall',[1.05,1])
 let floor=w.materials.finish('mosaic','wall',[1.02,.22],.54)
 for(let i=0;i<15;i++){
  let y=(i+1)*.18,z=.625+.25*i
  w.box(g,back,0,y-.114,z+.125,1.44,.217,.25)
  w.panel(g,dark,0,y-.094,z-.002,1.44,.178,PI)
  slab(w,g,floor,0,y,z+.123,1.44,.258)
  w.box(g,bar,0,y-.014,z-.006,1.443,.032,.033,.007)
  for(let v of [.021,.034,.047])w.box(g,iron,0,y+.0008,z+v,1.438,.0016,.005)
  if(i%4===1)w.box(g,iron,0,y-.057,z-.003,.234,.021,.012)
 }
 for(let i of [0,1]){
  let y=i*2.7,z=i*4.375
  w.box(g,back,0,y-.066,z+.3125,1.44,.128,.625)
  slab(w,g,w.materials.finish('mosaic','wall',[1,.45],.7),0,y,z+.3125,1.44,.625)
 }
 for(let side of [-1,1]){
  let b=group(g,side*.72,0,2.5,-side*H)
  let geo=new T.PlaneGeometry(5,2.51,8,6)
  const pos=geo.attributes.position
  for(let k=0;k<pos.count;k++){let x=pos.getX(k);pos.setY(k,pos.getY(k)+1.15+2.7*clamp((2.5+side*x-.625)/3.75))}
  geo.computeVertexNormals()
  w.mesh(b,m,geo)
  block(w,b,back,0,2.5,-.068,4.99,5.48,.129)
  if(side===1){
   for(let j=0;j<4;j++){
    let a=group(b,[-1.44,-1.22,-.97,-.74][j],1.73+.146*j,.005+j*.002)
    notice(w,a,0,0,0,.264,.442,['水電維修','套房出租','補牙鑲牙','招工'][j],[
     ['專人上門','日夜服務','陳記'],['水電齊備','即租即住','面議'],['瓷牙金牙','歡迎查詢','永安'],['工場請人','有經驗優先','面洽']
    ][j],['#928267','#e0cf9a','#ede2ae','#ba674d'][j],'#3b2c24',R()*.25-.1)
   }
   paintSign(w,b,.67,3.6,.034,.81,.264,'永安鑲牙室','#d9d2ac','#942115')
   paintSign(w,b,.977,3.329,.033,.187,.159,'→','#225243','#dddcb3')
  }else{
   notice(w,b,-.321,3.126,.011,.404,.636,'清拆事宜',['九龍寨城居民','請保留登記文件','如有疑問請聯絡','街坊福利會'],'#cab584','#8c241c',-.043)
  }
  let x=side*.638
  for(let [a,b0,c,d] of [[.12,.92,.53,.92],[.53,.92,4.37,3.65],[4.37,3.65,4.92,3.65]]){
   w.line(g,rail,[x,b0,a],[x,d,c],.029,12)
   for(let [y,z] of [[b0,a],[d,c]])w.ball(g,trim,x,y,z,.033,.033,.033,9)
  }
  for(let j=0;j<6;j++){
   let z=.62+j*.73,y=.934+j*.5256
   w.line(g,rust,[x,y,z],[x,y-.096,z],.009)
   w.line(g,trim,[x,y-.096,z],[side*.719,y-.096,z],.012)
   w.line(g,iron,[side*.71,y-.096,z],[side*.72,y-.096,z],.048)
  }
  w.solid(g,x,2.33,2.5,.064,4.34,4.8)
 }
 let c=group(g,0,3.64,2.5)
 c.rotation.x=-Math.atan(.72)
 w.box(c,back,0,.093,0,1.471,.186,4.65)
 let cm=w.materials.finish('ceiling-wall','ceiling',[.5,1])
 slab(w,c,cm,0,-.003,0,1.46,4.65,null,false)
 for(let i=0;i<2;i++){
  let z=i*4.375+.3125,y=2.29+i*2.7
  w.box(g,back,0,y+.095,z,1.475,.19,.64)
  slab(w,g,cm,0,y-.002,z,1.44,.656,null,false)
 }
 electric(w,c,-.48,-.067,0,H,4.53,9)
 w.line(c,trim,[.55,-.077,-2.29],[.55,-.077,2.28],.041)
 for(let i=0;i<5;i++)w.line(c,rust,[.55,-.077,i-2],[.55,-.077,i-1.94],.049)
 fluorescent(w,c,.02,-.189,-.11,0,.76,.88)
 w.fx('dust',g,0,2.79,2.63,1.28)
}
export {wall,slab,block,paintSign}
