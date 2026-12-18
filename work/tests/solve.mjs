import {launch,track,local} from './play.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
let b=await launch(),p,errors=[]
let started=Date.now()
const log=(...a)=>console.log(((Date.now()-started)/1000).toFixed(1),...a)
async function snap(name){
 await p.waitForTimeout(120)
 await p.screenshot({path:'art/test-'+name+'.jpg',quality:91})
}
async function walk(x,z,max=.31){
 let was=await p.evaluate(({x,z,max})=>a.go({x,z},null,{range:max,prefer:.035}),{x,z,max})
 if(!was)throw new Error('No route '+x+'/'+z)
 await p.waitForFunction(()=>!a.moving,null,{timeout:11000})
 let diff=await p.evaluate(({x,z})=>Math.hypot(a.p.x-x,a.p.z-z),{x,z})
 if(diff>max+.135)throw new Error('Route interrupted '+diff)
}
async function lookAt(id){
 let d=await p.evaluate(id=>{
  let t=a.point(id),v=t.clone().sub(camera.position),l=Math.hypot(v.x,v.z)
  a.look(a.yaw-Math.atan2(-v.x,-v.z),a.pitch-Math.atan2(v.y,l))
  return v.length()
 },id)
 await p.waitForTimeout(91)
 let result=await p.evaluate(id=>[a.pick()?.id,a.available(id),a.clearSight(id,camera.position,a.point(id))],id)
 return {d,hit:result[0],live:result[1],clear:result[2]}
}
async function open(id){
 let k=await lookAt(id)
 if(!k.live)throw new Error('hidden '+id)
 if(k.hit!==id){
  let extra=await p.evaluate(id=>{
   let at=a.targets().find(o=>o.id===id)
   if(!at)return false
   for(let i=1;i<=7;i++)for(let j=0;j<12;j++){
    let x=at.x+i*11*Math.cos(j*Math.PI/6),y=at.y+i*11*Math.sin(j*Math.PI/6)
    if(a.pick(x,y)?.id===id)return {x,y}
   }
   return false
  },id)
  if(extra){await p.mouse.click(extra.x,extra.y);log('offset',id,'from',k.hit)}
  else{await snap('blocked-'+id);log('BLOCKED TARGET',id,k);errors.push(id);await p.evaluate(id=>inspect(id),id)}
 }else await p.keyboard.press('KeyE')
 await p.waitForFunction(()=>ui().mode==='inspect',null,{timeout:4500})
 let info=await p.evaluate(()=>[ui().id,document.querySelector('#action').textContent])
 assert.equal(id,info[0],id+' hit '+info[0])
 log('inspect',id,'"'+info[1]+'"',k.d.toFixed(2))
 return info[1]
}
async function use(id,wait=520){
 let btn=await open(id)
 if(!btn)throw new Error('No action '+id)
 await p.locator('#action').click()
 await p.waitForTimeout(wait)
}
async function view(id){
 await open(id);await snap('read-'+id);await p.keyboard.press('Escape');await p.waitForTimeout(75)
}
async function lock(id,values,wait=530){
 await open(id)
 await p.locator('#action').click()
 let which=await p.evaluate(()=>ui().lockID)
 if(!which)throw new Error('No lock '+id)
 await snap('lock-'+which)
 if(which!=='roofLock'){
  await p.locator('#action').click()
  assert.equal(await p.evaluate(()=>ui().lockID),which)
 }
 let buttons=await p.evaluate(({id,values})=>{
  // Convert control centres into screen coordinates via the inspector's view projection.
  let a=inspectorCamera.project(0,0),b=inspectorCamera.project(innerWidth,innerHeight)
  let p=(x,y)=>[(x-a.x)/(b.x-a.x)*innerWidth,(y-a.y)/(b.y-a.y)*innerHeight]
  let out=[]
  values.forEach((n,i)=>{
   if(id==='roofLock')out.push(p(((n-1)%2-.5)*.65,.073-Math.floor((n-1)/2)*.561))
   else if(id==='xray')out.push(p((i-1.5)*.655,(n-1.5)*.281))
   else for(let k=0;k<n;k++)out.push(id==='chestL'?p((i%3-1)*.603,(.5-Math.floor(i/3))*.574):p((i-1.5)*.663,id==='drawer'?-.122:0))
  })
  return out
 },{id:which,values})
 for(let [x,y] of buttons)await p.mouse.click(x,y)
 let got=await p.evaluate(id=>w.state.dials[id].slice(),which)
 assert.deepEqual(got,values)
 await p.waitForTimeout(192);await snap('solved-'+which)
 await p.locator('#action').click();await p.waitForTimeout(wait)
 assert.equal(await p.evaluate(()=>ui().mode),'world')
}
try{
 p=await b.newPage({viewport:{width:1136,height:710}})
 track(p)
 p.on('pageerror',e=>errors.push(e.message))
 let start=process.argv[2]
 if(start)await p.addInitScript(data=>localStorage.setItem('kwc-1987-v1',data),fs.readFileSync('art/'+start+'.json','utf8'))
 await p.goto(local('build/index.html'))
 await p.waitForFunction(()=>window.ready,null,{timeout:40000})
 await p.waitForTimeout(810)
 async function checkpoint(id){
  let saved=await p.evaluate(()=>{save();return localStorage.getItem('kwc-1987-v1')})
  fs.writeFileSync('art/'+id+'.json',saved)
 }
 if(!start){
  await view('neon')
  await walk(.344,-.614)
  await lock('drawer',[3,0,2,1])
  await use('drawer',120)
  await p.keyboard.press('c');await p.waitForTimeout(490)
  await snap('crouch');await use('trowel',104)
  await p.keyboard.press('c')
  await walk(-.738,-.436)
  await view('ticket')
  for(let i of [2,0,3,1])await use('tile'+i,i===1?1250:182)
  await walk(-.68,1.04)
  await use('lionA',124)
  await walk(.93,1.208)
  await use('cabinet')
  await use('cabinet',130)
  await use('lionB')
  await walk(.78,-.326)
  await view('calendar')
  await use('plaster',724)
  await lock('moonLock',[2,3,0,1],1240)
  await walk(.874,1.09)
  await use('lionB',139);await use('planter',937);await use('planter',115)
  await walk(-.23,1.19)
  await use('slot',1684);await use('dragonSocket',131);await use('phoenixSocket',137)
  await use('gate',1768)
  await snap('open-gate');await checkpoint('stall-done')
 }
 if(!start||start==='stall-done'){
  await walk(-.455,8.156)
  await snap('stairs-top')
  await walk(.611,8.928)
  await lock('medicine',[3,0,2,1]);await use('medicine',110)
  await walk(1.102,10.527)
  await use('xray',533)
  await view('film').catch(e=>{if(!e.message.includes('hidden'))throw e})
  await snap('radiograph')
  await lock('xray',[1,3,0,2])
  await use('xray',130)
  await walk(-.422,11.668)
  await use('chestR');await use('chestR',130);await use('chestR',120)
  await walk(.86,11.641)
  await lock('chestL',[0,1,2,2,0,1]);await use('chestL',114);await use('chestL',121)
  await walk(.021,12.065)
  await use('standD',450);await use('standP',430)
  await use('offering',1901);await snap('secret')
  await checkpoint('clinic-done')
 }
 if(start!=='ascent'){
  await walk(.001,14.541)
  await use('lantern',135)
  await use('burner',570);await use('burner',130)
  await use('hatch',1299);await snap('dark')
  await use('hatch');await snap('lantern');await checkpoint('ascent')
 }
 await walk(-.103,16.735)
 await use('rope',2256)
 await snap('climbing')
 await p.waitForFunction(()=>!a.climbing&&a.roof,null,{timeout:33000})
 await snap('landing')
 await lock('roofLock',[3,1,4,2],1333)
 await p.keyboard.down('w');await p.waitForFunction(()=>w.state.roofTime>=0,null,{timeout:5300});await p.keyboard.up('w')
 await p.waitForFunction(()=>w.state.roofTime>7.67)
 await snap('747')
 await p.waitForFunction(()=>ui().mode==='end',null,{timeout:25000})
 await p.waitForTimeout(1200);await snap('end')
 assert.equal(await p.evaluate(()=>w.state.items.length),14)
 assert.deepEqual(errors,[])
 log('FINISHED',await p.evaluate(()=>[w.state.items,w.state.flags,a.p.toArray()]),'issues',errors)
} catch(e){
 if(p){log('failure',await p.evaluate(()=>[typeof ui==='function'?ui():null,typeof w==='undefined'?{}:w.state,typeof a==='object'?a.p.toArray():null,document.body.innerText]));await snap('failure')}
 throw e
} finally{await b.close()}
