// Canonical puzzle rules. All room logic lives here so a loaded save follows the same transitions.
export const items=['crank','trowel','cabinetKey','cub','dragon','phoenix','film','chestKey','chart','matches','dragonLamp','phoenixLamp','hatchKey','lantern']
export const locks={
 drawer:{title:'Colour wheels',values:['Pink','Gold','Green','Blue'],answer:[3,0,2,1],tip:'Turn each dot to match the shape above it.'},
 moonLock:{title:'Lunar dials',values:['New','First quarter','Full','Last quarter'],answer:[2,3,0,1],tip:'Set the four phases in calendar order.'},
 medicine:{title:'Sliding bolts',values:['Up','Right','Down','Left'],answer:[3,0,2,1],tip:'Set the four arrows, then release the bars.'},
 xray:{title:'X-ray viewer',values:['1','2','3','4'],answer:[1,3,0,2],tip:'Slide the four catches to the heights marked on the film.'},
 chestL:{title:'Six seals',values:['Fish','Coin','Knot'],answer:[0,1,2,2,0,1],tip:'Turn the six symbol wheels to match the paper chart.'},
 roofLock:{title:'Rooftop lock',values:['1','2','3','4'],answer:[3,1,4,2],tip:'Enter the numbers in the order you passed them on the way up.'}
}
const labels={
 neon:['Bent-glass neon','Fish, coin, leaf, bowl. The same little pictures are stamped on the red drawer below.'],
 drawer:['Lacquer drawer','Four enamel dots sit under a row of symbols.'],
 pot:['Stockpot','The burner is still warm. Steam beads on the dented rim.'],
 strainers:['Noodle strainers','Fine bamboo hoops hold the mesh. One handle has darkened from years in the broth.'],
 block:['Chopping block','A deep hollow and a scatter of chopped greens mark the cook’s favourite spot.'],
 trowel:['Garden trowel','Damp soil clings to the blade. The edge is thin enough to slip behind loose plaster.'],
 crank:['Shutter crank','A square drive with flecks of green paint. The grip spins freely.'],
 altar:['Earth-god altar','Fresh oranges and grey ash frame four mahjong tiles. Each one yields a little under a finger.'],
 oranges:['Mandarin oranges','An offering for good fortune. The skin still carries the scent of citrus.'],
 plaque:['Carved tablet','The gilded inscription honours the local earth god. Two stone guardians watch the shop.'],
 ticket:['Mark Six ticket','The first four numbers have been circled. A pencil arrow runs from one to four.'],
 lionA:['Stone guardian','There is a narrow seam below the lion. Four small brass pins lead back to the altar.'],
 cabinetKey:['Brass cabinet key','Green paint is caught in the notches.'],
 calendar:['Torn lunar calendar','Wednesday, 7 October 1987. The fifteenth day of the eighth lunar month. Mid-Autumn Festival.'],
 cabinet:['Wall cabinet','A small brass keyhole in a field of chipped green enamel.'],
 cub:['Stone lion cub','A round polishing mark on the bottom matches the empty stone pedestal.'],
 plaster:['Cracked plaster','A hollow patch near the sign. The broken edge lifts a few millimetres.'],
 moonLock:['Lunar dials','Each little disc has four stops. A full moon, two halves and an empty sky.'],
 lionB:['Second pedestal','Its circular recess is just large enough for a small carving.'],
 pipes:['Tapped pipes','Condensation travels down a knot of copper and galvanised iron. The bucket catches the rest.'],
 bucket:['Tin bucket','Each drop sets the reflection trembling.'],
 planter:['Window planter','The soil is freshly turned. A hard edge shows between the roots.'],
 dragon:['Dragon medallion','A coiled dragon on a round seal. The same character, 龍, is on the gate.'],
 phoenix:['Phoenix medallion','A feathered seal pressed with 鳳. Its rim fits the lower socket on the gate.'],
 dragonSocket:['Dragon socket','The upper recess bears the character 龍.'],
 phoenixSocket:['Phoenix socket','The lower recess bears the character 鳳.'],
 gate:['Folding gate','Two round sockets hold the gate shut. The rolling shutter behind it is halfway down.'],
 shutter:['Rolling shutter','A chain leads from the corrugated steel curtain to the square drive beside the gate.'],
 slot:['Crank socket','The square drive is worn bright at the corners.'],
 chair:['Hydraulic chair','A cast-iron pump lifts the cracked vinyl seat. A small foot pedal is still connected.'],
 tray:['Instrument tray','Fine picks, forceps and a little mirror sit under the examination lamp.'],
 jar:['Denture jar','A set of acrylic dentures floats in cloudy water.'],
 cage0:['First birdcage','The first tag, at the left end of the rack, points left.'],
 cage1:['Second birdcage','The tag on the second cage points up.'],
 cage2:['Third birdcage','The third tag points down.'],
 cage3:['Fourth birdcage','The last cage carries a right-pointing tag.'],
 medicine:['Medicine cabinet','Two steel bars are held in place by four rotating arrows.'],
 medA:['Gauze drawer','Stacks of clean gauze wrapped in paper.'],
 medB:['Cotton drawer','Soft cotton rolls, a little yellow with age.'],
 film:['Dental film','Four groups of teeth have been marked on the transparency. The wall viewer has two clips.'],
 xray:['X-ray cabinet','The light box has clips for a film and four sliding catches below.'],
 chestKey:['Long brass key','Cinnabar lacquer has rubbed off on the shaft.'],
 chestR:['Right chest','Fine gold lines lead to a small lock.'],
 chart:['Paper chart','Six impressions in two rows. Fish, coin, knot above. Knot, fish, coin below.'],
 matches:['Box of matches','A nearly full box, with a dry striking strip on one edge.'],
 chestL:['Left chest','Six rolling seals are set in the lid. A fish, a coin and a woven knot repeat on every wheel.'],
 dragonLamp:['Dragon lantern','The red paper carries a dragon. Its collar is made to fit a brass stand.'],
 phoenixLamp:['Phoenix lantern','A phoenix in warm amber paper. The bottom edge has a round metal socket.'],
 standD:['Dragon stand','A red pedestal marked 龍. The brass cup is empty.'],
 standP:['Phoenix stand','A red pedestal marked 鳳. The brass cup is empty.'],
 shrine:['Guan Yu shrine','The red-faced guardian sits above the offering tray. The whole cabinet rests on a track.'],
 offering:['Offering tray','There is a small wick on the tray between the two lantern stands.'],
 lantern:['Hand lantern','The paper shade has a bamboo handle and an unlit wick.'],
 burner:['Joss-stick burner','There are still embers in the brass bowl. A small drawer is caught under the red lip.'],
 hatchKey:['Padlock key','This short key fits a broad brass padlock.'],
 hatch:['Light-well hatch','A padlock holds the steel hatch closed. The air beyond is cold.'],
 rope:['Climbing rope','Knots in the line offer a foothold. The maintenance shaft leads up to the roof.'],
 roofDoor:['Rooftop door','There is a four-button lock beside the handle.'],
 roofLock:['Number pad','Four numbered buttons have been worn smooth.'],
 descend:['Rope landing','A knotted line leads back to the clinic.']
}
const dots=[2,4,1,3],colour=['Red','Green','Blue','White']
for(let i=0;i<4;i++)labels['tile'+i]=[colour[i]+' mahjong tile',dots[i]===1?'A single blue circle is cut into the face.':dots[i]+' inset circles mark this tile.']
export function title(w,id){return labels[id]?.[0]||w.hots[id]?.title||id}
export function rules(w,api){
 const s=w.state,f=s.flags,has=id=>s.items.includes(id)&&!s.used.includes(id)
 const names=id=>title(w,id)
 const flip=(id,on=true,now=false)=>{f[id]=on;w.setMotion(id,on,now);api.changed?.(id,on)}
 function use(id){if(!s.used.includes(id))s.used.push(id)}
 function mark(id){if(!s.seen.includes(id))s.seen.push(id)}
 function live(id){
  if(items.includes(id)&&s.items.includes(id))return false
  if(id==='hatchKey')return f.burner
  if(id==='chestKey')return f.xray
  if(id==='moonLock')return f.plaster
  return true
 }
 function obtain(id){
  if(s.items.includes(id))return
  s.items.push(id);mark(id);w.nodes[id].visible=false
  api.sound('take');api.notify(names(id)+' added to bag')
 }
 function set(id,notice='',sound='slide'){
  flip(id);if(notice)api.notify(notice)
  if(sound)api.sound(sound)
 }
 function lion(){
  if(f.moonLock&&f.cubPlaced&&!f.lionB)set('lionB','The second guardian rises.','stone')
 }
 function toggle(id,sound='slide'){
  flip(id,!f[id]);api.sound(sound)
 }
 function check(id){
  let def=locks[id],arr=s.dials[id]
  if(!def.answer.every((v,k)=>arr[k]===v)||arr.length!==def.answer.length){
   api.sound('fail')
   if(id==='roofLock')arr.length=0
   return false
  }
  api.sound('success')
  if(id==='roofLock'){
   flip('roofLock');set('roofDoor','The rooftop door swings open.','hinge')
  }else{
   flip(id+'Solved')
   set(id,({drawer:'The red drawer slides out.',moonLock:'A catch releases at the second pedestal.',medicine:'The bolts retract.',xray:'A key slides out below the viewer.',chestL:'The left chest opens.'})[id],id==='chestL'?'hinge':'slide')
   if(id==='moonLock')lion()
  }
  return true
 }
 function info(id){
  let note=labels[id]?.[1]||w.hots[id]?.note||'',button='',act=null,alt=null,lock=null
  const action=(label,fn)=>{button=label;act=fn}
  const controls=(which=id)=>{lock=which;button='Work the lock'}
  const openClose=(what=id,sound='slide')=>action(f[what]?'Close':'Open',()=>toggle(what,sound))
  const insert=(item,flag,btn,notice,sound='fit',cb=null)=>{
    if(has(item))action(btn,()=>{use(item);set(flag,notice,sound);cb?.()})
  }
  const takeInside=child=>{
   if(!s.items.includes(child)){
    action('Take '+names(child).toLowerCase(),()=>obtain(child))
   }
  }
  if(items.includes(id)){
   if(!s.items.includes(id))action('Take item',()=>obtain(id))
   if(id==='lantern'&&s.items.includes(id)&&!f.lanternLit&&has('matches'))action('Light lantern',()=>set('lanternLit','The wick catches.','fire'))
  }
  if(id.startsWith('tile')){
   let i=+id.at(-1)
   if(f.lionA)note+=' All four tiles are set.'
   else{
    note+=' '+(s.sequence?.length||0)+' of 4 pressed.'
    action(f[id]?'Reset tiles':'Press tile',()=>{
     s.sequence??=[]
     if(f[id]||dots[i]!==s.sequence.length+1){
      s.sequence.length=0
      for(let j=0;j<4;j++)flip('tile'+j,false)
      api.notify('The four tiles spring back.');api.sound('fail')
     }else{
      s.sequence.push(i);flip(id);api.sound('click')
      if(s.sequence.length===4)set('lionA','The stone guardian lifts.','stone')
      else api.notify('Tile '+s.sequence.length+' of 4 clicks into place.')
     }
    })
   }
  }
  switch(id){
   case 'drawer':
    if(f.drawerSolved){openClose();if(f.drawer){note='The drawer has slid out along its runners.';takeInside('crank')}}
    else controls()
    break
   case 'lionA':
    if(f.lionA){note='The stone base has risen. A recess lies underneath.';takeInside('cabinetKey')}
    break
   case 'cabinet':
    if(f.cabinet||s.used.includes('cabinetKey')){openClose(id,'hinge');if(f.cabinet){note='An old shelf behind the enamel door.';takeInside('cub')}}
    else insert('cabinetKey','cabinet','Turn brass key','The wall cabinet opens.','hinge')
    break
   case 'planter':
    if(f.planter){note='There is a hollow in the black soil.';takeInside('dragon')}
    else if(has('trowel'))action('Dig with trowel',()=>set('planter','A round seal emerges from the soil.','earth'))
    break
   case 'plaster':
    if(f.plaster){note='Four discs are set into the wall behind this section.';if(!f.moonLock)controls('moonLock')}
    else if(has('trowel'))action('Pry with trowel',()=>set('plaster','A concealed row of dials comes into view.','stone'))
    break
   case 'moonLock':
    if(!f.moonLock)controls()
    else note=f.cubPlaced?'The four phases are set.':'The dials have locked in place. A guardian is missing from its pedestal.'
    break
   case 'lionB':
    if(f.lionB){note='The second guardian has risen above the pedestal.';takeInside('phoenix')}
    else if(f.cubPlaced)note='The cub fits. Small crescents on the base point to the other lock.'
    else insert('cub','cubPlaced','Set lion cub','The stone cub settles into its recess.','fit',lion)
    break
   case 'dragonSocket':case 'phoenixSocket':{
    let item=id.startsWith('dragon')?'dragon':'phoenix',flag=item+'Placed'
    if(f[flag])note='The '+item+' seal is seated in the gate.'
    else insert(item,flag,'Fit '+item+' seal','The '+item+' clicks into the socket.')
    break
   }
   case 'gate':
    if(f.gate){note='The steel folds against the jamb. The stair is clear.'}
    else if(!f.dragonPlaced&&has('dragon'))insert('dragon','dragonPlaced','Fit dragon seal','The upper socket clicks shut.')
    else if(!f.phoenixPlaced&&has('phoenix'))insert('phoenix','phoenixPlaced','Fit phoenix seal','The lower socket clicks shut.')
    else if(!f.shutter&&has('crank'))insert('crank','shutter','Raise shutter','The rolling shutter rises.','roll')
    else if(!f.dragonPlaced||!f.phoenixPlaced)note='The folding gate needs both a dragon and a phoenix seal.'
    else if(!f.shutter)note='The two seals are in. The shutter still pins the gate at the top.'
    else action('Fold gate aside',()=>set('gate','The upstairs clinic is open.','gate'))
    break
   case 'slot':case 'shutter':
    if(f.shutter)note='The curtain is rolled into its housing.'
    else insert('crank','shutter','Wind shutter up','The rolling shutter rises.','roll')
    break
   case 'chair':action(f.chair?'Lower chair':'Pump chair up',()=>toggle('chair','hydraulic'));break
   case 'medA':case 'medB':openClose();break
   case 'medicine':
    if(f.medicineSolved){openClose();if(f.medicine){note='The arrow bars have withdrawn.';takeInside('film')}}
    else controls()
    break
   case 'xray':
    if(f.xray){note='The tray below the film has opened.';takeInside('chestKey')}
    else if(!f.filmPlaced)insert('film','filmPlaced','Clip up film','The transparency lights up.','fit')
    else {note='The four marked tooth groups line up with the four sliders below.';controls()}
    break
   case 'chestR':
    if(s.used.includes('chestKey')){
     openClose(id,'hinge')
     if(f.chestR){note='A paper chart and a box of matches fit in the tray.';takeInside('matches');takeInside('chart')}
    }else insert('chestKey','chestR','Turn chest key','The right chest opens.','hinge')
    break
   case 'chestL':
    if(f.chestLSolved){
     openClose(id,'hinge')
     if(f.chestL){note='A pair of folded festival lanterns lie inside.';takeInside('phoenixLamp');takeInside('dragonLamp')}
    }else controls()
    break
   case 'standD':case 'standP':{
    let item=id==='standD'?'dragonLamp':'phoenixLamp'
    if(f[id])note=f.lampsLit?'The lantern glows through its paper ribs.':'The paper lantern is in place. A wick runs to the offering tray.'
    else insert(item,id,'Place '+(item==='dragonLamp'?'dragon':'phoenix')+' lantern','The lantern settles into the stand.')
    break
   }
   case 'offering':case 'shrine':
    if(f.shrine)note='The altar has moved aside. A hidden room lies beyond.'
    else if(f.standD&&f.standP){
     note='A single wick runs from the offerings to both lanterns.'
     if(has('matches'))action('Light both lanterns',()=>{set('lampsLit','The lanterns glow. The shrine slides aside.','fire');set('shrine','','stone')})
    }else if(id==='offering')note='Two wicks lead away from the tray to the dragon and phoenix stands.'
    break
   case 'burner':
    if(!f.burner)action('Pull the small drawer',()=>set('burner','A key lies in the incense table.'))
    else {note='A brass drawer has slid out beneath the incense.';takeInside('hatchKey')}
    break
   case 'hatch':
    if(!f.hatch)insert('hatchKey','hatch','Unlock hatch','A dark light-well opens beyond.','hinge')
    else if(has('lantern')&&!f.lanternLit)action('Light hand lantern',()=>set('lanternLit','The wick catches.','fire'))
    else note=f.lanternLit?'The climbing rope hangs just inside the shaft.':'There is no light beyond the hatch. A loop on the wall holds a lantern.'
    break
   case 'rope':
    if(f.lanternLit)action('Climb to the roof',()=>api.climb(1))
    else if(has('lantern'))action('Light hand lantern',()=>set('lanternLit','The wick catches.','fire'))
    else note='Too dark to climb. There is a lantern next to the barred window.'
    break
   case 'roofDoor':case 'roofLock':
    if(f.roofDoor)note='The rooftop is open.'
    else controls('roofLock')
    break
   case 'descend':action('Climb down',()=>api.climb(-1));break
  }
  return {id,title:names(id),note,button,act,lock,alt}
 }
 function mount(){
  for(let id of s.items)if(w.nodes[id])w.nodes[id].visible=false
  w.initMotions()
 }
 mount()
 return {check,info,obtain,flip,mark,live,has,names}
}
