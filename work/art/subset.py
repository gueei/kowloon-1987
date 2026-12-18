import glob,os,re,sys
from fontTools import subset
from fontTools.ttLib import TTFont
from pathlib import Path
from hashlib import sha1
chars=set(''.join(f.read_text() for f in Path('src').glob('*') if f.is_file() and f.suffix in ('.js','.html','.css','.txt')))
chars.update('九龍城寨街坊福記麵家雲吞麵新鮮牛肉魚蛋粉鑲牙室林安陳氏燒酒藥眼水店花好月圓平安夜中秋節清拆通告升降機香港政府牙醫牙科診所牙齒補牙金中藥行出入口上落樓地下天台敬奉關聖帝君天后聖母土地公福德正神香火長明歲次丁卯年八月十五一二三四五六七八九十百千萬零圓角分紅黃綠藍白金銀玉南門左北向右香油錢香燭請勿吸煙小心地滑勿近危險不准進入樓梯天井天台空間電線電表房閒人免進發達財滿堂麵檔餃燈籠龍鳳凰獅子車交通銀行利是茶水查詢招租電話中文號筒南亞公司修理水電工程光明牌。！：，．、（）／「」『』～·')
chars={a for a in chars if ord(a)>8191}|set('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz. ,/()-:!?$&%+')
for file,name in [('lxgw-wenkai-tc','Kowloon'),('noto-serif-tc','Ming')]:
 path=Path('assets')/f'{name}.woff2'
 key=sha1((''.join(sorted(chars))+file).encode()).hexdigest()
 if path.exists() and Path(str(path)+'.sha').exists() and Path(str(path)+'.sha').read_text()==key: continue
 f=TTFont(f'node_modules/@fontsource/{file}/files/{file}-chinese-traditional-700-normal.woff2',lazy=True)
 missing=[c for c in sorted(chars) if ord(c)>12288 and ord(c) not in f.getBestCmap()]
 print(name,'missing', ''.join(missing))
 o=subset.Options();o.hinting=False; o.layout_features=[]; o.name_IDs=[0,1,2,4,5,6,13,14]
 s=subset.Subsetter(options=o);s.populate(text=''.join(chars));s.subset(f)
 f.flavor='woff2'
 f.save(path)
 Path(str(path)+'.sha').write_text(key)
