import {launch,track,local} from './play.mjs'
import fs from 'node:fs'
let b=await launch()
try{
 const page=await b.newPage()
 track(page)
 await page.goto(local('build/bake.html'))
 await page.waitForFunction(()=>!!window.output,null,{timeout:20000})
 let bytes=Buffer.from(await page.evaluate(()=>output),'base64')
 console.log('Baking against',bytes.length/36,'triangles.')
 fs.writeFileSync('art/scene.bin',bytes)
}finally{await b.close()}
