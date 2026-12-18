// State-only regression check. Browser tests separately validate reach, visibility and real controls.
import assert from 'node:assert/strict'
import {newState} from '../src/bootstrap.js'
import {items,locks,rules} from '../src/story.js'
import {hint} from '../src/hints.js'

function orders(list){
 return list.length?list.flatMap(id=>orders(list.filter(s=>s!==id)).map(seq=>[id,...seq])):[[]]
}
const noop=()=>{}
let paths=0,saves=0
for(const order of orders(['shutter','soil','cub','moon'])){
 for(let options=0;options<32;options++){
  let s=newState(),rule,climb=0
  function reload(){
   s=JSON.parse(JSON.stringify(s))
   const nodes=Object.fromEntries(items.map(id=>[id,{visible:true}]))
   rule=rules({state:s,nodes,hots:{},setMotion:noop,initMotions:noop},{sound:noop,notify:noop,climb:sign=>climb=sign})
   assert.equal(s.items.length,new Set(s.items).size)
   assert.ok(s.used.every(id=>s.items.includes(id)))
   assert.equal(s.used.length,new Set(s.used).size)
   assert.ok(s.items.every(id=>!rule.live(id)&&!nodes[id].visible))
   assert.ok(hint(s).every(text=>!!text))
   saves++
  }
  const act=id=>{
   let target=rule.info(id)
   assert.ok(target.act,'No action for '+id+' in '+order+' / '+options)
   target.act()
   reload()
  }
  const solve=(id,answer)=>{
   let lid=rule.info(id).lock
   assert.ok(lid,'No lock for '+id)
   let wrong=[...answer];wrong[0]=(wrong[0]+1)%locks[lid].values.length
   s.dials[lid]=wrong
   reload()
   assert.equal(rule.check(lid),false)
   if(lid==='roofLock')assert.equal(s.dials[lid].length,0)
   s.dials[lid]=answer
   reload()
   assert.ok(rule.check(lid));reload()
  }
  const noAction=id=>assert.ok(!rule.info(id).act&&!rule.info(id).lock,'Unlocked too soon: '+id)
  const tools=()=>{if(!s.items.includes('trowel'))act('trowel')}
  reload()
  for(let name of ['gate','slot','cabinet','lionA','lionB','planter','plaster','dragonSocket','phoenixSocket'])noAction(name)
  for(const part of order){
   if(part==='shutter'){
    solve('drawer',[3,0,2,1]);act('drawer');act('drawer');act('drawer');act('slot')
    assert.ok(s.flags.shutter)
   }
   if(part==='soil'){
    tools();act('planter');act('planter')
    assert.ok(rule.has('dragon'))
   }
   if(part==='cub'){
    act('tile2');act('tile1');assert.equal(s.sequence.length,0)
    act('tile2');act('tile2');assert.equal(s.sequence.length,0)
    for(let n of [2,0,3,1])act('tile'+n)
    assert.ok(s.flags.lionA)
    act('lionA');act('cabinet');act('cabinet');act('lionB')
    assert.ok(s.flags.cubPlaced)
   }
   if(part==='moon'){
    tools();act('plaster');solve('moonLock',[2,3,0,1])
    assert.ok(s.flags.moonLock)
   }
   assert.equal(!!s.flags.lionB,!!(s.flags.cubPlaced&&s.flags.moonLock))
   assert.ok(!s.flags.gate)
  }
  act('lionB')
  const sockets=options&1?['dragonSocket','phoenixSocket']:['phoenixSocket','dragonSocket']
  sockets.forEach(act);act('gate')
  assert.ok(s.flags.gate&&s.flags.shutter&&s.flags.dragonPlaced&&s.flags.phoenixPlaced)
  noAction('xray');noAction('chestR');noAction('offering')
  const chest=()=>{solve('chestL',[0,1,2,2,0,1]);act('chestL');act('chestL')}
  if(options&2){chest();noAction('offering')}
  solve('medicine',[3,0,2,1]);act('medicine');act('xray')
  solve('xray',[1,3,0,2]);act('xray');act('chestR');act('chestR');act('chestR')
  if(!(options&2))chest()
  const lamps=options&4?['standD','standP']:['standP','standD']
  act(lamps[0]);noAction('offering');act(lamps[1]);act('offering')
  assert.ok(s.flags.shrine&&s.flags.lampsLit)
  noAction('hatch');noAction('rope')
  const hatch=()=>{act('burner');act('burner');act('hatch')}
  if(options&8)hatch()
  act('lantern')
  if(!(options&16))act('lantern')
  if(!(options&8))hatch()
  if(options&16)act('hatch')
  assert.ok(s.flags.hatch&&s.flags.lanternLit)
  act('rope');assert.equal(climb,1)
  s.recorded=4;reload()
  solve('roofDoor',[3,1,4,2])
  assert.ok(s.flags.roofDoor)
  assert.deepEqual(new Set(s.items),new Set(items))
  act('descend');assert.equal(climb,-1)
  paths++
 }
}
console.log(paths,'alternate orders passed with',saves,'serialisation and state reconstruction checks.')
