import {launch,local} from './play.mjs'
import assert from 'node:assert/strict'
const browser=await launch([],true)
try{
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const page=await browser.newPage({viewport:{width,height},offline:true})
  let errors=[],external=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())})
  await page.goto(local('../outputs/Field guide.html'))
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:'art/guide-'+width+'.jpg',quality:93})
  assert.equal(await page.locator('details[open]').count(),0)
  for(let el of await page.locator('summary').all())await el.click()
  assert.equal(await page.locator('details[open]').count(),5)
  for(let el of await page.locator('img').all()){
   await el.scrollIntoViewIfNeeded()
   await el.evaluate(o=>o.decode())
   assert.equal(await el.evaluate(o=>o.naturalWidth),1320)
  }
  const body=await page.evaluate(()=>[document.body.scrollWidth,innerWidth,document.querySelector('.play').href])
  assert.ok(body[0]<=body[1]);assert.equal(body[2],local('../outputs/Kowloon 1987.html'))
  assert.deepEqual(errors,[]);assert.deepEqual(external,[])
  console.log(width,'OK',body[0],'px, no overflow, all three plates decoded')
  await page.close()
 }
}finally{await browser.close()}
