import {chromium,webkit} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const exec=process.env.CHROME_BIN||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined)
export const local=f=>pathToFileURL(path.resolve(f)).href
export async function launch(extra=[],production=false){
 if(process.env.GAME_ENGINE==='webkit')return webkit.launch({headless:true})
 return chromium.launch({headless:true,...(exec?{executablePath:exec}:{channel:'chrome'}),args:['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-extensions','--no-first-run',...(production?[]:['--allow-file-access-from-files']),'--enable-webgl',...extra]})
}
export function track(page){
 page.on('console',value=>{if(value.type()!=='debug')console.log(value.type(),value.text().slice(0,4100))})
 page.on('pageerror',value=>console.error('error',value.stack))
 page.on('crash',()=>console.log('crash'))
}
