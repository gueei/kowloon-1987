import {launch,track,local} from './play.mjs'
import assert from 'node:assert/strict'
let b=await launch(),p,errs=[],start=Date.now()
function log(...a){console.log(((Date.now()-start)/1000).toFixed(1),...a)}
async function snap(name){await p.screenshot({path:'art/touch-'+name+'.jpg',quality:91,scale:'css'})}
async function wait(ms=200){await p.waitForFunction(()=>!a.moving&&!a.climbing,null,{timeout:20000});await p.waitForTimeout(ms)}
async function wall(name){
 let order=await p.evaluate(()=>a.loc()==='Noodle Stall'?['Counter','Pipes','Gate','Altar']:a.loc()==='Dental Clinic'?['Stair','Cabinets','Guan Yu','Birdcages']:a.loc()==='Incense Room'?['Clinic','Incense','Hatch','Lantern']:a.loc()==='Light-well'?['Hatch','Pipework','Rope','Vent']:['Rope landing','East','Roof door','West'])
 let here=await p.locator('#wall').textContent()
 let steps=(order.indexOf(name)-order.indexOf(here)+4)%4
 if(steps===0)await p.tap('#wall')
 else for(let i=0;i<(steps===2?2:1);i++){await p.tap(steps===3?'#turnLeft':'#turnRight');await p.waitForTimeout(160)}
 await wait(442)
 assert.equal(await p.locator('#wall').textContent(),name)
 const report=await p.evaluate(()=>Array.from(document.querySelectorAll('.hotspot')).map(e=>{
  let b=e.getBoundingClientRect(),top=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')
  return e.id.slice(5)+(top===e?'':' blocked by '+top?.id)
 }))
 log('WALL',name,report.join(','))
 await snap(name)
}
async function target(id){
 const mark=p.locator('[id="mark-'+id+'"]')
 if(!await mark.isVisible())throw new Error('Missing '+id)
 await mark.tap({timeout:3300})
 if(id.startsWith('route-')){await wait(465);return}
 await p.waitForFunction(()=>ui().mode==='inspect',null,{timeout:6200})
 let current=await p.evaluate(()=>ui())
 assert.equal(current.id,id)
}
async function action(id,ms=530){
 await target(id)
 log(id,await p.locator('#action').textContent())
 if(!(await p.locator('#action').isVisible()))throw new Error('no action '+id)
 await p.tap('#action')
 await p.waitForTimeout(ms)
}
async function view(id){
 await target(id);await snap('object-'+id)
 await p.tap('#return');await p.waitForTimeout(540)
}
async function lock(id,order,ms=670){
 await target(id);await p.tap('#action')
 let lid=await p.evaluate(()=>ui().lockID)
 await p.waitForTimeout(130)
 assert.ok(lid)
 let pt=await p.evaluate(({id,order})=>{
  let P=inspectorCamera.project(0,0),D=inspectorCamera.project(1,1).sub(P)
  const xy=(x,y)=>[(x-P.x)/D.x,(y-P.y)/D.y],coords=[]
  if(id==='roofLock'){
   for(let num of order)coords.push(xy(((num-1)%2-.5)*.65,.073-Math.floor((num-1)/2)*.561))
  }else for(let i=0;i<order.length;i++){
    if(id==='xray')coords.push(xy((i-1.5)*.655,(order[i]-1.5)*.281))
    else for(let n=0;n<order[i];n++)coords.push(id==='chestL'?xy((i%3-1)*.603,(.5-Math.floor(i/3))*.574):xy((i-1.5)*.663,id==='drawer'?-.122:0))
  }
  return coords
 },{id:lid,order})
 for(let xy of pt)await p.touchscreen.tap(...xy)
 await p.waitForTimeout(295)
 await snap('lock-'+id)
 assert.deepEqual(await p.evaluate(id=>w.state.dials[id],lid),order)
 log('LOCK',id,order)
 await p.tap('#action');await p.waitForTimeout(ms)
}
try{
 const resume=process.argv[2]
 p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,offline:true})
 track(p)
 p.on('pageerror',e=>errs.push(e.message))
 const {default:fs}=await import('node:fs')
 if(resume)await p.addInitScript(data=>localStorage.setItem('kwc-1987-v1',data),fs.readFileSync('art/snap-'+resume+'.json','utf8'))
 const checkpoint=async name=>fs.writeFileSync('art/snap-'+name+'.json',await p.evaluate(()=>{save();return localStorage.getItem('kwc-1987-v1')}))
 await p.goto(local('build/index.html'))
 await p.waitForFunction(()=>window.ready)
 await p.waitForTimeout(1050)
 if(!resume){
  await p.tap('#snap');await wait(2100)
  await snap('Counter')
  await view('neon');await wall('Counter')
  await lock('drawer',[3,0,2,1])
  await action('drawer');await wall('Counter')
  await action('trowel')
  await wall('Altar')
  await view('ticket')
  await wall('Altar')
  for(let i of [2,0,3,1]){
   if(!await p.locator('#mark-tile'+i).isVisible())await wall('Altar')
   await action('tile'+i,i===1?1300:365)
  }
  await wall('Altar');await action('lionA')
  await wall('Pipes');await action('cabinet',780);await action('cabinet')
  await wall('Pipes');await action('lionB')
  await wall('Pipes');await view('calendar');await wall('Pipes')
  await action('plaster',960);await lock('moonLock',[2,3,0,1],1330)
  await wall('Pipes');await action('lionB')
  await wall('Gate');await action('planter',971);await action('planter')
  await wall('Gate');await action('slot',1650)
  await wall('Gate');await action('dragonSocket');await action('phoenixSocket')
  await wall('Gate');await action('gate',1800);await wall('Gate')
  await target('route-Go upstairs');await checkpoint('clinic')
 }
 if(!resume||resume==='clinic'){
  await wall('Birdcages');await view('cage0')
  await wall('Cabinets');await lock('medicine',[3,0,2,1]);await action('medicine')
  await wall('Cabinets');await action('xray');await lock('xray',[1,3,0,2]);await action('xray')
  await wall('Guan Yu');await action('chestR');await action('chestR');await action('chestR')
  await wall('Guan Yu');await lock('chestL',[0,1,2,2,0,1])
  await action('chestL');await action('chestL')
  await wall('Guan Yu');await action('standD')
  await wall('Guan Yu');await action('standP')
  await wall('Guan Yu');await action('offering',1960)
  await wall('Guan Yu');await target('route-Enter incense room')
  await checkpoint('incense')
 }
 if(!resume||resume==='clinic'||resume==='incense'){
  await wall('Lantern');await action('lantern')
  await wall('Incense');await action('burner');await action('burner')
  await wall('Hatch');await action('hatch',1320)
  await p.tap('#bag');await p.tap('[data-view=lantern]');await p.tap('#action');await p.waitForTimeout(630)
  await wall('Hatch');await target('route-Enter light-well');await checkpoint('well')
 }
 await wall('Rope');await action('rope',3250)
 await snap('climb')
 await p.waitForFunction(()=>!a.climbing&&a.roof,null,{timeout:34000});await p.waitForTimeout(480)
 await snap('upper')
 await lock('roofDoor',[3,1,4,2],1400)
 await target('route-Step onto roof')
 await p.waitForFunction(()=>w.state.roofTime>7.43);await snap('jet')
 await p.waitForFunction(()=>ui().mode==='end',null,{timeout:22000})
 await p.waitForTimeout(1180);await snap('end')
 log('FINISHED',await p.evaluate(()=>[w.state.items,a.p.toArray(),w.state.flags.escaped]),errs)
 assert.equal(await p.evaluate(()=>w.state.items.length),14)
 assert.deepEqual(errs,[])
} catch(e){
 if(p){log('failure',await p.evaluate(()=>[ui?.(),a.p.toArray(),a.yaw,a.loc(),w.state.flags,document.body.innerText]));await snap('failure')}
 throw e
} finally{await b.close()}
