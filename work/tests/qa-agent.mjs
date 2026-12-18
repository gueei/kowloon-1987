import {launch,track,local} from './play.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const mode=process.argv[2]||'snap', phone=process.argv.includes('phone')
const browser=await launch()
const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1220,height:740},hasTouch:phone,isMobile:phone,offline:true})
const shot=async name=>page.screenshot({path:'art/qa-agent-'+name+(phone?'-phone':'')+'.jpg',quality:93})
try {
 track(page)
 await page.goto(local('build/index.html'),{timeout:60000})
 await page.waitForFunction(()=>window.ready,null,{timeout:70000})
 await page.evaluate(()=>{
  prefs.quality='low';prefs.dynamic=false;viewport.resize('low',.8)
  window.qa={
   turn(steps=0){a.turn(steps);for(let i=0;i<7;i++)a.update(.06);viewport.toggleRooms();scene.updateMatrixWorld(true)},
   spot(x,z,y=0,p=-.178,top=false,low=false){a.teleport(x,z,y,p,top,low);viewport.toggleRooms();scene.updateMatrixWorld(true)},
   unlock(...flags){for(let id of flags)rule.flip(id,true,true);a.world.refresh();viewport.toggleRooms();scene.updateMatrixWorld(true)},
   focus(id){let pt=a.point(id).sub(camera.position);a.look(a.yaw-Math.atan2(-pt.x,-pt.z),a.pitch-Math.atan2(pt.y,Math.hypot(pt.x,pt.z)));a.update(.02);scene.updateMatrixWorld(true)},
   compare(){let marks=a.markers();return [a.wallName(),marks.map(o=>o.id+'@'+(o.x|0)+','+(o.y|0)).join(' '),marks.filter(o=>marks.find(n=>n!==o&&Math.hypot(o.x-n.x,o.y-n.y)<27)).map(o=>o.id)]},
   all(){return Array.from({length:4},(_,i)=>{qa.turn(i===0?0:1);return qa.compare()})},
   walk(max=240){for(let i=0;i<max;i++){a.update(.055);viewport.toggleRooms();if(!a.moving)break}scene.updateMatrixWorld(true);return [a.p.toArray().map(n=>+n.toFixed(2)),a.loc(),a.wallName(),ui()]},
   data(){return Object.fromEntries(Object.values(w.hots).filter(o=>a.available(o.id)).map(({id})=>[id,a.point(id).toArray().map(n=>+n.toFixed(3))]))},
  }
 })
 if(mode==='snap'){
  await page.keyboard.press('v')
  await page.waitForTimeout(750);await shot('snap')
  console.log('START',await page.evaluate(()=>[qa.all(),qa.data()]))
  console.log('ALTAR',await page.evaluate(()=>{qa.spot(.01,.01);return qa.all()}))
  console.log('ROUTES',await page.evaluate(()=>{
   let report=[]
   for(let [pt,id,turn] of [[[.698,1.443],'drawer',0],[[.698,1.443],'neon',0],[[.698,1.443],'tile0',3],[[.698,1.443],'plaster',1],[[.698,1.443],'gate',2]]){
    qa.spot(...pt,-turn*Math.PI/2);let m=a.markers().find(o=>o.id===id);if(!m){report.push([id,'NOT FOUND']);continue}m.select();let end=qa.walk();backToPlay();report.push([id,end,qa.all()])
   }
   return report
  }).then(x=>JSON.stringify(x)))
  console.log('DOORS',await page.evaluate(()=>{
    qa.unlock('gate','shutter','shrine','hatch','roofDoor')
    let report=[]
    for(let [p1,p2,y,roof] of [[.698,1.443,Math.PI,false],[-.458,1.92,Math.PI,false],[-.44,8.01,0,false],[-.44,8.01,Math.PI,false],[.03,11.19,Math.PI,false],[-.12,14.57,Math.PI,false],[-.12,14.57,0,false],[-.136,16.86,0,false],[-.031,17.888,Math.PI,true]]){
      qa.spot(p1,p2,y,-.178,roof);let list=a.markers(),m=list.find(o=>o.id.startsWith('route'));report.push([[p1,p2],list.map(o=>o.id),m&&Object.keys(m)]);if(m){m.select();report.at(-1).push(qa.walk())}
    }
    qa.spot(-.44,8.01,Math.PI);report.push(qa.data(),qa.all());qa.spot(.58,11.096,Math.PI);report.push(qa.data(),qa.all());qa.spot(-.12,14.57,Math.PI);report.push(qa.data(),qa.all());qa.spot(-.031,17.888,Math.PI,-.178,true);report.push(qa.data(),qa.all())
    return report
  }).then(x=>JSON.stringify(x)))
 }
 if(mode==='reach'){
  await page.keyboard.press('v')
  let reports=await page.evaluate(()=>{
   let checks=[]
   function test(name,origin,group,flags=[],top=false,omit=[]){
    qa.unlock(...flags);qa.spot(...origin,0,-.178,top);let ids=Object.values(w.hots).filter(o=>group.includes(o.room)&&a.available(o.id)&&!omit.includes(o.id)).map(o=>o.id)
    const data={}
    for(let id of ids){
     let pos=a.point(id),vis=0,pick=0,nav=false,nc=0,end=null,aim=[],best=null
     let offset=0
     for(let low of [false,true]){
      let pts=[]
      const outside=group.includes('roof')
      for(let x=outside?-4.6:-1.81;x<=(outside?4.6:1.81);x+=.32)for(let z=outside?14.94:origin[1]-5;z<(outside?27.09:origin[1]+5.15);z+=.32){
       if(Math.hypot(pos.x-x,pos.z-z)>2.85||a.world.test(x,z,low?.91:1.749,top))continue
       let p={x,z,d:Math.hypot(pos.x-x,pos.z-z)}
       pts.push(p)
      }
      pts.sort((a,b)=>Math.abs(a.d-1.35)-Math.abs(b.d-1.35))
      for(let p of pts){
       qa.spot(p.x,p.z,0,-.178,top,low)
       if(!a.available(id)||!a.clearSight(id,camera.position,pos))continue
       vis++
       qa.focus(id)
       if(a.pick()?.id!==id)continue
       pick++
       let route=a.world.route({x:origin[0],z:origin[1]},p,low?.91:1.749,top,{range:.185,prefer:.06})
       if(!route)continue
       nav=true
       let mark=a.markers().find(o=>o.id===id)
       if(!mark&&!id.startsWith('clinic-')&&!id.startsWith('stall-')&&!outside)continue
       if(!mark)a.approach(a.pick(),true)
       else mark.select()
       let res=qa.walk()
       end=res[3].id===id?'ok':res
       best=[a.p.x.toFixed(2),a.p.z.toFixed(2),a.crouch]
       if(!a.clearSight(id,camera.position,pos))end='blocked after approach'
       if(a.world.test(a.p.x,a.p.z,a.crouch?.91:1.749,top))end='collision after approach'
       backToPlay()
       break
      }
      if(end)break
     }
     data[id]=[end||[vis,pick,nav],best]
    }
    checks.push({name,data})
   }
   test('stall', [.698,1.443],['stall'])
   test('stall open',[.05,.03],['stall'],['drawer','lionA','lionB','cabinet','plaster','planter','cubPlaced'],false,Object.keys(checks[0].data))
   test('clinic',[-.44,8.01],['clinic'],['shutter','gate'])
   test('clinic open',[-.44,8.01],['clinic'],['medicine','xray','chestR','chestL'],false,Object.keys(checks[2].data))
   test('incense',[-.12,14.57],['back'],['shrine','burner'])
   test('well',[-.12,14.57],['well'],['hatch','lanternLit'])
   test('upper',[-.031,17.888],['house'],[],true)
   w.state.roofTime=18;w.state.endingSeen=true
   test('rooftop',[0,20.92],['roof'],['roofDoor'],true)
   return checks
  })
  console.log(JSON.stringify(reports))
  const props=Object.assign({},...reports.map(q=>q.data))
  fs.writeFileSync('art/reachable.json',JSON.stringify(reports,null,1))
  assert.ok(Object.keys(props).length>=81,'Some inspectable objects were missing')
  for(let [name,check] of Object.entries(props))assert.equal(check[0],'ok',name)
 }
 if(mode==='items'){
  await page.waitForTimeout(700)
  for(let id of ['neon','drawer','trowel','ticket','tile0','tile1','tile2','tile3','calendar','cabinetKey','dragon','phoenix','cage0','cage1','cage2','cage3','film','xray','chart','roofLock','rope','hatchKey','chestKey','dragonLamp','phoenixLamp','plaster','chestL']){
   await page.evaluate(id=>{
    if(id==='hatchKey'||id==='chestKey')qa.unlock('burner','xray')
    if(id==='xray')qa.unlock('filmPlaced')
    inspect(id)
   },id)
   await page.waitForTimeout(120)
   await shot(id)
   console.log(id,await page.evaluate(()=>[ui(),document.getElementById('info').textContent]))
  }
 }
 if(mode==='locks'){
  await page.waitForTimeout(650)
  const click=async(x,y)=>phone?page.touchscreen.tap(x,y):page.mouse.click(x,y)
  for(let [id,order] of Object.entries({drawer:[3,0,2,1],moonLock:[2,3,0,1],medicine:[3,0,2,1],xray:[1,3,0,2],chestL:[0,1,2,2,0,1],roofLock:[3,1,4,2]})){
   let coords=await page.evaluate(({id,order})=>{
    qa.unlock('plaster','filmPlaced')
    inspect(id);document.getElementById('action').click()
    let P=inspectorCamera.project(0,0),D=inspectorCamera.project(1,1).sub(P)
    const pt=(x,y)=>[(x-P.x)/D.x,(y-P.y)/D.y]
    const coords=[]
    if(id==='roofLock'){
     for(let num of order)coords.push(pt(((num-1)%2-.5)*.65,.073-Math.floor((num-1)/2)*.561))
    }else for(let i=0;i<order.length;i++){
      if(id==='xray')coords.push(pt((i-1.5)*.655,(order[i]-1.5)*.281))
      else for(let n=0;n<order[i];n++)coords.push(id==='chestL'?pt((i%3-1)*.603,(.5-Math.floor(i/3))*.574):pt((i-1.5)*.663,id==='drawer'?-.122:0))
    }
    return coords
   },{id,order})
   await page.locator('#action').click()
   let fail=await page.evaluate(()=>[ui(),document.getElementById('info').textContent])
   if(id==='roofLock'){
    for(let p of coords.slice(0,3))await click(...p)
    await page.locator('#secondary').click()
   }
   for(let p of coords)await click(...p)
   await page.waitForTimeout(280);await shot('lock-'+id)
   let result=await page.evaluate(id=>[ui(),w.state.dials[id],document.getElementById('values').textContent],id)
   await page.locator('#action').click()
   console.log(id,{fail,result,after:await page.evaluate(id=>[ui(),w.state.flags[id]],id)})
   await page.evaluate(()=>backToPlay())
  }
 }
 if(mode==='depth'){
  await page.waitForTimeout(650)
  await page.evaluate(()=>{
   const orig=r.render.bind(r)
   window.depthtest=false
   r.render=(sc,cam)=>{
    if(cam!==camera&&ui().mode==='inspect'&&depthtest){
     cam.near=cam.position.z*.023;cam.far=cam.position.z*4
     cam.updateProjectionMatrix()
    }
    return orig(sc,cam)
   }
  })
  for(let enabled of [false,true]){
   await page.evaluate(enabled=>{
    window.depthtest=enabled
    w.state.dials.chestL=[0,1,2,2,0,1]
    inspect('chestL',false,true)
   },enabled)
   await page.waitForTimeout(600);await shot('chest-lock-'+enabled)
   await page.evaluate(()=>inspect('chestL'))
   await page.waitForTimeout(230);await shot('chest-inspect-'+enabled)
   await page.evaluate(()=>inspect('neon'))
   await page.waitForTimeout(230);await shot('neon-'+enabled)
  }
 }
 if(mode==='edges'){
  await page.keyboard.press('v')
  await page.waitForTimeout(650)
  console.log('Landing',await page.evaluate(()=>{
   qa.unlock('shutter','gate','shrine','hatch','lanternLit')
   qa.spot(-.031,17.888,Math.PI,-.304,true);let here=qa.compare(),targets=a.targets().map(o=>[o.id,o.x,o.y]);let after=qa.all()
   qa.spot(-.031,17.888,Math.PI,-.304,true);
   return {here,targets,after}
  }))
  await page.waitForTimeout(420);await shot('landing')
  console.log('interior closed sight lines',await page.evaluate(()=>{
   let report=[]
   for(let id of ['shrine','hatch','gate','shutter','lanternLit'])rule.flip(id,false,true)
   for(let [spot,ids] of [[[.05,11.91,Math.PI],['burner','hatch','lantern','joss','rope']],[[.05,14.69,Math.PI],['rope']],[[.05,1.69,Math.PI],['shutter']]]){
    qa.spot(...spot);report.push([spot,ids.map(id=>{qa.focus(id);let has=a.available(id),aim=a.pick(),marks=a.markers();return [id,has,aim?.id,marks.map(o=>o.id)]})])
   }
   return JSON.stringify(report)
  }))
  console.log('roof simulation',await page.evaluate(()=>{
   qa.unlock('gate','shutter','shrine','hatch','lanternLit')
   qa.spot(.04,17.08,Math.PI,-.304,false);a.startClimb(1)
   let t=0,checkpoints=[]
   for(let k=0;k<350;k++){a.update(.05);viewport.toggleRooms();w.update(t,.05);t+=.05;if(k%14===0)checkpoints.push([+a.p.y.toFixed(2),w.state.recorded,a.loc()]);if(!a.climbing)break}
   let roof=a.markers().map(o=>o.id)
   return JSON.stringify({checkpoints,roof,inspect:a.pick()?.id,canClimbDown:a.available('descend')})
  }))
 }
 if(mode==='inputs'){
  await page.waitForTimeout(600)
  await page.evaluate(()=>{qa.unlock('shutter','gate','shrine','hatch','lanternLit');qa.spot(-.45,1.82,Math.PI);inspect('rope');backToPlay()})
  await page.keyboard.press('i')
  await page.locator('[data-view=rope]').click()
  console.log('bag',await page.evaluate(()=>[ui(),document.getElementById('action').hidden]))
  await page.keyboard.press('e')
  console.log('after E',await page.evaluate(()=>[ui(),a.climbing]))
  await page.keyboard.press('Escape')
  await page.keyboard.press('v')
  await page.waitForTimeout(950)
  console.log('routes',await page.evaluate(()=>[ui(),a.loc(),a.snap,a.markers().map(o=>o.id)]))
  await page.keyboard.press('ArrowUp')
  console.log('navigation',await page.evaluate(()=>qa.walk()))
  await page.evaluate(()=>{qa.unlock('filmPlaced');inspect('xray',false,true)})
  await page.waitForTimeout(220)
  let pts=await page.evaluate(()=>{
   let P=inspectorCamera.project(0,0),D=inspectorCamera.project(1,1).sub(P)
   const pt=(x,y)=>[(x-P.x)/D.x,(y-P.y)/D.y]
   return [1,3,0,2].map((v,i)=>[pt((i-1.5)*.655,-.4215),pt((i-1.5)*.655,(v-1.5)*.281)])
  })
  for(let [start,end] of pts){
   await page.mouse.move(...start);await page.mouse.down();await page.mouse.move(...end,{steps:5});await page.mouse.up()
  }
  console.log('slider drag',await page.evaluate(()=>[w.state.dials.xray,ui()]))
  await page.keyboard.press('e')
  console.log('slider result',await page.evaluate(()=>[ui(),w.state.flags.xray]))
  await page.evaluate(()=>{qa.spot(-.43,8.02,Math.PI);inspect('jar')})
  await page.waitForTimeout(290);await shot('jar-before')
  await page.mouse.move(549,319);await page.mouse.down();await page.mouse.move(750,400,{steps:8});await page.mouse.up()
  await page.mouse.wheel(0,-315);await page.waitForTimeout(250);await shot('jar-after')
  await page.locator('#resetView').click();await page.waitForTimeout(250);await shot('jar-reset')
 }
} finally{await browser.close()}
