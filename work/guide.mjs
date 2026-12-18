import fs from 'node:fs'
const embed=(p,kind)=>'data:'+kind+';base64,'+fs.readFileSync(p).toString('base64')
const families=[
 ['Kowloon','assets/Kowloon.woff2',400],
 ['Barlow','node_modules/@fontsource/barlow/files/barlow-latin-500-normal.woff2',500],
 ['Barlow','node_modules/@fontsource/barlow/files/barlow-latin-600-normal.woff2',600],
 ['Tall','node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2',600]
]
const type=families.map(([name,p,w])=>'@font-face{font-family:'+name+';src:url("'+embed(p,'font/woff2')+'");font-weight:'+w+';font-display:swap}').join('\n')
const licenses=['barlow','barlow-condensed','lxgw-wenkai-tc'].map(n=>fs.readFileSync('node_modules/@fontsource/'+n+'/LICENSE','utf8')).join('\n')
const html=fs.readFileSync('guide.html','utf8').replace('@@fonts@@',()=>type)
 .replace(/@@shot-(\w+)@@/g,(_,n)=>embed('art/gallery-'+n+'.jpg','image/jpeg'))
 .replace('@@licenses@@',()=>licenses.replaceAll('--','- -'))
fs.mkdirSync('../outputs',{recursive:true})
fs.writeFileSync('../outputs/Field guide.html',html)
