import {launch,track,local} from './play.mjs'
const browser=await launch()
try{
 const width=Number(process.env.WIDTH||1320),height=Math.round(width*10/16)
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
 track(page)
 let start=Date.now()
 await page.goto(local('build/lighting.html'))
 await page.waitForFunction(()=>window.ready,null,{timeout:58000})
 const map={
  counter:[.589,1.6,1.229,-.36,1.094,-1.817,67],
  front:[-.376,1.6,1.667,.013,1.113,-1.983,61],
  gate:[-.101,1.6,-.784,-.03,1.08,2.34,66],
  earth:[.773,1.6,.519,-1.886,1.006,.042,58],
  pipe:[-.91,1.6,-.156,1.985,1.086,.102,66],
  pipeup:[-.74,1.6,.531,-1.118,2.25,2.292,64],
  pane:[1.17,1.6,1.807,1.22,1.56,2.5,70],
  under:[-.4,.68,-1.011,-.34,.442,-1.912,72],
  stallup:[.27,1.6,.345,.233,2.37,.26,84],
  corner:[1.673,1.6,-1.368,1.901,2.32,-1.856,76],
  stair:[-.396,1.6,2.02,-.49,4.57,7.7,64],
  stair2:[-.48,2.02,3.727,-.37,4.5,7.82,65],
  stair3:[-.811,4.3,7.91,-.546,2.492,4.399,72],
  chair:[-.57,4.3,8.17,.214,3.855,11.25,68],
  clinic:[.935,4.3,8.39,-.331,3.851,11.01,71],
  reverse:[1.12,4.3,11.87,-.07,3.82,7.9,67],
  bird:[1.312,4.3,10.132,-1.515,4.15,10.31,58],
  basin:[-.76,4.3,9.127,.927,4.044,7.723,62],
  jar:[.922,4.3,10.917,.54,3.718,10.232,46],
  clinicup:[.606,4.3,11.531,.88,5.03,11.445,84],
  feet:[-.88,3.379,9.34,.099,3.071,10.043,64],
  altar:[-.267,4.3,11.297,.063,3.913,13.24,69],
  rear:[-.25,4.294,11.43,.196,3.921,13.299,75],
  back:[-.12,4.3,13.721,.19,3.92,15.68,65],
  joss:[-.576,4.3,14.091,1.01,3.985,14.818,58],
  unlit:[-.11,4.3,16.76,.11,4.01,18.18,66],
  well:[-.11,4.3,16.44,.11,4.01,18.18,66],
  climb:[-.031,7.63,17.073,-.05,7.89,18.4,66],
  lip:[-.031,31.56,17.073,-.061,31.92,18.45,66],
  rail:[-.031,32.74,17.119,-.06,32.676,18.31,66],
  landing:[-.031,33.1,17.716,-.032,32.74,18.416,66],
  descend:[.019,33.1,18.111,.03,32.114,17.514,66],
  step:[-.19,33.1,17.992,.19,33.45,22.121,68],
  roof:[0,33.1,19.28,.21,34.006,23.61,63],
  approach:[0,33.1,20.94,.21,34.419,24.91,62],
  flyby:[0,33.1,20.94,-.18,36.131,24.27,68],
  dusk:[-.02,33.1,20.92,.96,33.05,24.87,66],
  roofhouse:[-.73,33.1,22.415,0,32.87,18.2,68]
 }
 let list=process.argv.slice(2)
 for(let [name,pos] of Object.entries(map)){
  if(list.length&&!list.includes(name))continue
  let stats=await page.evaluate(({name,pos})=>{
   let opt={}
   let f=w.state.flags
   f.gate=f.shutter=pos[2]>2||name==='stair'
   f.shrine=pos[2]>13.56||name==='rear'
   f.hatch=pos[2]>16.17
   f.lanternLit=f.hatch&&name!=='unlit'
   f.roofDoor=['step','roof','roofhouse','flyby','approach','dusk'].includes(name)
   f.lampsLit=f.standD=f.standP=['altar','rear','back','joss'].includes(name)
   w.state.roofTime=({roof:7.13,approach:7.53,flyby:8.146,dusk:18})[name]??-1
   w.initMotions()
   view(...pos,2.135)
   const a=view(...pos,2.146)
   return [a.join('/'),Object.entries(w.rooms).filter(([n,o])=>o.visible).map(([n])=>n).join(',')]
  },{name,pos})
  console.log('shot',name,...stats)
  await page.screenshot({path:'art/gallery-'+name+'.jpg',quality:96})
 }
} finally{await browser.close()}
