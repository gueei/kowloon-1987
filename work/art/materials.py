"""Build original procedural architectural surface maps. No source images."""
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import gaussian_filter, zoom, map_coordinates, distance_transform_edt
import sys,random,math
def grid(w,h,seed):
 global W,H,X,Y,R,n0,n1,n2,n3,n4,n5,n6,n7,n8,cloud,grain,rough,relief
 W,H=w,h
 Y,X=np.indices((H,W),dtype='f')
 random.seed(seed)
 R=np.random.default_rng(seed)
 n0,n1,n2,n3,n4,n5,n6,n7,n8=[noise(2**i) for i in range(9)]
 cloud=(n8*1.4+n7*1.1+n6+.7*n5+.6*n4+.62*n3+.55*n2+.35*n1+.25*n0)/2.4
 grain=(n0+.45*n1+.34*n2+.3*n3)
 relief=cloud*.65+grain*.06
 rough=cloud*.04+.5
def noise(s,ht=None):
 if s==1 and ht==None:return R.standard_normal((H,W),dtype='f')
 sh=max(2,int(H/(ht or s))); sw=max(2,int(W/s))
 r=R.standard_normal((sh,sw),dtype='f')
 return zoom(r,(H/sh,W/sw),order=1,grid_mode=True,mode='grid-wrap',prefilter=False)*1.48
def clamp(x,a=0,b=1):return np.maximum(a,np.minimum(b,x))
def smooth(x):
 x=clamp(x)
 return x*x*(3-2*x)
def mix(a,b,x):return a+(b-a)*x
def tint(c,k,r):
 k=np.array(k,dtype='f')
 if np.isscalar(r):return mix(c,k,r)
 return mix(c,k,r[:,:,None])
def color(k,val):
 return np.array(k,dtype='f')+val[:,:,None]
def sat(v):return np.asarray(clamp(v,0,255),dtype='uint8')
def save(name,c,amount=1.0,qual=83):
 y,x=np.gradient(relief*amount)
 l=np.sqrt(x*x+y*y+1)
 m=np.stack([-x/l*127+128,y/l*127+128,clamp(rough,.08,.98)*255],axis=2)
 write(name,c,qual)
 write(name+'-n',m,75)
def write(name,c,q=83):
 im=Image.fromarray(sat(c))
 im.save('assets/'+name+'.webp',method=4,quality=q)
 im.thumbnail((620,600))
 im.save('art/'+name+'.png')
def cracks(n,length=130):
 im=Image.new('L',(W,H)); d=ImageDraw.Draw(im)
 def branch(x,y,a,count,th=2):
  for j in range(count):
   a+=random.uniform(-.52,.52)
   ll=random.uniform(2,13)
   nx,ny=x+math.cos(a)*ll,y+math.sin(a)*ll
   d.line((x,y,nx,ny),fill=random.randint(150,255),width=th if j<count*.46 else 1)
   if th>1 and random.random()<.094:branch(x,y,a+random.choice([-1,1])*random.uniform(.7,1.28),count//3,1)
   x,y=nx,ny
 for i in range(n):
  branch(random.uniform(0,W),random.uniform(0,H),random.random()*math.tau,random.randint(length//18,length//6),random.randint(1,3))
 return gaussian_filter(np.array(im,dtype='f')/255,.5)
def blemish(c,freq=1,crack=0):
 global relief,rough
 if crack:
  dark=cracks(crack,134)
  c*=1-(dark*.76+gaussian_filter(dark,3)*.8)[:,:,None]
  relief-=dark*1.45;rough+=dark*.25
 pits=smooth((grain+n3*.6-.9*n2-3.6)*2)
 dust=smooth((n1+.48*n4+.32*n0+cloud*.65-2.2)*2)
 c*=1-freq*(pits*.49+dust*.21)[:,:,None]
 relief-=pits*.63
 return c
def tile(px,py,base,style=None):
 global relief,rough
 # Old bedding does not quite run parallel
 u=(X+.23*n3+.11*n1+.035*n0+noise(290)*.9)/px
 v=(Y+.16*n3+.11*n1+.045*n0+noise(170)*.87)/py
 ix,iy=np.floor(u).astype('i'),np.floor(v).astype('i')
 tx,tz=(u-ix-.5).astype('f'),(v-iy-.5).astype('f')
 def randtile():return R.standard_normal((2+H//py,2+W//px),dtype='f')[iy,ix]
 dx=(.5-abs(tx))*px; dz=(.5-abs(tz))*py
 edge=np.minimum(dx,dz)
 fac=randtile(); r=randtile();hand=randtile()*tx+randtile()*tz
 tintA=cloud*3.5+n6*2.2+grain*3.8+hand*3+fac*9+randtile()*4
 c=color(base,tintA)
 c[:,:,1]+=r*3;c[:,:,2]+=r*5
 if style=='stall':
  border=(ix==1)|(iy==1)|(ix==W//px-2)|(iy==H//py-2)
  accent=((ix+iy)%2==0)
  c=tint(c,color([90,126,116],tintA),accent*.41)
  c=tint(c,color([61,93,87],tintA),border.astype('f'))
  # delicately printed borders and small cream lozenges
  c=tint(c,[211,189,145],.7*border*(np.maximum(smooth((2-abs(np.maximum(abs(tx),abs(tz))*px-.402*px))*2),smooth((.106-abs(tx)-abs(tz))*px))))
 if style=='clinic':
  diam=(dx+dz)-px*.25
  c=tint(c,color([52,88,89],tintA),smooth(-diam))
  edge=np.minimum(edge,abs(diam))
  edge=np.where(diam<0,abs(diam),edge)
 if style=='mosaic':
  c+=np.stack((randtile(),randtile(),randtile()),axis=2)*6
  c=tint(c,color([41,69,70],tintA),((iy%27==0)|(iy%27==1)).astype('f')*.8)
 if style=='stallwall' or style=='clinicwall':
  row=H//py-(6 if style=='stallwall' else 7)
  stripe=iy==row
  c=tint(c,color([47,104,89] if style=='stallwall' else [65,104,120],tintA),stripe.astype('f'))
  c=tint(c,[223,195,126],stripe*smooth((1.35-abs(abs(tz)-.34)*py)*3)*.72)
 chips=smooth((1.2*n2+.8*n1+.52*n0+n3*.65+n4*.45-edge*.35-1.93)*1.65)
 seams=smooth((min(px*.046,2.05)+n1*.17+n0*.12-edge)*1.45)
 grout=np.maximum(chips,seams)
 rough=mix(.32+randtile()*.037+cloud*.075+.028*grain,.84,grout)
 near=np.exp(-.22*edge)
 c*=1-((near*(.16+n2*.064+.083*n4)+smooth((cloud+n2*.36-1.25)*2)*.12))[:,:,None]
 relief=1.8*smooth((edge-.33)/3)+.012*n0+.03*n2+.022*n3+.15*n4+.37*n5+.21*hand+.18*fac+1.55*(1-tx*tx*2-tz*tz*2)-grout*.9
 c=tint(c,color([69,68,57],grain*9+cloud*8+n2*9),grout)
 # Patch repair
 patch=smooth((randtile()-2.11+(.14*cloud+.12*n2+.05*n0)*np.exp(-edge*.15))*17)
 relief=mix(relief,.82+.08*n0+.1*n1+.105*n2+.13*cloud,patch)
 c=tint(c,color([117,114,103],n0*15+n1*9+n3*6+cloud*7),patch)
 rough=mix(rough,.86,patch)
 return c
def floor(name):
 global relief,rough
 clinic=name=='clinic'
 grid(1440,2160 if clinic else 1800,87 if clinic else 77)
 c=tile(72 if clinic else 90,72 if clinic else 90,[172,164,146] if clinic else [156,149,120],name)
 edge=np.minimum(np.minimum(X,W-X),np.minimum(Y,H-Y))
 wear=np.exp(-((X-W*.47)/(W*.38))**4-((Y-H*.265)/(H*.077))**2)
 if clinic:wear=np.exp(-((np.hypot((X-W*.51)*1.55,Y-H*.45)-470)/151)**2)
 dirt=clamp(.82*np.exp(-edge/34)+.54*np.exp(-edge/151)*smooth(.9+cloud+n3*.35+grain*.14))
 spill=smooth((cloud*.87+.32*n4+.3*n2+.07*grain-1.37)*1.1)
 c=tint(c,[54,39,24],clamp(dirt+.26*spill-.25*wear))
 c=blemish(c,1,34)
 c+=wear[:,:,None]*12
 relief+=n2*.022+grain*.014
 rough+=.21*spill+dirt*.13-wear*.12
 # Polished footpaths and wet patches
 if not clinic:
  diffuse=np.hypot((X-1300)/288,(Y-970)/251)+cloud*.19+n4*.1+n2*.024
  diffuse=np.minimum(diffuse,np.hypot((X-382)/435,(Y-417)/99)+n5*.23+cloud*.21)
  wet=1-smooth((diffuse-.81)*60)
  wetHalo=1-smooth((diffuse-.8)*2)
  c*=1-(.19*wet+.12*wetHalo)[:,:,None]
  rough=mix(rough,.092+.025*n5,wet)
  relief=mix(relief,3.84+n6*.2+n5*.08+n2*.005,wet)
 # shoe marks and burns
 streak=noise(3,51)
 c*=1-(smooth((streak-2.5)*2)*wear*.23)[:,:,None]
 for _ in range(34):
  xx=random.randint(7,W-8);yy=random.randint(7,H-8)
  s=7
  yy0,xx0=np.mgrid[-s:s,-s:s]; dist=np.hypot(xx0*random.uniform(.5,1.1),yy0)
  c[yy-s:yy+s,xx-s:xx+s]*=1-(np.exp(-dist*dist/9)[:,:,None]*[.63,.77,.87])
 save(name+'-floor',c,.51,85)
def wall(name):
 global relief,rough
 grid(1536,896,{'stall':343,'clinic':783,'stair':133,'shaft':265,'ceiling':476}[name])
 # capillary stains, spalled paint and plaster
 ceiling=name=='ceiling'; shaft=name=='shaft';clinic=name=='clinic'
 vline=noise(7,157)*.4+noise(21,251)*.46+noise(71,357)*.5
 f=cloud+.36*n5+.25*n1+.13*n0
 side=np.minimum(X,W-X)
 edge=np.minimum(np.minimum(Y,H-Y),side)
 leak=cloud*.41+vline*.48+n4*.16+n1*.09+.14*n3+.12*n0
 rim=1.2*np.exp(-edge/33)+.57*np.exp(-edge/135)
 flake=smooth((f+rim-1.52)*13)
 flake2=smooth((f+.24*n2+rim-1.93)*12)
 bare=smooth((f+.37*n2+.14*n1+rim-(2.43 if not shaft else 1.34))*8)
 rough=.72+.055*n4+.04*n0
 age=6*n0+5*n1+6*n3+3.8*n5-6.4*cloud+3*n8
 c=color([191,176,141] if not clinic else [192,197,174],age)
 if shaft:c=color([105,101,93],age*1.15)
 if ceiling:c=color([172,168,146],age*1.24)
 if name=='stair':
  cut=smooth((Y-448+1.15*n6+.53*n3+.24*grain)*2)
  c=tint(c,color([78,119,99],age),cut)
  c=tint(c,[39,71,59],smooth((7-abs(Y-452+1.15*n6+.53*n3+.24*grain))*.84))
 c=tint(c,color([96,139,110] if not ceiling else [128,134,118],age),flake)
 c=tint(c,color([167,117,103] if not ceiling else [134,116,100],age),flake2)
 c=tint(c,color([106,105,95],age+10*n1+11*n0),bare)
 wet=smooth((leak+np.exp(-Y/195)*1.43+.4*np.exp(-side/95)-1.09)*2.22)
 halo=np.exp(-abs((cloud+.32*n4+rim+.19*n1+.07*n0)-1.2)*8)
 c=tint(c,[90,60,26],clamp(wet*.47+halo*.21+smooth((f+rim-1.06)*2)*.14))
 # black mould, along damp corners especially
 mask=.57*cloud+.29*n3+.43*n1+.27*n0+rim*1.42+wet*.68
 c=tint(c,color([26,29,23],n0*5),smooth((mask-1.59)*1.25)*.94)
 c*=1-(.16*rim+.15*smooth((vline-1.25)*1.23))[:,:,None]
 relief=cloud*.55+.07*n0+.064*n1+.04*n2+.07*n3-.55*flake-.63*flake2-1.19*bare+bare*(.21*n0+.32*n3)-.32*wet
 if name in ('stall','clinic'):
  top=relief.copy();rough0=rough.copy()
  lower=tile(64,64,[151,175,149] if not clinic else [181,196,187],name+'wall')
  div=H-(7 if not clinic else 8)*64
  m=smooth((Y-div-.2*n3)*2)
  dirt=smooth((leak+rim+.33*n5-1.04)*1.3)
  lower=tint(lower,[47,42,21],clamp(.21*wet+.34*dirt+.31*rim))
  if name=='stall':
   grease=clamp(.56+.45*leak+.14*n2+.19*cloud)*np.exp(-((Y-div)/220)**2)
   lower=tint(lower,[93,59,9],grease*.49)
   c=tint(c,[85,44,10],grease*.25)
  c=tint(c,lower,m)
  relief=mix(top,relief+3,m);rough=mix(rough0,rough,m)
 c=blemish(c,.85,12)
 save(name+'-wall',c,.52)
def detail():
 grid(768,768,48405)
 m1=(n5*26+n4*24+n3*23+n2*20+n1*16+n0*16+n6*21+128)
 m2=(n0*15+n1*14+n2*16+n3*18+cloud*23+n7*23+128)
 steel=noise(130,1)*15+noise(35,1)*13+noise(250,7)*7+n0*14+128
 write('detail',np.stack([m1,m2,steel],axis=2),89)
 woodgrain=noise(210,21)*28+noise(270,7)*13+noise(130,2)*13+noise(101,1)*10+noise(13,2)*8
 offset=noise(110,110)*4+noise(170,22)*.6
 woodgrain=map_coordinates(woodgrain,[Y+offset,X],order=1,mode='wrap')
 wv=Y*.98+offset*1.6+noise(203,11)*1.01
 woodgrain+=np.sin(wv)*4+np.sin(wv*.28)*7-np.abs(np.sin(wv*.39))**18*21+n0*13+144
 write('timber',np.stack([woodgrain]*3,axis=2),87)
def mosaic():
 grid(768,768,34)
 c=tile(16,16,[123,133,119],'mosaic');save('mosaic',blemish(c,.7,4),.42)
for arg in sys.argv[1:] or ['detail','mosaic','stall-floor','clinic-floor','stall-wall','clinic-wall','stair-wall','shaft-wall','ceiling-wall']:
 print('producing',arg,flush=True)
 if arg=='detail':detail()
 elif arg=='mosaic':mosaic()
 elif arg.endswith('floor'):floor(arg.split('-')[0])
 else:wall(arg.split('-')[0])
