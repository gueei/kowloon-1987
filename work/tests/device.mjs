import {launch,track,local} from './play.mjs'
const b=await launch()
try{
 let touch=process.argv[2]!=='laptop',finished=process.argv[3]==='final'
 let page=await b.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:touch?3:1,isMobile:touch,hasTouch:touch})
 track(page)
 await page.goto(local(finished?'../outputs/Kowloon 1987.html':'build/index.html'))
 await page.waitForFunction(()=>window.ready)
 await page.waitForTimeout(870)
 let kind=touch?'phone':'desktop'
 async function snap(s){await page.waitForTimeout(175);await page.screenshot({path:'art/'+kind+s+'.jpg',quality:93,scale:'css'})}
 await snap('-game')
 if(touch){
  console.log('mobile',await page.evaluate(()=>[screen.width,innerWidth,innerHeight,document.querySelector('#world').width]))
  await page.tap('#snap');await page.waitForTimeout(550);await snap('-snap')
  console.log('visible',await page.locator('.hotspot').allTextContents())
  if(await page.locator('#mark-drawer').isVisible()){
   await page.tap('#mark-drawer');await page.waitForTimeout(2200)
   await snap('-inspect')
   if(await page.locator('#action').isVisible()){
    await page.tap('#action');await snap('-wheels')
    if(!finished){
     let coord=await page.evaluate(()=>{
      let a=inspectorCamera.project(0,0),b=inspectorCamera.project(innerWidth,innerHeight)
      return [0,1,2,3].map(i=>[((i-1.5)*.663-a.x)/(b.x-a.x)*innerWidth,(-.122-a.y)/(b.y-a.y)*innerHeight])
     })
     for(let i of [0,0,0,2,2,3])await page.touchscreen.tap(...coord[i])
     await snap('-dialled')
     await page.tap('#action');await page.waitForTimeout(740)
     console.log('solved',await page.evaluate(()=>[ui(),w.state.dials.drawer,w.state.flags.drawer]))
    }
   }
  }
  await page.setViewportSize({width:844,height:390})
  await page.waitForTimeout(860);await snap('-landscape')
  await page.tap('#settings');await snap('-menu')
  await page.tap('#close')
  if(await page.locator('#snap[aria-pressed=true]').count())await page.tap('#snap')
  let cd=await page.context().newCDPSession(page)
  const drag=async(id,x,y)=>{
   let pt=await page.locator(id).boundingBox(),start=[pt.x+pt.width*.5,pt.y+pt.height*.5]
   const fire=(t,x,y)=>cd.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y,id:0}]})
   await fire('touchStart',...start)
   for(let i=0;i<8;i++){await fire('touchMove',start[0]+x*(i+1)/8,start[1]+y*(i+1)/8);await page.waitForTimeout(44)}
   await fire('touchEnd')
  }
  if(!finished){
   let before=await page.evaluate(()=>a.p.toArray())
   await drag('#joy',5,43);await drag('#world',154,-42)
   console.log('moved',before,await page.evaluate(()=>[a.p.toArray(),a.yaw,a.pitch]))
   await page.tap('#duck');await snap('-crouched')
  }
 }
 if(!finished){
  const perf=async()=>{
   const z=await page.evaluate(async()=>{
    let start=performance.now(),traces=[],last=start
    await new Promise(r=>{function f(t){traces.push(t-last);last=t;if(t-start>3200)r();else requestAnimationFrame(f)}requestAnimationFrame(f)})
    let result={fps:traces.length*1e3/(last-start),med:traces.sort((a,b)=>a-b)[Math.floor(traces.length*.5)],p95:traces[Math.floor(traces.length*.95)],render:[r.domElement.width,r.domElement.height,w.quality],calls:r.info.render.calls}
    return result
   })
   console.log('bench',kind,z)
  }
  await page.evaluate(()=>{a.teleport(.6,1.432,.3);a.snapMode(false)})
  await perf()
  await page.evaluate(()=>a.teleport(-.6,8.24,Math.PI,-.2))
  await page.waitForTimeout(1100);await perf()
  await page.evaluate(()=>{w.state.flags.lanternLit=true;a.teleport(-.11,16.90,Math.PI,-.03)})
  await page.waitForTimeout(1000);await perf();await snap('-well')
  await page.evaluate(()=>a.teleport(-.01,21.04,Math.PI,.14,true))
  await page.waitForTimeout(1900);await perf()
 }
}finally{await b.close()}
