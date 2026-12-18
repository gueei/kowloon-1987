import {launch,track,local} from './play.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await launch()
let p
try{
 p=await b.newPage({viewport:{width:1248,height:780},offline:true})
 track(p)
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const name=process.argv[2]||'ascent'
 await p.addInitScript(data=>{
   if(!sessionStorage.getItem('seeded')){
    localStorage.setItem('kwc-1987-v1',data)
    sessionStorage.setItem('seeded','1')
   }
 },fs.readFileSync('art/'+name+'.json','utf8'))
 const ready=async()=>{await p.waitForFunction(()=>window.ready);await p.waitForTimeout(790)}
 const snap=async n=>p.screenshot({path:'art/return-'+n+'.jpg',quality:93})
 await p.goto(local('build/index.html'));await ready()
 const move=async(x,z)=>{
  const ok=await p.evaluate(({x,z})=>a.go({x,z},null,{range:.14,prefer:.027}),{x,z})
  assert.ok(ok,'path to '+x+' '+z)
  await p.waitForFunction(()=>!a.moving,null,{timeout:12500})
  let r=await p.evaluate(({x,z})=>[Math.hypot(a.p.x-x,a.p.z-z),a.loc(),a.p.toArray()],{x,z})
  console.log('walk',x,z,r)
  assert.ok(r[0]<.19)
 }
 const use=async id=>{
  await p.evaluate(id=>{
   let d=a.point(id).sub(camera.position)
   a.look(a.yaw-Math.atan2(-d.x,-d.z),a.pitch-Math.atan2(d.y,Math.hypot(d.x,d.z)))
  },id)
  await p.waitForTimeout(135)
  let hit=await p.evaluate(()=>a.pick()?.id)
  console.log(id,'pick',hit)
  assert.equal(hit,id)
  await p.keyboard.press('e')
  await p.waitForFunction(()=>ui().mode==='inspect')
  await p.keyboard.press('e')
 }
 await move(.02,16.69);await use('rope')
 await p.waitForFunction(()=>a.climbing)
 await p.waitForFunction(()=>camera.position.y>30.72);await snap('edge0')
 await p.waitForFunction(()=>camera.position.y>31.49);await snap('edge1')
 await p.waitForFunction(()=>camera.position.y>32.61);await snap('edge2')
 await p.waitForFunction(()=>!a.climbing&&a.roof);await p.waitForTimeout(610);await snap('landing')
 assert.equal(await p.evaluate(()=>w.state.recorded),4)
 await use('roofLock')
 for(let c of '3142')await p.keyboard.press(c)
 await p.keyboard.press('e')
 await p.waitForTimeout(1400)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>a.follow);await p.keyboard.up('w')
 await p.waitForFunction(()=>ui().mode==='end')
 await p.click('#replay')
 await p.waitForFunction(()=>w.state.roofTime>1.5)
 await p.mouse.click(625,390)
 assert.equal(await p.evaluate(()=>a.follow),false)
 await p.waitForFunction(()=>ui().mode==='end')
 await p.click('#explore')
 await p.reload();await ready()
 assert.equal(await p.evaluate(()=>a.roof),true)
 assert.equal(await p.evaluate(()=>w.state.endingSeen),true)
 await p.keyboard.press('i');await p.click('[data-view=rope]')
 assert.equal(await p.locator('#action').isVisible(),false)
 await p.keyboard.press('Escape');await p.keyboard.press('Escape')
 await move(-.118,17.952);await use('descend')
 await p.waitForFunction(()=>a.climbing);await p.waitForTimeout(1011)
 await snap('descending')
 await p.waitForFunction(()=>!a.climbing&&!a.roof)
 await snap('lower')
 await move(-.096,14.923)
 await move(.01,12.063)
 await move(-1.106,10.177)
 await move(-.453,8.121)
 await move(-.448,1.642)
 await p.reload();await ready()
 assert.equal(await p.evaluate(()=>a.loc()),'Noodle Stall')
 assert.equal(await p.evaluate(()=>w.state.items.length),14)
 console.log('Back at the counter',await p.evaluate(()=>[ui(),a.loc(),w.state.items,w.state.flags.escaped]),errors)
 assert.deepEqual(errors,[])
 await snap('back-home')
} catch(e){if(p){console.log(await p.evaluate(()=>[ui?.(),a.loc(),a.p.toArray(),a.climbing,w.state.roofTime]));await p.screenshot({path:'art/return-failure.jpg'})}throw e}
finally{await b.close()}
