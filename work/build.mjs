import * as esbuild from 'esbuild';
import fs from 'node:fs'
import path from 'node:path'
const check=process.argv.includes('--dev'),out=check?'build':'../outputs'
const partial=process.argv.includes('--slice')
const input=process.argv.includes('--light')?'src/lighting.js':process.argv.includes('--bake')?'src/bake.js':partial?'src/study.js':'src/main.js'
fs.mkdirSync(out,{recursive:true})
const data=(file,type)=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64')
const assets={}
for(let f of fs.readdirSync('assets')){
 if(!/\.webp$/.test(f)&&f!=='volume.bin')continue
 assets[f.split('.')[0]]=check?'../assets/'+f:data('assets/'+f,f==='volume.bin'?'application/octet-stream':'image/webp')
}
const fonts=[
 ['Kowloon','assets/Kowloon.woff2',400],['Ming','assets/Ming.woff2',400],
 ['Barlow','node_modules/@fontsource/barlow/files/barlow-latin-500-normal.woff2',500],
 ['Barlow','node_modules/@fontsource/barlow/files/barlow-latin-600-normal.woff2',600],
 ['Condensed','node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2',600]
]
const css=fonts.map(([name,p,w])=>'@font-face{font-family:'+name+';src:url("'+data(p,'font/woff2')+'") format("woff2");font-weight:'+w+';font-display:swap}').join('\n')+(partial?'body{margin:0;background:#101310;overflow:hidden}canvas{display:block;width:100vw;height:100dvh}':fs.readFileSync('src/game.css','utf8'))
const bundle=await esbuild.build({entryPoints:[input],bundle:true,minify:!check,write:false,target:['safari16.4','chrome111'],format:'iife',legalComments:'inline',define:{__DEV__:check?'true':'false'}})
let html=partial?'<!doctype html><meta charset="utf-8"><title>Light study</title><style>@@CSS@@</style><body><canvas id="world"></canvas>@@JS@@</body>':fs.readFileSync('src/game.html','utf8')
let js=bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const licenses=['three','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/lxgw-wenkai-tc','@fontsource/noto-serif-tc'].map(m=>m+'\n'+fs.readFileSync('node_modules/'+m+'/LICENSE','utf8')).join('\n\n')
html=html.replace('@@CSS@@',()=>css).replace('@@JS@@',()=>'<script type="application/json" id="assets">'+JSON.stringify(assets)+'</script>\n<script>'+js+'</script>\n<!--\n'+licenses.replaceAll('--','- -')+'\n-->')
let name=process.argv.includes('--light')?'lighting.html':process.argv.includes('--bake')?'bake.html':check?(partial?'study.html':'index.html'):'Kowloon 1987.html'
fs.writeFileSync(path.join(out,name),html)
console.log(name,(html.length/1048576).toFixed(2),'MiB')
