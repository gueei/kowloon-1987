import {launch,local,track} from './play.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
 const errors=[]
 track(p);p.on('pageerror',e=>errors.push(e.message))
 await p.goto(local('build/index.html'))
 await p.waitForFunction(()=>window.ready)
 await p.waitForTimeout(810)
 await p.evaluate(()=>{
  for(let id of ['shutter','gate','standD','standP','lampsLit','shrine'])rule.flip(id,true,true)
  a.world.refresh()
  a.teleport(.179,8.866,Math.PI,-.165);a.snapMode(true)
 })
 await p.waitForFunction(()=>!a.moving)
 await p.waitForTimeout(1240)
 let visible=()=>p.evaluate(()=>Object.keys(w.rooms).filter(k=>w.rooms[k].visible))
 await p.screenshot({path:'art/portal-portrait.jpg',quality:95})
 let rooms=await visible();console.log('Portrait',rooms)
 assert.ok(rooms.includes('back'))
 await p.setViewportSize({width:1216,height:760})
 await p.evaluate(()=>{a.snapMode(false);rule.flip('hatch',true,true);a.world.refresh()})
 await p.keyboard.press('Tab')
 assert.equal(await p.locator('#settings').isVisible(),false)
 for(let [shot,x,z,yaw,pitch,expect] of [
  ['gate',-.456,.76,Math.PI,.07,['stairs','clinic']],
  ['upper',-.485,8.983,0,-.45,['stall','stairs']],
  ['shrine',-.56,9.481,Math.PI,-.08,['back','well']],
  ['hatch',.107,16.83,0,-.038,['back','clinic']],
  ['well',-.225,16.987,Math.PI,.18,['well']],
  ['clinic',.073,14.45,0,-.119,['stairs','clinic']]]){
   await p.evaluate(([x,z,yaw,p])=>a.teleport(x,z,yaw,p),[x,z,yaw,pitch])
   await p.waitForTimeout(380)
   const list=await visible()
   console.log(shot,list)
   assert.ok(expect.every(x=>list.includes(x)),shot)
   await p.screenshot({path:'art/portal-'+shot+'.jpg',quality:95})
 }
 await p.keyboard.press('Tab')
 assert.equal(await p.locator('#settings').isVisible(),true)
 assert.deepEqual(errors,[])
}finally{await b.close()}
