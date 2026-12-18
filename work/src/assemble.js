import {roomShell,stairs} from './architecture.js'
import {backRoom,shaft,roofHouse} from './ascent.js'
import {buildStall} from './stall.js'
import {buildClinic} from './clinic.js'
import {buildRoof} from './roof.js'
import {batch} from './world.js'
export function buildMap(w,first){
 let stall=w.room('stall')
 roomShell(w,stall);buildStall(w,stall)
 stairs(w,w.room('stairs',-.45,0,2.5))
 const C=w.room('clinic',0,2.7,10.5)
 roomShell(w,C,true);buildClinic(w,C)
 backRoom(w,w.room('back',0,2.7,13.5))
 shaft(w,w.room('well',0,2.7,16.21))
 roofHouse(w,w.room('house',0,31.5,18.5))
 buildRoof(w,w.room('roof',0,31.5,18.5))
 w.initMotions()
 for(let o of Object.values(w.rooms))batch(o)
 w.scene.updateMatrixWorld(true)
}
