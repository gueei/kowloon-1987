// Compare the collision model with the actual render meshes, independent of a scripted solution.
import assert from 'node:assert/strict'
import {launch,local,track} from './play.mjs'
import fs from 'node:fs'
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:880,height:500},offline:true})
 track(page)
 await page.goto(local('build/index.html'))
 await page.waitForFunction(()=>window.ready)
 await page.keyboard.press('p')
 const results=await page.evaluate(()=>{
  const q=.05,space=a.world,rooms=w.rooms,output=[]
  const set=(...ids)=>{
   for(const id of ids)rule.flip(id,true,true)
   space.refresh()
  }
  const floor=(z,top)=>top?31.5:Math.min(2.7,Math.max(0,(z-3.045)*.72))
  function scan(name,top=false,testGeo=false){
   const ox=top?-5.4:-2.4,oz=top?14:-3,cols=top?217:97,rows=top?281:441
   for(let low of [false,true]){
    let H=low?.91:1.749,eye=low?.679:1.6
    let grid=new Uint8Array(cols*rows)
    const pos=(x,z)=>Math.round((x-ox)/q)+Math.round((z-oz)/q)*cols
    let queue=[top?pos(0,17.8):pos(.7,1.45)],minX=100,minZ=100,maxX=-100,maxZ=-100,spills=[]
    grid[queue[0]]=1
    for(let k=0;k<queue.length;k++){
     let i=queue[k],col=i%cols,row=Math.floor(i/cols)
     let x=ox+col*q,z=oz+row*q
     minX=Math.min(x,minX);maxX=Math.max(x,maxX);minZ=Math.min(z,minZ);maxZ=Math.max(z,maxZ)
     if(col===0||row===0||col>=cols-1||row>=rows-1){
      if(spills.length<3)spills.push([x,z]);continue
     }
     for(let near of [i-1,i+1,i-cols,i+cols]){
      if(grid[near])continue
      const u=ox+(near%cols)*q,v=oz+Math.floor(near/cols)*q
      if(space.test(u,v,H,top)){grid[near]=2;continue}
      queue.push(near);grid[near]=1
     }
    }
    const fixed=n=>+n.toFixed(3)
    const hit={}
    let triangles=0
    if(testGeo){
     // Intersect rendered triangles with the walking eye plane, then check whether that
     // line crosses a reachable 5 cm cell. Ignore smoke, light volumes and the player model.
     const pt=()=>new T.Vector3(),p=pt(),s=pt(),t=pt(),box=new T.Box3()
     const groups=(top?['house','roof']:['stall','stairs','clinic','back','well'])
     function visit(o){
      if(!o.visible||o.userData.fx||o.isPoints||o.isLine||o.isSprite)return
      if(o.isMesh&&o.geometry?.attributes.position&&!o.isInstancedMesh){
       let g=o.geometry
       if(!g.boundingBox)g.computeBoundingBox()
       box.copy(g.boundingBox).applyMatrix4(o.matrixWorld)
       if(box.max.x<minX-.05||box.min.x>maxX+.05||box.max.z<minZ-.05||box.min.z>maxZ+.05||box.max.y<floor(box.min.z,top)+eye-.028||box.min.y>floor(box.max.z,top)+eye+.028)return
       const attr=g.attributes.position,index=g.index
       const read=(v,i)=>{v.fromBufferAttribute(attr,index?index.getX(i):i).applyMatrix4(o.matrixWorld);v.y-=eye+floor(v.z,top)}
       let tag=o.name||o.material?.userData?.kind||'model'
       for(let a=o;a;a=a.parent)if(a.userData.hot||a.userData.room){tag=(a.userData.hot||a.userData.room)+'/'+tag;break}
       const near=(x,z)=>{
        if(x<minX-.03||x>maxX+.03||z<minZ-.03||z>maxZ+.03)return
        if(grid[pos(x,z)]===1){
         if(!hit[tag])hit[tag]={count:0,point:[fixed(x),fixed(z)]}
         hit[tag].count++
        }
       }
       function edge(u,v){
        if(u.y*v.y<0){let k=u.y/(u.y-v.y);near(u.x+k*(v.x-u.x),u.z+k*(v.z-u.z))}
        if(Math.abs(u.y)<.025)near(u.x,u.z)
       }
       const n=index?index.count:attr.count
       for(let i=0;i<n;i+=3){
        read(p,i);read(s,i+1);read(t,i+2);triangles++
        if(Math.min(p.y,s.y,t.y)>.025||Math.max(p.y,s.y,t.y)<-.025)continue
        edge(p,s);edge(s,t);edge(t,p)
       }
      }
      for(let c of o.children)visit(c)
     }
     for(let id of groups){let o=rooms[id];o.visible=true;o.updateWorldMatrix(true,true);visit(o)}
    }
    output.push({name,low,positions:queue.length,bounds:[minX,maxX,minZ,maxZ].map(fixed),spills,triangles,hit})
   }
  }
  scan('closed',false,true)
  set('shutter','gate','drawer','cabinet','lionA','cubPlaced','lionB','planter','plaster')
  scan('clinic',false,true)
  set('shrine','standD','standP','lampsLit','medicine','chestL','chestR','filmPlaced','xray','chair')
  scan('incense',false,true)
  set('burner','hatch','lanternLit')
  scan('shaft',false,true)
  scan('landing',true,false)
  set('roofDoor')
  scan('roof',true,true)
  return output
 })
 fs.writeFileSync('art/collisions.json',JSON.stringify(results,null,1))
 for(let r of results)console.log(r.name,r.low?'crouched':'standing',r.positions,r.bounds,JSON.stringify(r.hit))
 const limits={closed:[1.4,2.56],clinic:[11.55,13.6],incense:[14.55,16.23],shaft:[16.7,18.55],landing:[17.82,18.56],roof:[25,27.55]}
 for(const r of results){
  assert.equal(r.spills.length,0,r.name+' leak outside building')
  assert.deepEqual(r.hit,{},r.name+' mesh reaches the eye plane')
  const [lo,hi]=limits[r.name];assert.ok(r.bounds[3]>=lo&&r.bounds[3]<=hi,r.name+' depth '+r.bounds[3])
 }
}finally{await browser.close()}
