import * as T from 'three';
import { clinicPrints } from './clinic-art.js';

// All units are metres. The front of each assembled fixture is +Z in its local space.
export function buildClinic(w,root) {
  const {box,cyl,ring,ball,tube,line,mesh,group,mat,panel,solid,hot,motion,dynamic,tick,fx}=w;
  const PI = Math.PI, TAU=2*PI, v=(x,y,z)=>new T.Vector3(x,y,z);
  const font='"Kowloon","Ming","PingFang TC","Heiti TC",serif';
  const printed='"Ming","Kowloon","PingFang TC","Heiti TC",serif';
  const art=clinicPrints(font);
  const {texture,grain,text,stroke,rect,wash,fox}=art;
  const rnd=w.rng(1087);
  const cache=new Map();
  function image(page) {
    const m=new T.CanvasTexture(page);
    m.colorSpace=T.SRGBColorSpace;
    m.anisotropy=4;
    return m;
  }
  function print(key,make,kind='plain',options={}) {
    if(!cache.has(key))
      cache.set(key,mat(0xffffff,kind,{map:image(make()),roughness:.73,...options}));
    return cache.get(key);
  }
  function inscription(label,w=512,h=128,bg='#7e1610',ink='#e5bf65',vertical=false) {
    return print([label,w,h,bg,ink,vertical].join('|'),()=>texture(w,h,bg,g=>{
      const n=[...label].length;
      const size=.87*Math.min(vertical?w:w/n,vertical?h/n:h);
      for(let i=0;i<n;i++) {
        const x=vertical?w*.5:w*(i+.5)/n,y=vertical?h*(i+.5)/n:h*.52;
        text(g,label[i],x+size*.022,y+size*.018,size,'#240c0885');
        text(g,label[i],x,y,size,ink);
      }
      fox(g,w,h,.6);
      grain(g,w,h,.14);
    }));
  }
  const enamel=print('enamel',art.enamel,'paint',{roughness:.38,metalness:.2});
  const vinyl=print('seat',art.vinyl,'vinyl',{roughness:.42});
  const apron=print('apron',art.apron,'vinyl',{roughness:.47});
  apron.map.wrapS=T.RepeatWrapping;
  const cream=mat(0xddd2ac,'paint');
  const pale=mat(0xece4c9,'ceramic');
  const edge=mat(0x829186,'paint');
  const metal=mat(0xb6b9b3,'steel');
  const chrome=mat(0xd3d8d1,'steel',{roughness:.24,metalness:.78});
  const iron=mat(0x484843,'iron');
  const onyx=mat(0x1d221e,'rubber');
  const black=mat(0x211e19,'lacquer');
  const hide=mat(0x273832,'vinyl');
  const welt=mat(0x6b7665,'vinyl');
  const gilt=mat(0xd3a750,'gold');
  const brass=mat(0xb98446,'brass');
  const ochre=mat(0xb96c22,'paint');
  const brocade=mat(0xb42315,'lacquer');
  const lacquer=print('old-lacquer',art.oldLacquer,'lacquer',{roughness:.345,metalness:.09});
  const burgundy=mat(0x50180f,'lacquer');
  const wood=mat(0x633e25,'wood');
  const darkwood=mat(0x38261c,'wood');
  const bamboo=mat(0xc78d48,'bamboo');
  const reed=mat(0x945824,'bamboo');
  const whitePaper=mat(0xefe7cf,'paper');
  const cloth=mat(0xc8cbb8,'cloth');
  const slate=mat(0x284849,'paint');
  const amber=mat(0x78411d,'ceramic',{roughness:.23,metalness:.11});
  const greenBottle=mat(0x234e42,'ceramic',{roughness:.17});
  const china=mat(0x234e6a,'ceramic');
  const redInk=mat(0xa21f13,'paint');
  const porcelain=mat(0xf6edd7,'ceramic',{roughness:.23});
  const gum=mat(0xbc7265,'vinyl',{roughness:.27});
  const ivory=mat(0xf4e4bf,'ceramic',{roughness:.21});
  const smokeGlass=mat(0xeffaf5,'glass',{roughness:.014,ior:1.44,thickness:.005,transmission:.977});
  const shadow=mat(0x191712,'plain',{roughness:1});
  const ebony=mat(0x210d08,'wood');
  const linen=mat(0xb9bfb0,'cloth');
  const copper=mat(0x9e5837,'copper');
  // A surface of revolution. Profiles progress upwards along the outside, and back
  // down the inside for hollow shapes such as basins and cast-glass jars.
  function turn(p,m,x,y,z,pr,n=24) {
    const geo=new T.LatheGeometry(pr.map(([r,h])=>new T.Vector2(Math.max(.00001,r),h)),n);
    return mesh(p,m,geo,x,y,z);
  }
  function flatRing(p,m,x,y,z,r,b,n=20) {
    const a=ring(p,m,x,y,z,r,b,n);
    a.rotation.x=PI*.5; return a;
  }
  function roundel(p,m,x,y,z,r,t,n=20) {
    const a=cyl(p,m,x,y,z,r,r,t,n);
    a.rotation.x=PI*.5; return a;
  }
  function bolt(p,x,y,z,m=chrome,r=.008) {
    roundel(p,m,x,y,z,r,r*.38,10);
    box(p,iron,x,y,z+r*.22,r*1.43,r*.19,r*.09).rotation.z=rnd()*PI;
  }
  function mould(p,m,x,y,z,w,h,b,t=b) {
    for(const s of [-1,1]) {
      box(p,m,x,y+s*(h-b)*.5,z,w,b,t);
      box(p,m,x+s*(w-b)*.5,y,z,b,h-2*b,t);
    }
  }
  // Variable-section sweep. Uses rectangular sections for split bamboo, padded
  // section profiles for upholstery, elliptical sections for hand-carved surfaces.
  function loft(parent,material,rows,n=18,exp=1) {
    const verts=[],uv=[],ind=[];
    const power=a=>Math.sign(a)*Math.pow(Math.abs(a),exp);
    for(let i=0;i<rows.length;i++) {
      const [y,rx,rz,x=0,z=0,turn=0]=rows[i];
      for(let j=0;j<=n;j++) {
        const a=TAU*j/n;
        const u=rx*power(Math.sin(a)),f=rz*power(Math.cos(a));
        verts.push(x+u*Math.cos(turn)+f*Math.sin(turn),y,z+f*Math.cos(turn)-u*Math.sin(turn));
        uv.push(j/n,i/(rows.length-1));
        if(i>0&&j>0) {
          const b=i*(n+1)+j;
          ind.push(b-n-2,b-n-1,b,b-n-2,b,b-1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ind); geo.computeVertexNormals();
    // Average seam normals, a necessity on specular brass and lacquer.
    const na=geo.attributes.normal;
    for(let i=0;i<rows.length;i++) {
      const a=i*(n+1),b=a+n;
      const d=v(na.getX(a)+na.getX(b),na.getY(a)+na.getY(b),na.getZ(a)+na.getZ(b)).normalize();
      na.setXYZ(a,d.x,d.y,d.z); na.setXYZ(b,d.x,d.y,d.z);
    }
    return mesh(parent,material,geo);
  }
  let padIndex=0;
  function seatPad(parent,x,y,z,a,b,c,tilt=0) {
    // Softly crowned upper face, a flatter bottom and a separate stitched welt.
    const p=group(parent,x,y,z); p.rotation.x=tilt;
    const h=b*.5;
    const layers=[
      [-h,0],[-h,.84],[-h*.9,.946],[-h*.58,.99],[-h*.14,1],
      [h*.32,.989],[h*.62,.95],[h*.88,.85],[h,.58],[h*1.052,0],
    ];
    const cover=loft(p,vinyl,layers.map(([d,r])=>[d,a*r*.5,c*r*.5]),32,.34);
    const geo=cover.geometry, {position:pos,uv}=geo.attributes;
    // Split the indexed surface along the piping, keeping the smoothly
    // interpolated normals. Unwrap the side by distance around the cushion.
    const trim=geo.clone(),under=geo.clone(),stride=6*32;
    const triangles=Array.from(geo.index.array);
    under.setIndex(triangles.slice(0,stride));
    trim.setIndex(triangles.slice(stride,5*stride));
    geo.setIndex(triangles.slice(5*stride));
    mesh(p,hide,under);
    mesh(p,apron,trim);
    const dist=[0];
    for(let j=1;j<=32;j++){
      const i=132+j;
      dist[j]=dist[j-1]+Math.hypot(pos.getX(i)-pos.getX(i-1),pos.getZ(i)-pos.getZ(i-1));
    }
    const sideUV=trim.attributes.uv;
    for(let k=1;k<=5;k++)for(let j=0;j<=32;j++)
      sideUV.setXY(k*33+j,.175*padIndex+dist[j]/dist[32],[0,0,.212,.417,.692,1][k]);
    const turn=padIndex++%4;
    for(let j=0;j<pos.count;j++) {
      let u=pos.getX(j)/a,f=pos.getZ(j)/c;
      for(let k=0;k<turn;k++) [u,f]=[-f,u];
      uv.setXY(j,.5+u,.5-f);
    }
    const pts=[];
    for(let i=0;i<=32;i++) {
      const d=TAU*i/32;
      const sp=f=>Math.sign(f)*Math.pow(Math.abs(f),.34);
      pts.push([sp(Math.sin(d))*a*.4945,b*.16,sp(Math.cos(d))*c*.4945]);
    }
    tube(p,welt,pts,.0027,5,false);
    return p;
  }
  function shadeRound(parent,x,y,z,w,d,op=.46) {
    const k='ao'+op;
    const m=print(k,()=>texture(96,96,null,g=>{
      const grad=g.createRadialGradient(48,48,0,48,48,48);
      grad.addColorStop(0,'#160f09ff');
      grad.addColorStop(.43,'#160f09a8');
      grad.addColorStop(.70,'#160f0944');
      grad.addColorStop(1,'#160f0900');
      g.fillStyle=grad;g.fillRect(0,0,96,96);
    }),'plain',{transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    const sh=panel(parent,m,x,y,z,w,d);
    sh.rotation.x=-PI/2; sh.castShadow=false;
  }
  function itemBin(parent,id) {
    const b=group(parent); dynamic(b);
    motion(id,t=>{b.visible=t>.045});
    return b;
  }
  function trackDial(id,index,handler){
    let value;
    tick(()=>{
      const n=w.state.dials[id]?.[index]||0;
      if(value!==n){value=n;handler(n)}
    });
    handler(0);
  }
  function ivoryGrip(p,x,y,z,w=.19) {
    for(const s of [-1,1]) {
      roundel(p,chrome,x+s*w*.5,y,z-.006,.015,.04,14);
      roundel(p,iron,x+s*w*.5,y,z-.021,.021,.009,14);
    }
    line(p,metal,[x-w*.5,y,z+.013],[x+w*.5,y,z+.013],.0105,10);
    line(p,cream,[x-w*.38,y,z+.013],[x+w*.38,y,z+.013],.012,10);
  }
  function denture(p,x,y,z,rotation=0) {
    const d=group(p,x,y,z,rotation);
    // Upper and lower gum arches, with an individual crown for each tooth.
    for(const jaw of [-1,1]) {
      const a=group(d,0,.017*jaw,0);
      a.rotation.x=.039*jaw;
      const gums=[];
      for(let i=0;i<=14;i++) {
        const q=(i-7)*.237;
        gums.push([.046*Math.sin(q),.003*jaw,.058*Math.cos(q)-.019]);
      }
      mesh(a,gum,new T.TubeGeometry(new T.CatmullRomCurve3(gums.map(pt=>v(...pt))),24,.009,8,false));
      for(const end of [gums[0],gums.at(-1)])ball(a,gum,...end,.009,.009,.008,8);
      if(jaw===1) ball(a,gum,0,.002,-.002,.044,.007,.035,16);
      for(let k=0;k<14;k++) {
        const angle=(k-6.5)*.232;
        const f=Math.abs(k-6.5)/6.5;
        const tooth=group(a,.048*Math.sin(angle),-.0108*jaw,.06*Math.cos(angle)-.019,angle);
        tooth.rotation.z=Math.sin(k*1.84+jaw)*.048;
        const half=.00536+.0012*f, depth=.0033+.0027*f;
        const crown=loft(tooth,k===2&&jaw===-1&&rotation<0?gilt:ivory,[
          [-.0061,.0001,.0001],[-.006,half*.82,depth*.8],
          [-.004,half,depth],[.0025,half,depth],
          [.007,half*.75,depth*.8,0,-.001],[.008,.0001,.0001,0,-.001]
        ],8,.63);
        if(jaw<0)crown.rotation.z=PI;
      }
    }
    return d;
  }
  function jar(p) {
    const j=group(p,.118,.014,-.038);
    turn(j,smokeGlass,0,0,0,[[0,0],[.074,0],[.08,.006],[.082,.015],[.082,.158],[.077,.168],[.065,.176],[.065,.196],[.071,.2],[.071,.207],[.061,.207],[.061,.176],[.077,.159],[.077,.012],[0,.012]],32);
    ring(j,smokeGlass,0,.014,0,.078,.004,28);
    const water=mat(0xb6e0cf,'plain',{transparent:true,opacity:.1,depthWrite:false,roughness:.14});
    cyl(j,water,0,.080,0,.0765,.0765,.137,28);
    ring(j,water,0,.149,0,.075,.0016);
    denture(j,-.004,.045,.001,.23).rotation.z=.074;
    denture(j,.003,.109,0,-.31).rotation.x=-.088;
    turn(j,metal,0,0,0,[[0,.197],[.074,.197],[.075,.217],[.072,.222],[.041,.224],[0,.224]],28);
    for(let k=0;k<24;k++) {
      const q=k*TAU/24;
      cyl(j,iron,.075*Math.sin(q),.207,.075*Math.cos(q),.0009,.0009,.015,5);
    }
    const label=inscription('假牙樣本',384,96,'#efe2bb','#6d1d10');
    mesh(j,label,new T.CylinderGeometry(.08235,.08235,.018,12,1,true,-.397,1.045),0,.148,0);
    hot('jar',j,{point:[0,.102,0],small:true});
    solid(j,0,.111,0,.16,.222,.16);
  }
  function instrumentTray(mast) {
    const tray=group(mast,0,0,0);
    box(tray,metal,0,0,0,.462,.022,.302,.009);
    box(tray,cream,0,.012,0,.438,.004,.282,.002);
    for(const s of [-1,1]) {
      box(tray,chrome,0,.018,s*.145,.456,.022,.008,.003);
      box(tray,chrome,s*.226,.018,0,.008,.022,.286,.003);
    }
    box(tray,cloth,-.091,.017,.003,.225,.005,.232,.002).rotation.y=-.03;
    for(let i=0;i<3;i++) {
      const tool=group(tray,-.171+i*.062,.024,-.006,.09*(i-1));
      line(tool,chrome,[0,0,-.061],[0,0,.088],.0047,10);
      line(tool,metal,[0,0,-.005],[0,0,.068],.0056,10);
      for(let k=0;k<8;k++) line(tool,iron,[0,0,.012+k*.007],[0,0,.013+k*.007],.0057,8);
      if(i===0) {
        line(tool,chrome,[0,0,-.059],[0,.007,-.071],.0022);
        cyl(tool,chrome,0,.008,-.085,.017,.017,.004,18);
        ring(tool,metal,0,.01,-.085,.017,.0016,16);
      } else if(i===1) {
        tube(tool,chrome,[[0,0,-.055],[0,.001,-.092],[.011,.004,-.099],[.017,.006,-.09]],.0018,6);
      } else {
        tube(tool,chrome,[[0,0,.069],[.013,.001,-.017],[.005,.003,-.096],[.002,.012,-.101]],.0021,6);
        line(tool,chrome,[0,0,-.055],[0,.002,-.102],.002,6);
      }
    }
    for(let i=0;i<4;i++) {
      const x=.046+i*.038;
      ball(tray,cloth,x,.027,.091+(i%2)*.015,.018,.013,.016,10);
    }
    jar(tray);
    hot('tray',tray,{point:[-.117,.029,.017]});
    solid(tray,0,.012,0,.458,.036,.299);
  }
  function examLight(p) {
    // Counterbalanced paired arms with pins, springs, a ventilated reflector and two handles.
    const a=group(p);
    const points=[[.538,1.16,-.175],[.538,1.68,-.175],[.39,2.045,-.276],[.018,1.971,.053],[.018,1.833,.053]];
    line(a,chrome,points[0],points[1],.022,14);
    for(let i=1;i<4;i++) {
      for(const dx of [-.023,.023]) {
        const q=points[i].slice(),r=points[i+1].slice();
        q[0]+=dx; r[0]+=dx;
        line(a,enamel,q,r,i===3?.011:.018,10);
      }
      ball(a,enamel,...points[i],.061,.059,.054,14);
      line(a,chrome,v(...points[i]).add(v(-.069,0,0)).toArray(),v(...points[i]).add(v(.069,0,0)).toArray(),.023,12);
    }
    tube(a,onyx,[[.538,1.572,-.175],[.494,1.605,-.202],[.459,1.75,-.248],[.28,1.975,-.279],[.082,1.92,-.046],[.012,1.859,.057]],.005,6);
    line(a,metal,[.58,1.72,-.184],[.433,2.013,-.296],.009,10);
    const bulb=group(a,.018,1.817,.053); bulb.rotation.x=2.46; bulb.rotation.z=-.2;
    const lit=mat(0xfff8dd,'plain',{emissive:0xffe5ae,emissiveIntensity:.68,roughness:.18});
    turn(bulb,enamel,0,0,0,[[0,-.091],[.05,-.085],[.093,-.069],[.132,-.036],[.157,.007],[.157,.036],[.144,.042],[.139,.008],[.071,-.034],[0,-.041]],28);
    ring(bulb,chrome,0,.037,0,.15,.008,28);
    turn(bulb,chrome,0,0,0,[[.011,-.028],[.081,-.011],[.113,.012],[.14,.036],[.142,.041]],28);
    ball(bulb,lit,0,.033,0,.116,.014,.116,20);
    ring(bulb,cream,0,.048,0,.115,.004,28);
    cyl(bulb,chrome,0,.049,0,.036,.037,.021,18);
    for(let i=0;i<12;i++) {
      const slot=group(bulb,0,0,0,i*TAU/12);
      box(slot,iron,0,-.047,.123,.017,.003,.027,.001).rotation.x=-.78;
    }
    for(const s of [-1,1]) {
      tube(bulb,enamel,[[.137*s,.01,-.029],[.192*s,.03,-.03],[.194*s,.118,-.02],[.156*s,.123,.02]],.009,8);
      line(bulb,onyx,[s*.194,.048,-.03],[s*.194,.114,-.02],.012,10);
      line(bulb,iron,[s*.071,.04,0],[s*.14,.04,0],.003);
    }
    fx('glow',bulb,0,.069,0,.39,0xffdfab);
    hot('clinic-lamp',a,{title:'Examination lamp',note:'The enamel is nearly worn through where the dentist gripped the handles.',point:[0,1.81,.068],reach:2.3});
    // The lamp falls below standing head height while its upper arms remain clear.
    solid(bulb,0,.01,0,.39,.188,.299);
  }
  function waterUnit(p) {
    const a=group(p);
    const stem=group(a,.538,0,-.175);
    turn(stem,enamel,0,0,0,[[0,.003],[.145,.003],[.15,.025],[.145,.061],[.095,.071],[.076,.14],[.074,.56],[.104,.61],[.12,.86],[.107,1.08],[.085,1.14],[.066,1.161],[0,1.161]],22);
    for(const [y,r] of [[.037,.15],[.561,.079],[.607,.104],[1.014,.114],[1.046,.111],[1.142,.084]]) ring(stem,chrome,0,y,0,r,.005,20);
    for(let i=0;i<3;i++) {
      const panel=group(stem,0,0,0,(i-1)*.65);
      roundel(panel,chrome,0,.98,.112,.029,.02);
      roundel(panel,i===0?redInk:onyx,0,.98,.133,.018,.026,12);
      box(panel,whitePaper,0,.988,.147,.003,.011,.001);
    }
    line(a,metal,[.538,.788,-.168],[.582,.765,.131],.028,14);
    line(a,enamel,[.582,.766,.129],[.582,.801,.129],.031,14);
    ring(a,metal,.582,.779,.129,.042,.007,16);
    const basin=group(a,.582,.803,.129);
    turn(basin,porcelain,0,0,0,[[0,-.024],[.051,-.024],[.061,-.005],[.075,.022],[.125,.064],[.147,.087],[.147,.101],[.136,.107],[.127,.103],[.113,.081],[.058,.033],[.029,.023],[.015,.021],[.014,-.011]],32);
    ring(basin,pale,0,.1,0,.136,.008,30);
    cyl(basin,metal,0,.023,0,.024,.024,.005,18);
    for(let k=0;k<7;k++) cyl(basin,iron,Math.sin(k*TAU/7)*.014,.026,Math.cos(k*TAU/7)*.014,.003,.003,.002,5);
    tube(a,chrome,[[.503,.894,-.09],[.533,1.029,-.056],[.575,1.083,.048],[.575,1.063,.082]],.008,9);
    line(a,metal,[.582,.77,.129],[.582,.716,.129],.021,12);
    ring(a,brass,.582,.722,.129,.021,.003,14);
    tube(a,onyx,[[.582,.722,.129],[.561,.453,.144],[.637,.127,.136],[.762,.051,-.007],[.675,.024,-.279],[.565,.11,-.226]],.013,7);
    for(let i=0;i<3;i++) {
      const u=.487+i*.044,d=-.151+i*.049;
      line(a,metal,[u,.883,-.244],[u,.883,-.301],.009,8);
      tube(a,i===1?onyx:linen,[[u,.883,-.3],[u,.817,-.319],[u,.472,-.334-i*.027],
        [.439+i*.006,.301+i*.023,-.339-i*.021],[.39,.403+i*.025,-.21+i*.032],[.402,.732,d-.037],
        [.399,.852,d-.018]],.0053,6);
      line(a,chrome,[.399,.847,d-.019],[.399,1.02,d+.008],.0085,9);
      line(a,metal,[.399,.851,d-.019],[.399,.887,d-.013],.011,10);
      line(a,chrome,[.399,1.02,d+.008],[.388,1.044+i*.007,d+.012],.0033);
      line(a,iron,[.389,1.043+i*.007,d+.012],[.379,1.041+i*.007,d+.016],.004);
    }
    box(a,enamel,.411,.932,-.106,.073,.045,.19,.012);
    for(let i=0;i<3;i++)ring(a,metal,.399,.954,-.152+i*.049,.011,.0022,10);
    hot('clinic-bowl',a,{title:'Porcelain rinse bowl',note:'A mineral ring follows the old waterline. Three rubber hoses trail down the side of the stand.',point:[.575,.895,.129]});
    solid(a,.538,.595,-.175,.23,1.19,.245);
    solid(a,.582,.84,.129,.287,.136,.292);
    solid(a,.411,.952,-.112,.075,.21,.198);
    solid(a,.538,.053,-.175,.283,.106,.277);
    solid(a,.587,.798,-.008,.074,.083,.269);
    solid(a,.538,1.376,-.175,.073,.478,.073);
    examLight(p);
  }
  function chairUnit() {
    const station=group(root,-.005,0,-.36,PI-.268);
    const base=group(station);
    shadeRound(base,0,.004,0,1.39,1.37,.72);
    turn(base,onyx,0,0,0,[[0,.005],[.347,.005],[.353,.024],[.346,.035],[0,.034]],32);
    turn(base,enamel,0,0,0,[[0,.033],[.343,.033],[.338,.064],[.302,.079],[.231,.099],[.202,.125],[.193,.157],[.188,.29],[.176,.309],[.145,.318],[0,.318]],32);
    ring(base,chrome,0,.053,0,.341,.008,32);
    ring(base,chrome,0,.153,0,.192,.006,28);
    ring(base,iron,0,.28,0,.189,.009,28);
    for(let i=0;i<6;i++) {
      const q=i*TAU/6;
      cyl(base,iron,.292*Math.sin(q),.088,.292*Math.cos(q),.012,.013,.011,6);
    }
    for(const s of [-1,1]) {
      const pedal=group(base,0,0,0,s*1.24);
      line(pedal,chrome,[0,.176,.148],[0,.055,.411],.021,10);
      box(pedal,iron,0,.064,.417,.172,.021,.104,.008).rotation.x=.19;
      for(let i=0;i<6;i++) {
        const z=.378+i*.015;
        box(pedal,onyx,0,.083-.19*(z-.378),z,.149,.015,.01,.004).rotation.x=.19;
      }
      solid(pedal,0,.062,.387,.17,.12,.14);
    }
    const body=group(base); dynamic(body);
    cyl(body,chrome,0,.268,0,.139,.139,.405,24);
    ring(base,iron,0,.317,0,.144,.007,24);
    turn(body,iron,0,0,0,[[0,.414],[.146,.414],[.176,.431],[.191,.48],[.178,.517],[0,.517]],24);
    for(let i=0;i<3;i++) ring(body,metal,0,.434+i*.015,0,.178+i*.005,.005,20);
    box(body,enamel,0,.523,.014,.489,.109,.481,.042);
    seatPad(body,0,.615,.037,.546,.13,.506,-.045);
    // Reclining support, pivot and adjustable occipital rest.
    const back=group(body,0,.633,-.181); back.rotation.x=1.021;
    box(back,hide,0,-.035,-.337,.455,.089,.621,.042);
    seatPad(back,0,.028,-.337,.484,.123,.648);
    box(back,enamel,0,-.107,-.32,.193,.061,.641,.028);
    box(back,metal,0,-.138,-.326,.122,.012,.571,.006);
    for(const s of [-1,1]) {
      line(back,chrome,[s*.052,-.102,-.609],[s*.052,-.102,-.833],.013,12);
      line(back,metal,[s*.194,-.077,-.092],[s*.062,-.126,-.287],.014,10);
      line(body,metal,[s*.281,.586,-.16],[s*.194,.671,-.295],.018,10);
      cyl(back,metal,s*.194,-.083,-.092,.023,.023,.028,10);
      for(let j=0;j<2;j++) cyl(back,iron,s*.036,-.145,-.105-j*.383,.009,.009,.007,8);
    }
    box(back,enamel,0,-.073,-.787,.216,.083,.154,.029);
    seatPad(back,0,.001,-.787,.294,.124,.175,-.135);
    for(const s of [-1,1]) {
      const side=group(body,s*.292,0,0,s*PI*.5);
      roundel(side,metal,.16*s,.586,0,.067,.056);
      roundel(side,enamel,.16*s,.586,.028,.055,.013);
      bolt(side,.16*s,.586,.037,iron,.013);
      line(body,chrome,[s*.215,.55,-.147],[s*.281,.581,-.16],.032,10);
      tube(body,chrome,[[s*.273,.565,-.151],[s*.318,.666,-.113],[s*.319,.803,-.124],[s*.316,.817,-.055],
        [s*.316,.818,.12],[s*.318,.782,.157],[s*.29,.586,.138],[s*.267,.531,.129],[s*.218,.518,.127]],.014,8);
      box(body,enamel,s*.313,.835,.027,.089,.049,.438,.019);
      box(body,hide,s*.313,.87,.027,.094,.056,.448,.024);
      const weltLine=[];
      for(let j=0;j<=16;j++){
        const t=TAU*j/16;
        const f=a=>Math.sign(a)*Math.pow(Math.abs(a),.28);
        weltLine.push([s*.313+.047*f(Math.sin(t)),.864,.027+.223*f(Math.cos(t))]);
      }
      tube(body,welt,weltLine,.0017,5,false);
    }
    const shin=group(body,0,.555,.286); shin.rotation.x=.508;
    line(body,metal,[-.209,.517,.272],[.209,.517,.272],.039,14);
    for(const s of [-1,1])box(body,iron,s*.174,.512,.25,.036,.051,.111,.009);
    box(shin,enamel,0,-.035,.298,.427,.061,.632,.029);
    seatPad(shin,0,.023,.286,.447,.089,.607);
    for(const s of [-1,1]) {
      line(shin,chrome,[s*.157,-.061,.046],[s*.157,-.057,.721],.014,10);
      line(shin,chrome,[s*.157,-.054,.72],[s*.215,.053,.772],.012,10);
    }
    const foot=group(shin,0,.017,.745); foot.rotation.x=-.508;
    box(foot,enamel,0,0,0,.481,.057,.216,.021);
    box(foot,onyx,0,.03,0,.444,.022,.177,.009);
    for(let i=0;i<8;i++) box(foot,iron,0,.044,-.076+.021*i,.414,.011,.009,.003);
    solid(base,0,.159,0,.66,.319,.66);
    solid(body,0,.606,.031,.548,.25,.514);
    for(const s of [-1,1]) solid(body,s*.311,.745,.016,.101,.309,.444);
    solid(back,0,.009,-.337,.486,.207,.665);
    solid(back,0,-.019,-.784,.291,.155,.181);
    solid(shin,0,.023,.287,.447,.126,.611);
    solid(foot,0,.014,0,.48,.074,.22);
    hot('chair',base,{point:[.01,.699,.057]});
    motion('chair',t=>{body.position.y=.187*t});
    waterUnit(station);
    // Independent chrome swing tray and caster stand.
    const pole=group(station,-.622,0,.068);
    shadeRound(pole,0,.003,0,.65,.65,.48);
    for(let i=0;i<3;i++) {
      const leg=group(pole,0,0,0,i*TAU/3);
      line(leg,metal,[0,.095,0],[0,.051,.192],.014,10);
      line(leg,iron,[-.012,.026,.193],[.012,.026,.193],.027,12);
      solid(leg,0,.053,.101,.043,.086,.194);
    }
    cyl(pole,enamel,0,.312,0,.039,.053,.594,14);
    cyl(pole,chrome,0,.754,0,.021,.021,.406,14);
    ring(pole,metal,0,.592,0,.037,.006,14);
    line(pole,iron,[0,.588,.033],[0,.588,.082],.007,8);
    ball(pole,onyx,0,.588,.086,.017,.017,.017,10);
    solid(pole,0,.47,0,.101,.94,.101);
    instrumentTray(group(pole,0,.961,0));
  }
  chairUnit();
  function filmPrint() {
    // Paired roots, an irregular pulp chamber and curved alveolar bone. Four
    // punch readings are printed on the lower margin of the same physical film.
    return texture(1024,448,'#0a161c',(g,w,h)=>{
      const glow=(x,y,r,colour,a)=>wash(g,x,y,r,colour,a);
      for(let i=0;i<92;i++)
        glow(rnd()*w,50+rnd()*230,rnd()*160+16,'#bfd4d0',.15*rnd());
      for(const dir of [-1,1]) {
        for(let j=0;j<8;j++) {
          const yy=196+dir*(85+6*j);
          g.beginPath();g.moveTo(14,yy-24);
          g.quadraticCurveTo(513,yy+52,1011,yy-24);
          g.lineWidth=1+rnd()*11; g.strokeStyle='#bde4ec18';g.stroke();
        }
        for(let i=0;i<14;i++) {
          const q=(i-6.5)/6.5;
          const a=Math.abs(q);
          const x=512+q*429;
          const y=177-21*q*q+7*dir;
          g.save();g.translate(x,y);g.rotate(-q*.11+rnd()*.08-.04);g.scale(.85+a*.27,dir*(.84+rnd()*.12));
          const tooth=()=>{
            g.beginPath();g.moveTo(-29,12);
            g.bezierCurveTo(-34,0,-14,4,-6,6);
            g.bezierCurveTo(2,8,19,-5,26,10);
            g.bezierCurveTo(35,32,23,47,22,73);
            if(a>.44){
              g.bezierCurveTo(23,88,32,127,19,134);
              g.bezierCurveTo(11,137,18,88,0,68);
              g.bezierCurveTo(-16,86,-4,136,-23,134);
              g.bezierCurveTo(-34,133,-19,79,-23,57);
            }else{
              g.bezierCurveTo(20,94,16,144,5,147);
              g.bezierCurveTo(-5,147,-8,126,-12,101);
              g.bezierCurveTo(-16,84,-22,60,-24,49);
            }
            g.closePath();
          };
          g.shadowColor='#c9edfa';g.shadowBlur=5;
          const fill=g.createLinearGradient(0,0,0,129);
          fill.addColorStop(0,'#e7fbfbc8'); fill.addColorStop(.46,'#d1eaed71'); fill.addColorStop(1,'#bad3dc28');
          g.fillStyle=fill; tooth();g.fill();g.lineWidth=2.2;g.strokeStyle='#d4e9ee88';g.stroke();
          g.shadowBlur=0;
          g.fillStyle='#1a475559';
          g.beginPath();g.moveTo(-13,35);g.quadraticCurveTo(-1,44,15,32);
          g.lineTo(1,69);g.lineTo(-4,63);g.fill();
          for(const s of a>.44?[-1,1]:[.19])
            stroke(g,'#152a3444',3,[[0,51],[s*14,77],[s*21,113]]);
          if(a>.65&&rnd()>.52) {
            g.fillStyle='#effffa';g.beginPath();g.ellipse(3,16,15,10,.08,0,TAU);g.fill();
          }
          g.restore();
        }
      }
      const ink='#e4f8ee';
      for(let j=0;j<4;j++) {
        const cx=146+244*j;
        if(j>0) stroke(g,'#c0e2e373',2,[[cx-122,25],[cx-122,414]]);
        const n=[2,4,1,3][j];
        for(let i=0;i<n;i++) {
          const x=cx+(i-(n-1)*.5)*47;
          glow(x,379,24,'#d5fbfa',.35);
          g.fillStyle=ink; g.fillRect(x-11,361,22,36);
        }
        stroke(g,'#bde7fbb8',3,[[cx-93,415],[cx+93,415]]);
      }
      text(g,'R',35,47,27,ink,600,'Arial, sans-serif');
      text(g,'L',985,47,27,ink,600,'Arial, sans-serif');
      rect(g,10,10,1004,428,'#cde9ea88',2);
      grain(g,w,h,.26);
    });
  }
  const filmInk=print('radiograph',filmPrint,'plain',{roughness:.26});
  const looseInk=print('negative',()=>texture(1024,448,null,(g,w,h)=>{
    g.drawImage(filmInk.map.image,0,0);
    const falloff=g.createLinearGradient(0,287,0,364);
    falloff.addColorStop(0,'#08151d4a');falloff.addColorStop(1,'#08151df3');
    g.fillStyle=falloff;g.fillRect(0,0,w,h);
    grain(g,w,h,.21);
  }),'plain',{roughness:.31});
  function radiograph(p,lit=false) {
    const carrier=group(p);
    box(carrier,black,0,0,0,.853,.375,.002);
    if(lit) {
      const filmLuminous=filmInk.clone();
      filmLuminous.emissiveMap=filmInk.map;
      filmLuminous.emissive.setHex(0xcfefff);
      filmLuminous.emissiveIntensity=.96;
      filmLuminous.roughness=.49;
      filmLuminous.color.setHex(0x809897);
      panel(carrier,filmLuminous,0,0,.0011,.85,.372);
    } else {
      panel(carrier,looseInk,0,0,.0011,.85,.372);
      const inv=panel(carrier,looseInk,0,0,-.0011,.85,.372,PI);
      inv.scale.x=-1; // face the back of the transparency as well
    }
    return carrier;
  }
  function arrow(p,x,y,z,r) {
    const a=group(p,x,y,z);
    const shape=new T.Shape();
    shape.moveTo(0,r); shape.lineTo(-r*.82,.07*r);
    shape.lineTo(-r*.34,.07*r); shape.lineTo(-r*.34,-.83*r);
    shape.lineTo(.34*r,-.83*r); shape.lineTo(.34*r,.07*r);
    shape.lineTo(.82*r,.07*r); shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.0025,bevelEnabled:false});
    mesh(a,redInk,geo);
    return a;
  }
  function arrowLock(p) {
    box(p,metal,0,.01,.018,.91,.174,.042,.008);
    mould(p,iron,0,.01,.039,.876,.15,.006,.005);
    for(const s of [-1,1]) {
      for(const k of [-1,1]) bolt(p,s*.434,.01+k*.062,.044,chrome,.009);
      box(p,iron,s*.483,0,.013,.054,.216,.03,.005);
      box(p,chrome,s*.483,0,.032,.026,.212,.013,.004);
      // Lugs on two live lock bars slide clear of the fixed strike plates.
      const bar=group(p,s*.483,.007,.048);
      dynamic(bar);
      box(bar,metal,0,0,0,.074,.046,.029,.007);
      box(bar,iron,s*.057,0,-.022,.078,.023,.026,.003);
      motion('medicine',t=>{bar.position.x=s*(.483-.093*Math.min(1,t*5))});
    }
    for(let i=0;i<4;i++) {
      const dx=(i-1.5)*.209;
      const turner=group(p,dx,.01,.063);
      dynamic(turner);
      roundel(p,iron,dx,.01,.042,.068,.012,20);
      roundel(p,brass,dx,.01,.06,.059,.026,20);
      roundel(p,ivory,dx,.01,.072,.049,.012,20);
      flatRing(p,black,dx,.01,.078,.049,.002,18);
      arrow(turner,0,0,.015,.039);
      trackDial('medicine',i,k=>{turner.rotation.z=-k*PI/2});
    }
  }
  function bottle(p,x,y,z,h,r,k,yaw=0) {
    const a=group(p,x,y,z,yaw);
    const shell=[amber,greenBottle,pale,amber,greenBottle][k%5];
    turn(a,shell,0,0,0,[[0,.002],[r*.84,.002],[r,.007],[r,h*.68],[r*.94,h*.72],[r*.56,h*.79],[r*.5,h*.82],[r*.5,h*.9],[0,h*.9]],12);
    cyl(a,k%2?cream:onyx,0,h*.923,0,r*.65,r*.65,h*.135,12);
    const label=print('label'+k%5,()=>texture(256,145,'#e5d7b0',(g,w,h)=>{
      const ink=k%2?'#2e4c4a':'#92211a';
      rect(g,6,6,w-12,h-12,ink,4);
      text(g,['棉花','漱口水','牙粉','酒精','碘酒'][k%5],128,57,53,ink);
      stroke(g,ink,2,[[39,92],[217,92]]);
      text(g,['COTTON','MOUTHWASH','DENTIFRICE','ALCOHOL','IODINE'][k%5],128,113,19,ink,700,'Georgia,serif');
      grain(g,w,h,.12);
    }));
    mesh(a,label,new T.CylinderGeometry(r+.00065,r+.00065,Math.min(h*.46,r*1.42),12,1,true,-1.22,2.44),0,h*.406,0);
    return a;
  }
  function drawer(casework,id,y,height,main=false) {
    const tray=group(casework,0,y,0);
    box(tray,enamel,0,0,.465,1.128,height-.007,.031,.011);
    box(tray,iron,0,-height*.5+.026,.248,1.081,.023,.409);
    box(tray,cream,0,-height*.5+.041,.248,1.072,.011,.405);
    for(const s of [-1,1]) {
      box(tray,metal,s*.532,0,.247,.019,height-.033,.402);
      box(tray,iron,s*.551,0,.246,.011,.028,.41);
    }
    box(tray,edge,0,0,.041,1.08,height-.03,.019);
    const contents=itemBin(tray,id);
    if(main) {
      const lock=group(tray,0,.011,.482);
      arrowLock(lock);
      ivoryGrip(tray,0,-.112,.502,.31);
      const film=radiograph(contents);
      film.rotation.x=-PI/2;
      // Removable flat file rests high in the deep drawer. This makes the
      // sheet reachable from the aisle even with the front lock in the way.
      box(contents,darkwood,0,-.069,.25,1.036,.105,.395,.003);
      box(contents,cloth,0,-.011,.25,1.031,.011,.392);
      film.position.set(0,-.0044,.251);
      hot('film',film,{small:true,point:[0,0,.004]});
      for(const s of [-1,1]) {
        box(contents,wood,s*.467,.01,.254,.026,.031,.383,.004);
      }
    } else {
      ivoryGrip(tray,0,0,.505,.311);
      const sideTag=group(tray,-.37,.022,.486);
      box(sideTag,metal,0,0,0,.173,.066,.009,.003);
      panel(sideTag,inscription(id==='medA'?'紗布':'棉花',256,120,'#e7dbc0','#352d24'),0,0,.005,.153,.053);
      if(id==='medA'){
        for(let k=0;k<5;k++) {
          box(contents,k%2?cloth:whitePaper,-.414+.193*k,-height*.5+.085,.248,.167,.068,.247,.021).rotation.y=rnd()*.09-.045;
        }
      }else {
        for(let j=0;j<3;j++) for(let i=0;i<6;i++) {
          line(contents,whitePaper,[-.485+i*.169,-height*.5+.093,.129+j*.107],[-.351+i*.169,-height*.5+.093,.129+j*.107],.043,10);
        }
      }
    }
    hot(id,tray,{point:[0,0,.511]});
    solid(tray,0,0,.257,1.127,height,.451);
    solid(tray,0,main?-.112:0,.514,.39,.069,.061);
    if(main)solid(tray,0,.021,.522,1.032,.17,.081);
    motion(id,t=>{tray.position.z=.397*(main?Math.max(0,(t-.2)/.8):t)});
  }
  const east=group(root,2,0,0,-PI*.5);
  function medicineCabinet() {
    const c=group(east,-1.38);
    shadeRound(c,0,.004,.244,1.84,1.19,.56);
    for(const s of [-1,1]) {
      for(const d of [.053,.426]) {
        cyl(c,iron,s*.535,.073,d,.029,.022,.146,10);
        cyl(c,onyx,s*.535,.017,d,.026,.027,.034,10);
      }
      box(c,enamel,s*.586,.619,.244,.038,1.016,.448,.008);
      box(c,iron,s*.586,.946,.482,.047,.128,.028,.004);
      for(const dy of [-.045,.045])bolt(c,s*.586,.946+dy,.496,chrome,.006);
      for(const y of [.316,.611,.928]){
        box(c,iron,s*.564,y,.24,.01,.052,.418);
        for(const dy of [-.016,.016])box(c,metal,s*.558,y+dy,.24,.015,.005,.426);
      }
    }
    box(c,iron,0,.609,.028,1.187,.968,.028);
    box(c,edge,0,.136,.247,1.199,.061,.454,.011);
    box(c,enamel,0,1.126,.231,1.233,.052,.479,.012);
    solid(c,0,.575,.235,1.209,1.15,.452);
    drawer(c,'medB',.316,.292);
    drawer(c,'medA',.611,.292);
    drawer(c,'medicine',.928,.336,true);
    // Shallow open-front hutch. Depth steps back above the heavy drawer base.
    box(c,edge,0,1.524,.026,1.168,.772,.027);
    box(c,enamel,0,1.897,.138,1.207,.049,.266,.014);
    for(const s of [-1,1]) {
      box(c,enamel,s*.579,1.517,.134,.033,.76,.259,.008);
      solid(c,s*.579,1.517,.134,.033,.76,.259);
    }
    for(let j=0;j<3;j++) {
      const y=1.151+j*.235;
      box(c,enamel,0,y,.135,1.155,.023,.245,.006);
      box(c,chrome,0,y-.002,.259,1.149,.012,.008);
      solid(c,0,y+.108,.14,1.168,.24,.257);
      for(let k=0;k<9;k++) {
        const x=-.482+k*.121;
        if((j===1&&k>5)||(j===2&&k===1)||(j===0&&k<4))continue;
        bottle(c,x+rnd()*.014,y+.0095,.124+rnd()*.065,.122+rnd()*.087,.034+rnd()*.016,k+j,rnd()*.73-.34);
      }
    }
    for(let i=0;i<5;i++) {
      const y=1.431+.067*(i%2);
      const x=.306+Math.floor(i/2)*.089;
      box(c,cream,x,y,.153,.083,.067,.164);
      box(c,redInk,x,y+.016,.236,.083,.016,.002);
      panel(c,inscription('牙膏',156,80,'#e8e0c3','#393e32'),x,y-.011,.237,.07,.026);
    }
    const cast=group(c,-.37,1.1625,.178,-.23);
    cast.scale.setScalar(1.42);
    denture(cast,0,.034,0);
    hot('clinic-cast',cast,{title:'Display dentures',note:'A pink acrylic plate and individually set teeth. A model like this one would sit in a surgery window.'});
    for(let i=0;i<3;i++) {
      box(c,whitePaper,-.197,1.173+.021*i,.159,.142,.021,.178).rotation.y=-.07*i;
    }
    const notes=group(c,.341,1.159,.36,.066);
    box(notes,wood,0,0,0,.334,.015,.187,.005);
    const sheet=print('patientnotes',()=>texture(456,234,'#ded3ad',(g,w,h)=>{
      rect(g,14,14,w-28,h-28,'#476467',2);
      text(g,'永安鑲牙室　診症紀錄',228,37,26,'#325358',600,printed);
      for(let i=0;i<6;i++) stroke(g,'#46605999',2,[[16,60+i*27],[442,60+i*27]]);
      for(const x of [88,168,356])stroke(g,'#46605999',2,[[x,60],[x,218]]);
      for(let i=0;i<4;i++) {
        text(g,'7/10',50,75+i*27,19,'#3a4753',600,'Georgia,serif');
        text(g,['補牙','鑲牙','洗牙','檢查'][i],126,75+i*27,21,'#3a4753');
        const pts=[];
        for(let j=0;j<30;j++) pts.push([192+j*2.4,69+i*27+rnd()*12]);
        stroke(g,'#455065',2,pts);
      }
      grain(g,w,h,.13);
    }));
    panel(notes,sheet,0,.008,0,.314,.171).rotation.x=-PI/2;
    box(notes,chrome,-.141,.012,0,.026,.012,.115,.003);
    hot('clinic-book',notes,{title:'Appointment book',note:'Wednesday 7 October. A filling, a denture fitting and a cleaning have already been crossed off.'});
    const sign=group(c,0,2.137,.03);
    box(sign,wood,0,0,0,1.496,.378,.057,.009);
    panel(sign,print('clinic-name',()=>art.sign('永安鑲牙室','W I N G   O N      •      D E N T A L    C L I N I C')),0,0,.029,1.469,.363);
    for(const s of [-1,1])for(const j of [-1,1])bolt(sign,s*.705,j*.151,.03,iron,.008);
    hot('clinic-sign',sign,{title:'Wing On Dental Clinic',note:'The five characters advertise a denture practice. Each red stroke has a second ochre edge.',reach:2.4});
  }
  function keyModel(parent) {
    const key=group(parent);
    flatRing(key,brass,0,.052,0,.026,.006,22);
    flatRing(key,gilt,0,.052,0,.017,.004,20);
    for(const s of [-1,1]) roundel(key,brass,s*.024,.047,0,.008,.011,12);
    box(key,brass,0,-.021,0,.017,.101,.012,.003);
    box(key,gilt,0,-.022,.005,.005,.092,.003);
    for(const s of [-1,1])box(key,brass,0,.013*s,0,.026,.006,.015,.002);
    for(let i=0;i<3;i++) box(key,brass,.013,-.044-i*.011,0,i%2===0?.023:.016,.008,.012);
    return key;
  }
  function xrayCabinet() {
    const x=group(east,.45,0,0);
    const reading=group(x,0,1.45,.212);
    box(x,enamel,0,1.322,.109,1.136,1.076,.207,.026);
    box(x,iron,0,1.45,.204,1.046,.599,.017,.008);
    const opal=mat(0xd7e9e7,'plain',{emissive:0xbdfaff,emissiveIntensity:.91,roughness:.43});
    box(reading,opal,0,0,.005,.984,.553,.018,.005);
    mould(reading,chrome,0,0,.022,1.018,.586,.024,.018);
    for(const s of [-1,1]) {
      for(const k of [-1,1]) bolt(x,.536*s,1.321+.489*k,.213,iron,.011);
      box(reading,enamel,s*.289,.216,.032,.117,.023,.034,.006);
      box(reading,metal,s*.289,.188,.041,.079,.062,.013,.004);
      bolt(reading,s*.289,.197,.05,iron);
    }
    const placed=radiograph(reading,true);
    placed.position.set(0,0,.016);
    dynamic(placed); motion('filmPlaced',t=>{placed.visible=t>.1;placed.position.y=-.10*(1-t)});
    for(let i=0;i<4;i++) {
      const ch=group(x,(i-1.5)*.214,.937,.207);
      box(ch,metal,0,0,.009,.167,.291,.017,.005);
      box(ch,iron,0,0,.021,.022,.229,.011,.005);
      for(let n=0;n<4;n++) {
        const yy=(n-1.5)*.058;
        box(ch,black,-.03,yy,.019,.025,.004,.003);
        box(ch,black,.031,yy,.019,.026,.004,.003);
      }
      const legend=print('slider',()=>texture(80,418,'#aca996',(g,w,h)=>{
        for(let n=0;n<4;n++)text(g,''+(4-n),40,52+n*104,66,'#211f1c',600,'Georgia,serif');
      }));
      panel(ch,legend,.061,0,.019,.038,.232);
      const control=group(ch,0,-.087,.033); dynamic(control);
      box(control,brass,0,0,0,.036,.034,.022,.005);
      box(control,cream,0,0,.014,.059,.041,.019,.005);
      box(control,redInk,0,0,.024,.059,.005,.003);
      box(control,redInk,.031,0,-.009,.021,.004,.005);
      trackDial('xray',i,k=>{control.position.y=(k-1.5)*.058});
    }
    const badge=group(x,0,1.793,.216);
    box(badge,iron,0,0,0,.364,.053,.009);
    panel(badge,inscription('Ｘ光觀片箱',512,106,'#272f2f','#e6dabe'),0,0,.005,.352,.052);
    roundel(x,iron,.503,1.031,.225,.031,.04);
    const push=roundel(x,redInk,.503,1.031,.251,.023,.026);
    dynamic(push);
    motion('filmPlaced',t=>{push.position.z=.251-.012*t});
    for(let j=0;j<7;j++) box(x,iron,-.481,.854+.031*j,.214,.083,.009,.005,.002);
    // A hollow recess. Its liner stays behind while the whole tray, including
    // the key and the front pull, slides out between the fixed outer runners.
    const safe=group(x,0,.695,.115);
    dynamic(safe);
    box(x,iron,0,.695,.0045,1.042,.164,.009);
    for (const s of [-1,1]) {
      const runner=group(x,s*.447,.661,.117);
      dynamic(runner);
      box(runner,metal,0,0,0,.017,.018,.194);
      motion('xray',t=>{runner.position.z=.117+t*.0945});
    }
    for(const s of [-1,1]){
      box(x,edge,s*.49,.695,.109,.062,.153,.218,.008);
      box(x,edge,0,.695+s*.084,.109,1.042,.017,.218,.005);
      box(x,iron,s*.458,.696,.116,.005,.059,.198);
      box(safe,chrome,s*.455,.001,0,.003,.028,.204);
    }
    box(safe,enamel,0,0,.114,.93,.145,.031,.009);
    ivoryGrip(safe,0,0,.149,.27);
    box(safe,iron,0,-.052,0,.902,.019,.215);
    box(safe,burgundy,0,-.021,0,.877,.043,.194);
    for(const s of [-1,1]) box(safe,metal,s*.446,.012,0,.021,.128,.211);
    box(safe,edge,0,0,-.095,.902,.134,.018);
    const pocket=itemBin(safe,'xray');
    const key=keyModel(pocket);
    key.position.set(0,.0085,.002);
    key.rotation.set(-PI/2,0,.841);
    hot('chestKey',key,{small:true,point:[0,0,.011]});
    motion('xray',t=>{safe.position.z=.115+t*.189});
    solid(x,0,1.229,.113,1.139,1.254,.229);
    solid(safe,0,0,.012,.931,.149,.233);
    solid(safe,0,0,.146,.313,.042,.06);
    hot('xray',x,{point:[0,1.159,.261],edges:[[-.33,1.44,.225],[.33,1.44,.225],[-.32,.94,.25],[.32,.94,.25]]});
    tube(east,onyx,[[1.004,1.178,.075],[1.091,1.13,.035],[1.194,.828,.026],[1.112,.439,.079],[.732,.334,.069],[.473,.535,.031]],.009,6);
    box(east,edge,.48,.511,.024,.134,.148,.046,.008);
    box(east,cream,.48,.518,.051,.078,.097,.041,.007);
    box(east,onyx,.475,.51,.091,.068,.069,.05,.009);
  }
  medicineCabinet();
  xrayCabinet();
  // Split bamboo work. A 1981 leiothrix cage in the Hong Kong Heritage Museum
  // has 48 branches. Each strip bends to a smaller ring at the roof.
  function splitBamboo(parent,r,h) {
    const pos=[],uv=[],index=[];
    for(let i=0;i<48;i++) {
      const q=i*TAU/48, bow=(rnd()-.5)*.007;
      const rows=[[r,.048],[r+bow,.235],[r,h-.076],[r-.003,h-.034],[r-.017,h-.012],[r-.049,h+.003],[.050,h+.022],[.022,h+.029]];
      for(let j=0;j<rows.length;j++) {
        const [radius,y]=rows[j];
        const b=pos.length/3;
        for(const [side,thickness] of [[-1,1],[1,1],[1,-1],[-1,-1]]) {
          const u=.0026*side*(j>5?.63:1);
          const d=radius+(j<5?thickness*.0017:0);
          pos.push(d*Math.sin(q)+u*Math.cos(q),y+(j>=5?thickness*.0014:0),d*Math.cos(q)-u*Math.sin(q));
          uv.push(side===1?1:0,j/(rows.length-1));
        }
        if(j)for(let k=0;k<4;k++){
          const t=(k+1)%4;
          index.push(b-4+k,b-4+t,b+t,b-4+k,b+t,b+k);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);geo.computeVertexNormals();
    mesh(parent,bamboo,geo);
  }
  const west=group(root,-2,0,0,PI/2);
  function cages() {
    const xlist=[-1.03,-.18,.67,1.52],base=[1.32,1.615,1.118,1.486];
    line(west,iron,[-1.33,2.418,.307],[1.795,2.418,.307],.018,12);
    for(const x of [-1.298,.22,1.758]) {
      line(west,iron,[x,2.416,.011],[x,2.416,.327],.019,10);
      line(west,iron,[x,2.25,.013],[x,2.417,.277],.011,8);
      box(west,iron,x,2.334,.019,.083,.235,.028);
      for(const y of [2.42,2.252]) bolt(west,x,y,.038,metal,.011);
    }
    for(let i=0;i<4;i++) {
      const y=base[i],radius=[.194,.171,.203,.18][i],h=[.478,.401,.5,.448][i];
      const c=group(west,xlist[i],y,.307);
      splitBamboo(c,radius,h);
      const anchor=h+.143;
      line(west,iron,[xlist[i],y+anchor,.307],[xlist[i],2.417,.307],.0047,6);
      flatRing(west,brass,xlist[i],y+anchor,.307,.023,.0038,14);
      flatRing(west,iron,xlist[i],2.42,.307,.025,.004,14).rotation.y=PI/2;
      turn(c,reed,0,0,0,[[0,.018],[radius-.017,.018],[radius+.003,.031],[radius+.007,.054],[radius-.002,.066],[radius-.009,.065],[radius-.011,.041],[0,.04]],32);
      cyl(c,whitePaper,0,.041,0,radius-.014,radius-.014,.002,24);
      for(let k=0;k<14;k++) {
        const q=rnd()*TAU,d=rnd()*(radius-.028);
        cyl(c,k%3?reed:ochre,d*Math.sin(q),.043,d*Math.cos(q),.0026,.0035,.002,5);
      }
      for(const [r,t,p] of [[radius+.003,.068,.004],[radius,.17,.0037],[radius,h-.09,.004],[radius,h-.046,.005],[radius-.019,h-.009,.004],[.058,h+.021,.004]]) ring(c,reed,0,t,0,r,p,28);
      for(let j=0;j<4;j++) {
        const leg=group(c,0,0,0,PI*.25+j*PI/2);
        box(leg,reed,0,.015,radius-.021,.03,.042,.029,.006);
        flatRing(leg,reed,.023,.018,radius-.017,.012,.004,9);
      }
      turn(c,reed,0,h,0,[[0,.013],[.045,.013],[.048,.029],[.031,.041],[.015,.055],[.026,.069],[.019,.079],[0,.081]],14);
      tube(c,brass,[[0,h+.073,0],[0,h+.109,0],[.022,h+.145,0],[.008,h+.167,0],[-.015,h+.159,0],[-.024,h+.139,0]],.0041,6);
      line(c,reed,[-radius,.193,0],[radius,.193,0],.008,9);
      for(const s of [-1,1]) {
        const d=radius-.04;
        const cup=group(c,d*.707*s,.118,-d*.707,-PI*.25*s);
        turn(cup,porcelain,0,0,0,[[0,0],[.024,0],[.025,.009],[.034,.027],[.035,.044],[.03,.044],[.029,.021],[0,.011]],14);
        ring(cup,china,0,.038,0,.034,.0017,14);
        ring(cup,brass,0,.023,0,.033,.0021,14);
        line(cup,brass,[0,.023,-.032],[0,.023,-.045],.004);
        line(cup,brass,[0,.023,-.044],[0,.052,-.044],.003);
        cyl(cup,s<0?ochre:slate,0,.032,0,.029,.029,.001,14);
      }
      const door=group(c,0,.208,radius);
      mould(door,reed,0,0,.001,.126,.252,.008,.009);
      for(const x of [-.054,.054]) box(door,bamboo,x,.003,.008,.007,.245,.006);
      flatRing(door,brass,0,.115,.008,.011,.003,10);
      const tag=group(c,0,.161,radius+.028);
      roundel(tag,brass,0,0,0,.078,.014,24);
      roundel(tag,ivory,0,0,.008,.07,.005,24);
      flatRing(tag,redInk,0,0,.011,.064,.002,22);
      arrow(tag,0,0,.012,.055).rotation.z=[PI*.5,0,PI,-PI*.5][i];
      line(c,brass,[0,.238,radius+.032],[0,.319,radius+.012],.002,5);
      flatRing(tag,brass,0,.081,.001,.013,.003,10);
      solid(c,0,h*.5,0,radius*1.53,h,radius*1.53);
      solid(c,0,h*.5,0,radius*2,h,radius*.86);
      solid(c,0,h*.5,0,radius*.86,h,radius*2);
      solid(c,0,.166,radius+.021,.161,.174,.033);
      hot('cage'+i,c,{point:[0,.169,radius+.037],reach:2.11});
    }
  }
  cages();
  function shelf() {
    const s=group(west,.305);
    for(const x of [-1.591,-.726,-.032,.789,1.59]) box(s,wood,x,.317,.18,.035,.54,.33);
    for(const y of [.085,.588])box(s,wood,0,y,.181,3.236,.047,.34);
    box(s,darkwood,0,.325,.029,3.17,.52,.016);
    for(let k=0;k<8;k++) {
      const x=-1.519+k*.099;
      const h=.284+rnd()*.096;
      const ledger=group(s,x,.111,.191,.02*rnd());
      if(k===7)ledger.rotation.z=-.069;
      box(ledger,k%4===1?slate:k%4===2?linen:k%4===3?darkwood:burgundy,0,h*.5,0,.084,h,.255);
      box(ledger,cream,0,h*.671,.129,.064,.139,.003);
      box(ledger,black,0,h*.748,.131,.049,.007,.001);
      roundel(ledger,brass,0,.058,.131,.018,.005,12);
      roundel(ledger,black,0,.058,.134,.013,.005,10);
    }
    for(const x of [-.397,.377,1.179]) {
      const parcel=group(s,x,.267,.188,.017+rnd()*.05);
      box(parcel,bamboo,0,0,0,.531,.302,.287,.009);
      for(const end of [-1,1]) {
        box(parcel,reed,end*.231,0,.147,.056,.303,.006);
        box(parcel,darkwood,end*.149,.003,0,.009,.312,.298);
      }
      box(parcel,wood,0,.101,.147,.526,.011,.007);
      panel(parcel,inscription('小心輕放',360,120,'#b28652','#482715'),0,.011,.146,.236,.064);
    }
    for(let k=0;k<7;k++) {
      const packet=group(s,-1.228+rnd()*.024,.627+k*.024,.191,.046*rnd()-.027*k);
      box(packet,k%3===1?cream:whitePaper,0,0,0,.309,.023,.213);
      box(packet,redInk,0,0,0,.021,.024,.215);
    }
    for(let i=0;i<3;i++) {
      const p=group(s,.874+i*.221,.612,.174+(i%2)*.045,rnd()*.2);
      const h=.27+i*.028;
      turn(p,i===1?greenBottle:amber,0,0,0,[[0,0],[.071,0],[.075,.017],[.075,h-.035],[.056,h-.017],[.055,h],[0,h]],16);
      cyl(p,metal,0,h+.009,0,.061,.061,.026,14);
      mesh(p,inscription(['甲','乙','丙'][i],128,128,'#d4c6a3','#4b2716'),new T.CylinderGeometry(.0754,.0754,.09,10,1,true,-.6,1.2),0,h*.48,0);
    }
    solid(s,0,.305,.18,3.235,.612,.336);
    solid(s,1.098,.783,.179,.596,.352,.214);
    solid(s,-1.232,.698,.191,.334,.172,.231);
  }
  shelf();

  // A wall-hung vitreous china washstand pieced together in front of the
  // alley window. The overflow, drain, bottle trap and supply have full depth.
  function washstand() {
    const p=group(root,1.174,0,-3);
    const bowl=print('washbowl',art.washbowl,'ceramic',{roughness:.29});
    const tray=group(p,0,.839,.276);
    loft(tray,bowl,[
      [-.187,.028,.028],[-.179,.061,.054],[-.152,.146,.081],
      [-.128,.218,.137],[-.096,.288,.174],[-.066,.339,.212],
      [-.023,.354,.224],[.004,.355,.226],[.013,.344,.213],
      [.012,.312,.188],[.005,.299,.179],[-.019,.29,.167],
      [-.062,.266,.15],[-.091,.236,.131],[-.12,.194,.101],
      [-.135,.136,.068],[-.141,.084,.041],[-.144,.024,.024]
    ],36,.647);
    box(p,bowl,0,.801,.057,.694,.082,.113,.013);
    box(p,bowl,0,.858,.018,.696,.102,.036,.013);
    for(const s of [-1,1]){
      const x=s*.279;
      box(p,iron,x,.664,.013,.055,.265,.027,.005);
      box(p,edge,x,.716,.156,.035,.022,.316);
      cyl(p,onyx,x,.736,.276,.019,.018,.026,12);
      line(p,iron,[x,.57,.021],[x,.71,.302],.013,9);
      for(const y of [.564,.71])bolt(p,x,y,.028,metal,.008);
    }
    cyl(tray,metal,0,-.16,0,.031,.024,.036,22);
    cyl(tray,iron,0,-.1415,0,.024,.024,.002,22);
    ring(tray,chrome,0,-.14,0,.026,.003,20);
    for(let i=-2;i<=2;i++) {
      const dx=.024-.002*i*i;
      line(tray,chrome,[-dx,-.14,i*.008],[dx,-.14,i*.008],.0014,6);
    }
    for(let j=-1;j<=1;j++)ball(tray,iron,.017*j,-.029,-.162,.005,.011,.004,8);
    turn(p,metal,0,0,.276,[[0,.299],[.041,.299],[.047,.317],[.047,.451],[.039,.468],
      [.025,.476],[.025,.639],[.041,.643],[.044,.662],[0,.662]],16);
    line(p,iron,[0,.409,0],[0,.409,.256],.026,12);
    roundel(p,metal,0,.409,.014,.053,.03,16);
    for(const [y,r] of [[.333,.046],[.432,.046],[.477,.027],[.613,.026]]){
      cyl(p,brass,0,y,.276,r+.006,r+.006,.015,8);
    }
    // A tapped copper supply with two compression couplings and one valve.
    line(p,copper,[.376,.002,.06],[.376,.576,.06],.012,10);
    tube(p,copper,[[.376,.575,.06],[.37,.635,.06],[.326,.66,.06],[.05,.66,.06],[0,.687,.06],[0,.815,.06]],.012,8);
    for(const y of [.239,.482,.566]){
      cyl(p,brass,.376,y,.06,.019,.019,.027,8);
      box(p,iron,.376,y,.027,.023,.021,.056);
    }
    roundel(p,brass,.376,.495,.09,.019,.071,8);
    flatRing(p,mat(0x6b2b1c,'iron'),.376,.495,.13,.039,.005,16);
    for(let i=0;i<3;i++){
      const a=i*TAU/3;
      line(p,iron,[.376,.495,.126],[.376+.038*Math.sin(a),.495+.038*Math.cos(a),.13],.004);
    }
    turn(p,chrome,0,0,.068,[[0,.834],[.039,.834],[.041,.851],[.022,.863],
      [.019,.947],[.025,.966],[.022,.989],[.011,.992],[.01,1.025],[0,1.025]],16);
    tube(p,chrome,[[0,.966,.068],[0,.97,.127],[0,.965,.176],[0,.951,.198],[0,.929,.208]],.014,10);
    cyl(p,metal,0,.918,.208,.017,.017,.028,14);
    cyl(p,shadow,0,.904,.208,.012,.012,.002,12);
    ring(p,brass,0,.924,.208,.016,.0022,12);
    cyl(p,metal,0,1.024,.068,.023,.023,.014,14);
    cyl(p,porcelain,0,1.032,.068,.018,.018,.004,14);
    for(let i=0;i<4;i++) {
      const lever=group(p,0,1.019,.068,.22+i*PI*.5);
      line(lever,chrome,[0,0,.015],[0,.006,.055],.006);
      ball(lever,metal,0,.006,.054,.009,.009,.009,8);
    }
    // Soap dish, enamel rinse cup, handles and individual brush heads.
    box(p,edge,-.229,.855,.077,.157,.026,.087,.012);
    for(let i=-3;i<=3;i++)box(p,porcelain,-.229+.019*i,.868,.077,.008,.007,.071,.003);
    const soap=ball(p,mat(0xc88f79,'ceramic'),-.23,.884,.079,.054,.016,.033,16);
    soap.rotation.y=-.086;
    const mug=group(p,.231,.85,.083);
    turn(mug,enamel,0,0,0,[[0,0],[.039,0],[.042,.006],[.043,.101],[.039,.101],[.037,.01],[0,.01]],20);
    ring(mug,china,0,.1,0,.041,.0031,18);
    tube(mug,enamel,[[.041,.085,0],[.067,.077,0],[.067,.036,0],[.041,.025,0]],.0055,7);
    for(const s of [-1,1]) {
      const brush=group(mug,s*.009,.011,.005*s,s*.62);
      brush.rotation.z=-s*.18;
      const m=s===1?redInk:slate;
      box(brush,m,0,.084,0,.012,.166,.007,.003);
      box(brush,m,0,.175,0,.014,.036,.008,.003);
      for(let i=0;i<5;i++)box(brush,cloth,0,.163+i*.006,.008,.011,.005,.013);
    }
    const towel=group(p,-.452,.766,.23,-PI/2);
    line(towel,metal,[-.23,0,0],[.121,0,0],.011,10);
    line(towel,metal,[.121,0,0],[.121,0,-.14],.011,10);
    line(towel,iron,[-.223,0,0],[-.202,0,0],.034,12);
    const clothGeo=new T.PlaneGeometry(.214,.693,16,20);
    const pos=clothGeo.attributes.position;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j),t=pos.getY(j)-.037;
      const fold=.017*Math.sin(52*x+8*t)+.006*Math.sin(98*x-4*t);
      pos.setXYZ(j,x+.004*Math.cos(11*t),.012-Math.abs(t)+.002*Math.sin(x*32),Math.sign(t)*(.02+Math.abs(t)*.073)+fold*Math.min(1,Math.abs(t)*7));
    }
    for(let i=0;i<=16;i++)pos.setXYZ(9*17+i,pos.getX(9*17+i),.015,-.001);
    clothGeo.computeVertexNormals();
    mesh(towel,print('towelling',art.handTowel,'cloth',{side:T.DoubleSide}),clothGeo);
    solid(p,0,.765,.157,.689,.182,.309);
    solid(p,0,.778,.383,.569,.151,.241);
    solid(p,0,.484,.24,.089,.379,.165);
    solid(p,0,.894,.068,.693,.143,.123);
    solid(p,0,.962,.147,.127,.153,.165);
    solid(p,-.422,.571,.199,.124,.414,.335);
    solid(p,.376,.312,.072,.078,.622,.122);
    hot('clinic-basin',p,{title:'Washstand',point:[0,.881,.201],note:'A single cold tap. The towel is still damp. The enamel has chipped where the cup goes.'});
  }
  washstand();
  function wallClock() {
    const c=group(east,-.397,1.95,.002);
    roundel(c,iron,0,0,.023,.203,.048,40);
    roundel(c,slate,0,0,.051,.196,.037,40);
    flatRing(c,brass,0,0,.069,.181,.009,36);
    flatRing(c,edge,0,0,.051,.203,.005,36);
    mesh(c,print('clockface',art.clock),new T.CircleGeometry(.179,48),0,0,.0698);
    const hands=[];
    for(const [len,thick,z,m] of [[.104,.011,.071,black],[.143,.007,.074,black],[.155,.002,.077,redInk]]){
      const hand=group(c,0,0,z);dynamic(hand);
      box(hand,m,0,len*.404,0,thick,len*1.192,.0015);
      if(m===redInk)flatRing(hand,m,0,-.025,0,.006,.0017,12);
      hands.push(hand);
    }
    roundel(c,brass,0,0,.076,.014,.018,14);
    roundel(c,iron,0,0,.086,.006,.005,10);
    const setClock=elapsed=>{
      const now=(17*60+42)*60+Math.floor(elapsed);
      hands[0].rotation.z=-TAU*(now%43200)/43200;
      hands[1].rotation.z=-TAU*(now%3600)/3600;
      hands[2].rotation.z=-TAU*(now%60)/60;
    };
    tick(setClock);setClock(0);
    hot('clinic-clock',c,{title:'Transistor clock',point:[0,0,.074],note:'Someone has polished the brass rim. A brown tide mark runs round the dial.'});
  }
  wallClock();
  function surgeryNotices() {
    // Thumbtacked paper, cockled along the lower edge and stained by moisture.
    function sheet(parent,m,x,y,z,a,b,roll=0){
      const p=group(parent,x,y,z);p.rotation.z=roll;
      const geo=new T.PlaneGeometry(a,b,12,14),pos=geo.attributes.position;
      const rr=w.rng(Math.floor(9582*x));
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)/a,f=.5-pos.getY(i)/b;
        const lift=.003*(Math.sin(u*17+f*4)+1)*f+.006*f**3+.028*Math.pow((u+.5)*f,6)+.0009*rr();
        pos.setZ(i,lift);
      }
      geo.computeVertexNormals();
      mesh(p,m,geo);
      for(const s of [-1,1]){
        roundel(p,iron,s*a*.446,b*.449,.003,.005,.009,9);
        ball(p,brass,s*a*.446,b*.449,.007,.005,.005,.002,7);
      }
      return p;
    }
    const anatomy=print('structure',art.printPoster,'paper',{side:T.DoubleSide});
    const diagram=sheet(east,anatomy,1.578,1.624,.005,.501,.751,-.026);
    hot('clinic-tooth',diagram,{title:'Anatomy of a tooth',note:'The paper has been folded into thirds. Two drawing pins hold it to the damp wall.',point:[0,0,.015]});
    const hours=sheet(root,print('hours',()=>art.hours(printed),'paper',{side:T.DoubleSide}),.46,1.619,-2.995,.293,.429,.03);
    hot('clinic-hours',hours,{title:'Surgery hours',note:'Nine to noon and two to six, closed on Sundays. Please make an appointment.',point:[0,0,.01]});
    const prohibition=group(east,-.444,1.462,.009);
    box(prohibition,iron,0,0,0,.398,.152,.018,.004);
    const lettering=print('prohibition',()=>texture(640,240,'#efe3bd',(g,w,h)=>{
      rect(g,8,8,w-16,h-16,'#8b2619',5);
      text(g,'請 勿 吸 煙',320,92,111,'#992316');
      text(g,'N O   S M O K I N G',320,189,43,'#3a3124',700,'Georgia,serif');
      fox(g,w,h,1.1);grain(g,w,h,.13);
    }));
    panel(prohibition,lettering,0,0,.0094,.394,.149);
    for(const s of [-1,1])bolt(prohibition,s*.178,0,.011,iron,.006);
    const call=print('service',()=>texture(376,512,'#dbcca6',(g,w,h)=>{
      rect(g,9,9,358,494,'#26565a',4);
      text(g,'水 電 維 修',188,68,56,'#174949');
      stroke(g,'#245457',2,[[37,121],[339,121]]);
      text(g,'通渠　補漏',188,185,51,'#742318');
      text(g,'日夜服務',188,267,42,'#244742');
      text(g,'專人上門',188,340,42,'#244742');
      text(g,'陳記',188,436,70,'#742318');
      fox(g,w,h,1.9);grain(g,w,h,.23);
    }),'paper',{side:T.DoubleSide});
    sheet(west,call,2.643,1.218,.005,.262,.357,-.128);
    const dent=print('dent',()=>texture(384,560,'#eeccaa',(g,w,h)=>{
      rect(g,9,9,366,542,'#842315',5);
      text(g,'永安',192,91,121,'#95291e');
      text(g,'鑲 牙 室',192,200,81,'#95291e');
      stroke(g,'#95291e',3,[[31,274],[353,274]]);
      text(g,'補牙　洗牙',192,332,52,'#3b2720');
      text(g,'金牙　瓷牙',192,409,52,'#3b2720');
      text(g,'歡迎查詢',192,500,48,'#95291e');
      fox(g,w,h,1.15);grain(g,w,h,.24);
    }),'paper',{side:T.DoubleSide});
    sheet(west,dent,2.407,1.199,.022,.301,.438,.062);
  }
  surgeryNotices();
  function waitingNook(){
    const seat=group(west,2.458,0,.214);
    shadeRound(seat,0,.004,0,1.09,.556,.44);
    for(const s of [-1,1]){
      for(const d of [-1,1]){
        box(seat,darkwood,.326*s,.209,.124*d,.043,.416,.044);
        cyl(seat,iron,.326*s,.438,.124*d,.007,.007,.003,8);
      }
      box(seat,wood,0,.377,.124*s,.659,.084,.032);
      box(seat,wood,s*.327,.216,0,.034,.047,.234);
      box(seat,wood,0,.418,.089*s,.793,.038,.174,.008);
    }
    box(seat,wood,0,.216,0,.638,.042,.026);
    const back=group(seat,0,.603,-.149);
    back.rotation.x=-.103;
    for(const x of [-.325,.325])box(back,wood,x,0,0,.044,.461,.043);
    for(const y of [.024,.165]){
      box(back,wood,0,y,.031,.771,.116,.029,.006);
      for(const x of [-.325,.325])bolt(back,x,y,.046,iron,.006);
    }
    solid(seat,0,.221,0,.794,.441,.352);
    solid(seat,0,.63,-.138,.782,.413,.089);
    // A low-speed three-bladed wall fan and pressed wire guard. The guard is
    // fixed to the motor, so only the twisted inner vanes spin.
    const bracket=group(west,2.356,1.891,0);
    box(bracket,slate,0,-.06,.036,.137,.265,.068,.017);
    for(const s of [-1,1])bolt(bracket,0,s*.107-.058,.071,metal,.009);
    line(bracket,metal,[0,-.106,.061],[0,-.032,.179],.025,12);
    const motor=group(bracket,0,.035,.248,-.317);
    motor.rotation.order='YXZ';
    motor.rotation.x=.232;
    roundel(motor,slate,0,0,-.092,.079,.138,20);
    roundel(motor,edge,0,0,-.056,.084,.019,20);
    roundel(motor,metal,0,0,-.014,.027,.055,14);
    const rotor=group(motor);
    dynamic(rotor);
    const bladePaint=mat(0x569386,'paint');
    for(let i=0;i<3;i++){
      const wing=group(rotor);wing.rotation.z=i*TAU/3;
      loft(wing,bladePaint,[
        [.013,.011,.004,0,0,.42],[.066,.035,.004,-.007,0,.36],
        [.109,.061,.003,-.009,0,.28],[.166,.056,.003,.008,0,.17],
        [.194,.034,.003,.014,0,.12],[.201,0,0,.023,0,.09]
      ],10,.72);
    }
    roundel(rotor,edge,0,0,.016,.044,.049,15);
    tick(t=>{rotor.rotation.z=t*15.43});
    for(const [r,z] of [[.058,.068],[.121,.056],[.177,.04],[.221,.018],[.221,-.029],[.167,-.049]]){
      flatRing(motor,iron,0,0,z,r,r>.219?.0031:.0019,24);
    }
    for(let i=0;i<24;i++){
      const spoke=group(motor);spoke.rotation.z=i*TAU/24;
      const pts=[[.054,0,.068],[.151,.014,.05],[.221,0,.018],[.221,0,-.029]];
      if(!(i%2))pts.push([.075,0,-.061]);
      tube(spoke,iron,pts,.00185,4,false);
    }
    roundel(motor,enamel,0,0,.067,.057,.015,20);
    flatRing(motor,brass,0,0,.075,.047,.0021,20);
    roundel(motor,slate,0,0,.076,.035,.004,18);
    tube(bracket,onyx,[[.031,-.123,.045],[-.099,-.295,.037],[-.298,-.283,.021],[-.369,-.11,.049]],.005,6);
    box(bracket,edge,-.371,-.067,.022,.091,.127,.046,.006);
    box(bracket,onyx,-.369,-.081,.055,.053,.054,.035);
    line(bracket,cloth,[.046,-.124,.064],[.046,-.419,.064],.0018,5);
    cyl(bracket,cream,.046,-.426,.064,.005,.01,.036,8);
    solid(motor,0,0,0,.425,.431,.142);
  }
  waitingNook();
  const shrineWall=group(root,0,0,3,PI);
  function emblems(g,type,x,y,r,strokeColour,fillColour) {
    g.save();g.translate(x,y);g.scale(r/64,r/64);
    g.fillStyle=fillColour;g.strokeStyle=strokeColour;g.lineWidth=5;
    if(type===0) {
      g.beginPath();g.moveTo(-56,0);
      g.bezierCurveTo(-36,-39,4,-34,33,-4);
      g.lineTo(58,-25);g.lineTo(52,0);g.lineTo(58,25);g.lineTo(33,4);
      g.bezierCurveTo(6,35,-31,33,-56,0);g.closePath();
      g.fill();g.stroke();
      g.beginPath();g.moveTo(-19,-21);g.quadraticCurveTo(-5,0,-20,21);g.stroke();
      g.beginPath();g.arc(-34,-6,4,0,TAU);g.fillStyle=strokeColour;g.fill();
      g.lineWidth=3;
      for(const xx of [-3,9]) {
        for(const yy of [-8,5]) {g.beginPath();g.arc(xx,yy,6,-PI*.5,PI*.5);g.stroke();}
      }
      stroke(g,strokeColour,4,[[-12,-25],[6,-39],[14,-17]]);
    } else if(type===1) {
      g.beginPath();g.arc(0,0,49,0,TAU);g.fill();g.stroke();
      g.beginPath();g.arc(0,0,37,0,TAU);g.lineWidth=2.6;g.stroke();
      g.lineWidth=6;g.strokeRect(-15,-15,30,30);
      for(let i=0;i<4;i++){g.rotate(PI*.5);stroke(g,strokeColour,3,[[-5,25],[5,25]]);}
    } else {
      g.rotate(PI*.25);
      for(let i=0;i<2;i++) {
        g.rotate(PI*.5);
        for(const s of [-1,1]) {
          g.beginPath();g.roundRect(-38,s*9-7,76,14,7);
          g.lineWidth=8;g.strokeStyle=strokeColour;g.stroke();
          g.lineWidth=2;g.strokeStyle=fillColour;g.stroke();
        }
      }
      g.rotate(-PI*.25);
      g.beginPath();g.ellipse(0,-43,8,10,0,0,TAU);g.strokeStyle=strokeColour;g.lineWidth=5;g.stroke();
      for(const i of [-5,0,5])stroke(g,strokeColour,3,[[0,38],[i,58]]);
    }
    g.restore();
  }
  function chartModel(parent) {
    const chart=group(parent,-.082,.532,-.037,.034);
    chart.rotation.order='YXZ';
    chart.rotation.x=-PI*.5;
    box(chart,whitePaper,0,0,0,.378,.271,.003);
    const printout=print('seal-key',()=>texture(768,544,'#e4cf9b',(g,w,h)=>{
      rect(g,13,13,742,518,'#81281b',4); rect(g,22,22,724,500,'#81281b',2);
      const order=[0,1,2,2,0,1];
      for(let i=0;i<6;i++) {
        const x=144+(i%3)*240,y=148+Math.floor(i/3)*248;
        rect(g,x-118,y-122,236,244,'#823b29',2);
        emblems(g,order[i],x,y,92,'#772214','#c6a365');
      }
      fox(g,w,h,1.4); grain(g,w,h,.11);
    }),'paper');
    panel(chart,printout,0,0,.0016,.377,.27);
    hot('chart',chart,{point:[0,0,.003],small:true});
  }
  function matchboxModel(parent) {
    const b=group(parent,.204,.5535,-.012,.184);
    b.rotation.order='YXZ';
    b.rotation.x=-PI*.5;
    box(b,wood,0,.002,0,.105,.161,.041,.002);
    box(b,cream,0,.001,0,.11,.149,.046,.002);
    for(const s of [-1,1])box(b,darkwood,s*.055,0,0,.003,.142,.034);
    const ink=print('matches-print',()=>texture(300,420,'#c9271a',(g,w,h)=>{
      rect(g,9,9,w-18,h-18,'#eab864',7);
      text(g,'雙魚牌',150,67,68,'#ffdf92');
      g.fillStyle='#f4dda0';g.beginPath();g.arc(150,203,97,0,TAU);g.fill();
      emblems(g,0,150,162,58,'#a62317','#e7bf6b');
      g.save();g.translate(300,0);g.scale(-1,1);
      emblems(g,0,150,244,58,'#244d4f','#d4b75f');g.restore();
      text(g,'安全火柴',150,342,51,'#fae3ad');
      text(g,'SAFETY MATCHES',150,383,22,'#fae3ad',700,'Georgia,serif');
      grain(g,w,h,.19);fox(g,w,h,1.12);
    }),'paper');
    panel(b,ink,0,0,.0232,.105,.146);
    hot('matches',b,{point:[0,0,.024],small:true});
  }
  function symbolLock(p) {
    const marks=print('wheel-marks',()=>texture(600,200,'#19231d',(g,w,h)=>{
      for(let k=0;k<3;k++)emblems(g,k,100+200*k,100,85,'#f9d982','#986927');
      grain(g,w,h,.13);
    }));
    const windows=Array.from({length:3},(_,k)=>{
      const plate=new T.PlaneGeometry(.092,.092);
      const uv=plate.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setX(j,(k+.02+.96*uv.getX(j))/3);
      return plate;
    });
    box(p,brass,0,.445,.273,.426,.283,.022,.009);
    box(p,ebony,0,.445,.285,.388,.255,.009,.004);
    for(const y of [.388,.503]) {
      line(p,metal,[-.19,y,.346],[.19,y,.346],.009,9);
      for(const x of [-.1845,-.0615,.0615,.1845]){
        box(p,brass,x,y,.319,.012,.059,.071,.004);
        line(p,metal,[x-.009,y,.346],[x+.009,y,.346],.018,10);
      }
    }
    for(const y of [.329,.562])box(p,brass,0,y,.327,.383,.007,.083,.002);
    for(let i=0;i<6;i++) {
      const x=(i%3-1)*.123,y=.503-Math.floor(i/3)*.115;
      const frame=group(p,x,y,.346);
      const wheel=group(frame); dynamic(wheel);
      for(let k=0;k<3;k++) {
        const face=group(wheel);
        face.rotation.x=k*TAU/3;
        box(face,brass,0,0,.026,.102,.096,.006,.001);
        mesh(face,marks,windows[k],0,0,.0292);
      }
      trackDial('chestL',i,k=>{wheel.rotation.x=-k*TAU/3});
    }
    for(const x of [-.195,.195])for(const y of [.323,.567])bolt(p,x,y,.286,iron);
  }
  // Inkwork wraps the curved paper shade, with a seal on the front and hand
  // drawn motifs on the other panels. All the bamboo hoops are modeled.
  function lanternPrint(dragon) {
    return texture(1024,448,dragon?'#be311b':'#dda742',(g,w,h)=>{
      const gold=dragon?'#f8d574':'#921e15';
      const dark=dragon?'#741215':'#692215';
      for(let i=0;i<8;i++) {
        const x=i*128;
        stroke(g,dark+'75',3,[[x,0],[x,448]]);
        stroke(g,gold+'6f',2,[[x+5,0],[x+5,448]]);
        for(const yy of [41,383]) {
          g.save();g.translate(x,yy);
          stroke(g,gold,4,[[0,10],[31,10],[31,-10],[51,-10],[51,11],[81,11],[81,-10],[99,-10],[99,10],[128,10]]);
          g.restore();
        }
      }
      for(const y of [18,67,358,407])stroke(g,gold,4,[[0,y],[1024,y]]);
      for(const x of [0,512,1024]) {
        g.fillStyle=dragon?'#efd080':'#b01b16';g.beginPath();
        g.ellipse(x,216,111,129,0,0,TAU);g.fill();
        g.strokeStyle=dark;g.lineWidth=7;g.stroke();
        text(g,dragon?'龍':'鳳',x,221,174,dragon?'#8f1710':'#f4ce72');
      }
      for(const x of [255,768]) {
        g.save();g.translate(x,213);
        if(dragon) {
          g.strokeStyle=dark;g.lineWidth=30;
          for(let pass=0;pass<2;pass++) {
            g.beginPath();g.moveTo(-64,96);
            g.bezierCurveTo(92,48,51,-17,-7,4);
            g.bezierCurveTo(-97,48,-80,-83,2,-73);
            g.stroke();g.strokeStyle=gold;g.lineWidth=21;
          }
          stroke(g,gold,8,[[-3,-63],[-20,-109],[-42,-107]]);
          stroke(g,gold,6,[[7,-73],[4,-117],[-10,-125]]);
          g.beginPath();g.ellipse(24,-75,35,23,.3,0,TAU);g.fillStyle=gold;g.fill();
          g.beginPath();g.arc(31,-78,5,0,TAU);g.fillStyle=dark;g.fill();
          stroke(g,gold,4,[[40,-57],[91,-39],[96,-60]]);
          stroke(g,gold,4,[[36,-56],[61,-34],[56,-20]]);
          for(let k=0;k<5;k++)stroke(g,dark,3,[[-44+10*k,1],[-45+10*k,14]]);
        } else {
          g.fillStyle=gold;g.beginPath();g.ellipse(-18,-6,53,31,-.97,0,TAU);g.fill();
          stroke(g,gold,19,[[7,-38],[18,-76],[41,-82]]);
          g.beginPath();g.ellipse(49,-83,21,15,.19,0,TAU);g.fill();
          stroke(g,gold,6,[[54,-82],[87,-75],[62,-75]]);
          g.beginPath();g.arc(51,-86,4,0,TAU);g.fillStyle=dark;g.fill();
          for(let j=0;j<6;j++) {
            g.beginPath();g.moveTo(-29,13);g.quadraticCurveTo(-68+j*12,97,18+j*12,125-j*9);
            g.strokeStyle=gold;g.lineWidth=5;g.stroke();
            g.beginPath();g.moveTo(-19,3);g.quadraticCurveTo(-96+j*13,-42,-98+j*9,-122+j*6);g.stroke();
          }
        }
        g.restore();
      }
      for(let k=0;k<650;k++) {
        g.fillStyle=rnd()>.5?'#32110625':'#f9e6cc1e';
        g.fillRect(rnd()*w,rnd()*h,.7+rnd(),20*rnd());
      }
      grain(g,w,h,.23);
    });
  }
  function paperLantern(parent,dragon,placed) {
    const d=group(parent);
    const key=dragon?'dragonLamp':'phoenixLamp';
    const paperPrint=print(key,()=>lanternPrint(dragon),'paper',{side:T.DoubleSide});
    const shade=placed?mat(0xffffff,'paper',{map:paperPrint.map,emissiveMap:paperPrint.map,emissive:0xffd07b,emissiveIntensity:0,side:T.DoubleSide}):paperPrint;
    // Paired ribs pinch the paper near its brass fillets.
    const profile=[[.065,.033],[.093,.051],[.115,.087],[.126,.13],[.128,.161],[.126,.197],[.112,.241],[.094,.274],[.067,.293]];
    const body=turn(d,shade,0,0,0,profile,32);body.rotation.y=PI;
    const uv=body.geometry.attributes.uv,pose=body.geometry.attributes.position;
    for(let i=0;i<uv.count;i++) uv.setY(i,(pose.getY(i)-.033)/.26);
    for(const [r,y] of profile) {
      turn(d,reed,0,0,0,[[r,y-.002],[r+.0018,y-.0015],[r+.0018,y+.0015],[r,y+.002]],24);
    }
    for(const y of [.024,.302]) {
      cyl(d,burgundy,0,y,0,.07,.07,.028,20);
      ring(d,gilt,0,y+.011,0,.069,.0024,18);
      ring(d,brass,0,y-.012,0,.068,.003,18);
    }
    cyl(d,brass,0,.007,0,.058,.061,.014,18);
    tube(d,brass,[[-.047,.316,0],[-.042,.352,0],[0,.366,0],[.042,.352,0],[.047,.316,0]],.0036,6);
    if(placed) {
      const halo=group(d,0,.159,0); dynamic(halo);
      fx('glow',halo,0,0,.1,.486,dragon?0xff6525:0xffb92c);
      motion('lampsLit',t=>{shade.emissiveIntensity=t*1.74;halo.visible=t>.08});
    } else {
      hot(key,d,{point:[0,.16,.102],small:true});
    }
    return d;
  }
  function chest(left) {
    const sign=left?-1:1;
    const id=left?'chestL':'chestR';
    const p=group(shrineWall,sign*1.46,0,1.02);
    shadeRound(p,0,.003,0,1.087,.911,.68);
    for(const x of [-.279,.279]) for(const z of [-.187,.187]) {
      box(p,burgundy,x,.072,z,.118,.142,.106,.014);
      box(p,brass,x,.028,z,.119,.027,.107,.008);
      box(p,darkwood,x,.102,z,.126,.038,.111,.009);
    }
    box(p,burgundy,0,.149,0,.704,.091,.491,.016);
    box(p,left?darkwood:wood,0,.209,0,.653,.049,.434);
    for(const s of [-1,1]) {
      box(p,lacquer,0,.403,s*.234,.693,.448,.046,.008);
      box(p,lacquer,s*.331,.408,0,.048,.437,.452,.006);
      box(p,brass,0,.202,s*.259,.701,.016,.009);
      box(p,gilt,0,.606,s*.259,.703,.009,.009);
      box(p,brass,s*.354,.208,0,.014,.026,.49);
      box(p,brass,s*.354,.602,0,.014,.019,.491);
      const side=group(p,s*.355,.438,0,s*PI*.5);
      roundel(side,brass,0,0,.003,.066,.011);
      flatRing(side,iron,0,-.039,.027,.054,.007,16);
      roundel(side,gilt,0,.015,.018,.019,.036,12);
      for(const x of [-.285,.285]) {
        box(p,brass,x,.4,s*.26,.039,.437,.009);
        for(const y of [.245,.399,.564])roundel(p,gilt,x,y,s*.266,.009,.007,10);
      }
    }
    const lid=group(p,0,.625,-.253);dynamic(lid);
    box(lid,burgundy,0,.054,.253,.717,.106,.514,.014);
    box(lid,lacquer,0,.101,.253,.654,.027,.453,.009);
    box(lid,darkwood,0,-.002,.253,.615,.018,.389);
    for(const x of [-.285,.285]) {
      box(lid,brass,x,.106,.253,.04,.018,.506);
      box(lid,brass,x,.059,.507,.04,.111,.018);
      line(lid,brass,[x-.057,0,0],[x+.057,0,0],.019,10);
      for(const z of [.073,.441]) cyl(lid,gilt,x,.116,z,.009,.009,.008,10);
    }
    box(lid,gilt,0,.022,.511,.696,.009,.009);
    // A winding pattern chased into each lid, raised above the rubbed lacquer.
    for(const s of [-1,1]) {
      for(let k=0;k<3;k++) {
        const z=.251+s*(.074+k*.025);
        box(lid,brass,0,.115,z,.39-k*.028,.003,.004);
      }
    }
    const inside=itemBin(p,id);
    if(left) {
      symbolLock(p);
      for(const s of [-1,1]) {
        const d=paperLantern(inside,s<0,false);
        d.position.set(s*.153,.235,.005);
      }
    } else {
      roundel(p,brass,0,.446,.267,.117,.017,26);
      flatRing(p,gilt,0,.446,.277,.089,.005,24);
      roundel(p,iron,0,.456,.281,.025,.008,16);
      box(p,shadow,0,.429,.281,.027,.052,.009);
      box(lid,brass,0,-.021,.526,.081,.124,.016,.005);
      bolt(lid,0,.004,.536,iron,.009);
      box(p,darkwood,0,.374,0,.616,.281,.413);
      box(p,burgundy,0,.5225,0,.614,.016,.41);
      chartModel(inside);
      matchboxModel(inside);
    }
    solid(p,0,.312,0,.71,.628,.51);
    solid(p,0,.447,left?.316:.275,left?.43:.236,left?.29:.234,left?.125:.046);
    solid(lid,0,.051,.253,.717,.119,.514);
    motion(id,t=>{lid.rotation.x=-t*1.555});
    hot(id,p,{point:[0,.45,.30],edges:[[-.239,.56,.255],[.239,.56,.255],[0,.74,0]]});
  }
  chest(true);
  chest(false);
  function lampStand(dragon) {
    const id=dragon?'standD':'standP';
    const p=group(shrineWall,dragon?-.845:.845,0,.96);
    shadeRound(p,0,.004,0,.595,.633,.63);
    for(const [y,width,h,m] of [
      [.042,.316,.073,burgundy],[.083,.317,.018,gilt],[.124,.29,.066,lacquer],
      [.165,.271,.015,brass],[.753,.273,.048,burgundy],[.784,.296,.017,gilt],[.816,.308,.047,brocade]
    ]) box(p,m,0,y,0,width,h,width,.006);
    box(p,lacquer,0,.449,0,.242,.573,.235,.009);
    for(let q=0;q<4;q++) {
      const face=group(p,0,.445,0,q*PI*.5);
      box(face,burgundy,0,0,.119,.171,.47,.012);
      mould(face,brass,0,0,.129,.186,.489,.008,.007);
      for(const s of [-1,1]) {
        box(face,brocade,s*.107,0,.121,.022,.545,.019,.005);
        box(face,brass,s*.107,.212,.121,.024,.038,.024);
        box(face,brass,s*.107,-.212,.121,.024,.038,.024);
      }
    }
    roundel(p,gilt,0,.531,.129,.086,.015,26);
    roundel(p,ebony,0,.531,.139,.077,.009,26);
    panel(p,inscription(dragon?'龍':'鳳',256,256,'#270e08','#edbc57'),0,.531,.144,.115,.115);
    for(const s of [-1,1]) {
      tube(p,gilt,[[0,.277,.132],[s*.041,.326,.132],[s*.026,.377,.132],[0,.398,.132]],.003,5);
    }
    turn(p,brass,0,.842,0,[[0,0],[.118,0],[.122,.013],[.084,.031],[.061,.036],[.035,.059],[.031,.104],[.077,.135],[.128,.152],[.138,.167],[.132,.178],[0,.178]],24);
    ring(p,ebony,0,1.02,0,.089,.006,22);
    const socket=group(p,0,1.02,0); dynamic(socket);
    paperLantern(socket,dragon,true);
    motion(id,t=>{socket.visible=t>.01;socket.position.y=1.02+(1-t)*.146});
    solid(p,0,.419,0,.313,.838,.313);
    solid(p,0,.928,0,.242,.182,.242);
    solid(socket,0,.177,0,.252,.356,.252);
    hot(id,p,{point:[0,.927,.091]});
  }
  lampStand(true);
  lampStand(false);

  function deity(altar) {
    // A seated, reading Kwan Tai. The head is carved as a continuous volume with
    // a separate upper lip, hooked brows, eyelids, chignon and long divided beard.
    const g=group(altar,0,.914,.225);
    const face=mat(0xad3624,'lacquer');
    const warm=mat(0xc44b2d,'lacquer');
    const lip=mat(0x601d17,'paint');
    const coat=mat(0x24523b,'lacquer');
    const hem=mat(0x347053,'lacquer');
    const fold=mat(0x17322a,'lacquer');
    const hair=mat(0x241914,'lacquer');
    const lock=mat(0x453022,'lacquer');
    const blue=mat(0x2d4852,'lacquer');
    const jade=mat(0x69a88b,'ceramic');
    const bookcloth=mat(0x203c47,'cloth');
    // Seated support, boots, robe and layered shoulder mantle.
    box(g,ebony,0,.165,-.037,.389,.297,.217,.027);
    box(g,burgundy,0,.312,-.113,.449,.443,.079,.025);
    for(const s of [-1,1]) {
      const shoe=group(g,.171*s,.015,.123,s*.17);
      loft(shoe,hair,[[.001,.001,.001],[.001,.06,.098],[.019,.063,.103],[.042,.059,.105],[.077,.055,.064,0,-.026],[.131,.048,.041,0,-.042]],14,.62);
      box(shoe,brass,0,.009,0,.124,.014,.196,.006);
      ball(shoe,brass,0,.049,.096,.026,.017,.009,10);
      loft(g,coat,[
        [.043,.058,.051,s*.173,.083],[.097,.088,.079,s*.176,.066],
        [.193,.089,.093,s*.174,.062],[.296,.109,.122,s*.155,.067],
        [.347,.097,.118,s*.144,.045],[.386,.079,.093,s*.135,.008]
      ],16,.79);
      // Gilt knee panels with dark enamel inset and raised centre bosses.
      const knee=group(g,s*.169,.243,.167,.144*s);
      ball(knee,brass,0,0,0,.074,.108,.027,12);
      ball(knee,blue,0,-.006,.007,.065,.092,.024,12);
      flatRing(knee,gilt,0,.021,.03,.039,.004,14);
      roundel(knee,gilt,0,.021,.032,.024,.017,12);
      for(let k=0;k<3;k++) {
        box(knee,gilt,0,-.034-.015*k,.029-.003*k,.08-k*.015,.006,.004);
      }
      for(const dx of [-1,1]) {
        tube(g,hem,[[s*.175+.055*dx,.051,.123],[s*.177+.07*dx,.145,.127],[s*.175+.073*dx,.267,.145],[s*.185+.034*dx,.32,.169]],.007,5);
      }
    }
    loft(g,coat,[
      [.021,.089,.084,0,.061],[.037,.109,.095,0,.063],[.23,.093,.079,0,.046],
      [.344,.174,.119,0,.014],[.398,.18,.126],[.445,.154,.095],
      [.533,.19,.112],[.582,.194,.097],[.617,.123,.079],[.647,.071,.07],[.647,.001,.001]
    ],24,.85);
    loft(g,gilt,[[.404,.173,.12],[.425,.165,.114],[.439,.16,.105]],22);
    for(let i=-2;i<=2;i++) {
      const u=i*.033;
      tube(g,i===0?brass:hem,[[u*1.4,.039,.133],[u*.9,.18,.136],[u,.274,.132],[u*1.65,.358,.147]],.007,5);
    }
    roundel(g,brass,0,.403,.127,.051,.017,18);
    roundel(g,jade,0,.403,.138,.032,.012,14);
    for(const s of [-1,1]) {
      tube(g,gilt,[[s*.12,.421,.069],[s*.156,.489,.075],[s*.165,.557,.063],[s*.085,.617,.047],[0,.571,.111]],.009,6);
      // Full sleeves, rolled cuffs and shoulder pauldron.
      const arm=group(g,0,0,0);
      loft(arm,hem,[
        [.336,.024,.024,s*.226,.045],[.356,.074,.083,s*.221,.045],
        [.390,.082,.115,s*.218,.032],[.455,.073,.111,s*.212,.006],
        [.545,.082,.082,s*.192,-.01],[.584,.063,.061,s*.174,-.012],
        [.601,.017,.009,s*.171,-.011]
      ],16);
      for(let j=0;j<3;j++) {
        tube(arm,j===0?brass:coat,[[s*(.264-j*.014),.359,.07],[s*(.282-j*.014),.393,.11],
          [s*(.266-j*.014),.463,.092],[s*(.241-j*.014),.527,.059]],.006,5);
      }
      ball(arm,brass,s*.193,.562,-.003,.089,.051,.092,14);
      ball(arm,coat,s*.193,.582,-.004,.076,.044,.081,12);
      for(let i=0;i<3;i++) {
        ball(arm,gilt,s*(.241-.021*i),.574,.068+.008*i,.009,.01,.009,8);
      }
      const wrist=s<0?[-.175,.434,.161]:[.127,.455,.151];
      line(arm,coat,[s*.226,.374,.071],wrist,.052,14);
      line(arm,gilt,[s*.212,.406,.107],wrist,.043,14);
      ball(arm,face,...wrist,.038,.041,.033,12);
      for(let i=0;i<4;i++){
        const [x,y,z]=wrist;
        const finger=ball(arm,warm,x-s*.021,y+.027-.013*i,z+.023,.031,.008,.011,9);
        finger.rotation.z=.11*s;
      }
      ball(arm,warm,wrist[0]+s*.007,wrist[1]+.033,wrist[2]+.007,.011,.027,.012,9).rotation.z=s*.32;
    }
    // A cloth bound copy of the Spring and Autumn Annals.
    const book=group(g,-.187,.507,.157,-.48);
    book.rotation.x=.173;book.rotation.z=.195;
    box(book,whitePaper,0,0,0,.102,.147,.023,.004);
    for(const s of [-1,1])box(book,bookcloth,0,0,.014*s,.108,.151,.006,.002);
    box(book,bookcloth,-.049,0,0,.011,.149,.032,.003);
    panel(book,inscription('春秋',124,242,'#e5d9b9','#342619',true),.021,.019,.0172,.033,.067);
    for(let i=0;i<4;i++)box(book,whitePaper,-.044,-.058+.039*i,.017,.018,.004,.002);
    // Face, ears and mandible. Slight turn towards the book.
    const head=group(g,0,.012,.006,-.118);
    loft(head,face,[
      [.598,.039,.046,0,.031],[.61,.061,.052,0,.034],[.633,.079,.059,0,.029],
      [.665,.095,.077,0,.016],[.697,.097,.083,0,.011],[.748,.093,.081,0,.007],
      [.782,.086,.069,0,.004],[.80,.051,.048],[.801,.001,.001]
    ],24,.83);
    for(const s of [-1,1]) {
      ball(head,face,s*.093,.678,0,.021,.043,.024,12);
      ball(head,warm,s*.103,.68,.014,.008,.023,.011,9);
      const eye=group(head,s*.043,.706,.09,s*.243);
      eye.rotation.z=.186*s;
      ball(eye,ivory,0,0,0,.028,.0068,.006,12);
      ball(eye,hair,-.006,-.001,.005,.006,.006,.002,9);
      tube(eye,hair,[[-.028,0,.004],[0,.008,.005],[.029,.002,.004]],.002,5);
      tube(head,hair,[[s*.009,.72,.095],[s*.023,.732,.101],[s*.058,.738,.093],[s*.092,.757,.051]],.008,7);
      tube(head,lip,[[s*.016,.678,.091],[s*.034,.661,.089],[s*.051,.65,.075]],.0017,5);
      ball(head,warm,s*.022,.673,.095,.012,.009,.01,10);
      ball(head,lip,s*.016,.669,.101,.006,.003,.004,8);
    }
    loft(head,warm,[[.667,.009,.01,0,.095],[.672,.017,.014,0,.100],[.683,.017,.017,0,.102],[.699,.011,.011,0,.095],[.724,.009,.008,0,.089]],12);
    ball(head,lip,0,.647,.094,.029,.005,.006,10);
    ball(head,warm,0,.642,.094,.022,.004,.005,10);
    for(const s of [-1,1]) {
      tube(head,hair,[[s*.002,.657,.103],[s*.024,.657,.103],[s*.056,.63,.096],[s*.065,.584,.103]],.009,7);
      tube(head,hair,[[s*.089,.74,.038],[s*.086,.681,.056],[s*.076,.638,.072],[s*.043,.584,.089]],.013,7);
    }
    for(let k=-2;k<=2;k++) {
      const f=Math.abs(k),tip=.379+f*.032;
      loft(head,k%2?lock:hair,[
        [tip,.001,.001,k*.021+.027,.18],[tip+.037,.013,.011,k*.025+.011,.171],
        [.535,.027,.027,k*.024,.146],[.579,.026,.028,k*.025,.114],
        [.614,.022,.024,k*.027,.099],[.63,.019,.014,k*.027,.085]
      ],10);
      tube(head,k%2?hair:lock,[[k*.027,.618,.112],[k*.025,.574,.146],
        [k*.024,.532,.172],[k*.025+.013,tip+.043,.188]],.0025,5);
    }
    // Folded cloth cap with a jade stud, cord and two draped tails.
    loft(head,coat,[
      [.747,.094,.085],[.76,.112,.092],[.792,.116,.09],[.821,.094,.083],
      [.852,.073,.069,-.006,-.01],[.864,.033,.042,-.012,-.012],[.867,.001,.001]
    ],22,.77);
    for(const s of [-1,1]) {
      tube(head,hem,[[0,.751,.089],[s*.062,.778,.085],[s*.105,.793,.051],[s*.102,.803,-.021]],.011,7);
      tube(head,gilt,[[0,.753,.095],[s*.067,.771,.081],[s*.11,.786,.037]],.0034,5);
      tube(head,coat,[[s*.091,.81,-.039],[s*.117,.78,-.036],[s*.113,.728,-.043],[s*.139,.636,-.058]],.016,7);
    }
    roundel(head,brass,0,.777,.095,.025,.009,14);
    ball(head,jade,0,.779,.1,.014,.019,.008,10);
    ball(head,gilt,-.009,.866,-.018,.024,.019,.023,12);
  }
  function offering(altar) {
    const p=group(altar,0,.745,.479);
    box(p,burgundy,0,.027,0,.459,.038,.233,.007);
    box(p,brass,0,.048,0,.441,.011,.212,.005);
    for(const s of [-1,1]) {
      box(p,lacquer,0,.054,s*.105,.447,.031,.014,.003);
      box(p,lacquer,s*.22,.054,0,.015,.03,.213,.003);
    }
    for(let k=0;k<6;k++) {
      const sheet=group(p,-.126,.058+.003*k,.012,.15-.045*k);
      box(sheet,whitePaper,0,0,0,.135,.0026,.156);
      box(sheet,gilt,0,.0016,0,.061,.001,.073);
    }
    const vessel=group(p,.104,.054,-.006);
    turn(vessel,brass,0,0,0,[[.001,0],[.049,0],[.044,.015],[.061,.031],[.066,.071],[.056,.081],[.066,.087],[.068,.094],[.054,.095],[.049,.086],[0,.073]],24);
    cyl(vessel,mat(0x978973,'dirt'),0,.087,0,.051,.053,.008,18);
    for(let i=0;i<3;i++) {
      const tip=[(i-1)*.029,.254+.013*i,(i%2)*.01];
      line(vessel,brocade,[(i-1)*.012,.082,0],[(i-1)*.017,.133,0],.0021,6);
      line(vessel,reed,[(i-1)*.017,.133,0],tip,.002,6);
      cyl(vessel,ochre,...tip,.002,.002,.006,6);
    }
    fx('smoke',vessel,.012,.278,.001,.52);
    hot('offering',p,{point:[.104,.117,-.006],small:true});
    solid(p,0,.058,0,.453,.116,.228);
  }
  function shrine() {
    const p=group(shrineWall);
    // The case rolls left on inset rails. Leave the wall skirting and rails
    // fixed when the backboard and all of the offerings translate together.
    for(const z of [.134,.484]){
      box(shrineWall,iron,-.632,.002,z,2.448,.004,.035);
      box(shrineWall,metal,-.632,.004,z,2.436,.002,.009);
      for(let i=0;i<=8;i++)cyl(shrineWall,brass,-1.82+i*.297,.004,z+.011,.003,.003,.002,6);
      for(const x of [-.54,.54])roundel(p,iron,x,.024,z,.019,.023,12);
    }
    box(p,darkwood,0,1.147,.032,1.274,2.094,.06);
    box(p,burgundy,0,1.082,.075,1.233,2.143,.039);
    box(p,lacquer,0,.376,.291,1.163,.678,.456,.015);
    box(p,burgundy,0,.061,.304,1.218,.101,.498,.012);
    box(p,gilt,0,.115,.31,1.208,.013,.498);
    box(p,burgundy,0,.704,.334,1.231,.068,.54,.013);
    box(p,brass,0,.735,.337,1.228,.018,.542,.006);
    for(const x of [-.373,0,.373]) {
      const inset=group(p,x,.395,.518);
      box(inset,burgundy,0,0,0,.302,.408,.023);
      mould(inset,brass,0,0,.014,.317,.414,.014,.011);
      flatRing(inset,gilt,0,0,.016,.103,.006,18);
      for(let i=0;i<8;i++){
        const petal=group(inset);petal.rotation.z=i*TAU/8;
        box(petal,gilt,0,.067,.018,.013,.043,.005);
      }
      roundel(inset,brass,0,0,.022,.034,.008,12);
    }
    box(p,ebony,0,1.389,.102,.843,1.129,.027);
    mould(p,gilt,0,1.395,.123,.826,1.104,.011,.009);
    roundel(p,brass,0,1.634,.129,.307,.015,32);
    roundel(p,lacquer,0,1.634,.138,.287,.011,32);
    for(let k=0;k<24;k++) {
      const beam=group(p,0,1.634,.147);beam.rotation.z=k*TAU/24;
      box(beam,gilt,0,.236,0,.009,.089,.006);
    }
    for(const s of [-1,1]) {
      const col=group(p,s*.548,.744,.483);
      turn(col,brocade,0,0,0,[[0,0],[.064,0],[.068,.037],[.045,.083],[.042,1.092],[.06,1.137],[.068,1.199],[0,1.199]],18);
      for(const h of [.041,.097,1.082,1.162])ring(col,gilt,0,h,0,h<.08||h>1.10?.063:.044,.005,16);
      box(p,burgundy,s*.458,1.366,.258,.116,1.084,.047,.009);
      panel(p,inscription(s===1?'忠義千秋':'威靈顯赫',144,1376,'#5c110b','#f0c465',true),s*.458,1.366,.282,.11,1.059);
      box(p,lacquer,s*.578,1.371,.204,.062,1.295,.237);
      for(let i=0;i<4;i++) {
        box(p,brass,s*.578,1.031+.195*i,.353,.031,.019,.093);
      }
    }
    for(const [y,width,h,m] of [[.787,.721,.084,ebony],[.841,.698,.031,brass],[.884,.661,.059,lacquer]]) {
      box(p,m,0,y,.256,width,h,.359,.007);
    }
    deity(p);
    for(const s of [-1,1]) {
      const bowl=group(p,s*.362,.742,.446);
      turn(bowl,porcelain,0,0,0,[[0,.002],[.051,.002],[.043,.019],[.047,.036],[.075,.064],[.086,.084],[.079,.087],[.065,.068],[0,.054]],18);
      ring(bowl,china,0,.077,0,.081,.002,16);
      for(let i=0;i<3;i++) {
        const q=i*TAU/3;
        ball(bowl,mat(0xe28527,'fruit'),.042*Math.sin(q),.106,.042*Math.cos(q),.04,.036,.04,11);
      }
      ball(bowl,mat(0xcc6115,'fruit'),0,.157,0,.039,.038,.039,11);
    }
    offering(p);
    box(p,lacquer,0,1.967,.314,1.226,.111,.521,.016);
    box(p,brass,0,1.911,.312,1.216,.025,.515,.007);
    box(p,burgundy,0,2.089,.252,1.174,.156,.411,.017);
    box(p,lacquer,0,2.17,.307,1.26,.061,.557,.01);
    box(p,gilt,0,2.204,.301,1.271,.015,.581,.005);
    const plaque=group(p,0,2.059,.558);
    box(plaque,ebony,0,0,0,.77,.209,.052,.009);
    // The shrine front follows the traditional right-to-left reading direction.
    panel(plaque,inscription([...'關聖帝君'].reverse().join(''),896,208,'#290d06','#f1cd76'),0,0,.027,.741,.184);
    mould(plaque,gilt,0,0,.029,.768,.209,.013,.011);
    for(const s of [-1,1]) {
      for(let i=0;i<4;i++) {
        const block=group(p,s*(.419+i*.046),2.054,.484);
        box(block,brass,0,0,0,.026,.081+i*.017,.048,.004);
      }
    }
    solid(p,0,1.096,.06,1.272,2.19,.12);
    solid(p,0,.37,.32,1.219,.74,.546);
    solid(p,0,1.334,.282,1.14,1.19,.37);
    for(const s of [-1,1])solid(p,s*.548,1.343,.483,.116,1.195,.107);
    hot('shrine',p,{point:[0,1.522,.38],reach:2.34});
    motion('shrine',t=>{p.position.x=-1.26*t});
  }
  shrine();
}
