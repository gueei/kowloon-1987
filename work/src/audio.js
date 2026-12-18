// Synthesised positional sound field. No downloaded recordings or network dependency.
import * as T from 'three'
import {dripCycle,dropImpact} from './effects.js'
export function soundtrack(){
 let ctx=null,master,noise,neon,buzz,water,tiles,tv,jet,wind,roar,fan,room,jetFilter,intakes,exhaust
 const turbines=[]
 let silent=false,volume=.68,lastDrop=-1,nextTiles=0,nextTV=0,clock=0,foot=0
 const V=new T.Vector3(),F=new T.Vector3(),U=new T.Vector3()
 const rnd=(min,max)=>min+Math.random()*(max-min)
 function gain(v,out=master){let a=ctx.createGain();a.gain.value=v;a.connect(out);return a}
 function place(x,y,z,falloff=1){
  let a=ctx.createPanner()
  a.panningModel='equalpower';a.distanceModel='inverse';a.refDistance=.92;a.maxDistance=64;a.rolloffFactor=falloff
  a.setPosition(x,y,z);a.connect(master);return a
 }
 function filter(type,hz,Q,out){let a=ctx.createBiquadFilter();a.type=type;a.frequency.value=hz;a.Q.value=Q;a.connect(out);return a}
 function tone(hz,v,out,type='sine'){
  let o=ctx.createOscillator();o.type=type;o.frequency.value=hz;o.connect(gain(v,out));o.start();return o
 }
 function air(hz,Q,out,level,mode='bandpass'){
  let s=ctx.createBufferSource();s.buffer=noise;s.loop=true
  s.connect(filter(mode,hz,Q,gain(level,out)));s.start(0,Math.random()*1.8)
 }
 function strike(hz,end,length,vol,at=0,out=master,kind='sine',attack=.006){
  let t=ctx.currentTime+at,o=ctx.createOscillator(),amp=gain(0,out)
  o.type=kind;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+length)
  amp.gain.setValueAtTime(.0001,t);amp.gain.exponentialRampToValueAtTime(vol,t+attack)
  amp.gain.exponentialRampToValueAtTime(.0001,t+length)
  o.connect(amp);o.start(t);o.stop(t+length+.02)
 }
 function hiss(hz,length,v,at=0,out=master){
  let t=ctx.currentTime+at,b=ctx.createBufferSource(),e=gain(0,out)
  b.buffer=noise;b.connect(filter('bandpass',hz,.96,e))
  e.gain.setValueAtTime(.0001,t);e.gain.linearRampToValueAtTime(v,t+.009)
  e.gain.exponentialRampToValueAtTime(.0001,t+length)
  b.start(t,rnd(0,1));b.stop(t+length)
 }
 function scrape(hz,end,length,v,q=1,at=0){
  const t=ctx.currentTime+at,b=ctx.createBufferSource(),amp=gain(0),f=filter('bandpass',hz,q,amp)
  b.buffer=noise;b.connect(f)
  f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+length)
  amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(v,t+.12*length)
  amp.gain.linearRampToValueAtTime(v*.8,t+.71*length);amp.gain.linearRampToValueAtTime(0,t+length)
  b.start(t,rnd(0,1.4));b.stop(t+length)
 }
 function init(offline){
  if(ctx){if(ctx.state==='suspended'&&!ctx.startRendering)ctx.resume().catch(()=>{});return}
  if(!window.AudioContext&&!window.webkitAudioContext)return
  ctx=offline||new (window.AudioContext||window.webkitAudioContext)()
  let lim=ctx.createDynamicsCompressor();lim.threshold.value=-14;lim.knee.value=17;lim.ratio.value=5;lim.connect(ctx.destination)
  master=gain(silent?0:volume,lim)
  // A few damped early reflections from the tiled walls, longer in the shaft.
  room=gain(.97,lim)
  for(let [lag,amp,pan,decay] of [[.016,.107,-.68,.184],[.024,.099,.63,.17],[.061,.083,-.14,.345]]){
   let echo=ctx.createDelay(.2),side=ctx.createStereoPanner()
   echo.delayTime.value=lag;side.pan.value=pan;side.connect(room)
   let damp=filter('lowpass',3020,.45,gain(amp,side))
   master.connect(echo);echo.connect(damp);damp.connect(gain(decay,echo))
  }
  noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);let a=noise.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  neon=place(0,1.9,-2.2);buzz=gain(.67,neon);water=place(1.61,.28,.2,1.36)
  tiles=filter('lowpass',1830,.58,place(-3.45,1.05,1.224,.77))
  tv=filter('bandpass',492,.74,place(2.6,1.75,4.22,.47))
  jet=place(0,90,155,0);jetFilter=filter('lowpass',310,.66,jet)
  roar=gain(.0,jetFilter);wind=gain(0);fan=place(-.81,4.76,10.1)
  tone(100.17,.033,buzz,'triangle');tone(199.94,.014,buzz);tone(301.1,.006,buzz);tone(49.99,.018,buzz)
  air(3460,4,buzz,.018);air(513,.71,fan,.034);tone(149.7,.012,fan)
  air(212,1.3,master,.032);air(1220,1.55,water,.024)
  intakes=gain(.94,roar);exhaust=gain(.25,roar)
  air(118,.81,roar,1.42,'lowpass');air(331,1.66,roar,.29)
  air(2361,1.1,intakes,.066);air(481,.97,exhaust,.46);air(179,.71,exhaust,.54)
  // Four slightly mismatched shafts. Fan harmonics lead the pass and are
  // progressively obscured as the listener moves behind the engines.
  for(const offset of [-1.08,-.35,.51,1.27]){
   let base=80.5+offset
   for(const [harm,level] of [[1,.029],[2,.012],[5,.011],[14,.0035]]){
    const hz=base*harm
    turbines.push([tone(hz,level,harm>1?intakes:roar,harm===1?'triangle':'sine'),hz])
   }
  }
  air(456,.92,wind,.086)
 }
 function sound(id){
  if(!ctx||silent)return
  switch(id){
   case 'click':strike(885,505,.079,.063);strike(1623,1321,.036,.034,.006);hiss(2195,.067,.093);break
   case 'take':hiss(1611,.216,.17);strike(738,762,.17,.048,.076);break
   case 'fit':case 'success':strike(723,591,.27,.083);strike(1392,1304,.39,.032,.04);hiss(680,.166,.164);break
   case 'fail':strike(116,68,.196,.09,0,master,'triangle');hiss(326,.176,.133);break
   case 'hydraulic':
    hiss(1135,.36,.124);strike(307,168,.376,.022,.03,master,'triangle')
    hiss(538,.474,.109,.38);strike(156,63,.183,.098,.794);break
   case 'hinge':
    hiss(1260,.089,.102);strike(327,518,.406,.011,.018,master,'triangle',.066)
    strike(266,87,.169,.079,.398);hiss(560,.11,.086,.39);break
   case 'roll':case 'gate':{
    const roll=id==='roll',duration=roll?1.36:1.28,count=roll?23:11
    scrape(roll?232:370,roll?658:209,duration,.21,.91)
    scrape(roll?1270:2083,roll?958:1523,duration,.053,1.25)
    scrape(roll?1204:731,roll?1518:594,duration*.42,.129,31,.23)
    for(let i=0;i<count;i++){
     const x=(i+.33)/count,at=.033+(Math.acos(1-2*x)/Math.PI)*(duration-.08)+rnd(-.012,.012)
     const f=rnd(870,2018)
     strike(f,f*.91,.067,rnd(.006,.02),at)
     hiss(f,.111,rnd(.05,.112),at)
     hiss(rnd(269,430),.162,.089,at+.017)
    }
    for(const at of [0,duration]){
     strike(177,83,.235,.086,at);hiss(588,.32,.224,at)
     strike(921,917,.41,.023,at+.012);hiss(1764,.227,.132,at+.024)
    }
    break
   }
   case 'slide':case 'stone':{
    const stone=id==='stone',duration=stone?1.26:.47
    scrape(stone?165:701,stone?98:426,duration,stone?.31:.088,.74)
    scrape(stone?506:1100,stone?322:816,duration,.079,1.4)
    strike(stone?92:171,51,.217,.057,0)
    strike(134,47,.18,.091,duration*.9);hiss(446,.139,.119,duration*.86)
    break
   }
   case 'earth':hiss(2197,.26,.161);hiss(540,.36,.14,.13);break
   case 'fire':hiss(5104,.19,.25);hiss(363,.81,.19,.057);break
   case 'step':hiss(rnd(255,455),.156,.137);strike(rnd(86,122),43,.184,.058);break
   case 'rope':hiss(1146,.19,.105);strike(391,268,.23,.025,.03,master,'triangle');break
  }
 }
 function update(camera,state,dt,distance,climbing,worldTime){
  if(!ctx||ctx.state!=='running'&&!ctx.startRendering)return
  let now=ctx.currentTime,p=camera.position,l=ctx.listener
  camera.getWorldDirection(F);U.set(0,1,0).applyQuaternion(camera.quaternion)
  l.setPosition(p.x,p.y,p.z);l.setOrientation(F.x,F.y,F.z,U.x,U.y,U.z)
  clock=worldTime??clock+dt
  // Use the same fall distance and period as the drop mesh in effects.js.
  const drop=Math.floor((clock-dropImpact)/dripCycle)
  if(drop>lastDrop&&p.z<8&&clock-dropImpact-drop*dripCycle<.09){
   lastDrop=drop
   strike(rnd(452,673),rnd(1380,2240),.057,.06,.002,water)
   strike(794,790,.225,.014,.02,water);strike(381,353,.149,.035,.011,water)
   hiss(2167,.114,.178,.002,water);hiss(5541,.076,.07,.021,water)
   if(Math.random()<.63)strike(978,2200,.032,.017,rnd(.063,.088),water)
  }
  if(now>nextTiles&&p.z<15){
   nextTiles=now+rnd(3.5,8.1)
   for(let i=0;i<10;i++){let j=rnd(0,.61);strike(rnd(761,1282),511,.052,.069,j,tiles,'triangle');hiss(rnd(1618,3141),.061,.143,j,tiles)}
  }
  if(now>nextTV&&p.z<16){
   nextTV=now+rnd(5,11)
   let tune=[293,369,440,554,493,440,369,329]
   for(let j=0;j<tune.length;j++){
    let f=tune[j]/2,at=j*.224
    strike(f,f*1.015,.29,.016,at,tv,'triangle',.027);strike(f*3,f*2.99,.177,.007,at,tv)
   }
  }
  let roof=state.roofTime,elapsed=roof<0?-1:roof%45,approach=elapsed<0?0:Math.exp(-Math.abs(elapsed-9)*.47)
  let level=Math.min(1,Math.max(0,(p.y-4)/29))
  let outside=p.y>30&&p.z>18.48
  room.gain.setTargetAtTime(outside?.033:climbing?1.94:.97,now,.26)
  jetFilter.frequency.setTargetAtTime(outside?13500:state.flags.roofDoor?3290:270+level*549,now,.241)
  let target=level*(.023+.048*level)+approach*.94
  const pass=1/(1+Math.exp((9.045-elapsed)*3.45))
  roar.gain.setTargetAtTime(target,now,.136);wind.gain.setTargetAtTime(level*.41,now,.4)
  intakes.gain.setTargetAtTime(1.09-pass*.945,now,.127)
  exhaust.gain.setTargetAtTime(.185+pass*.84,now,.13)
  if(level>.013)for(const [osc,hz] of turbines)osc.frequency.setTargetAtTime(hz/(.823+.351*pass),now,.068)
  if(state.jetPos){V.copy(state.jetPos);jet.setPosition(V.x,V.y,V.z)}
  buzz.gain.setTargetAtTime((Math.sin(clock*7.71)>.86?.48:.716)*(p.z>6?.18:1),now,.054)
  foot+=distance
  if(foot>(climbing?1.14:.672)){foot=0;sound(climbing?'rope':'step')}
 }
 function set(v,mute){volume=v;silent=mute;if(ctx)master.gain.setTargetAtTime(silent?0:v,ctx.currentTime,.06)}
 function pause(flag){if(ctx){if(flag)ctx.suspend().catch(()=>{});else ctx.resume().catch(()=>{})}}
 return {init,update,sound,set,pause,get context(){return ctx}}
}
