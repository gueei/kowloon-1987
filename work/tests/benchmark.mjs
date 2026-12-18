import {launch,local,track} from './play.mjs'
import fs from 'node:fs'
const b=await launch()
try{
 let mode=process.argv[2]||'balanced',touch=mode==='low'
 let [width,height]=touch?[844,390]:mode==='high'?[1920,1080]:[1440,900]
 const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,offline:true})
 track(p)
 await p.addInitScript(m=>localStorage.setItem('kwc-1987-pref',JSON.stringify({quality:m,dynamic:false})),mode)
 await p.goto(local('build/index.html'))
 await p.waitForFunction(()=>window.ready)
 await p.waitForTimeout(940)
 await p.keyboard.press('m');await p.keyboard.press('m')
 let stats=await p.evaluate(async()=>{
   const gpu=r.getContext(),d=gpu.getExtension('WEBGL_debug_renderer_info')
   let report={gpu:d?gpu.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown',quality:w.quality,width:r.domElement.width,height:r.domElement.height,samples:viewport.post.target.samples,tests:[]}
   const open=(...ids)=>{for(let id of ids)rule.flip(id,true,true);a.world.refresh()}
   const sample=async(name,seconds,action)=>{
    let times=[],draws=[],tris=[],last=0,longFrames=[]
    await new Promise(resolve=>{
     const tick=t=>{
      if(!last)last=t
      else {
       if(t-last>34)longFrames.push({at:+((t-first)*.001).toFixed(2),ms:+(t-last).toFixed(1),y:+camera.position.y.toFixed(2),z:+camera.position.z.toFixed(2)})
       times.push(t-last);last=t
      }
      draws.push(r.info.render.calls)
      tris.push(r.info.render.triangles)
      if((t-first)/1000>=seconds){resolve();return}
      action?.((t-first)/1000)
      requestAnimationFrame(tick)
     }
     let first=performance.now()
     requestAnimationFrame(tick)
    })
    times.sort((a,b)=>a-b)
    const ms=times.reduce((a,b)=>a+b,0)
    const pct=(v)=>+times[Math.floor(times.length*v)].toFixed(2)
    report.tests.push({name,fps:+(times.length*1000/ms).toFixed(2),median:pct(.5),p95:pct(.95),p99:pct(.99),worst:+times.at(-1).toFixed(1),over35:times.filter(t=>t>35).length,longFrames:longFrames.slice(0,8),avgCalls:Math.round(draws.reduce((a,b)=>a+b,0)/draws.length),maxTris:Math.max(...tris)})
   }
   await sample('Stall pan',5,t=>a.look(.021,.005*Math.cos(t*2.3)))
   open('shutter','gate')
   a.teleport(-.45,1.76,Math.PI,.214);a.go({x:-.49,z:8.28})
   await sample('First stair transit',3.68)
   a.teleport(-.675,8.463,Math.PI,-.15)
   await sample('Surgery pan',5,t=>a.look(-.021,.005*Math.sin(t*2.4)))
   open('shrine','hatch','lanternLit')
   a.teleport(-.087,16.846,Math.PI,.01);a.startClimb(1)
   await sample('Entire ascent',14.8)
   open('roofDoor')
   a.teleport(.018,17.855,Math.PI,.04,true)
   a.keys.add('KeyW')
   await sample('First flyover',14.8)
   report.end=ui()
   return report
 })
 console.log(JSON.stringify(stats,null,2))
 fs.writeFileSync('art/perf-'+mode+'.json',JSON.stringify(stats,null,2))
}finally{await b.close()}
