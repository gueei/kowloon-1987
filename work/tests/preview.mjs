// A camera study in the playable scene. All motion is rendered from the live meshes.
import {launch,local,track} from './play.mjs'
import fs from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'

const cmd=process.argv[2]||'board',fps=30
const width=cmd==='board'?640:Number(process.env.WIDTH||1920),height=Math.round(width*9/16)
const shots=[
 // Duration, camera xyz, target xyz, vertical FOV. The final shot tracks the moving aircraft.
 [4.9,[.97,1.38,1.55,-.5,1.015,-1.66,62],[.16,1.594,.72,-.09,1.336,-1.985,61]],
 [3.2,[.066,1.51,-1.07,-.82,1.098,-2.01,45],[-.61,1.38,-1.138,-.921,1.109,-2.01,42]],
 [3.2,[-.322,1.298,.768,-1.786,1.101,-.041,55],[-.557,1.167,-.111,-1.789,.946,.14,53]],
 [2.8,[.687,.898,.679,1.66,.709,.18,55],[.969,.541,.259,1.618,.329,.2,52]],
 [3.6,[.284,1.6,-.62,-.37,1.07,2.232,63],[-.474,1.6,1.643,-.451,1.784,3.291,64]],
 [2.7,[-.44,2.046,3.665,-.49,4.51,7.738,64],[-.539,4.3,7.23,.08,4.002,10.925,67]],
 [4.3,[-.602,4.3,8.012,-.154,3.954,11.471,64],[.649,4.266,8.793,.323,3.82,10.982,66]],
 [3.0,[1.18,4.263,10.805,.611,3.721,10.225,42],[.924,3.997,10.874,.61,3.752,10.246,39]],
 [2.6,[-.594,4.192,11.693,-1.66,4.265,10.26,54],[-.65,4.336,10.596,-1.686,4.359,9.836,52]],
 [4.1,[-.392,4.304,11.222,.084,3.961,13.195,61],[.046,4.292,12.068,.013,4.029,13.646,69]],
 [2.6,[-.163,4.311,13.884,.53,3.973,15.438,61],[-.039,4.294,15.502,-.027,4.108,16.984,62]],
 [3.1,[-.035,7.04,16.967,.036,7.503,18.39,64],[-.024,14.21,16.973,.017,14.636,18.344,64]],
 [10.5,[0,33.1,19.353,0,34.103,24,60],[-.09,33.1,20.92,0,33,25,64]]
]
const duration=+shots.reduce((s,q)=>s+q[0],0).toFixed(3)
const frames=Math.round(duration*fps)
const out=process.env.MOVIE_PATH||'../outputs/After Closing - preview.mp4'
const browser=await launch()
const errors=[]
let movie
try{
 const page=await browser.newPage({viewport:{width,height},offline:true})
 track(page)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.goto(local('build/lighting.html'))
 await page.waitForFunction(()=>window.ready)
 const init=await page.evaluate(({shots,fps,duration})=>{
  const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
  const lerp=(a,b,t)=>a+(b-a)*t
  const apply=(id,x)=>{
   w.state.flags[id]=x>0
   w.setMotion(id,x,true)
  }
  const lens=q=>{
   let rest=q
   let id=0
   while(id<shots.length-1&&rest>=shots[id][0]-.00001)rest-=shots[id++][0]
   let [length,a,b]=shots[id],u=Math.max(0,Math.min(1,rest/length))
   const t=id===11||id===5?u:id===4?ease((u-.243)/.815):id===12?ease(u*3):.42*ease(u)+.58*u
   let pos=a.map((v,k)=>lerp(v,b[k],t))
   if(id===5){
    let z=pos[2]
    pos[1]=1.6+Math.min(2.7,(z-3.045)*.72)+.014*Math.sin(2*Math.PI*rest*1.95)
    pos[4]=pos[1]+lerp(1.389,-.18,ease((u-.465)/.49))
    pos[5]=z+2.711
   }
   if(id===11){pos[0]+=.014*Math.sin(rest*5.37);pos[1]+=.016*Math.cos(rest*8.07)}
   return {id,rest,u,pos}
  }
  function pose(seconds){
   const {id,rest,u,pos}=lens(seconds)
   const effect=(i,t,d=.56)=>id<i?0:id>i?1:ease((rest-t)/d)
   const f=w.state.flags
   const stall=id>=4,clinic=id>=9
   w.state.dials.drawer.splice(0,4,...(stall?[3,0,2,1]:[0,0,0,0]))
   for(const name of ['dragonPlaced','phoenixPlaced','lionA','lionB','cubPlaced','plaster','planter'])apply(name,+stall)
   for(const item of ['crank','trowel','cabinetKey','dragon','phoenix','cub'])w.nodes[item].visible=!stall
   apply('shutter',effect(4,.076,1.13))
   apply('gate',effect(4,1.23,1.39))
   apply('chair',effect(6,1.58,1.04))
   apply('standD',+clinic);apply('standP',+clinic)
   apply('lampsLit',effect(9,.685,.46))
   apply('shrine',effect(9,1.41,1.72))
   apply('hatch',effect(10,.106,1.08))
   w.nodes.lantern.visible=id<10
   f.lanternLit=id===11
   apply('roofDoor',+(id===12))
   const t=seconds+2.135
   const jetTime=id===12?3.3+rest:-1
   w.state.roofTime=jetTime
   camera.position.set(...pos.slice(0,3));camera.fov=pos[6]
   camera.lookAt(...pos.slice(3,6));camera.updateProjectionMatrix();camera.updateMatrixWorld()
   vp.toggleRooms()
   w.update(t,1/fps)
   if(id===12){
    const jet=w.jet.getWorldPosition(new T.Vector3())
    w.state.jetPos=jet
    const d=jet.clone().sub(camera.position)
    const yaw=Math.atan2(-d.x,-d.z)
    const pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
    const land=ease((jetTime-9.87)/3.37)
    const target=Math.PI+.243
    const fade=ease((jetTime-5.7)/2.48)
    camera.rotation.set(lerp(pitch*.948,-.012,land),yaw+Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*land,0,'YXZ')
    camera.fov=lerp(50,70,fade)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    vp.toggleRooms()
   }
   return {id,t,rest}
  }
  window.capturePreview=(sec,quality=.965)=>{
   const {t}=pose(sec)
   vp.refresh()
   vp.render(t,1/fps,{exposure:1})
   return r.domElement.toDataURL('image/jpeg',quality).split(',')[1]
  }
  window.renderAudio=async()=>{
   // The game sound engine follows exactly the same camera, events and aircraft trajectory.
   const sr=48000
   const context=new OfflineAudioContext(2,Math.round(sr*duration),sr)
   const snd=soundtrack()
   snd.init(context);snd.set(.91,false)
   const events=[[4,.08,'roll'],[4,1.24,'gate'],[6,1.62,'hydraulic'],[9,.7,'fire'],[9,1.42,'stone'],[10,.13,'hinge'],[10,2.38,'fire']]
   let lastID=-1,lastPos=new T.Vector3(),prev=0,played=new Set()
   function tick(sec){
    const {id,rest,t}=pose(sec)
    const dist=lastID===id&&[4,5,6,10,11,12].includes(id)?lastPos.distanceTo(camera.position):0
    snd.update(camera,w.state,sec-prev,dist,id===11,t)
    for(let e of events)if(e[0]===id&&rest>=e[1]&&!played.has(e)){
     snd.sound(e[2]);played.add(e)
    }
    lastID=id;lastPos.copy(camera.position);prev=sec
   }
   tick(0)
   let wait=context.suspend(1/fps)
   const pending=context.startRendering()
   for(let frame=1;frame<Math.round(duration*fps);frame++){
    await wait
    tick(frame/fps)
    if(frame+1<Math.round(duration*fps))wait=context.suspend((frame+1)/fps)
    await context.resume()
   }
   const buf=await pending,signal=new Float32Array(buf.length*2)
   let peak=0,sum=0
   for(let j=0;j<2;j++){
    let data=buf.getChannelData(j)
    for(let i=0;i<buf.length;i++){let v=data[i];signal[i*2+j]=v;peak=Math.max(peak,Math.abs(v));sum+=v*v}
   }
   window.trackBytes=new Uint8Array(signal.buffer)
   return {length:trackBytes.length,peak,rms:Math.sqrt(sum/signal.length)}
  }
  return {samples:vp.post.target.samples,canvas:[r.domElement.width,r.domElement.height]}
 },{shots,fps,duration})
 console.log({duration,frames,...init})
 if(cmd==='board'){
  let start=0
  for(let i=0;i<shots.length;i++){
   for(let [position,suffix] of [[.075,'a'],[.884,'b']]){
    let at=start+position*shots[i][0]
    let shot=await page.evaluate(at=>capturePreview(at,.89),at)
    fs.writeFileSync('art/board-'+String(i).padStart(2,'0')+'-'+suffix+'.jpg',Buffer.from(shot,'base64'))
   }
   start+=shots[i][0]
  }
 }
 if(cmd==='audio'||cmd==='all'){
  const meta=await page.evaluate(()=>renderAudio())
  if(meta.rms<.0005||!Number.isFinite(meta.peak))throw new Error('Silent or invalid audio')
  console.log('Audio',meta)
  let fd=fs.openSync('art/tour.f32','w')
  for(let at=0;at<meta.length;at+=524288){
   let chunk=await page.evaluate(at=>{
    let sub=trackBytes.subarray(at,at+524288),binary=''
    for(let i=0;i<sub.length;i+=8192)binary+=String.fromCharCode(...sub.subarray(i,i+8192))
    return btoa(binary)
   },at)
   fs.writeSync(fd,Buffer.from(chunk,'base64'))
  }
  fs.closeSync(fd)
 }
 if(cmd==='movie'||cmd==='all'){
  movie=spawn('ffmpeg',['-y','-loglevel','error','-hide_banner','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0',
   '-vf','scale=out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p,fade=t=in:st=0:d=0.35,fade=t=out:st='+(duration-1.1)+':d=1.1',
   '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-threads','5','-preset','medium','-crf','20.5','-maxrate','16M','-bufsize','24M','-movflags','+faststart','art/tour.mp4'],{stdio:['pipe','ignore','inherit']})
  let closed=once(movie,'close')
  const stamp=Date.now()
  for(let i=0;i<frames;i++){
   let shot=await page.evaluate(t=>capturePreview(t),i/fps)
   if(!movie.stdin.write(Buffer.from(shot,'base64')))await once(movie.stdin,'drain')
   if(i%120===0)console.log('frame',i,'of',frames,(Date.now()-stamp)/1000,'s')
  }
  movie.stdin.end()
  if((await closed)[0]!==0)throw new Error('Video encoding failed')
  movie=null
 }
 if(cmd==='mux'||cmd==='all'||cmd==='movie'){
  const args=['-y','-loglevel','error','-i','art/tour.mp4','-f','f32le','-ar','48000','-ac','2','-i','art/tour.f32','-map','0:v:0','-map','1:a:0','-c:v','copy',
   '-af','volume=2.6,alimiter=limit=0.93:level=0:latency=1,afade=t=in:st=0:d=0.42,afade=t=out:st='+(duration-1.15)+':d=1.15',
   '-metadata','title=After Closing · Kowloon 1987','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out]
  execFileSync('ffmpeg',args)
  console.log('Wrote',out,fs.statSync(out).size)
 }
 if(errors.length)throw new Error(errors.join('\n'))
} finally{if(movie)movie.stdin.end();await browser.close()}
