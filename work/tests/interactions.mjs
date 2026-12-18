// Pointer, keyboard, storage and display behaviour at the edges of a normal session.
import {launch,track,local} from './play.mjs'
import assert from 'node:assert/strict'
const browser=await launch(),errors=[]
let p
const ready=async()=>{
 track(p)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',c=>{if(c.type()==='error')errors.push(c.text())})
 await p.goto(local('build/index.html'))
 await p.waitForFunction(()=>!!window.ready,null,{timeout:50000})
 await p.waitForTimeout(840)
}
try{
 p=await browser.newPage({viewport:{width:1260,height:790},reducedMotion:'reduce',offline:true})
 await ready()
 assert.equal(await p.evaluate(()=>w.steady),true)
 await p.keyboard.press('p')
 assert.equal(await p.isChecked('#steady'),true)
 if(await p.locator('#fullToggle').count()){
  await p.click('#fullToggle')
  await p.waitForFunction(()=>!!document.fullscreenElement,null,{timeout:4000})
  await p.click('#fullToggle')
  await p.waitForFunction(()=>!document.fullscreenElement)
  console.log('Fullscreen on and off')
 }
 await p.click('#resume')
 await p.keyboard.down('w');await p.waitForTimeout(500)
 assert.ok(await p.evaluate(()=>Math.abs(camera.position.y-1.6)<1e-6&&a.p.z<1.11))
 await p.keyboard.up('w')
 await p.keyboard.press('c');await p.waitForTimeout(504)
 assert.ok(await p.evaluate(()=>camera.position.y<.695))
 await p.keyboard.press('c');await p.waitForTimeout(529)
 await p.keyboard.press('m')
 assert.ok(await p.evaluate(()=>prefs.mute&&audio.context?.state==='running'))
 await p.keyboard.press('m')
 assert.equal(await p.evaluate(()=>prefs.mute),false)
 await p.keyboard.press('p')
 for(let q of ['high','low','balanced']){
  await p.selectOption('#quality',q)
  await p.waitForTimeout(280)
  assert.equal(await p.evaluate(()=>w.quality),q)
 }
 await p.click('#steady')
 await p.click('#resume');await p.reload()
 await p.waitForFunction(()=>window.ready)
 assert.equal(await p.evaluate(()=>w.steady),false)
 await p.waitForTimeout(801)
 // Recreating lock and inspection scenes must release textures and unique meshes.
 const repeat=async n=>p.evaluate(async n=>{
  let keys=['drawer','medicine','chestL','moonLock','xray','roofLock']
  rule.flip('filmPlaced',true,true);rule.flip('plaster',true,true)
  for(let j=0;j<n;j++)for(let id of keys){
   inspect(id,false,true)
   await new Promise(requestAnimationFrame)
   backToPlay()
  }
  await new Promise(requestAnimationFrame)
  return [r.info.memory.geometries,r.info.memory.textures,r.info.programs.length]
 },n)
 const first=await repeat(2),last=await repeat(4)
 console.log('GPU resources before and after 24 more lock inspections',first,last)
 for(let i=0;i<first.length;i++)assert.ok(last[i]-first[i]<=3)
 await p.close()
 p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,offline:true})
 await ready()
 const cd=await p.context().newCDPSession(p)
 const send=(type,points=[])=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 const xy=async el=>{
  let q=await p.locator(el).boundingBox()
  return [q.x+.5*q.width,q.y+.5*q.height]
 }
 const mix=(u,v,t)=>u.map((x,k)=>x+(v[k]-x)*t)
 const drag=async (from,to,frames=10)=>{
  await send('touchStart',from)
  for(let i=0;i<frames;i++){
   await send('touchMove',from.map((q,j)=>mix(q,to[j],(i+1)/frames)))
   await p.waitForTimeout(29)
  }
  await send('touchEnd');await p.waitForTimeout(120)
 }
 let stick=await xy('#joy')
 await drag([stick,[229,415]],[[stick[0],stick[1]-46],[317,392]])
 assert.ok(await p.evaluate(()=>a.p.z<1.52&&a.yaw<-.15))
 console.log('Simultaneous walking and looking')
 await p.evaluate(()=>{rule.flip('filmPlaced',true,true);inspect('xray',false,true)})
 await p.waitForTimeout(380)
 let sliders=await p.evaluate(()=>{
  let a=inspectorCamera.project(0,0),d=inspectorCamera.project(1,1).sub(a)
  const loc=(i,j)=>[((i-1.5)*.655-a.x)/d.x,((j-1.5)*.281-a.y)/d.y]
  return [1,3,0,2].map((v,i)=>[loc(i,0),loc(i,v)])
 })
 for(let [lo,hi] of sliders)await drag([lo],[hi],6)
 assert.deepEqual(await p.evaluate(()=>w.state.dials.xray),[1,3,0,2])
 await p.tap('#action');await p.waitForTimeout(650)
 assert.equal(await p.evaluate(()=>w.state.flags.xray),true)
 console.log('Touch slider drag')
 await p.evaluate(()=>inspect('jar'))
 await p.waitForTimeout(260)
 await drag([[150,342],[240,342]],[[112,333],[279,346]])
 await drag([[99,347]],[[314,397]])
 await p.screenshot({path:'art/touch-jar-rotated.jpg',quality:95,scale:'css'})
 await p.tap('#resetView')
 await p.setViewportSize({width:844,height:390})
 await p.waitForTimeout(311)
 await p.tap('#return')
 assert.equal(await p.evaluate(()=>ui().mode),'world')
 await p.close()
 p=await browser.newPage({viewport:{width:1052,height:640},offline:true})
 await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get:()=>{throw new DOMException('Storage is disabled','SecurityError')}}))
 await ready()
 await p.keyboard.press('p')
 assert.match(await p.locator('#body').innerText(),/blocking local saves/)
 await p.click('#resume')
 await p.keyboard.press('v')
 await p.waitForSelector('#mark-drawer')
 console.log('Session remains playable with local storage disabled',errors)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
