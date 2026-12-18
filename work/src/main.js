import * as T from 'three'
import {loadAssets} from './surface.js'
import {makeWorld,clamp,V} from './world.js'
import {newState} from './bootstrap.js'
import {buildMap} from './assemble.js'
import {rules,locks,items} from './story.js'
import {makePlayer} from './player.js'
import {rendererFor,rendering} from './render.js'
import {inspector} from './inspector.js'
import {icons,icon} from './icons.js'
import {hint} from './hints.js'
import {soundtrack} from './audio.js'
const $=id=>document.getElementById(id),show=(id,on)=>$(id).hidden=!on,txt=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text}
const SAVE='kwc-1987-v1',PREF='kwc-1987-pref'
const coarse=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
async function init(){
 icons();document.body.classList.toggle('touch',coarse)
 const cv=$('world'),r=rendererFor(cv),scene=new T.Scene(),camera=new T.PerspectiveCamera(66,innerWidth/innerHeight,.027,28)
 const saved=read(SAVE),prefs={quality:coarse?'low':'balanced',fov:66,exposure:1,volume:.7,mute:false,look:1,fps:false,dynamic:true,...(read(PREF)||{})}
 const [assets]=await Promise.all([loadAssets(JSON.parse($('assets').textContent)),document.fonts.load('24px Kowloon','九龍'),document.fonts.load('24px Ming','九龍'),document.fonts.load('600 26px Condensed','KOWLOON')])
 const s=saved?.state||newState(),w=makeWorld(scene,s,assets)
 prefs.steady??=matchMedia('(prefers-reduced-motion:reduce)').matches
 w.steady=prefs.steady
 w.quality=prefs.quality
 const audio=soundtrack()
 audio.set(prefs.volume,prefs.mute)
 txt('loadMsg','Lighting the rooms');await frame()
 buildMap(w)
 const viewport=rendering(w,camera,r)
 viewport.resize()
 await viewport.warmup(frame)
 let mode='world',sheet=null,ctx=null,lockID=null,cursor=null,lastCursor=0,toastTimer=0,tipTimer,flight=false,neededSave=false,dirty=true,lastFocus=null,lastScene='',running=true,bagReturn=false
 let centrePick=null,selected=null,press=new Map(),anim=true,markerTime=0,markers=[],locked=false
 let inspectorCamera=inspector(w,r,camera,dialsChanged),a
 const rule=rules(w,{climb:sign=>a.startClimb(sign),notify,sound:audio.sound,changed(){dirty=true;neededSave=true}})
 function notify(str){txt('toast',str);show('toast',true);clearTimeout(toastTimer);toastTimer=setTimeout(()=>show('toast',false),2450)}
 function save(){
  if(!a)return
  let {jetPos,...state}=s
  if(!store(SAVE,{state,player:a.saveState()}))w.localOnly=true
  store(PREF,prefs);neededSave=false
 }
 function shrinkTips(){clearTimeout(tipTimer);$('hud').classList.add('clean')}
 function backToPlay(){
  mode='world';sheet=null;ctx=null;lockID=null
  show('sheet',false);show('inspect',false);show('hud',true);show('end',false)
  document.body.classList.remove('inspecting')
  inspectorCamera.clear();a.stop();lastFocus=null;lastScene='';selected=centrePick=null;markerTime=0;show('focus',false)
  $('dots').replaceChildren()
  cursor=null;press.clear();viewport.refresh();cv.focus({preventScroll:true});dirty=true;refreshUI()
 }
 function unlock(){if(document.pointerLockElement)document.exitPointerLock()}
 function showEnd(){
  unlock();a.stop();mode='end';show('end',true);show('hud',false)
  txt('endLine','You escaped the Walled City.  ·  '+s.items.length+' items found')
 }
 a=makePlayer(w,camera,{live:rule.live,inspect,notify,save,fov:()=>prefs.fov,end:showEnd,
  snap(on){$('hud').classList.toggle('snapping',on);$('snap').classList.toggle('active',on);$('snap').setAttribute('aria-pressed',String(on));show('snapBar',on);show('dots',on);if(!on)$('dots').replaceChildren();markerTime=0},
  crouch(on){$('duck').classList.toggle('active',on);$('duck').setAttribute('aria-pressed',String(on));show('crouched',on);shrinkTips()},
  climbing(on,n){$('hud').classList.toggle('cinematic',on);show('climbing',on);txt('climbMarks','3142'.slice(0,n).padEnd(4,'·'))},
  follow(on){flight=on;$('hud').classList.toggle('cinematic',on);if(on){press.clear();unlock()}}
 },saved?.player)
 if(a.snap)a.snapMode(true)
 if(a.crouch)a.setCrouch(true)
 function refreshUI(){
  let count=s.items.filter(id=>!s.used.includes(id)).length
  txt('bagCount',String(count));show('bagCount',count>0)
  $('sound').innerHTML=icon(prefs.mute?'mute':'sound')
  $('sound').setAttribute('aria-pressed',String(!prefs.mute));$('sound').title=prefs.mute?'Unmute (M)':'Mute (M)'
  show('fps',prefs.fps)
  show('snapBar',a.snap);show('dots',a.snap)
  txt('location',a.loc())
 }
 function inspect(id,fromBag=false,forceLock=null){
  if(!w.nodes[id])return
  if(mode==='world'&&!rule.live(id))return
  if(mode==='world'||mode==='panel')bagReturn=fromBag
  unlock();shrinkTips();press.clear();a.stop()
  show('toast',false);show('hud',false);show('sheet',false);show('inspect',true)
  document.body.classList.add('inspecting')
  rule.mark(id);mode='inspect';ctx=rule.info(id)
  if(fromBag&&!items.includes(id))ctx={...ctx,button:'',act:null,lock:null}
  lockID=forceLock?ctx.lock:null
  inspectorCamera.load(id,lockID)
  show('inspectTools',!lockID)
  txt('inspectHow',lockID?(lockID==='xray'?'Drag a slider or tap a notch':lockID==='roofLock'?'Press the numbered buttons':'Tap a control to turn it'):coarse?'Drag to rotate  ·  Pinch to zoom':'Drag to rotate  ·  Scroll to zoom')
  const source=({stall:'Noodle Stall',clinic:'Dental Clinic',back:'Incense Room',well:'Light-well',house:'Upper Landing',roof:'Rooftop'})[w.hots[id]?.room]
  txt('detailKicker',lockID?ctx.title:s.used.includes(id)?'Used':items.includes(id)?s.items.includes(id)?'In your bag':'Collectible':source||a.loc())
  txt('detailTitle',lockID?locks[lockID].title:ctx.title)
  txt('info',lockID?locks[lockID].tip:ctx.note)
  txt('action',lockID?(lockID==='roofLock'?'Open door':lockID==='medicine'?'Release bars':'Try lock'):ctx.button)
  show('action',!!(lockID||ctx.button));show('secondary',!!lockID)
  txt('secondary',lockID==='roofLock'?'Clear':'View object')
  $('inspectActions').classList.toggle('one',!(lockID||ctx.button))
  dialsChanged(true);neededSave=true;dirty=true
 }
 function dialsChanged(quiet=false){
  let text=''
  if(lockID){
   let a=s.dials[lockID],values=locks[lockID].values
   text=lockID==='roofLock'?Array.from({length:4},(_,i)=>a[i]||'–').join('   '):a.map(v=>values[v]).join('  ·  ')
   if(!quiet)audio.sound('click')
   txt('info',locks[lockID].tip)
  }
  txt('values',text);dirty=true
 }
 function leaveInspector(){
  let bag=bagReturn;bagReturn=false;backToPlay();if(bag)openSheet('bag')
 }
 function act(){
  if(mode!=='inspect')return
  if(lockID){
   if(rule.check(lockID)){bagReturn=false;backToPlay();save()}
   else{dialsChanged(true);txt('info','The lock holds. Check the sequence and try again.')}
   return
  }
  if(ctx.lock){inspect(ctx.id,false,true);return}
  if(!ctx.act){leaveInspector();return}
  let fn=ctx.act
  bagReturn=false;backToPlay();fn();refreshUI();save()
 }
 function mute(){
  prefs.mute=!prefs.mute;audio.set(prefs.volume,prefs.mute);refreshUI();store(PREF,prefs)
  notify(prefs.mute?'Sound off':'Sound on')
 }
 function toggleSnap(){
  if(mode!=='world'||a.climbing)return
  if(!a.snap)unlock()
  a.snapMode(!a.snap);refreshUI();shrinkTips();save()
  notify(a.snap?'Wall-snap on. Tap a diamond to approach.':'Free movement')
 }
 function bind(id,fn){$(id).onclick=fn}
 function showHints(full=false){
  let [heading,lead,answer]=hint(s)
  $('body').innerHTML='<h3>'+heading+'</h3><p>'+lead+'</p>'+(full?'<h4>Solution</h4><p>'+answer+'</p>':'<button class="rect" id="reveal">Show the solution</button>')+'<button class="primary" id="resume">Continue</button>'
  if(!full)bind('reveal',()=>showHints(true))
  bind('resume',backToPlay)
 }
 function inventory(){
  let bag=s.items.filter(id=>!s.used.includes(id)),notes=s.seen.filter(id=>!items.includes(id))
  const entries=(title,ids,ico)=>ids.length?'<h4>'+title+'</h4>'+ids.map(id=>'<button class="row" data-view="'+id+'"><i>'+icon(ico)+'</i><span class="objname">'+rule.names(id)+'</span>'+icon('right')+'</button>').join(''):''
  $('body').innerHTML=(!bag.length?'<p class="muted">Your bag is empty. Inspect an object and choose Take item to keep it here.</p>':'')+
    entries('Carried',bag,'bag')+(s.recorded?'<h4>Light-well plates</h4><p>'+('3142'.slice(0,s.recorded).split('').join(' · '))+'</p>':'')+
    entries('Inspected',notes.slice().reverse(),'note')+entries('Used',s.used,'tag')
  for(let b of $('body').querySelectorAll('[data-view]'))b.onclick=()=>inspect(b.dataset.view,true)
 }
 function settings(){
  $('body').innerHTML=`
  <button class="primary" id="resume">Resume</button>
  <div id="extra"></div>
  <h4>Display</h4>
  ${document.fullscreenEnabled?'<button class="rect" id="fullToggle">Full screen</button>':''}
  <label>Quality<select id="quality"><option value="high">High</option><option value="balanced">Balanced</option><option value="low">Performance</option></select></label>
  <label>Adaptive resolution<input type="checkbox" id="dynamic"></label>
  <label>Reduce flicker and head bob<input type="checkbox" id="steady"></label>
  <label>Brightness<input type="range" min=".64" max="1.68" step=".04" id="exposure"></label>
  <label>Field of view<input type="range" min="52" max="86" step="2" id="fov"></label>
  <label>Look sensitivity<input type="range" min=".32" max="2.2" step=".04" id="look"></label>
  <label>Sound volume<input type="range" min="0" max="1" step=".02" id="volume"></label>
  <label>Frame rate<input type="checkbox" id="stats"></label>
  <h4>Controls</h4>
  <div class="keys">
  <kbd>W A S D</kbd><span>Walk</span><kbd>Drag</kbd><span>Look around</span><kbd>E / Click</kbd><span>Inspect or confirm</span>
  <kbd>C / Ctrl</kbd><span>Toggle crouch</span><kbd>F</kbd><span>Capture mouse</span><kbd>V</kbd><span>Wall-snap</span>
  <kbd>← / →</kbd><span>Turn in wall-snap</span><kbd>I</kbd><span>Bag and clues</span><kbd>H</kbd><span>Hint</span>
  <kbd>M</kbd><span>Mute</span><kbd>Tab</kbd><span>Hide interface</span><kbd>Esc</kbd><span>Back or pause</span>
  </div>
  <p class="muted">On touchscreens, drag the joystick to walk and swipe on the scene to look. Tap an object to inspect it. Drag to rotate it, or pinch to zoom.</p>
  <p class="muted">In wall-snap, use the arrows or swipe sideways to change walls. Tap the wall name to step back. Diamonds lead to objects and upward arrows lead through doors.</p>
  <p class="muted">In a close-up, hold Shift while dragging to pan. Press a number key to turn that dial, or enter digits directly on the rooftop lock.</p>
  <h4>After Closing</h4>
  <p class="muted">Kowloon Walled City, 7 October 1987. The clearing has been announced. It’s Mid-Autumn evening, the last bowls have been put away, and someone has locked the shop. Find a way up to the open air.</p>
  <p class="muted">${w.localOnly?'This browser is blocking local saves. Keep the tab open to retain this session.':'Progress saves automatically in this browser. Reopen the same file to continue.'}</p>
  <button id="startAgain" class="rect">Restart game</button>`
  bind('resume',backToPlay)
  if($('fullToggle')){
   updateFullscreenLabel()
   bind('fullToggle',async()=>{
    try{
     if(document.fullscreenElement)await document.exitFullscreen()
     else await document.documentElement.requestFullscreen()
    }catch{notify('This browser could not switch to full screen.')}
   })
  }
  if(s.flags.escaped){
   $('extra').innerHTML='<button class="rect" id="again">Watch flyover again</button>'
   bind('again',()=>{backToPlay();a.teleport(0,19.64,Math.PI,.13,true);s.endingSeen=false;a.beginFlight(true)})
  }
  for(let [key,id] of Object.entries({quality:'quality',dynamic:'dynamic',steady:'steady',exposure:'exposure',fov:'fov',look:'look',volume:'volume',fps:'stats'})){
   let elm=$(id),bool=elm.type==='checkbox'
   if(bool)elm.checked=prefs[key];else elm.value=prefs[key]
   elm.oninput=()=>{
    prefs[key]=bool?elm.checked:key==='quality'?elm.value:Number(elm.value)
    if(key==='volume'){prefs.mute=false;audio.set(prefs.volume,false);audio.sound('click')}
    if(key==='steady')w.steady=prefs.steady
    if(['quality','dynamic'].includes(key))viewport.resize(prefs.quality,1)
    if(key==='fov'){camera.fov=prefs.fov;camera.updateProjectionMatrix()}
    store(PREF,prefs);refreshUI();dirty=true
   }
  }
  bind('startAgain',()=>{
   $('body').innerHTML='<h3>Restart from the noodle stall?</h3><p>Your saved items and solved locks will be cleared.</p><button class="primary" id="discard">Restart game</button><button class="rect" id="cancel">Cancel</button>'
   bind('cancel',settings);bind('discard',()=>{running=false;try{localStorage.removeItem(SAVE)}catch{}location.reload()})
  })
 }
 function updateFullscreenLabel(){
  if($('fullToggle'))txt('fullToggle',document.fullscreenElement?'Exit full screen':'Full screen')
 }
 document.addEventListener('fullscreenchange',updateFullscreenLabel)
 function openSheet(kind){
  if(a.climbing)return
  if(mode==='panel'&&sheet===kind){backToPlay();return}
  a.stop();unlock();press.clear();mode='panel';sheet=kind;show('sheet',true);show('hud',false);show('inspect',false)
  txt('sheetTitle',({settings:'Menu',bag:'Bag & clues',hint:'A hint'})[kind]);txt('sheetKicker',a.loc()+'   /   1987')
  if(kind==='settings')settings()
  else if(kind==='bag')inventory()
  else showHints()
  $('body').scrollTop=0;dirty=true
 }
 function escape(){
  if(mode==='world'){if(!a.climbing){a.manual();openSheet('settings')}}
  else if(mode==='inspect')leaveInspector()
  else backToPlay()
 }
 function interact(){
  if(mode==='inspect'){act();return}
  if(mode!=='world')return
  let aim=a.pick()
  if(aim)a.approach(aim)
  else notify('Aim at an object or tap it to inspect.')
 }
 bind('sound',mute);bind('hint',()=>openSheet('hint'));bind('settings',()=>openSheet('settings'));bind('bag',()=>openSheet('bag'))
 bind('wall',()=>a.turn(0))
 bind('snap',toggleSnap);bind('turnLeft',()=>a.turn(-1));bind('turnRight',()=>a.turn(1));bind('duck',()=>a.setCrouch(!a.crouch));bind('interact',interact)
 bind('action',act);bind('secondary',()=>{if(lockID==='roofLock'){s.dials.roofLock.length=0;dialsChanged()}else inspect(ctx.id)})
 bind('return',leaveInspector);bind('resetView',()=>inspectorCamera.reset());bind('zoomIn',()=>inspectorCamera.magnify(1.27));bind('zoomOut',()=>inspectorCamera.magnify(.79))
 bind('close',backToPlay);bind('sheetCover',backToPlay);bind('focusButton',()=>{if(selected)a.approach(selected)})
 bind('explore',backToPlay);bind('replay',()=>{backToPlay();s.endingSeen=false;a.beginFlight(true)})
 function capture(){
  if(a.snap){a.snapMode(false);refreshUI();save()}
  try{let p=cv.requestPointerLock?.();p?.catch(()=>notify('Drag on the scene to look around.'))}catch{}
 }
 const awaken=()=>{audio.init()}
 document.addEventListener('pointerdown',awaken,{capture:true})
 document.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||(e.code!=='Escape'&&(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')))return
  if(e.code==='Enter'&&e.target.tagName==='BUTTON')return
  awaken()
  let code=e.code
  if(code==='Escape'||code==='KeyP'){if(!e.repeat)escape();return}
  if(!e.repeat&&code==='KeyM')mute()
  if(mode==='inspect'){
   if(e.repeat)return
   if(['KeyE','Enter','Space'].includes(code)){e.preventDefault();act()}
   if(lockID&&/^Digit[1-6]$/.test(code)){let idx=+code.at(-1)-1;if(idx<(lockID==='chestL'?6:4))inspectorCamera.select(idx)}
   if(lockID==='roofLock'&&code==='Backspace'){s.dials.roofLock.pop();dialsChanged()}
   if(code==='KeyI'&&bagReturn)leaveInspector()
   return
  }
  if(!e.repeat&&['KeyI','KeyH'].includes(code)&&!a.climbing&&mode!=='end'){openSheet(code==='KeyI'?'bag':'hint');return}
  if(mode!=='world'||a.climbing)return
  if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))e.preventDefault()
  if(e.repeat)return
  if(code==='Tab')$('hud').classList.toggle('compact')
  if(code==='KeyF'){if(locked)unlock();else capture()}
  if(code==='KeyV')toggleSnap()
  if(['KeyC','ControlLeft','ControlRight'].includes(code))a.setCrouch(!a.crouch)
  if(code==='KeyE'||code==='Space')interact()
  if(a.snap&&['ArrowLeft','ArrowRight','KeyQ','KeyR'].includes(code)){a.turn(code==='ArrowLeft'||code==='KeyQ'?-1:1);return}
  if(a.snap&&code==='ArrowUp'){let first=markers.find(m=>m.id.startsWith('route-'));if(first)first.select();return}
  if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(code)){
   shrinkTips();cursor=null;a.keys.add(code)
  }
 })
 document.addEventListener('keyup',e=>a.keys.delete(e.code))
 document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===cv;cursor=null})
 document.addEventListener('mousemove',e=>{if(locked&&mode==='world'&&!a.climbing&&!a.snap){a.look(e.movementX*.00227*prefs.look,e.movementY*.00227*prefs.look);shrinkTips()}})
 let joyID=null,pinch=0
 const joy=$('joy')
 const resetStick=()=>{a.stick.x=0;a.stick.y=0;$('thumb').style.transform='none';joyID=null}
 const joyMove=e=>{
  if(e.pointerId!==joyID)return
  const b=joy.getBoundingClientRect(),dx=e.clientX-b.left-b.width*.5,dy=e.clientY-b.top-b.height*.5,m=Math.max(1,Math.hypot(dx,dy)/(b.width*.34))
  a.stick.x=dx/m/(b.width*.34);a.stick.y=dy/m/(b.width*.34)
  $('thumb').style.transform='translate('+dx/m+'px,'+dy/m+'px)'
 }
 joy.onpointerdown=e=>{if(joyID!==null)return;joyID=e.pointerId;joy.setPointerCapture(joyID);shrinkTips();joyMove(e)}
 joy.onpointermove=joyMove;joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(e.pointerId===joyID)resetStick()}
 cv.oncontextmenu=e=>e.preventDefault()
 cv.onpointerdown=e=>{
  if(mode!=='world'&&mode!=='inspect'||a.climbing)return
  if(e.pointerType==='touch')document.body.classList.add('touch')
  if(e.pointerType==='mouse'&&e.button===2&&mode==='world'){if(!locked)capture();return}
  e.preventDefault()
  if(!locked)try{cv.setPointerCapture(e.pointerId)}catch{}
  let h={x:e.clientX,y:e.clientY,X:e.clientX,Y:e.clientY,moved:false,slider:-1,type:e.pointerType,pan:e.button===2||e.shiftKey}
  press.set(e.pointerId,h)
  if(mode==='inspect'&&lockID==='xray'){
   let i=inspectorCamera.touch(h.x,h.y)
   if(i!==false)h.slider=i
  }
  if(press.size===2){
   let [m,n]=[...press.values()];pinch=Math.hypot(m.x-n.x,m.y-n.y);m.moved=n.moved=true
  }
 }
 cv.onpointermove=e=>{
  if(locked)return
  let h=press.get(e.pointerId)
  if(!h){if(e.pointerType==='mouse'&&mode==='world'){cursor={x:e.clientX,y:e.clientY};lastCursor=performance.now()}return}
  let dx=e.clientX-h.x,dy=e.clientY-h.y
  h.x=e.clientX;h.y=e.clientY
  if(Math.hypot(h.x-h.X,h.y-h.Y)>(h.type==='touch'?7:4))h.moved=true
  if(press.size===2&&mode==='inspect'){
   let [m,n]=[...press.values()],d=Math.hypot(m.x-n.x,m.y-n.y)
   if(pinch>0)inspectorCamera.magnify(d/pinch)
   pinch=d;return
  }
  if(h.moved){
   cursor=null
   if(mode==='world'&&!a.climbing){
    let factor=(h.type==='touch'?2.33/Math.min(innerWidth,innerHeight):.0044)*prefs.look
    if(!a.snap)a.look(dx*factor,dy*factor)
    else if(Math.abs(h.y-h.Y)>Math.abs(h.x-h.X))a.look(0,dy*factor)
    shrinkTips()
   }else if(mode==='inspect'){
    if(h.slider>=0)inspectorCamera.touch(h.x,h.y,h.slider)
    else inspectorCamera.drag(dx,dy,h.pan)
   }
  }
 }
 cv.onpointerup=e=>{
  let h=press.get(e.pointerId);press.delete(e.pointerId);pinch=0
  if(!h)return
  if(h.moved){
   if(mode==='world'&&a.snap&&Math.abs(h.x-h.X)>Math.max(54,Math.abs(h.y-h.Y)*1.7))a.turn(Math.sign(h.x-h.X))
   return
  }
  if(mode==='inspect'){if(lockID!=='xray')inspectorCamera.touch(h.x,h.y);return}
  if(mode!=='world'||a.climbing)return
  if(a.follow){a.manual();return}
  const hit=locked?a.pick():a.pick(h.x,h.y,h.type==='touch')
  if(hit)a.approach(hit,a.snap)
  else if(h.type==='touch'&&a.snap)a.turn(h.x>innerWidth*.5?1:-1)
 }
 cv.onpointercancel=e=>press.delete(e.pointerId)
 cv.onwheel=e=>{e.preventDefault();if(mode==='inspect')inspectorCamera.magnify(Math.exp(-e.deltaY*.0019)) }
 window.addEventListener('blur',()=>{press.clear();a.stop();resetStick();if(running)save()})
 document.addEventListener('visibilitychange',()=>{audio.pause(document.hidden);if(document.hidden&&running)save()})
 window.addEventListener('pagehide',()=>{if(running)save()})
 window.addEventListener('resize',()=>{viewport.resize();if(mode==='inspect')inspectorCamera.resize();markerTime=0;dirty=true})
 function setFocus(hit){
  selected=hit
  let name=hit?.id
  if(name!==lastFocus){
   lastFocus=name
   show('focus',!!hit)
   $('reticle').classList.toggle('over',!!hit)
   if(hit)txt('focusName',rule.names(name))
  }
  cv.classList.toggle('target',!!hit)
 }
 function placeMarkers(){
  const div=$('dots')
  markers=a.markers()
  // Separate small neighbours such as the four tiles. A short leader stays on the real target.
  const spacing=coarse?42:36
  for(let m of markers){m.x0=m.x;m.y0=m.y}
  const tiles=markers.filter(m=>m.id.startsWith('tile')).sort((a,b)=>a.x-b.x)
  if(tiles.length>1&&tiles.at(-1).x-tiles[0].x<(tiles.length-1)*spacing){
   let x=(tiles[0].x+tiles.at(-1).x)*.5
   tiles.forEach((m,i)=>{m.x=x+(i-(tiles.length-1)*.5)*spacing;m.y+=34})
  }
  for(let pass=0;pass<18;pass++){
   for(let i=0;i<markers.length;i++){
    const m=markers[i]
    for(let j=i+1;j<markers.length;j++){
     const n=markers[j]
     let dx=n.x-m.x,dy=n.y-m.y
     if(Math.abs(dx)<.1&&Math.abs(dy)<.1)dx=.1
     const d=Math.hypot(dx,dy)
     if(d>=spacing)continue
     const k=(spacing-d)*.51/d
     m.x-=dx*k;m.y-=dy*k;n.x+=dx*k;n.y+=dy*k
    }
    m.x=clamp(m.x,22,innerWidth-22)
    let bot=coarse&&m.x<127?126:coarse&&m.x>innerWidth-92?149:87
    m.y=clamp(m.y,coarse?78:92,innerHeight-bot)
   }
  }
  const keep=new Set()
  for(let mark of markers){
   let key='mark-'+mark.id,el=$(key)
   if(!el){
    el=document.createElement('button');el.className='hotspot';el.id=key
    el.innerHTML='<i></i><b></b><span></span>';div.append(el)
    if(mark.title)el.classList.add('doorway')
    if(mark.id.startsWith('tile'))el.style.setProperty('--dot',['#f64d39','#55d486','#57b5ff','#fff7e5'][+mark.id.at(-1)])
   }
   keep.add(key)
   let label=mark.title||rule.names(mark.id)
   el.setAttribute('aria-label',label);el.lastChild.textContent=label
   el.style.transform='translate('+mark.x.toFixed(1)+'px,'+mark.y.toFixed(1)+'px)'
   let dx=mark.x0-mark.x,dy=mark.y0-mark.y,d=Math.hypot(dx,dy)
   el.firstChild.style.width=(d>13?d:0).toFixed(1)+'px'
   el.firstChild.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
   el.onclick=mark.go||mark.select
  }
  for(let el of Array.from(div.children))if(!keep.has(el.id))el.remove()
 }
 function hud(time,now){
  const name=a.loc()
  if(name!==lastScene){lastScene=name;txt('location',name);markerTime=0;save()}
  if(a.climbing||a.follow)return
  if(a.snap){
   txt('wall',a.wallName())
   if(time>markerTime){placeMarkers();markerTime=time+(a.moving?.085:.39)}
  }
  if(now>ignoreRayUntil&&(!a.snap||!coarse)){
   let h=cursor&&now-lastCursor<2800&&!a.moving&&!locked?a.pick(cursor.x,cursor.y):a.pick()
   setFocus(h);ignoreRayUntil=now+(a.moving?75:111)
  }
 }
 let last=0,time=0,interval=0,frames=0,ignoreRayUntil=0,saveTime=0,adapt=0
 function animate(now){
  if(!running)return
  let dt=last?Math.min(.075,(now-last)/1000):.016;last=now
  if(document.hidden){requestAnimationFrame(animate);return}
  if(mode==='world'||mode==='end'){
   time+=dt
   if(s.roofTime>=0)s.roofTime+=dt
   viewport.toggleRooms()
   let moving=w.update(time,dt)
   let dist=mode==='world'?a.update(dt,moving||anim):0
   anim=moving
   viewport.toggleRooms()
   viewport.render(time,dt,prefs)
   audio.update(camera,s,dt,dist,a.climbing,time)
   if(mode==='world')hud(time,now)
   frames++
   if(!interval)interval=now
   if(now-interval>1200){
    const fps=1000*frames/(now-interval)
    if(prefs.fps)txt('fps',Math.round(fps)+' fps · '+cv.width+'×'+cv.height+' · '+r.info.render.calls+' draws')
    if(prefs.dynamic&&time>3.2&&now>adapt){
     let target=coarse?30:60
     let f=viewport.scale
     let newSize=fps<target*.76?Math.max(.65,f-.115):fps>target*.956&&f<1?Math.min(1,f+.04):f
     if(Math.abs(f-newSize)>.009){viewport.resize(w.quality,newSize);adapt=now+4300}
    }
    frames=0;interval=now
   }
   if(time-saveTime>2.25){saveTime=time;save()}
  }else if(mode==='inspect'){
   inspectorCamera.render(dt,time);interval=0;frames=0
  }else if(dirty){
   viewport.render(time,dt,prefs);dirty=false;interval=0;frames=0
  }
  requestAnimationFrame(animate)
 }
 txt('loadMsg','Setting the last table');await frame()
 viewport.toggleRooms();w.update(0,.016);viewport.render(.01,.016,prefs)
 refreshUI();show('hud',true);$('loader').classList.add('done');setTimeout(()=>show('loader',false),670)
 if(saved){notify('Continued from your last visit');shrinkTips()}
 window.ready=true
 if(__DEV__)Object.assign(window,{w,r,camera,scene,a,rule,viewport,inspectorCamera,inspect,act,backToPlay,audio,save,prefs,ui:()=>({mode,lockID,id:ctx?.id}),T})
 requestAnimationFrame(animate)
}
init().catch(err=>{console.error(err.stack);txt('loadMsg','Could not start the 3D scene. Open the file in a current browser with WebGL 2 and hardware acceleration. '+err.message);document.querySelector('.loading').hidden=true})
