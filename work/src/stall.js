import * as T from 'three';
import {dripCycle,bucketFall,dropImpact} from './effects.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// All coordinates in metres.  Each wall is drawn right-handed as if the viewer
// were facing it. +z points into the shop from the wall face.
export function buildStall(w, root) {
  const {box,cyl,ball,ring,tube,line,mesh,group,mat,tex,panel,rng,solid,hot,motion,dynamic,tick,fx}=w;
  const {PI,sin,cos,abs,sqrt}=Math, TAU=2*PI, R=rng(19871007);
  const between=(lo,hi)=>lo+R()*(hi-lo), pick=arr=>arr[Math.floor(R()*arr.length)];
  const N=group(root,0,0,-2.5), W=group(root,-2,0,0,PI/2),
        E=group(root,2,0,0,-PI/2), S=group(root,0,0,2.5,PI);
  const steel=mat(0xbac1ba,'steel'), tin=mat(0x89988f,'zinc'), rim=mat(0xe0ded1,'steel'),
    pewter=mat(0x778379,'steel'), dark=mat(0x34392f,'iron'), iron=mat(0x49483c,'iron'),
    black=mat(0x1c1b17,'rubber'), oxide=mat(0x813b23,'rust'), red=mat(0x972518,'lacquer'),
    cinnabar=mat(0xc63a21,'lacquer'), burgundy=mat(0x531816,'lacquer'), aged=mat(0x602e1e,'wood'),
    walnut=mat(0x753819,'wood'), timber=mat(0xaa6a36,'wood'), tea=mat(0x613b20,'wood'),
    gold=mat(0xf3bd5b,'gold'), brass=mat(0xc28a3d,'brass'), oldBrass=mat(0x836132,'brass'),
    copper=mat(0xb16a40,'copper'), verdigris=mat(0x5f947c,'copper'), bamboo=mat(0xe0b267,'bamboo'),
    rattan=mat(0xb57e43,'bamboo'), jade=mat(0x125249,'paint'), mint=mat(0x9bb5a3,'paint'),
    enamel=mat(0xeee3c6,'ceramic'), bone=mat(0xfff1c8,'ceramic'), cobalt=mat(0x273f6b,'ceramic'),
    stone=mat(0xafa884,'stone'), shadowStone=mat(0x746f5d,'stone'), greyStone=mat(0x958f77,'stone'),
    paper=mat(0xf4deb4,'paper'), ash=mat(0xaca089,'dirt'), dirt=mat(0x423022,'dirt'),
    water=mat(0x61857b,'plain',{roughness:.065,metalness:.4}), celadon=mat(0x498e78,'ceramic');
  const face=(p,m,x,y,z,r,h,n=20)=>{const o=cyl(p,m,x,y,z,r,r,h,n);o.rotation.x=PI/2;return o};
  const bezel=(p,m,x,y,z,r,a,n=24)=>{const o=ring(p,m,x,y,z,r,a,n);o.rotation.x=PI/2;return o};
  function profile(p,m,x,y,z,arr,n=24) {
    return mesh(p,m,new T.LatheGeometry(arr.map(([a,b])=>new T.Vector2(a,b)),n),x,y,z);
  }
  // Curves that are already sampled densely need a single skin with shared
  // normals. Capped cylinders at every joint produce seams and twice the cost.
  function sweep(points,r,sides=6,steps=points.length-1,closed=false){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)),closed);
    return new T.TubeGeometry(path,steps,r,sides,closed);
  }
  function bolt(p,x,y,z,r=.008,m=brass) {
    face(p,m,x,y,z,r,.004,8);
    box(p,dark,x,y,z+.0021,r*1.22,r*.14,.00035).rotation.z=between(-1,1);
  }
  function hideUntil(parent,flag,threshold) {
    const cover=group(parent);
    dynamic(cover);
    cover.visible=false;
    motion(flag,v=>{cover.visible=v>threshold});
    return cover;
  }
  // Curvature in this profile is modelled rather than painted on the metal.
  function strap(p,m,x1,y1,x2,y2,z,width,thickness){
    const o=box(p,m,(x1+x2)/2,(y1+y2)/2,z,width,Math.hypot(y1-y2,x1-x2),thickness);
    o.rotation.z=-Math.atan2(x2-x1,y2-y1);
    return o;
  }
  const brush='"Kowloon","BiauKai","Songti TC","PingFang TC","Heiti TC",serif';
  const ming='"Ming","Songti TC","PingFang TC","Heiti TC",serif';
  const typeset='"Courier New", "Lucida Console", monospace';
  const ink='#2c241c', vermilion='#b22b1a', goldLeaf='#ffce65', cream='#f7e5b7', sea='#123d37';
  function title(c,s,x,y,size,color=ink,font=brush,weight=400,max=1e6){
    c.font=weight+' '+size+'px '+font;
    c.fillStyle=color;c.textBaseline='middle';c.textAlign='center';c.fillText(s,x,y,max);
  }
  function column(c,s,x,y,step,size,color,font=brush) {
    Array.from(s).forEach((ch,i)=>title(c,ch,x,y+i*step,size,color,font,400,size*1.07));
  }
  function stroke(c,points,color,width,close=false){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    if(close)c.closePath();
    c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke();
  }
  function border(c,width,height,inset,size,color){
    c.strokeStyle=color;c.lineWidth=size;c.strokeRect(inset,inset,width-2*inset,height-2*inset);
  }
  // Age the ink and paper separately. Coffee rings, silk-screen breaks and
  // crease shadows stay put as the documents are turned in the inspection view.
  function patina(c,width,height,strength=1,grain=1){
    c.save();
    for(let i=0;i<14;i++) {
      let x=R()*width,y=R()*height,r=between(.02,.26)*Math.max(width,height);
      let g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,'rgba(104,54,12,'+(.12*strength)+')');g.addColorStop(1,'rgba(96,51,15,0)');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<4;i++) {
      const horiz=i%2===0,x=i===1?width:0,y=i===2?height:0,r=Math.min(width,height)*.09;
      const g=c.createLinearGradient(x,y,x+(horiz?0:i===1?-r:r),y+(!horiz?0:i===2?-r:r));
      g.addColorStop(0,'rgba(61,24,6,'+(.27*strength)+')');g.addColorStop(1,'rgba(81,41,10,0)');
      c.fillStyle=g;c.fillRect(0,0,width,height);
    }
    c.globalAlpha=.42*strength;
    const count=Math.min(9000,Math.ceil(width*height/105*grain));
    for(let i=0;i<count;i++){
      c.fillStyle=i%3?'rgba(39,31,15,.36)':'rgba(255,248,212,.75)';
      c.fillRect(width*R(),height*R(),.55+R()*1.4,.6+R()*2.5);
    }
    c.restore();
  }
  function print(width,height,painter,stock=cream,kind='paper',wear=.7,params={}) {
    let map=tex(width,height,(c,a,b)=>{
      c.fillStyle=stock;c.fillRect(0,0,a,b);painter(c,a,b);
      if(wear)patina(c,a,b,wear);
    });
    return mat(0xffffff,kind,{map,...params});
  }
  function tablet(parent,x,y,z,a,b,text,bg,fg,vertical=true,edge=true){
    const tw=vertical?244:Math.round(250*a/b),th=vertical?Math.round(244*b/a):250;
    let label=print(tw,th,(c,w,h)=>{
      if(edge){border(c,w,h,9,5,fg);border(c,w,h,17,1.75,fg)}
      const n=Array.from(text).length,step=((vertical?h:w)-54)/n,size=Math.min(194,step*1.01);
      if(vertical)column(c,text,w/2,27+step*.54,step,size,fg);
      else Array.from(text).forEach((s,i)=>title(c,s,27+step*(i+.5),h*.52,size,fg));
    },bg,'wood',.66);
    box(parent,aged,x,y,z,a,b,.024);
    panel(parent,label,x,y,z+.0123,a,b);
  }
  function arcPoints(n,func,start=0,stop=TAU){return Array.from({length:n+1},(_,i)=>func(start+(stop-start)*i/n,i/n))}
  function ellipsePath(rx,ry,x=0,y=0,n=20){return arcPoints(n,t=>[x+rx*cos(t),y+ry*sin(t)])}
  // These four designs are shared by the actual glass tubes, drawer labels
  // and their painted reflections in the enamel backing.
  const graphics=[
    [
      [[-.94,0],[-.79,.21],[-.49,.39],[-.2,.435],[.09,.4],[.36,.24],[.52,.09],[.69,.23],[.95,.36],[.85,0],[.95,-.36],[.69,-.23],[.52,-.09],[.36,-.24],[.09,-.4],[-.2,-.435],[-.49,-.39],[-.8,-.21],[-.94,0]],
      ellipsePath(.064,.064,-.655,.052,10),
      [[-.41,.337],[-.314,.124],[-.321,-.087],[-.459,-.331]],
      [[-.16,.132],[-.052,.04],[-.029,-.039],[-.158,-.168]],
      [[.09,.125],[.205,.025],[.21,-.058],[.101,-.154]],
      [[-.35,.44],[-.04,.636],[.19,.642],[.125,.39]],
      [[-.09,-.42],[.13,-.572],[.251,-.565],[.185,-.38]]
    ],
    [
      ellipsePath(.68,.68),ellipsePath(.545,.545),
      [[-.216,-.209],[-.216,.209],[.216,.209],[.216,-.209],[-.216,-.209]]
    ],
    [
      [[-.71,-.433],[-.705,-.115],[-.59,.112],[-.39,.285],[-.053,.38],[.297,.423],[.578,.519],[.789,.64],[.748,.232],[.637,-.121],[.448,-.379],[.134,-.539],[-.187,-.581],[-.461,-.563],[-.71,-.433]],
      [[-.88,-.647],[-.53,-.338],[-.13,-.11],[.196,.073],[.492,.317]],
      [[-.315,-.22],[-.355,-.067],[-.33,.127]], [[-.034,-.072],[.153,-.176],[.35,-.158]]
    ],
    [
      [[-.862,.104],[-.727,-.247],[-.51,-.442],[-.288,-.549],[0,-.59],[.288,-.549],[.51,-.442],[.727,-.247],[.862,.104],[-.862,.104]],
      [[-.314,-.544],[-.334,-.711],[.334,-.711],[.314,-.544]],
      [[-.42,.235],[-.349,.33],[-.344,.402],[-.412,.508],[-.413,.598],[-.34,.721]],
      [[-.044,.235],[.019,.33],[.031,.402],[-.04,.508],[-.035,.616],[.034,.764]],
      [[.329,.235],[.4,.33],[.401,.402],[.337,.508],[.33,.603],[.405,.699]]
    ]
  ];
  const neonInk=['#ff277e','#ffb61e','#26fb83','#20afff'];
  const symbol=(c,idx,x,y,r,color,width)=>{
    for(const a of graphics[idx])stroke(c,a.map(([u,v])=>[x+r*u,y-r*v]),color,width);
  };
  function buildNeon(){
    const sign=group(N,0,1.88,.22);
    hot('neon',sign,{reach:3.2,point:[0,0,.065]});
    const tray=print(2048,432,(c,a,b)=>{
      c.fillStyle='#101f20';c.fillRect(27,27,a-54,b-54);
      border(c,a,b,8,6,'#c68a45');border(c,a,b,28,6,'#945528');
      for(let i=0;i<4;i++){
        let x=(2*i+1)*a/8;
        c.save();c.shadowColor=neonInk[i];c.shadowBlur=45;c.globalAlpha=.85;
        symbol(c,i,x,b/2,201,neonInk[i],17);c.shadowBlur=20;symbol(c,i,x,b/2,201,neonInk[i],14);
        c.restore();
        if(i){
          c.fillStyle='#6b5337';c.fillRect(x-a/8-1,65,2,b-130);
          c.save();c.translate(x-a/8,b/2);c.rotate(.7854);c.fillRect(-8,-8,16,16);c.restore();
        }
      }
      for(let i=0;i<650;i++){
        let x=a*R(),y=R()<.5?b-R()**3*77:R()**3*54;
        c.fillStyle=pick(['#4f3020','#97704b','#643728','#6c5042']);
        c.globalAlpha=R();c.fillRect(x,y,R()**3*19,R()*6);
      }
      c.globalAlpha=1;
    },'#3a211c','paint',.58,{roughness:.33,emissive:0xffffff,emissiveIntensity:.45});
    tray.emissiveMap=tray.map;
    box(sign,iron,0,0,-.026,2.82,.618,.073,.015);
    panel(sign,tray,0,0,.0108,2.8,.59);
    for(const i of [-1,1]){
      box(sign,oldBrass,0,i*.302,.01,2.826,.017,.018);
      box(sign,oldBrass,i*1.4,0,.01,.017,.603,.018);
      for(const u of [-1.369,-.7,0,.7,1.369])bolt(sign,u,.258*i,.014,.01,tin);
      for(const u of [-1.19,.99]){
        box(sign,dark,u,.208*i,-.14,.04,.051,.159);
        box(sign,oxide,u,.208*i,-.206,.15,.08,.018);
      }
    }
    const neonMats=[];
    const lum=[0xff1176,0xffa72b,0x16f283,0x129aff];
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.7,tint=lum[i];
      const glass=mat([0xff91b3,0xffe594,0xaeffbb,0x87e7ff][i],'plain',{roughness:.16,metalness:.12,emissive:tint,emissiveIntensity:4.1});
      const tubes=[],posts=[];
      const post=mat(0xb8ad9f,'ceramic',{roughness:.35,emissive:tint,emissiveIntensity:.48});
      neonMats.push(glass);
      let n=0;
      for(const pts of graphics[i]){
        let path=pts.map(([u,v])=>[x+.275*u,.275*v,.069+(n%2)*.009]);
        const last=path.length-1,closed=Math.hypot(...path[0].map((v,j)=>v-path[last][j]))<.0001;
        if(closed)path.pop();
        // Pull the control points tight into the bent corners of the mouth,
        // bowl rim and square coin hole. Other bends retain a natural radius.
        if(closed&&(i===1&&n===2||i===3)){
          path=path.flatMap((p,j)=>[-1,1].map(k=>{
            let q=path[(j+k+path.length)%path.length];
            return p.map((v,axis)=>v+(q[axis]-v)*Math.min(.2,.013/Math.hypot(q[0]-p[0],q[1]-p[1])));
          }));
        }
        const r=n===0?.0098:.0077;
        tubes.push(sweep(path,r,8,Math.max(9,path.length*3),closed));
        const supports=closed?(path.length>11?3:2):2;
        for(let j=0;j<supports;j++){
          const a=closed?Math.floor((j+.2)*path.length/supports):j?last:0;
          const [u,v,z]=path[a];
          // Small glazed insulating posts sit entirely under the glass. The
          // two electrodes of each open tube turn back into the sign case.
          const hotEnd=!closed||j===0;
          const radius=hotEnd?.0053:.0032;
          face(sign,oldBrass,u,v,.015,radius+.0015,.008,7);
          const depth=z-.017-.003;
          posts.push(new T.CylinderGeometry(radius*.75,radius,depth,7,1,true)
            .rotateX(PI/2).translate(u,v,.017+depth/2));
          if(!closed)tubes.push(new T.SphereGeometry(r,8,5).translate(u,v,z));
        }
        n++;
      }
      mesh(sign,glass,mergeGeometries(tubes));
      mesh(sign,post,mergeGeometries(posts));
      fx('glow',sign,x,.01,.092,.87,tint);
    }
    tick(t=>{
      const dip=Math.sin(t*24.412+sin(t*31))>.795 && sin(t*4.33)>.8;
      for(let i=0;i<4;i++)neonMats[i].emissiveIntensity=w.steady?3.6:3.6+.18*sin(84*t+i*2)-(dip&&i!==1?3.14:0);
    });
    box(N,dark,1.28,1.609,.178,.061,.06,.057,.006);
    tube(N,black,[[1.28,1.625,.18],[1.31,1.47,.14],[1.47,1.35,.077],[1.55,1.43,.063],[1.67,2.14,.056],[1.73,2.37,.06]],.009);
    tube(N,dark,[[1.27,1.62,.16],[1.32,1.38,.13],[1.5,1.27,.085],[1.58,1.42,.07],[1.69,2.35,.06]],.005);
  }
  function wallKitchen(){
    const splash=print(1920,560,(c,a,b)=>{
      const t=80;
      for(let j=0;j<7;j++)for(let i=0;i<24;i++){
        const x=i*t,y=j*t;
        const k=between(62,78),tint=between(40,70);
        c.fillStyle=(j===0||j===6)?'hsl(165,29%,'+k*.58+'%)':'hsl('+tint+',18%,'+k+'%)';
        c.fillRect(x+2,y+2,t-3,t-3);
        stroke(c,[[x+3,y+t-3],[x+3,y+3],[x+t-3,y+3]],'rgba(255,253,224,.54)',1.65);
        stroke(c,[[x+3,y+t-2],[x+t-2,y+t-2],[x+t-2,y+3]],'rgba(25,20,12,.39)',2.4);
        for(let u=0;u<8;u++){
          c.fillStyle='rgba(56,31,18,'+between(.1,.45)+')';c.fillRect(x+R()*2,y+R()*t,between(1,5),R()*t*.2);
        }
        if(R()<.14){
          let u=x+R()*.75*t;
          stroke(c,[[u,y],[u-6,y+6],[u-4,y+14],[u+12,y+37],[u+15,y+59],[u+24,y+80]],'#665943',1.8);
        }
      }
      for(const x of [390,470,1520]){
        const g=c.createRadialGradient(x,490,15,x,490,381);
        g.addColorStop(0,'rgba(80,42,11,.59)');g.addColorStop(1,'rgba(132,69,12,0)');
        c.fillStyle=g;c.fillRect(0,0,a,b);
      }
      for(let i=0;i<1800;i++){
        let x=R()*a,y=R()**.56*b,s=.5+R()**3*5;
        c.fillStyle='rgba(87,42,8,'+R()*.34+')';
        c.beginPath();c.ellipse(x,y,s,s*1.34,0,0,TAU);c.fill();
        if(R()<.067)c.fillRect(x,y,between(.65,4),R()**2*110);
      }
    },'#4b4538','ceramic',1.18,{roughness:.34});
    box(N,tin,0,1.173,.019,3.64,1.063,.031);
    panel(N,splash,0,1.173,.035,3.64,1.063);
    for(const s of [-1,1]){
      const board=group(N,s*1.618,1.745,.101);
      board.rotation.z=.014*s;
      tablet(board,0,0,0,.268,1.02,s<0?'牛腩河粉':'鮮蝦雲吞','#efdfba',vermilion);
      for(let v of [-1,1])for(let u of [-1,1])bolt(board,.114*u,.486*v,.014,.007,iron);
      box(N,aged,s*1.612,1.77,.061,.074,1.01,.055);
    }
    // The sign painter's hand is visible in the spacing of the vermilion
    // lettering. Worn edges and screws belong to the enamel sign, not the wall.
    const menu=print(1800,300,(c,a,b)=>{
      border(c,a,b,10,6,sea);border(c,a,b,23,2,sea);
      const name='榮記雲吞麵';
      [...name].forEach((ch,i)=>{
        const x=233+i*331;
        c.save();c.translate(x,133+between(-3,3));c.rotate(between(-.02,.018));
        title(c,ch,3,5,210,'#c19a67',brush);title(c,ch,0,0,210,'#a02715',brush);c.restore();
      });
      title(c,'W I N G   K E E     •     W O N T O N   N O O D L E S',900,252,34,sea,'Georgia,serif',700);
      for(const s of [-1,1]){
        for(let j=0;j<4;j++)stroke(c,[[85+(s<0?0:1460),232+j*6],[254+(s<0?0:1460),232+j*6]],sea,2);
      }
    },cream,'paint',1.05,{roughness:.5});
    const nameBoard=group(N,0,1.413,.057);
    hot('stall-name',nameBoard,{title:'Wing Kee • 榮記',note:'“Wing Kee Wonton Noodles.” The painted sides advertise beef brisket rice noodles and fresh prawn wontons.',reach:2.45});
    box(nameBoard,jade,0,0,0,1.845,.32,.039,.008);
    panel(nameBoard,menu,0,0,.0204,1.824,.304);
    for(let i of [-1,1])for(let j of [-1,1])bolt(nameBoard,.86*i,j*.132,.022,.008,tin);
    // Order slips are strung on a rail over the service counter.
    const orders=group(N,0,1.212,.071);
    hot('stall-orders',orders,{title:'Kitchen orders',note:'Fish balls with rice noodles. Two brisket noodles. One customer has asked them to leave out the spring onions.',point:[-.26,-.085,.024],reach:2.3});
    line(orders,pewter,[-.84,0,0],[.65,0,0],.009);
    for(let x of [-.829,.637]){
      face(orders,pewter,x,0,-.02,.009,.043,8);
      face(orders,iron,x,0,-.033,.022,.009,10);
      face(orders,tin,x,0,.009,.009,.007,8);
    }
    let paperType=Array.from({length:4},(_,i)=>print(135,218,(c,a,b)=>{
      title(c,'榮 記',a/2,28,28,vermilion);
      for(let j=0;j<7;j++)stroke(c,[[12,48+22*j],[a-12,48+22*j]],'#a5845c',1.1);
      for(let j=0;j<3;j++)title(c,[['魚蛋粉 一','淨雲吞 二','茶 三'],['牛腩麵 二','油菜 一','凍奶茶 二'],['雲吞麵 一','走青','唔該'],['魚片河 一','少油','凍檸茶 一']][i][j],a/2,61+j*43,24,'#324367',brush,400,108);
      title(c,'0'+(i+4)+'.10',a/2,192,16,vermilion,typeset);
    },['#f6dbac','#ebbdad','#dfd4af','#b9cbb1'][i]));
    for(let i=0;i<9;i++){
      const x=-.762+i*.126+between(-.01,.01),g=group(orders,x,-.016,.026+between(.001,.008));
      g.rotation.z=between(-.14,.14);
      if(i===3||i===7)continue;
      box(g,paper,0,-.061,0,.088,.142,.001);
      panel(g,paperType[i%4],0,-.061,.00061,.088,.142);
      box(g,oldBrass,0,.014,-.012,.014,.029,.034);
    }
    // Painted lower boards and a line of old socket plates complete the
    // underside visible when the customer ducks down to reach the trowel.
    for(let i=-1;i<=1;i++)box(N,jade,i*1.146,.39,.036,1.136,.738,.047);
    for(let i=0;i<3;i++)line(N,i===2?copper:tin,[-1.7,.173+i*.124,.076],[1.69,.173+i*.124,.076],.017,9);
  }
  const bisque=mat(0xffffff,'ceramic',{vertexColors:true});
  function bowl(p,x,y,z,r=.078,h=.062,bands=cobalt,porcelain=enamel,stacked=false) {
    const g=group(p,x,y,z);
    // A real glaze stripe on the lip. The nested bowls have a shorter
    // inner profile where their neighbour covers the bottom.
    const path=[[0,.0006],[r*.41,.0006],[r*.47,h*.14],[r*.78,h*.37],[r*.935,h*.68],[r*.983,h*.878],[r*.99,h*.908],[r,h*.952],[r,h*.977],[r*.984,h],[r*.949,h],[r*.906,h*.735]];
    if(!stacked)path.push([r*.72,h*.419],[r*.43,h*.205],[0,h*.15]);
    const geo=profile(g,bisque,0,0,0,path,stacked?17:22).geometry;
    const colors=[];
    for(let i=0;i<geo.attributes.position.count;i++)colors.push(...([6,7].includes(i%path.length)?bands:porcelain).color.toArray());
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return g;
  }
  function potAndStrainers(){
    const p=group(N,-.96,.919,.46);
    hot('pot',p,{point:[0,.208,.012],reach:2.1});
    cyl(p,iron,0,-.008,0,.224,.238,.015,28);
    ring(p,oxide,0,-.005,0,.223,.005,24);
    profile(p,steel,0,0,0,[[0,0],[.209,0],[.237,.028],[.244,.087],[.244,.246],[.259,.264],[.258,.276],[.236,.269],[.233,.031],[0,.02]],40);
    ring(p,rim,0,.272,0,.253,.009,40);
    ring(p,pewter,0,.033,0,.239,.006,32);
    for(const i of [-1,1]){
      tube(p,iron,[[.231*i,.184,-.078],[.29*i,.195,-.078],[.312*i,.197,-.056],[.312*i,.197,.056],[.29*i,.195,.078],[.231*i,.184,.078]],.009,7);
      for(const k of [-1,1])box(p,tin,i*.237,.173,k*.071,.014,.053,.042,.004);
      for(const k of [-1,1])ball(p,oldBrass,.233*i,.177,k*.073,.011,.011,.011,7);
    }
    const broth=print(512,512,(c,w,h)=>{
      let g=c.createRadialGradient(280,260,32,256,256,256);
      for(let [s,col] of [[0,'#8f4d22'],[.66,'#936126'],[.92,'#986b30'],[.99,'#663e1c'],[1,'#322411']])g.addColorStop(s,col);
      c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<720;i++){
        let u=R()*TAU,d=R()**.39*251,x=256+d*cos(u),y=256+d*sin(u),r=.7+R()**5*20;
        c.fillStyle=['#eeaa4f70','#fbc46f3b','#5432145c','#93582576','#ffe79c81'][i%5];
        c.strokeStyle=i%2?'#ffeda55b':'#58280f48';c.lineWidth=.8;
        c.beginPath();c.ellipse(x,y,r,r*between(.6,1),R()*3,0,TAU);c.stroke();c.fill();
      }
      for(let i=0;i<18;i++){
        let x=between(146,339),y=between(153,351),u=between(0,TAU);
        stroke(c,arcPoints(31,t=>[x+(72+13*sin(5*t+u))*cos(t),y+(62+8*sin(3*t))*sin(t)],0,5.3),'#f8d18087',3.9);
      }
    },'#a17037','plain',0,{roughness:.16,metalness:.13});
    mesh(p,broth,new T.CircleGeometry(.236,42),0,.245,0).rotation.x=-PI/2;
    const noodle=mat(0xf6d586,'plain',{roughness:.32});
    for(let i=0;i<7;i++){
      const u=between(-.08,.09),v=between(-.061,.078),q=between(0,6);
      mesh(p,noodle,sweep(arcPoints(22,t=>[u+(.066+.023*sin(t*4+q))*cos(t),.241+.008*cos(t*5+q),v+(.064+.03*sin(t*2-q))*sin(t)],q,q+7.8),.0021,5,25));
    }
    const glaze=mat(0xeac176,'plain',{roughness:.16,metalness:.03});
    const scum=group(p);dynamic(scum);
    for(let i=0;i<44;i++){
      const u=between(0,TAU),k=.225*sqrt(R()),r=between(.003,.011);
      if(i%5)ball(scum,glaze,k*cos(u),.244,k*sin(u),r,.005,r,6);
      else box(p,jade,k*cos(u),.247,k*sin(u),.013,.006,.012).rotation.y=u;
    }
    tick(t=>{scum.position.y=.00245*sin(t*9.2)*cos(t*6.1);scum.rotation.y=t*.038+sin(t*1.56)*.009});
    // A long-handled ladle resting over the far lip.
    const ladle=group(p,-.093,.159,-.102);
    ladle.rotation.z=-.56;
    profile(ladle,rim,0,0,0,[[0,0],[.047,.013],[.062,.033],[.066,.052],[.063,.052],[.059,.036],[.044,.017],[0,.004]],16);
    line(p,rim,[-.11,.205,-.119],[-.255,.494,-.182],.007);
    line(p,aged,[-.207,.397,-.161],[-.255,.494,-.182],.012);
    line(p,brass,[-.204,.391,-.16],[-.211,.405,-.163],.013);
    fx('steam',p,0,.258,0,.83);
    const pair=group(N,-.519,.922,.395);
    hot('strainers',pair,{point:[0,.106,.076]});
    function skimmer(x,y,z,angle,twist,scale){
      let s=group(pair,x,y,z,twist);
      s.scale.setScalar(scale);s.rotation.x=angle;s.rotation.z=.11;
      const hoops=[[0,.031],[.002,.049],[.006,.062],[.013,.072],[.023,.081],[.035,.087],[.046,.092],[.057,.096],[.069,.1],[.081,.104],[.093,.107],[.105,.109],[.114,.11]];
      for(const [h,r] of hoops){
        const ringShape=new T.TorusGeometry(r,h>.1?.0046:.0016,h>.1?5:3,24).rotateX(PI/2);
        mesh(s,h>.1?bamboo:rattan,ringShape,0,h,0);
      }
      for(let i=0;i<24;i++){
        const a=i*TAU/24;
        const rib=[[0,0],[.003,.056],[.025,.082],[.051,.094],[.109,.109]];
        mesh(s,i%2?rattan:bamboo,sweep(rib.map(([h,r])=>[r*cos(a),h,r*sin(a)]),.0019,4,5));
      }
      line(s,bamboo,[0,.098,-.096],[0,.116,-.447],.0115);
      line(s,rattan,[0,.116,-.447],[0,.116,-.512],.016);
      for(let i=0;i<4;i++)line(s,tea,[0,.099,-.113-i*.012],[0,.099,-.118-i*.012],.013);
      line(s,rattan,[0,.092,-.15],[.059,.106,-.089],.004);
      line(s,rattan,[0,.092,-.15],[-.059,.106,-.089],.004);
    }
    skimmer(-.015,.022,.177,.715,.264,1);
    skimmer(.198,.013,.101,.682,-.32,.86);
    // A freestanding wire rest holds both long skimmers above the worktop.
    tube(pair,pewter,[[-.142,-.009,-.055],[-.159,.248,.021],[-.156,.292,.016],[-.109,.292,.005],[.29,.274,-.093],[.333,.273,-.103],[.335,.23,-.11],[.336,-.009,-.11]],.006,6,false);
    for(let x of [-.142,.336])line(pair,dark,[x,-.009,-.192],[x,-.009,.028],.009,7);
    // A second lidded pot sits just inside the left-hand end of the counter.
    const g=group(N,-1.458,.902,.324);
    cyl(g,pewter,0,.101,0,.156,.158,.203);
    profile(g,steel,0,.198,0,[[0,.034],[.125,.021],[.16,.01],[.171,.005],[.17,0],[0,0]],22);
    ring(g,rim,0,.199,0,.165,.006,20);
    tube(g,dark,[[-.033,.224,0],[-.031,.258,0],[.03,.258,0],[.033,.224,0]],.008);
    for(let i of [-1,1])box(g,black,i*.174,.139,0,.047,.019,.081,.006);
  }
  function worktop(){
    // Dish the sheet metal itself where the rolled lip has been struck.
    const dents=[[-1.357,.015,.028],[-1.1,.021,.031],[-.762,.033,.013],[-.15,.011,.05],[.333,.014,.018],[.97,.022,.024],[1.288,.02,.024]];
    const depression=x=>dents.reduce((s,[u,d,r])=>s+d*Math.exp(-((u-x)**2)/(2*r*r)),0);
    const strip=new T.BoxGeometry(3.43,.078,.81,178,2,1),pos=strip.attributes.position;
    for(let i=0;i<pos.count;i++){
      if(pos.getZ(i)<.39)continue;
      const y=pos.getY(i),k=depression(pos.getX(i)),v=Math.max(0,y/.039);
      pos.setY(i,y-v*k*.32);pos.setZ(i,.405-k*(.07+.93*v));
    }
    strip.computeVertexNormals();mesh(N,steel,strip,0,.865,.459);
    const railpoints=Array.from({length:179},(_,i)=>{
      const x=i*(3.43/178)-1.715,k=depression(x);
      return [x,.898-.32*k,.867-k];
    });
    mesh(N,rim,sweep(railpoints,.0086,7));
    for(let x of [-1.715,1.715])ball(N,pewter,x,.898,.867,.006,.0086,.0086,7);
    box(N,pewter,0,.819,.857,3.39,.023,.035);
    for(let i=0;i<25;i++){
      const x=-1.652+i*.138;
      bolt(N,x,.848,.865-depression(x)*.07,.0072,i%5===0?oxide:pewter);
    }
    solid(N,0,.853,.46,3.433,.106,.835);
    for(const x of [-1.644,-.81,.006,.83,1.644]){
      for(const y of [.116,.46,.801])box(N,tin,x,y,.44,.036,.042,.74);
      for(const z of [.105,.805]){
        box(N,pewter,x,.416,z,.046,.824,.045,.005);
        cyl(N,iron,x,.023,z,.037,.042,.046,10);
        box(N,oxide,x,.099,z,.048,.032,.047);
        solid(N,x,.42,z,.049,.838,.055);
      }
    }
    box(N,tin,0,.132,.444,3.317,.034,.75);
    box(N,iron,0,.123,.821,3.31,.044,.025);
    solid(N,0,.132,.454,3.317,.04,.76);
    // The narrow strips of cabinetry are proper solids with perforated vents.
    for(let j=0;j<2;j++){
      const x=j?1.242:-1.234;
      box(N,dark,x,.48,.531,.793,.669,.514);
      box(N,jade,x,.479,.798,.775,.656,.038,.007);
      box(N,tin,x,.477,.822,.694,.523,.019);
      for(let i=0;i<10;i++){
        box(N,dark,x,.286+i*.039,.833,.568,.021,.005);
        box(N,pewter,x,.297+i*.039,.84,.565,.009,.013).rotation.x=-.42;
      }
      for(let u of [-1,1])for(let v of [-1,1])bolt(N,x+u*.327,.48+v*.227,.834,.009,oxide);
      solid(N,x,.484,.442,.802,.673,.8);
    }
    // Stock pots, utensils and a bundle of individually turned bamboo chopsticks.
    potAndStrainers();
    const chop=group(N,.816,.904,.557);
    hot('block',chop,{point:[0,.073,0]});
    cyl(chop,timber,0,.047,0,.222,.225,.094,43);
    ring(chop,iron,0,.024,0,.225,.0037,39);
    ring(chop,pewter,0,.074,0,.223,.0032,39);
    const endgrain=print(564,564,(c,a,b)=>{
      let tx=a*.41,ty=b*.63;
      for(let i=0;i<113;i++){
        let r=4+i*3.3;
        stroke(c,arcPoints(74,t=>[tx+r*(1+.041*sin(5*t)+.066*sin(3*t)) * cos(t),ty+.95*r*(1+.044*cos(2*t)+.039*sin(7*t))*sin(t)]),i%4?'rgba(100,57,23,.25)':'rgba(122,59,28,.45)',i%3?1.6:2.8);
      }
      for(let i=0;i<7;i++){
        let t=R()*TAU,u=R()*70+60;
        stroke(c,[[282+278*cos(t),282+278*sin(t)],[282+(254-u*.4)*cos(t+.04),282+(254-u*.4)*sin(t+.04)],[282+(256-u)*cos(t),282+(256-u)*sin(t)]],'#6f381f',2.1);
      }
      for(let i=0;i<376;i++){
        let x=110+R()*310,y=110+R()*310,t=(R()-.32)*2.95,r=R()*105+34;
        stroke(c,[[x,y],[x+r*cos(t),y+r*sin(t)]],i%2?'rgba(255,228,167,.26)':'rgba(68,35,9,.33)',between(.48,2.1));
      }
    },'#be8041','wood',1.35);
    mesh(chop,endgrain,new T.CircleGeometry(.2218,43),0,.0942,0).rotation.x=-PI/2;
    // Three spring onion stalks and the chopped ends on the block.
    const spring=[0x47722c,0x658d3c,0x35703b,0x95ac54,0xe0dda1].map(v=>mat(v,'fruit'));
    for(let i=0;i<3;i++){
      const z=.02-i*.022,j=group(chop,.014*i-.02,.094,z,-.326+.066*i);
      mesh(j,spring[i],sweep([[-.152,.005,-.011],[-.089,.006,-.006],[-.016,.007,-.009],[.042,.006,.001]],.0055,6,5));
      mesh(j,spring[(i+1)%3],sweep([[-.117,.004,.023-.008*i],[-.065,.008,.013],[-.016,.008,.003],[.049,.008,0]],.0046,5,5));
      const end=cyl(j,spring[3],.051,.007,0,.007,.008,.056,8);end.rotation.z=PI/2;
      const stalk=cyl(j,spring[4],.106,.008,0,.008,.007,.061,8);stalk.rotation.z=-PI/2;
      for(let k=-1;k<=1;k++)line(j,spring[4],[.135,.007,.002*k],[.144+R()*.012,.001,.009*k],.00083,4);
    }
    for(let i=0;i<26;i++){
      let u=between(-.091,.11),z=between(.066,.136);
      const tilt=R()**3*1.12;
      const o=ring(chop,pick(spring),u,.096+.0051*sin(tilt),z,.0052,.0019,8);
      o.rotation.x=tilt;o.rotation.y=R()*PI;
    }
    for(const [x,z,n] of [[1.36,.638,4],[1.55,.577,6],[1.455,.404,4],[-1.492,.649,3],[.45,.309,3]]){
      for(let i=0;i<n;i++){
        let b=bowl(N,x+between(-.005,.005),.904+i*.024,z,.084,.063,(i%2?cobalt:celadon),enamel,i<n-1);
        b.rotation.z=between(-.021,.021);
      }
    }
    const chopsticks=group(N,1.168,.904,.641);
    cyl(chopsticks,cinnabar,0,.067,0,.067,.052,.134,18);
    cyl(chopsticks,burgundy,0,.135,0,.062,.06,.003,18);
    ring(chopsticks,gold,0,.125,0,.067,.0027,18);
    for(let i=0;i<33;i++){
      const u=R()*TAU,k=.05*sqrt(R());
      line(chopsticks,i%3===0?cinnabar:bamboo,[k*cos(u),.1,k*sin(u)],[k*1.58*cos(u),.26+R()*.042,k*1.58*sin(u)],.0034,5);
    }
    const soy=mat(0x35291d,'ceramic'), jarLabels=['豉油','麻油','辣油','陳醋'].map((s,i)=>print(160,160,(c,a,b)=>{
      const col=[vermilion,sea,'#ffde89','#2e3337'][i];
      border(c,a,b,5,5,col);column(c,s,80,46,68,68,col);
    },['#f6e3b5','#d8d2a3','#8d2814','#d99c58'][i]));
    for(const [i,x,z] of [[0,.041,.273],[1,.14,.261],[2,.237,.25],[3,1.297,.21],[4,1.391,.201],[5,1.49,.216],[6,1.605,.225]]){
      const g=group(N,x,.904,z,R()*.5-.25);
      profile(g,i%3===1?jade:soy,0,0,0,[[0,.003],[.037,.003],[.041,.013],[.041,.126],[.035,.147],[.015,.167],[.014,.212],[0,.212]],12);
      cyl(g,i%2?cinnabar:paper,0,.212,0,.017,.017,.026,12);
      const slab=new T.CylinderGeometry(.0412,.0412,.088,16,1,true,-1.4,2.8);
      mesh(g,jarLabels[i%4],slab,0,.074,0);
    }
    solid(N,0,.994,.433,3.28,.179,.667);
  }
  function setDials(items,states,key) {
    const last=items.map(()=>-1);
    items.forEach(it=>dynamic(it));
    tick(()=>{
      const active=w.state.dials[key]||[];
      items.forEach((it,i)=>{
        let n=active[i]??0;
        if(last[i]!==n){it.material=states[n%states.length];last[i]=n}
      });
    });
  }
  // The square drive points away from the hand grip. Reuse the same
  // dimensions in the open drawer and in the winding mechanism.
  function windingHandle(crank){
    box(crank,oldBrass,0,0,0,.232,.036,.022,.005);
    face(crank,brass,-.107,0,0,.027,.039,14);
    box(crank,rim,-.107,0,-.058,.027,.027,.091,.002);
    face(crank,pewter,.107,0,.053,.013,.132,10);
    face(crank,red,.107,0,.076,.023,.088,14);
    for(let k of [-1,1])face(crank,gold,.107,0,.079+.044*k,.022,.009,12);
    face(crank,tin,.107,0,.13,.011,.009,9);
  }
  function counterMechanisms(){
    // The trowel hangs from its own nail, back in the open shelf aperture.
    const shelf=group(N,-.407,0,.641);
    box(shelf,aged,0,.415,-.126,.765,.528,.027);
    box(shelf,oldBrass,0,.353,-.118,.748,.02,.012);
    for(let i=-1;i<=1;i++){
      line(shelf,pewter,[i*.264,.594,-.126],[i*.264,.594,.037],.006);
      ball(shelf,tin,i*.264,.594,.038,.009,.009,.009,8);
      face(shelf,iron,i*.264,.594,-.11,.016,.007,12);
    }
    const t=group(shelf,.014,.439,.012);
    t.rotation.z=.09;
    hot('trowel',t,{point:[0,-.083,0],small:true});
    // A hollow, cupped blade, tapered ferrule and a turned wooden handle.
    const bladePos=[],uvs=[],indices=[],sections=[[-.063,.015],[-.077,.046],[-.108,.059],[-.179,.052],[-.232,.032],[-.267,.008],[-.273,.0006]];
    sections.forEach(([v,b],j)=>{
      for(let i=0;i<7;i++){
        const u=(i-3)/3;
        bladePos.push(u*b,v,u*u*b*.38+(j===6?.012:0));uvs.push(i/6,j/6);
        if(j>0&&i>0) {
          const n=j*7+i;
          indices.push(n-8,n-7,n,n-8,n,n-1);
          indices.push(n,n-7,n-8,n-1,n,n-8);
        }
      }
    });
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(bladePos,3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    // Faces are two-sided. Only wind once for the vertex normals.
    geom.setIndex(indices.filter((_,i)=>i%12>=6));geom.computeVertexNormals();
    mesh(t,mat(0xafb6ad,'steel',{side:T.DoubleSide}),geom);
    for(let i of [-1,1])tube(t,pewter,sections.map(([v,b],j)=>[i*b,v,b*.38+(j===6?.012:0)]),.0019,5,false);
    profile(t,timber,0,0,0,[[0,-.02],[.017,-.02],[.021,.002],[.018,.019],[.015,.069],[.021,.105],[.019,.119],[0,.119]],13);
    cyl(t,brass,0,-.021,0,.018,.014,.021,14);
    cyl(t,rim,0,-.057,0,.008,.009,.076,9);
    for(let z of [-.019,.019])bezel(t,brass,0,.095,z,.006,.0023,10);
    face(t,dark,0,.095,0,.004,.041,8);
    // A loop through the handle eye wraps over the head of the peg.
    tube(t,rattan,[[.002,.095,-.022],[-.012,.146,-.02],[-.008,.162,-.002],[.005,.164,.004],[.014,.145,.014],[0,.095,.021]],.0026,6);
    for(const v of [-.026,-.013])face(t,oldBrass,0,-.022,v*.65,.004,.002,7);
    const jar=group(N,-.679,.151,.635);
    profile(jar,celadon,0,0,0,[[0,0],[.061,0],[.082,.044],[.079,.141],[.055,.169],[.06,.175],[0,.18]],15);
    cyl(jar,tea,0,.185,0,.064,.064,.018,18);
    cyl(jar,walnut,0,.201,0,.017,.011,.023,11);
    ring(jar,cobalt,0,.141,0,.079,.0023,15);
    const salt=print(148,158,(c,a,b)=>{
      border(c,a,b,6,4,vermilion);title(c,'鹽',74,83,113,vermilion);
    },'#e8cf9c','paper',1.02);
    mesh(jar,salt,new T.CylinderGeometry(.081,.082,.076,9,1,true,-.464,.928),0,.085,0);
    const mug=group(N,-.161,.151,.691,-.31);
    hot('stall-mug',mug,{title:'Enamel mug',note:'Tea has stained the white enamel below the rim. A sliver of blue has chipped off the handle.'});
    profile(mug,enamel,0,0,0,[[0,0],[.048,0],[.051,.008],[.051,.115],[.048,.117],[.047,.011],[0,.01]],22);
    ring(mug,cobalt,0,.115,0,.051,.0032,21);
    ring(mug,mat(0x98724c,'ceramic'),0,.089,0,.047,.0018,20);
    tube(mug,cobalt,[[.05,.094,0],[.082,.088,0],[.084,.066,0],[.077,.037,0],[.05,.03,0]],.0065,7);
    ball(mug,oxide,.084,.064,0,.0069,.011,.0067,7);
    const peony=print(184,165,(c,a,b)=>{
      for(let i=0;i<8;i++){
        const t=i*PI/4;
        c.fillStyle=i%2?'#af2a1d':'#e85943';
        c.beginPath();c.ellipse(90+31*cos(t),68+31*sin(t),31,17,t,0,TAU);c.fill();
      }
      c.fillStyle='#ebbf4d';c.beginPath();c.arc(90,68,17,0,TAU);c.fill();
      for(const i of [-1,1]){
        c.fillStyle='#3d7548';c.beginPath();c.ellipse(90+47*i,116,36,13,-i*.53,0,TAU);c.fill();
      }
    },'#efe4c7','ceramic',.42);
    mesh(mug,peony,new T.CylinderGeometry(.0516,.0516,.077,12,1,true,-.85,1.7),0,.059,0);
    // Drawer carcass, separate side rails and the cavity beneath it.
    const frame=group(N,.419,.634,.512);
    for(let i of [-1,1]){
      box(frame,aged,i*.376,0,0,.023,.376,.645);
      box(frame,tin,i*.356,-.105,0,.018,.036,.618);
      solid(frame,i*.376,0,0,.026,.377,.645);
    }
    box(frame,aged,0,-.176,0,.747,.023,.64);
    box(frame,burgundy,0,0,-.305,.733,.36,.03);
    solid(frame,0,-.175,0,.756,.025,.64);
    const dr=group(frame,0,0,.325);
    hot('drawer',dr,{point:[0,.021,.05]});
    box(dr,red,0,0,0,.731,.334,.042,.01);
    box(dr,burgundy,0,.014,.023,.687,.243,.013);
    box(dr,cinnabar,0,.014,.031,.672,.231,.008);
    box(dr,walnut,0,-.128,-.253,.677,.028,.496);
    for(let i of [-1,1]){
      box(dr,walnut,.332*i,-.046,-.251,.019,.193,.486);
      box(dr,steel,.346*i,-.104,-.258,.009,.029,.47);
      box(dr,brass,0,.014+.127*i,.03,.688,.006,.01);
      box(dr,brass,.342*i,.014,.03,.006,.245,.011);
      for(let j of [-1,1])bolt(dr,i*.34,j*.145,.029,.0095,gold);
    }
    box(dr,tea,0,-.045,-.495,.683,.197,.016);
    const dialMat=[0xff368b,0xffaf1e,0x26d66d,0x2d91ff].map(tint=>mat(tint,'ceramic',{emissive:tint,emissiveIntensity:.28}));
    const symbolBand=print(1136,168,(c,a,b)=>{
      border(c,a,b,7,4,'#cca95d');
      [3,0,2,1].forEach((idx,i)=>symbol(c,idx,(i+.5)*a/4,b/2,82,'#fff3c6',6.7));
    },'#2d1e18','paint',.28);
    panel(dr,symbolBand,0,.081,.0354,.622,.092);
    const discs=[];
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.1555;
      face(dr,brass,x,-.034,.047,.055,.027,20);
      face(dr,dark,x,-.034,.064,.048,.016,20);
      bezel(dr,gold,x,-.034,.072,.046,.003,20);
      discs.push(face(dr,dialMat[0],x,-.034,.077,.037,.017,22));
      for(let j=-2;j<3;j++)bolt(dr,x+sin(j*.62)*.051,-.034+cos(j*.62)*.051,.064,.0036,oldBrass);
    }
    setDials(discs,dialMat,'drawer');
    tube(dr,gold,[[-.105,-.132,.026],[-.107,-.132,.065],[-.084,-.134,.084],[.084,-.134,.084],[.107,-.132,.065],[.105,-.132,.026]],.008,8);
    solid(dr,0,0,-.201,.73,.333,.56);
    motion('drawer',t=>{dr.position.z=.325+t*.454});
    const crank=group(hideUntil(dr,'drawer',.32),-.027,-.087,-.223,-.71);
    crank.rotation.x=.014;
    hot('crank',crank,{small:true});
    windingHandle(crank);
    // A compact row of cloth-wrapped flour sacks below the drawer.
    const sack=print(896,356,(c,a,b)=>{
      // The ink follows the creased cloth all the way round the package.
      for(let i=0;i<356;i+=3){
        c.fillStyle=i%2?'#85562829':'#fffadd36';c.fillRect(0,i,a,1);
      }
      for(let i=0;i<896;i+=2){
        c.fillStyle=i%4?'#80552924':'#fbf1c12a';c.fillRect(i,0,1,b);
      }
      for(const [x,color] of [[316,'#632e20'],[580,'#632e20'],[299,'#193e414b'],[601,'#193e414b']]){
        c.fillStyle=color;c.fillRect(x,34,4,b-50);
      }
      title(c,'金山牌',448,125,59,'#4e3120',ming,700);
      stroke(c,[[346,159],[550,159]],'#7a3b27',4);
      title(c,'麵粉',448,205,93,'#8f2416',brush);
      title(c,'五 斤',448,269,38,'#553722',ming);
      for(let i=0;i<680;i++){
        c.fillStyle=i%2?'#57453324':'#d1c2958f';
        c.fillRect(between(290,611),between(41,290),R()*4+1,R()*3+.5);
      }
    },'#c3b994','cloth',1.23);
    for(let i=0;i<3;i++){
      const u=group(N,.171+i*.225,.149,.6+[0,.041,-.017][i],[-.18,.122,.29][i]);
      u.scale.y=[.975,.903,.997][i];
      const n=23,verts=[],uv=[],indices=[];
      const layers=[[0,.001],[0,.076],[.009,.092],[.031,.103],[.056,.109],[.13,.111],[.167,.101],[.193,.081],[.211,.059],[.223,.03],[.232,.029],[.255,.052],[.271,.054],[.266,.033],[.239,.001]];
      for(let j=0;j<layers.length;j++){
        const [h,r]=layers[j];
        for(let k=0;k<=n;k++){
          const a=TAU*(k/n-.5),idx=verts.length/3;
          const shoulder=Math.max(0,(h-.12)/.15);
          const fold=.051*sin(a*3+i+h*14)+(.042+.188*shoulder)*sin(a*8-i+.46*sin(h*35));
          const x=.985*r*sin(a)*(1+fold)+(i-1)*shoulder*.025;
          const z=r*cos(a)*(1.22+.93*fold)+.013*shoulder;
          verts.push(x,h+(j>1?.004+.009*shoulder:0)*sin(3*a-h*35+i),z);uv.push(k/n,h/.28);
          if(j&&k)indices.push(idx-n-2,idx-n-1,idx,idx-n-2,idx,idx-1);
        }
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
      mesh(u,sack,geo);
      const neck=group(u,(i-1)*.017,.226,.009);
      for(let j=0;j<2;j++)ring(neck,tea,0,j*.005,0,.035,.0035,12).scale.z=1.17;
      tube(neck,rattan,[[.012,.003,.04],[.034,.012,.043],[.035,.001,.049],[.011,0,.041],[.033,-.033,.071]],.0024,5);
    }
  }
  function makeAltar(){
    const g=group(W,.01,0,0);
    hot('altar',g,{point:[0,1.08,.39],reach:2.15});
    const base=mat(0x722517,'lacquer');
    box(g,burgundy,0,.327,.237,.943,.591,.403,.014);
    for(const i of [-1,1]){
      box(g,aged,i*.42,.316,.433,.083,.631,.12,.011);
      box(g,brass,i*.42,.059,.433,.089,.038,.126);
      box(g,red,i*.216,.324,.449,.367,.456,.029,.007);
      box(g,base,i*.216,.324,.471,.312,.388,.018,.004);
      for(const j of [-1,1]){
        box(g,brass,i*.216,.326+j*.198,.48,.319,.006,.005);
        box(g,brass,i*.216+j*.154,.326,.48,.006,.398,.005);
      }
      face(g,oldBrass,.063*i,.38,.49,.032,.018,14);
      bezel(g,brass,.063*i,.362,.502,.027,.004,16);
      const motif=group(g,i*.216,.309,.49);
      motif.rotation.z=PI*.25;
      box(motif,burgundy,0,0,0,.16,.16,.012);
      for(let v of [-1,1]){
        box(motif,brass,0,.081*v,.007,.17,.008,.011);
        box(motif,brass,.081*v,0,.007,.008,.17,.011);
      }
      bezel(motif,oldBrass,0,0,.01,.063,.007,15);
      for(let j=0;j<5;j++){
        let a=TAU*j/5;
        ball(motif,brass,cos(a)*.029,sin(a)*.029,.014,.02,.02,.007,6);
      }
    }
    for(let [y,z,b,h,d,m] of [[.066,.239,1.012,.068,.497,base],[.124,.245,.993,.042,.487,red],[.567,.267,.991,.064,.523,base],[.607,.281,1.074,.04,.56,red],[.629,.281,1.08,.009,.564,brass],[.656,.287,1.105,.049,.576,red]]){
      box(g,m,0,y,z,b,h,d,.004);
    }
    solid(g,0,.341,.283,1.081,.681,.568);
    // The earth-god tablet and paired couplets are in a deep timber niche.
    box(g,burgundy,0,1.162,.058,1.017,.98,.081);
    for(const i of [-1,1]){
      box(g,base,i*.467,1.16,.2,.054,.939,.325);
      for(let j=0;j<5;j++)box(g,red,.438*i,1.012+j*.075,.203,.028,.027,.301);
      cyl(g,red,i*.435,1.126,.361,.035,.036,.852,14);
      for(const y of [.725,.769,1.451,1.51]){
        cyl(g,brass,i*.435,y,.361,.049,.049,.022,13);
        ring(g,gold,i*.435,y+.014,.361,.041,.005,13);
      }
      // Vertical carved scrolls, reading from the viewer's right.
      tablet(g,.221*i,1.156,.113,.119,.684,i>0?'門迎百福':'戶納千祥','#781b0e',goldLeaf);
      tube(g,brass,[[i*.399,.81,.35],[i*.369,.885,.351],[i*.38,.934,.351],[i*.408,.94,.351]],.009,6);
      tube(g,brass,[[i*.4,1.461,.365],[i*.335,1.418,.365],[i*.291,1.434,.365],[i*.322,1.477,.365]],.012,6);
    }
    box(g,brass,0,1.111,.131,.28,.84,.034,.009);
    tablet(g,0,1.117,.164,.262,.819,'門口土地財神','#ae2115','#ffcf62');
    for(const [y,a,b,m] of [[1.511,1.019,.043,red],[1.537,1.1,.017,brass],[1.558,1.136,.032,base],[1.597,1.174,.057,cinnabar],[1.631,1.204,.012,gold]]){
      box(g,m,0,y,.21,a,b,.439,.005);
    }
    // Tiered crown with brackets, curving ridge and gold acroteria.
    for(const i of [-1,1]){
      for(let j=0;j<4;j++){
        box(g,j%2?gold:base,i*(.461+.017*j),1.456+j*.027,.377,.093+j*.017,.026,.116);
      }
      for(const z of [.062,.417]){
        tube(g,red,[[0,1.682,z],[.33*i,1.657,z],[.56*i,1.678,z],[.638*i,1.769,z],[.586*i,1.783,z]],.031,8);
        tube(g,brass,[[0,1.701,z+.023],[.32*i,1.684,z+.023],[.546*i,1.7,z+.023],[.631*i,1.765,z+.023]],.008);
      }
      ball(g,gold,i*.576,1.798,.419,.023,.027,.023,8);
    }
    for(let j=-8;j<=8;j++)line(g,j%2?red:burgundy,[j*.066,1.655+.02*abs(j)/8,.062],[j*.066,1.644+.02*abs(j)/8,.402],.031,8);
    solid(g,0,1.176,.197,1.061,1.001,.424);
    const pl=group(W,.01,1.907,.085);
    hot('plaque',pl,{point:[0,0,.05],reach:2.35});
    box(pl,walnut,0,0,0,1.139,.311,.069,.012);
    tablet(pl,0,0,.038,1.012,.26,'神正德福','#411f18','#f1bb57',false);
    for(let i of [-1,1]){
      box(pl,brass,0,i*.143,.039,1.124,.011,.016);
      box(pl,brass,i*.556,0,.039,.011,.292,.016);
      for(let j=-1;j<=1;j++)bezel(pl,brass,.533*i,.079*j,.044,.014,.005,9);
      line(W,oldBrass,[.378*i,2.058,.073],[.26*i,2.141,.046],.004);
      bolt(W,.26*i,2.148,.046,.011);
    }
    // Small red glass votives. The light source sits above a turned brass foot.
    const glassRed=mat(0xd6180e,'ceramic',{emissive:0xf4260e,emissiveIntensity:1.05,roughness:.2});
    const filament=mat(0xffd195,'plain',{emissive:0xff6b21,emissiveIntensity:3});
    for(const i of [-1,1]){
      const u=group(g,.355*i,.682,.322);
      profile(u,brass,0,0,0,[[0,0],[.061,0],[.069,.011],[.06,.026],[.035,.033],[.019,.084],[.024,.212],[.043,.235],[.044,.26],[.061,.274],[.061,.295],[0,.295]],14);
      profile(u,glassRed,0,.293,0,[[0,0],[.051,.004],[.073,.03],[.075,.068],[.062,.098],[.019,.123],[0,.124]],16);
      for(let j=0;j<11;j++){
        let t=TAU*j/11;
        ball(u,glassRed,.054*cos(t),.342,.054*sin(t),.019,.049,.019,6);
      }
      ring(u,gold,0,.297,0,.066,.006,16);
      ball(u,filament,0,.422,0,.018,.036,.018,9);
      fx('glow',u,0,.398,.029,.331,0xff662e);
    }
    const burner=group(g,0,.681,.337);
    profile(burner,brass,0,0,0,[[0,.017],[.064,.017],[.102,.038],[.11,.067],[.091,.106],[.095,.118],[.1,.124],[.101,.132],[.09,.132],[.085,.099],[0,.096]],28);
    for(const i of [-1,1]){
      tube(burner,brass,[[i*.098,.052,0],[i*.138,.074,0],[i*.153,.116,0],[i*.133,.15,0],[i*.109,.147,0],[i*.105,.112,0]],.009,6);
      ring(burner,gold,0,.087+i*.018,0,.102-i*.007,.0035,24);
    }
    for(let i=0;i<3;i++) {
      const u=i*TAU/3+PI/2;
      ball(burner,oldBrass,.059*cos(u),.019,.059*sin(u),.017,.023,.017,8);
    }
    cyl(burner,ash,0,.112,0,.089,.081,.019,22);
    for(let i=0;i<64;i++){
      const a=R()*TAU,r=between(.108,.171),k=between(.0008,.0045);
      ball(burner,i%4?ash:dark,r*cos(a),.0017,r*sin(a),k,k*.56,k,5);
    }
    for(let i=0;i<8;i++){
      let x=between(-.049,.049),z=between(-.035,.035),k=i<3?between(.346,.389):between(.135,.182);
      line(burner,i<3?tea:red,[x,.116,z],[x*1.63,k,z*1.26],.0027,6);
      if(i<3){
        line(burner,ash,[x*1.61,k-.018,z*1.24],[1.63*x,k,1.26*z],.0035,5);
        ball(burner,filament,x*1.63,k,z*1.26,.0038,.004,.0038,6);
        if(i<2)fx('smoke',burner,x*1.63,k,z*1.26,.64);
      }
    }
    const oranges=group(g,0,.681,.376);
    hot('oranges',oranges,{point:[.252,.071,.008],small:true});
    const peel=[mat(0xff961a,'fruit'),mat(0xf67b17,'fruit')];
    for(let i of [-1,1]){
      bowl(oranges,.252*i,0,.019,.095,.027,celadon);
      for(const [x,y,z] of [[-.04,.059,-.004],[.04,.059,-.004],[0,.058,.055],[.001,.122,.025]]){
        const o=group(oranges,i*.252+x,y,z,between(-2,2));
        ball(o,pick(peel),0,0,0,.044,.038,.043,11);
        ball(o,jade,0,.037,0,.009,.004,.009,6);
        if(y>.09){
          ball(o,celadon,.019,.043,.011,.024,.004,.011,8).rotation.z=.249;
          cyl(o,walnut,0,.042,0,.003,.003,.014,5);
        }
      }
    }
    // Purpose-made carved tiles. The white tile has a dark inset to keep its
    // fourth paint colour distinct from the natural ivory of the tile blank.
    box(g,burgundy,0,.689,.548,.472,.027,.093,.005);
    box(g,gold,0,.699,.587,.472,.005,.005);
    const pipM=[mat(0xb91f16,'paint'),mat(0x00964a,'paint'),mat(0x184baa,'paint'),mat(0xfffcf1,'ceramic')];
    const marks=[[[0,1],[0,-1]], [[-1,1],[1,1],[-1,-1],[1,-1]], [[0,0]], [[-.75,.99],[0,0],[.75,-.99]]];
    for(let i=0;i<4;i++){
      const tile=group(g,(i-1.5)*.104,.753,.551);
      tile.rotation.x=-.156;
      hot('tile'+i,tile,{small:true,point:[0,0,.025]});
      box(tile,jade,0,0,-.009,.069,.097,.018,.005);
      box(tile,bone,0,0,.009,.069,.097,.03,.005);
      for(let [u,v] of marks[i]){
        const r=i===2?.024:i===3?.0107:.012,x=u*.0148,y=v*.026;
        face(tile,i===3?dark:pipM[i],x,y,.0244,r,.0012,16);
        bezel(tile,i===3?pipM[i]:bone,x,y,.025,r*.723,r*.096,14);
        face(tile,i===3?pipM[i]:bone,x,y,.0258,r*.364,.0016,10);
        if(i===2)for(let j=0;j<7;j++)face(tile,red,sin(TAU*j/7)*.012,cos(TAU*j/7)*.012,.026,.0023,.001,7);
      }
      motion('tile'+i,t=>{tile.position.z=.551-.036*t;tile.position.y=.753-.008*t});
    }
  }
  function lottery(){
    const ticket=group(W,.946,1.205,.059);ticket.rotation.z=-.065;
    hot('ticket',ticket,{small:true,point:[0,0,.012]});
    const stock=print(678,1024,(c,a,b)=>{
      border(c,a,b,20,3,vermilion);border(c,a,b,26,1.75,vermilion);
      title(c,'六 合 彩',a/2,95,97,vermilion,brush,700);
      title(c,'M A R K   S I X',a/2,171,39,vermilion,typeset,700);
      stroke(c,[[41,205],[a-41,205]],vermilion,4);
      title(c,'香 港 獎 券 管 理 局',a/2,241,43,ink,ming);
      title(c,'HONG KONG LOTTERIES BOARD',a/2,286,29,ink,typeset,700);
      title(c,'6 / 42         06.10.87',a/2,351,36,ink,typeset,700);
      for(let i=0;i<6;i++){
        const n=[1,2,3,4,15,23][i],x=101+i*95;
        title(c,String(n).padStart(2,'0'),x,448,61,ink,typeset,700);
        if(i<4)stroke(c,arcPoints(42,t=>[x+cos(t)*(44+2*cos(5*t)),447+sin(t)*52+3*cos(t)],-.46,6.4),'#284576',6);
      }
      stroke(c,[[84,535],[173,541],[289,531],[400,538],[379,516],[400,538],[365,552]],'#284576',8);
      for(let j=0;j<3;j++)for(let i=0;i<14;i++){
        c.strokeStyle=vermilion;c.lineWidth=1.8;c.strokeRect(54+41*i,613+j*49,37,44);
        title(c,String(1+i+j*14),73+41*i,636+49*j,23,vermilion,typeset,700);
      }
      title(c,'每注貳元       HK$ 2.00',a/2,826,39,ink,ming,700);
      stroke(c,[[46,876],[a-46,876]],vermilion,2);
      title(c,'C  47295    2640   87811',a/2,913,33,ink,typeset);
      title(c,'請保存彩票',a/2,962,27,vermilion,ming);
      c.fillStyle='rgba(86,44,19,.14)';c.fillRect(28,575,a-56,10);c.fillRect(425,26,4,b-52);
    },'#f3e3bd','paper',.75);
    // The crease extends through the stock. The lower corner lifts away
    // from the notices underneath it and the reverse is unprinted.
    const slip=new T.PlaneGeometry(.207,.314,18,23),pos=slip.attributes.position;
    for(let i=0;i<pos.count;i++){
      let x=pos.getX(i),y=pos.getY(i),v=(.157-y)/.314;
      let fold=Math.max(0,-x-y-.195);
      pos.setXYZ(i,x+4*fold*fold,y+4*fold*fold,.001+v*v*(.003+.003*cos(x*51))+5*fold*fold+.0017*Math.exp(-((x-.025)**2)/.000028));
    }
    slip.computeVertexNormals();
    const back=mat(0xe2c897,'paper',{side:T.BackSide});
    mesh(ticket,stock,slip);
    mesh(ticket,back,slip,0,0,-.00035);
    face(W,brass,.953,1.353,.056,.005,.034,8);
    ball(W,cinnabar,.953,1.353,.073,.011,.011,.012,8);
    // The wall under the slip is a pin board salvaged from a tea chest.
    box(W,aged,.962,1.246,.021,.536,.633,.029);
    box(W,timber,.962,1.246,.038,.5,.597,.009);
    for(let j=0;j<2;j++){
      const g=group(W,.847+j*.23,1.343,.043+j*.0026);g.rotation.z=j?-.078:.087;
      const ad=print(266,428,(c,w,h)=>{
        border(c,w,h,9,4,ink);title(c,j?'啟事':'招租',133,67,93,j?sea:vermilion);
        for(let k=0;k<3;k++)column(c,(j?['廣收舊貨','上門估價','現金交易']:['雅房一間','水電齊備','即租即住'])[2-k],67+k*67,164,62,53,ink,ming);
      },j?'#dac8ad':'#e5af7f');
      panel(g,ad,0,0,.001,.219,.344);
      face(g,tin,0,.15,.003,.005,.006,7);
    }
  }
  // The two guardians share the same carved proportions. The taller one
  // holds a brocade ball under its right forepaw. Its companion is a cub.
  function guardian(p,x,y,z,sc=1,cub=false){
    const g=group(p,x,y,z);
    g.scale.setScalar(sc);g.rotation.y=cub?-.16:.1;
    const body=(x,y,z,a,b,c,m=stone,n=10)=>ball(g,m,x,y,z,a,b,c,n);
    const curl=(x,y,z,r,s=1,rz=0)=>{
      let c=group(g,x,y,z);c.rotation.z=rz;
      ball(c,greyStone,0,0,-.001,r*1.05,r*1.03,r*.65,7);
      mesh(c,stone,sweep(arcPoints(10,(t,u)=>[s*r*(1-u*.82)*cos(t),r*(1-u*.82)*sin(t),r*(.27+u*.43)],-.8,6.72),r*.201,5,13));
    };
    body(0,.126,-.032,.135,.132,.143,greyStone);
    body(0,.182,.013,.121,.14,.121,stone);
    body(0,.209,.082,.081,.104,.07,stone);
    for(let i of [-1,1]){
      body(i*.087,.08,-.055,.081,.078,.094,stone);
      body(i*.089,.038,-.09,.064,.039,.077,greyStone);
      let raised=!cub&&i<0;
      const y=raised?.111:.034;
      line(g,stone,[i*.063,.216,.054],[i*.093,y,.108],.043,9);
      body(i*.094,y,.14,.054,.037,.06);
      for(let j=-1;j<=1;j++){
        body(i*.094+j*.03,y-.008,.176-.009*abs(j),.018,.022,.029,stone,7);
        body(i*.094+j*.03,y-.008,.196-.009*abs(j),.009,.012,.011,greyStone,6);
      }
      if(raised){
        body(i*.094,.045,.142,.054,.052,.054,greyStone,12);
        for(let k=0;k<3;k++){
          const o=ring(g,stone,i*.094,.045,.142,.053,.0028,13);
          o.rotation.x=k*1.0472;
        }
        bezel(g,stone,i*.094,.045,.19,.021,.0038,11);
      }
      tube(g,stone,[[i*.107,.13,-.007],[i*.145,.169,-.037],[i*.149,.186,-.078],[i*.133,.164,-.113]],.012,5);
    }
    tube(g,greyStone,[[.051,.062,-.147],[.109,.129,-.18],[.104,.218,-.149],[.059,.242,-.154],[.03,.216,-.164]],.023,6);
    ring(g,shadowStone,0,.208,.03,.116,.014,19);
    ring(g,stone,0,.222,.046,.116,.009,19);
    bezel(g,greyStone,0,.18,.146,.029,.006,13);
    body(0,.169,.151,.022,.023,.02,shadowStone,8);
    // Carved brow, muzzle, mouth and facial planes.
    body(0,.322,.026,.143,.128,.119,greyStone,14);
    body(0,.337,.075,.119,.113,.109,stone,13);
    body(0,.288,.15,.085,.052,.058,shadowStone);
    body(0,.264,.154,.083,.032,.05,stone);
    body(0,.292,.198,.063,.028,.012,dark);
    for(let j=-2;j<=2;j++)body(j*.016,.282,.206-.002*abs(j),.008,.008,.005,stone,6);
    for(let i of [-1,1]){
      body(i*.104,.398,-.014,.057,.073,.033,greyStone).rotation.z=i*-.538;
      body(i*.114,.4,.014,.033,.044,.016,shadowStone).rotation.z=i*-.58;
      body(i*.068,.358,.154,.043,.038,.023,shadowStone);
      body(i*.065,.358,.17,.031,.029,.024);
      body(i*.06,.361,.19,.013,.015,.008,shadowStone,8);
      body(i*.054,.366,.196,.004,.005,.003,stone,5);
      tube(g,stone,[[i*.028,.375,.17],[i*.046,.399,.17],[i*.079,.397,.153],[i*.104,.382,.14],[i*.119,.403,.121]],.014,7);
      body(i*.035,.319,.186,.046,.031,.032);
      body(i*.074,.318,.162,.039,.027,.029,stone,8);
      tube(g,stone,[[i*.036,.318,.207],[i*.071,.317,.205],[i*.09,.337,.184],[i*.113,.334,.174]],.008,6);
      if(!cub)cyl(g,stone,i*.048,.299,.213,.008,.002,.023,7);
      curl(i*.121,.316,.109,.033,i,.28*i);
      curl(i*.101,.262,.112,.03,-i,-.84*i);
      for(let j=0;j<4;j++){
        const a=.44+j*.48;
        let q=group(g,0,.337,.026);
        const r=.132;
        ball(q,greyStone,i*r*sin(a),r*cos(a),-.045,.041,.044,.044,7);
      }
    }
    body(0,.337,.208,.039,.022,.024,shadowStone);
    body(0,.365,.172,.025,.044,.023,greyStone);
    for(let i=-3;i<=3;i++){
      const a=i*.381;
      curl(.137*sin(a),.319+.125*cos(a),.082-.01*abs(i),.033,(i%2===0?1:-1),-a);
    }
    for(let i=-2;i<=2;i++)body(.031*i,.251,.139-.004*i*i,.025,.035,.024,greyStone,8);
    return g;
  }
  function medallion(parent,dragon,x,y,z){
    const g=group(parent,x,y,z);
    const main=dragon?gold:mat(0xe1a461,'brass');
    face(g,brass,0,0,0,.084,.017,34);
    face(g,oldBrass,0,0,.009,.075,.004,34);
    bezel(g,main,0,0,.011,.078,.005,32);
    bezel(g,main,0,0,.012,.066,.0022,32);
    for(let j=0;j<16;j++){
      const u=TAU*j/16;
      face(g,brass,cos(u)*.072,sin(u)*.072,.013,.0024,.0028,6);
    }
    const relief=(a,b,m=main,z=.015)=>mesh(g,m,sweep(a.map(([u,v])=>[u*.001,v*.001,z]),b*.001,6,(a.length-1)*2));
    if(dragon){
      relief([[-25,32],[-3,37],[22,26],[31,7],[15,-4],[-9,-1],[-34,-15],[-28,-34],[-6,-42],[17,-36],[37,-21],[44,-5]],6.1);
      relief([[-26,39],[-42,27],[-21,27],[-4,32],[-4,17],[-22,11],[-30,15]],3.4);
      relief([[-13,42],[-9,55],[4,58]],2.5);relief([[-5,39],[6,50],[20,49]],2.7);
      relief([[-27,26],[-36,15],[-47,17],[-48,28]],1.6);
      relief([[17,24],[38,27],[51,18]],3.2);relief([[4,-4],[-8,-26],[-23,-23]],3.2);
      for(let i=-1;i<=1;i++)relief([[39,26],[45,26+i*7],[47,28+i*8]],1.5);
      for(let j=0;j<7;j++)relief([[1-5*j,-37+j*j*.48],[4-5*j,-44+j*j*.48],[6-5*j,-38+j*j*.48]],1.8,brass,.02);
      face(g,dark,-.021,.034,.021,.0032,.002,7);
      face(g,main,-.046,-.001,.017,.0065,.007,10);
    }else{
      relief([[43,24],[27,38],[10,26],[6,5],[-2,-17],[-12,-25],[-23,-24]],5.2);
      relief([[9,6],[-12,34],[-36,45],[-27,24],[-39,26],[-25,7],[-39,8],[-22,-8],[-8,-9],[-1,-21]],3.4);
      for(let i=0;i<3;i++)relief([[-32,32-i*17],[-20,24-i*15],[-5,3-i*8]],1.8);
      relief([[-9,-21],[-29,-28],[-44,-20],[-45,-5]],2.7);
      relief([[-7,-16],[.8,-34],[23,-42],[39,-32],[34,-23],[25,-28]],3.4);
      relief([[1,-11],[16,-27],[38,-16],[50,0],[44,9],[36,4]],2.7);
      relief([[-19,-26],[-24,-44],[-12,-52],[4,-52]],2.8);
      for(let i=0;i<3;i++)relief([[22,33],[12-i*5,46+i*3],[4-i*7,44+i*4]],1.9);
      face(g,dark,.029,.032,.021,.0027,.003,7);
    }
    const reverse=print(285,285,(c,a,b)=>title(c,dragon?'龍':'鳳',a/2,b*.533,206,'#fce7a9'), '#795220','brass',.4);
    mesh(g,reverse,new T.CircleGeometry(.062,24),0,0,-.0088).rotation.y=PI;
    bezel(g,gold,0,0,-.009,.067,.0029,22);
    return g;
  }
  function pedestals(){
    for(const primary of [true,false]){
      const id=primary?'lionA':'lionB';
      const p=group(primary?W:E,primary?-1.16:1.22,0,.309);
      hot(id,p,{point:[0,.818,.17]});
      for(const [y,a,h,m] of [[.052,.56,.104,greyStone],[.119,.511,.043,stone],[.151,.457,.03,shadowStone],[.372,.426,.416,greyStone],[.585,.459,.05,stone],[.629,.526,.041,shadowStone],[.654,.56,.037,stone]]){
        box(p,m,0,y,0,a,h,a*.915,.007);
      }
      for(let i of [-1,1]){
        for(let j of [-1,1]){
          box(p,stone,.186*i,.36,.184*j,.044,.426,.049,.009);
          cyl(p,oldBrass,.152*i,.671,.131*j,.021,.023,.014,10);
        }
      }
      box(p,shadowStone,0,.38,.197,.284,.318,.015);
      const ins=print(359,376,(c,a,b)=>{
        border(c,a,b,12,7,'#a49573');border(c,a,b,23,2,'#a49573');
        title(c,primary?'守':'護',a/2,b*.537,230,'#c9b990');
      },'#716855','stone',.46);
      panel(p,ins,0,.38,.205,.283,.317);
      const lift=group(p,0,.676,0);dynamic(lift);
      box(lift,greyStone,0,.026,0,.473,.055,.432,.006);
      box(lift,shadowStone,0,.002,0,.388,.021,.355,.005);
      for(let i of [-1,1])for(let j of [-1,1])cyl(lift,oldBrass,i*.152,-.13,.131*j,.014,.014,.272,9);
      if(primary)guardian(lift,0,.055,-.008,1.024);
      if(!primary){
        ring(lift,oldBrass,0,.058,0,.125,.005,22);
        const seat=hideUntil(lift,'cubPlaced',0);
        guardian(seat,0,.055,0,.638,true);
        solid(seat,0,.204,0,.217,.299,.258);
      }
      motion(id,t=>{lift.position.y=.676+.262*t});
      solid(p,0,.35,0,.541,.703,.512);solid(lift,0,.027,0,.474,.057,.433);
      if(primary)solid(lift,0,.29,-.005,.337,.473,.397);
      const hide=hideUntil(p,id,.28);
      if(primary){
        const key=group(hide,0,.68,.102);
        key.rotation.x=-PI/2;key.rotation.z=-.275;
        hot('cabinetKey',key,{small:true});
        bezel(key,gold,-.057,0,0,.031,.0066,16);
        bezel(key,brass,-.057,0,.004,.021,.0027,14);
        line(key,brass,[-.029,0,0],[.091,0,0],.0064);
        line(key,gold,[.036,0,0],[.04,0,0],.009);
        for(let j=0;j<3;j++)box(key,gold,.055+j*.016,-.007,0,.011,.023+j*.004,.009);
        ring(hide,oldBrass,0,.676,.103,.097,.0025,20);
      }else{
        const coin=medallion(hide,false,0,.685,.085);
        coin.rotation.x=-PI/2;
        hot('phoenix',coin,{small:true});
      }
    }
  }
  function phase(c,n,x,y,r){
    c.fillStyle=sea;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    if(n){
      c.fillStyle='#fff2b7';c.beginPath();
      if(n===2)c.arc(x,y,r*.94,0,TAU);
      else c.arc(x,y,r*.948,n===1?-PI/2:PI/2,n===1?PI/2:PI*1.5);
      c.closePath();c.fill();
    }
    c.strokeStyle=ink;c.lineWidth=Math.max(1,r*.06);c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
  }
  function calendar(){
    const g=group(E,-.693,1.37,.067);
    hot('calendar',g,{point:[0,-.061,.028]});
    g.rotation.z=.025;
    const cal=print(800,1110,(c,a,b)=>{
      const rust='#bd2b17';
      border(c,a,b,12,4,sea);border(c,a,b,21,1.8,sea);
      c.fillStyle=sea;c.fillRect(24,21,a-48,127);
      title(c,'一 九 八 七 年',400,83,94,'#ffedc7',brush);
      title(c,'十月',149,225,109,rust);
      title(c,'星期三',607,224,99,sea);
      stroke(c,[[48,287],[752,287]],sea,3.8);
      title(c,'7',394,532,498,rust,'Georgia,"Times New Roman",serif',700);
      column(c,'中秋佳節',120,376,105,108,rust);
      column(c,'八月十五',679,376,105,106,ink);
      title(c,'丁 卯 年',398,811,56,sea,ming,700);
      stroke(c,[[46,854],[754,854]],sea,2.4);
      for(let i=0;i<4;i++){
        const x=138+i*174;
        phase(c,[2,3,0,1][i],x,925,54);
        title(c,['7 日','15 日','23 日','30 日'][i],x,1025,54,ink,ming,700);
      }
      c.fillStyle='rgba(112,49,13,.11)';c.fillRect(24,759,752,5);
    },'#f4e2b5','paper',.95,{side:T.DoubleSide});
    box(g,timber,0,.016,-.036,.468,.662,.02);
    box(g,paper,0,.003,-.011,.423,.592,.022);
    // A real, ragged tear across the paper, with a curled bottom corner.
    const ge=new T.PlaneGeometry(.426,.59,44,12),pos=ge.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      let lift=Math.max(0,(x-y)-.366),tear=y<-.28?R()*.009+Math.max(.014-x*.073,0)*.12:0;
      pos.setXYZ(i,x-.31*lift*lift,y+tear+1.35*lift*lift,.0025+.006*(.24-y)+2.1*lift*lift+.002*sin(.56+x*38)*(.315-y));
    }
    ge.computeVertexNormals();mesh(g,cal,ge);
    box(g,red,0,.307,.014,.466,.046,.028,.003);
    for(let i=-4;i<=4;i++)bezel(g,oldBrass,i*.043,.296,.024,.009,.0023,8);
    tube(g,rattan,[[-.134,.322,-.016],[0,.441,-.042],[.134,.322,-.016]],.0035,6,false);
    face(g,dark,0,.442,-.039,.009,.037,10);
    solid(g,0,.015,-.025,.469,.676,.076);
  }
  function plasterMechanism(){
    const g=group(E,-1.27,1.416,.004);
    const a=.571,b=.404;
    // Physical chipped plaster mounted to a rail in front of a moon-phase lock.
    box(g,iron,0,0,.02,a-.036,b-.034,.039);
    box(g,oldBrass,0,0,.038,a-.063,b-.09,.009);
    box(g,aged,0,0,.043,a-.086,b-.115,.008);
    for(let i of [-1,1]) {
      box(g,iron,0,.174*i,.044,.553,.013,.011);
      bolt(g,i*.225,.139,.047,.006);
      bolt(g,i*.225,-.139,.047,.006);
    }
    const mechanism=hideUntil(g,'plaster',.24);
    const lock=group(mechanism,0,0,.05);
    hot('moonLock',lock,{point:[0,0,.035]});
    const wheels=[],phaseM=Array.from({length:4},(_,n)=>print(152,152,c=>phase(c,n,76,76,74),'#876329','ceramic',.075));
    for(let i=0;i<4;i++) {
      const x=(i-1.5)*.113;
      face(lock,brass,x,0,0,.055,.019,18);
      bezel(lock,gold,x,0,.01,.049,.003,19);
      wheels.push(mesh(lock,phaseM[0],new T.CircleGeometry(.046,24),x,0,.0106));
      bolt(lock,x,-.079,.003,.006,gold);
      face(lock,brass,x,.074,.003,.004,.01,7);
    }
    setDials(wheels,phaseM,'moonLock');
    const loose=group(g,0,0,.075);
    hot('plaster',loose,{point:[0,0,.033]});
    const crumble=print(782,578,(c,w,h)=>{
      // Three exposed paint layers, with the long structural split picked out.
      const coast=(x,y,r,tint)=>{
        let points=arcPoints(28,t=>[x+r*(.7+R()*.49)*cos(t),y+r*(.63+R()*.68)*sin(t)]);
        c.fillStyle=tint;c.beginPath();points.forEach(([u,v])=>c.lineTo(u,v));c.closePath();c.fill();
      };
      for(let i=0;i<26;i++){
        let t=between(0,TAU),x=391+cos(t)*368,y=289+sin(t)*289,r=R()**3*134+8;
        coast(x,y,r,'#e1ba9b');coast(x,y,r*.57,'#968875');coast(x,y,r*.41,'#544d3f');
      }
      const crack=(x,y,dx,dy,n,width,depth)=>{
        const path=[[x,y]];
        for(let j=0;j<n;j++){
          x+=dx+between(-14,14);y+=dy+between(-14,14);path.push([x,y]);
          if(j%7===4&&depth)crack(x,y,dy*.64,dx*.42,6+R()*6,width*.46,depth-1);
          if(R()<.27)coast(x,y,R()*8,'#675f50');
        }
        stroke(c,path.map(([u,v])=>[u-3,v+2]),'#e3d5aa',width+1);
        stroke(c,path,'#383832',width);
      };
      crack(187,-19,6.2,13,28,6,2);crack(459,632,2,-15,28,5,2);crack(8,421,14,-3,25,4,1);
      for(let j=0;j<690;j++){
        const x=R()*w,y=R()*h;c.fillStyle='rgba(68,56,44,.09)';c.fillRect(x,y,between(1,7),between(1,8));
      }
    },'#b7b89a','concrete',1.23);
    box(loose,mat(0xa59a7d,'concrete'),0,0,0,a,b,.024,.004);
    panel(loose,crumble,0,0,.0125,a,b);
    for(let i of [-1,1]){
      bolt(loose,.245*i,.164,.014,.006,tin);
      bolt(loose,.245*i,-.163,.014,.007,oxide);
    }
    box(loose,oldBrass,0,-.183,.019,.097,.018,.013,.002);
    motion('plaster',v=>{loose.position.y=v*.419;loose.position.z=.075+.018*sin(PI*v)});
    solid(loose,0,0,0,a,b,.025);
  }
  function cupboard(){
    const g=group(E,.784,1.411,.022);
    hot('cabinet',g,{point:[0,0,.292]});
    const sage=mat(0x537265,'paint');
    box(g,aged,0,0,.024,.532,.683,.037);
    for(const i of [-1,1]){
      box(g,sage,.252*i,0,.147,.032,.682,.266);
      box(g,jade,0,.34*i,.147,.583,.035,.306,.004);
      box(g,tin,0,.34*i,.305,.58,.018,.011);
    }
    box(g,timber,0,.096,.148,.485,.016,.254);
    const labels=print(510,103,(c,a,b)=>{
      border(c,a,b,9,3,'#294835');title(c,'五 金 雜 項',255,53,70,'#294835',brush);
    });
    const hinge=group(g,.263,0,.299);
    dynamic(hinge);
    box(hinge,sage,-.263,0,0,.524,.643,.033,.007);
    box(hinge,jade,-.263,.026,.021,.472,.53,.013);
    box(hinge,mint,-.263,.026,.034,.443,.501,.018,.005);
    panel(hinge,labels,-.263,.174,.0434,.298,.061);
    for(const y of [-.191,.212]){
      cyl(hinge,oldBrass,.003,y,.002,.014,.014,.094,9);
      box(hinge,brass,-.02,y,.018,.044,.073,.009);
      bolt(hinge,-.031,y,.025,.006,tin);
    }
    for(let i=-3;i<=3;i++){
      box(hinge,jade,-.263,.021+i*.027,.044,.224,.012,.004);
      box(hinge,sage,-.263,.027+i*.027,.046,.224,.005,.006);
    }
    face(hinge,oldBrass,-.444,-.033,.057,.029,.028,14);
    face(hinge,gold,-.444,-.033,.072,.019,.004,13);
    face(hinge,dark,-.444,-.03,.075,.007,.004,9);
    box(hinge,dark,-.444,-.038,.075,.006,.013,.003);
    tube(hinge,tin,[[-.413,.022,.046],[-.413,.036,.08],[-.413,.095,.08],[-.413,.106,.046]],.006,6);
    solid(g,0,0,.148,.551,.722,.293);
    solid(hinge,-.263,0,.022,.529,.646,.063);
    motion('cabinet',t=>{hinge.rotation.y=1.446*t});
    // Short spools, a line of grease tins and the missing stone cub.
    for(let i=0;i<4;i++){
      const x=-.18+i*.119,h=.107+R()*.066;
      cyl(g,i===2?red:tin,x,.106+h/2,.155,.048,.048,h,12);
      cyl(g,pewter,x,.107+h,.155,.052,.052,.008,13);
      ring(g,iron,x,.111,.155,.048,.003,12);
    }
    const cub=guardian(hideUntil(g,'cabinet',.35),-.021,-.317,.155,.638,true);
    hot('cub',cub,{point:[0,.26,.143],small:true});
  }
  function plumbing(){
    const g=group(E);
    hot('pipes',g,{point:[.2,1.162,.301]});
    const rusted=mat(0x85523e,'rust'),oldTin=mat(0x747b6f,'zinc');
    function riser(x,z,r,m,lo=0,hi=2.4){
      cyl(g,m,x,(lo+hi)/2,z,r,r,hi-lo,12);
      solid(g,x,(lo+hi)/2,z,2.15*r,hi-lo,2.17*r);
      for(let j=0;j<3;j++){
        const y=lo+(hi-lo)*(j+.5)/3+between(-.095,.095);
        cyl(g,j===1?iron:m,x,y,z,r*1.31,r*1.31,.085,9);
        for(let v of [-1,1])cyl(g,j===2?oxide:oldBrass,x,y+.033*v,z,r*1.4,r*1.4,.016,10);
        const clip=y+.137;
        box(g,iron,x,clip,z*.5,r*.75,.021,z);
        cyl(g,tin,x,clip,z,r*1.14,r*1.14,.023,12);
        box(g,oxide,x,clip,.011,r*3.68,.039,.019);
        bolt(g,x+r*1.54,clip,.022,.007,dark);
        bolt(g,x-r*1.54,clip,.022,.007,dark);
      }
    }
    riser(-1.71,.073,.033,copper);
    riser(-.322,.085,.044,tin);
    riser(-.203,.104,.023,copper);
    riser(-.123,.091,.028,verdigris);
    riser(.196,.09,.031,tin);
    riser(.327,.105,.045,oldTin);
    riser(1.701,.118,.057,iron);
    riser(1.835,.09,.026,copper);
    riser(1.918,.15,.028,oldTin);
    // Bypass lines, tees and compression joints against the rear wall.
    for(const [u,v,h,z,r,m] of [[-2.4,2.46,2.137,.186,.035,oldTin],[-2.39,1.708,2.017,.138,.022,copper],[-.306,2.49,.529,.153,.022,oldTin],[-1.72,.201,.824,.162,.019,copper],[-1.731,1.837,.266,.15,.024,oldTin],[-.237,.374,1.69,.197,.02,copper]]){
      line(g,m,[u,h,z],[v,h,z],r,13);
      solid(g,(u+v)*.5,h,z,v-u,2*r,2*r);
      for(let x=u+.117;x<v-.081;x+=.60+R()*.32){
        line(g,iron,[x-.043,h,z],[x+.043,h,z],r*1.278,10);
        for(let i of [-1,1])line(g,R()<.51?rusted:m,[x+i*.024,h,z],[x+i*.037,h,z],r*1.42,10);
      }
    }
    const ties=[
      [[-1.71,.567,.083],[-1.684,.788,.129],[-1.59,.825,.162]],
      [[-.206,1.585,.122],[-.188,1.672,.18],[-.119,1.689,.203]],
      [[.326,1.457,.101],[.34,1.623,.13],[.323,1.682,.182],[.253,1.69,.192]],
      [[.191,1.885,.101],[.214,1.962,.145],[.302,2.018,.141]],
      [[.191,.984,.086],[.164,.873,.121],[.11,.826,.16]],
      [[1.71,.948,.105],[1.61,.974,.1],[1.562,1.048,.081],[1.543,1.793,.092],[1.514,1.965,.116],[1.43,2.02,.144]]
    ];
    for(let j=0;j<ties.length;j++)tube(g,j%2?copper:oldTin,ties[j],.017+j%3*.003,7);
    function valve(x,y,z,r,m=red){
      face(g,oldBrass,x,y,z-.053,r*.426,.124,9);
      bezel(g,m,x,y,z+.017,r,r*.114,20);
      for(let i=0;i<3;i++){
        let t=i*TAU/3;
        line(g,m,[x,y,z+.021],[x+r*cos(t),y+r*sin(t),z+.019],r*.093,7);
      }
      face(g,m,x,y,z+.017,r*.251,.028,8);
      face(g,brass,x,y,z+.035,r*.143,.018,6);
    }
    valve(-.32,1.51,.235,.088);valve(.348,.81,.258,.074,jade);valve(1.691,1.163,.247,.112);valve(-1.026,.821,.258,.055);
    // Brass bib with a threaded, heavily oxidised nose.
    face(g,oldBrass,.2,1.18,.218,.032,.279,12);
    face(g,iron,.2,1.18,.157,.046,.038,9);
    tube(g,brass,[[.2,1.18,.29],[.2,1.18,.354],[.2,1.158,.383],[.2,1.089,.39]],.026,10);
    cyl(g,verdigris,.2,1.09,.39,.032,.034,.043,12);
    for(let j=0;j<3;j++)ring(g,oldBrass,.2,1.07+.011*j,.39,.034,.003,10);
    cyl(g,black,.2,1.067,.39,.023,.023,.007,10);
    cyl(g,brass,.2,1.239,.275,.023,.036,.12,10);
    line(g,oldBrass,[.116,1.294,.275],[.285,1.294,.275],.011,8);
    for(let i of [-1,1])ball(g,brass,.2+i*.085,1.294,.275,.017,.017,.017,7);
    solid(g,.2,1.18,.274,.114,.254,.284);
    fx('drip',E,.2,1.06,.39,bucketFall);
    const p=group(E,.2,.005,.39);
    hot('bucket',p,{point:[.03,.288,.07]});
    profile(p,tin,0,0,0,[[0,.001],[.127,.001],[.134,.008],[.175,.318],[.17,.323],[.161,.313],[.127,.01],[0,.01]],28);
    for(const [h,r] of [[.014,.132],[.028,.135],[.091,.145],[.108,.147],[.257,.167],[.312,.174]])ring(p,h===.312?rim:pewter,0,h,0,r,h===.312?.007:.004,26);
    for(let i of [-1,1]){
      box(p,iron,i*.168,.277,0,.015,.067,.046);
      ball(p,oldBrass,i*.178,.268,0,.012,.012,.012,7);
    }
    tube(p,iron,arcPoints(19,t=>[.182*cos(t),.27-.085*sin(t),.192*sin(t)],0,PI),.0046,7);
    line(p,aged,[-.055,.186,.191],[.055,.186,.191],.011);
    // Radial wavefront and a smaller return wave reflected by the tin wall.
    const sides=48,bands=34,surface=new T.RingGeometry(0,.16,sides,bands);
    const waterMesh=dynamic(mesh(p,water,surface,0,.269,0));
    waterMesh.rotation.x=-PI/2;waterMesh.castShadow=false;
    const heights=surface.attributes.position,normals=surface.attributes.normal;
    const profileWave=(r,age)=>{
      const k=r-.36*age;
      return .0056*Math.exp(-age*4.15-k*k*920)*sin(k*162);
    };
    tick(t=>{
      let age=(t+dripCycle-dropImpact)%dripCycle;
      for(let j=0;j<=bands;j++){
        const r=.16*j/bands,h=profileWave(r,age)+.48*profileWave(.32-r,age);
        for(let i=0;i<=sides;i++)heights.setZ(j*(sides+1)+i,h);
      }
      heights.needsUpdate=true;surface.computeVertexNormals();
      for(let i=0;i<=sides;i++)normals.setXYZ(i,0,0,1);
    });
    solid(p,0,.161,0,.348,.323,.342);
    // A gauge and a copper return loop on the otherwise empty upper pipe bay.
    face(g,oldBrass,-.015,1.793,.209,.092,.092,21);
    bezel(g,brass,-.015,1.793,.261,.081,.009,21);
    const meter=print(243,243,(c,a,b)=>{
      for(let i=-20;i<=20;i++){
        let t=i*.111,r=i%5===0?78:87;
        stroke(c,[[121+r*sin(t),121-r*cos(t)],[121+98*sin(t),121-98*cos(t)]],i>14?vermilion:ink,i%5===0?4:2);
      }
      title(c,'kg/cm²',121,167,25,ink,typeset);
      stroke(c,[[115,134],[161,49]],vermilion,4);
    });
    mesh(g,meter,new T.CircleGeometry(.08,24),-.015,1.793,.256);
    face(g,brass,-.015,1.793,.265,.008,.014,8);
    tube(g,copper,[[-.016,1.787,.16],[-.013,1.722,.134],[.008,1.635,.142],[.097,1.554,.143],[.187,1.564,.114]],.012,7);
  }
  function planter(){
    const g=group(S,-1.205,1.015,.14);
    hot('planter',g,{point:[.032,.19,.018]});
    const clay=mat(0xb46743,'ceramic'),terracotta=mat(0x96492a,'ceramic'),blackEarth=mat(0x281f19,'dirt');
    box(g,terracotta,0,.014,0,.674,.023,.192);
    for(let i of [-1,1]){
      box(g,clay,i*.335,.092,0,.018,.155,.206).rotation.z=-i*.049;
      box(g,clay,0,.092,i*.093,.683,.155,.021).rotation.x=i*.076;
      box(g,terracotta,0,.165,i*.101,.718,.034,.032,.005);
      box(g,terracotta,i*.341,.165,0,.033,.033,.196,.004);
      box(g,terracotta,0,.067,.095,.679,.008,.011);
    }
    solid(g,0,.089,0,.699,.182,.207);
    box(g,blackEarth,0,.047,0,.643,.056,.163);
    for(let i of [-1,1]){
      box(g,dirt,i*.241,.104,0,.161,.083,.173);
      for(let j=0;j<17;j++){
        const u=i*between(.139,.303),v=between(-.067,.075);
        ball(g,j%2?blackEarth:dirt,u,between(.14,.149),v,between(.014,.038),between(.009,.022),.021,6);
      }
    }
    const green=[0x4b722c,0x314c21,0x69782a].map(c=>mat(c,'fruit',{roughness:.59,side:T.DoubleSide,vertexColors:true}));
    const stem=mat(0x5b6832,'bamboo'),vein=mat(0x93a651,'bamboo');
    for(let j=0;j<8;j++){
      const x=(j%2?1:-1)*between(.203,.28),z=between(-.047,.04),h=between(.131,.287),u=x+between(-.096,.096);
      const path=[[x,.141,z],[x*.99,.153+h*.52,z+.007],[u,.143+h,z-.007]];
      const stalk=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)),false,'centripetal',.35);
      mesh(g,stem,new T.TubeGeometry(stalk,12,.00215,6));
      for(let k=0;k<4;k++){
        const t=.43+.183*k;
        let skin=pick(green),lift=.19+R()*.54,direction=between(-1.07,1.07)+(k%2?0:PI);
        let shoot=group(g,...stalk.getPoint(t).toArray(),direction);
        let len=.079-.007*k+.008*sin(3*j+k),width=.017+.006*cos(k*1.7+j);
        let pos=[],uv=[],rgb=[],ix=[],spine=[];
        function shape(v,u){
          const flare=width*Math.pow(Math.max(.001,sin(PI*v)),.82)*u;
          return [len*v,len*(lift*v-.45*v*v+.12*sin(PI*v))+abs(flare)*.26+.0026*u*sin(v*7+j),flare+.009*v*v*sin(k-j)];
        }
        for(let m=0;m<=9;m++){
          const v=m/9;
          if(m<9)spine.push(shape(v,0));
          for(let i=-2;i<=2;i++){
            let u=i/2,n=pos.length/3,s=.64+.39*v+.055*sin(j*5+m*2+i)+.16*abs(u);
            pos.push(...shape(v,u));uv.push(u*.5+.5,v);rgb.push(s,s,.85*s);
            if(i>-2&&m)ix.push(n-6,n-1,n,n-6,n,n-5);
          }
        }
        let patch=new T.BufferGeometry();
        patch.setAttribute('position',new T.Float32BufferAttribute(pos,3));patch.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        patch.setAttribute('color',new T.Float32BufferAttribute(rgb,3));patch.setIndex(ix);patch.computeVertexNormals();
        mesh(shoot,skin,patch);mesh(shoot,vein,sweep(spine,.00061,4,8));
        for(let n of [-1,1])for(let v of [.24,.4,.56])line(shoot,vein,shape(v,0),shape(v+.145,n*.76),.00031,4);
      }
    }
    const plug=group(g,0,.138,0);
    dynamic(plug);
    box(plug,blackEarth,0,0,0,.329,.031,.171,.008);
    for(let i=0;i<57;i++){
      const x=between(-.163,.163),z=between(-.069,.069);
      ball(plug,i%4?blackEarth:dirt,x,.016+R()*.009,z,between(.009,.027),between(.006,.019),between(.008,.019),6);
    }
    motion('planter',t=>{plug.position.y=.138-.117*t;plug.visible=t<.958});
    const dr=medallion(hideUntil(g,'planter',.41),true,.019,.106,-.003);dr.rotation.x=-1.19;
    hot('dragon',dr,{small:true});
  }
  function gateHardware(){
    const rustPanel=print(162,976,(c,a,b)=>{
      for(let i=0;i<380;i++){
        let x=i%2?R()**2*52:a-R()**2*52,y=b*(1-R()**1.3),r=R()**4*27+.5;
        c.fillStyle=pick(['#6b3923','#934728','#87452e','#b76e41','#474637','#513425']);
        c.globalAlpha=.25+R()*.47;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
        if(i%4===0)c.fillRect(x,y,R()*3+1,R()*51);
      }
      c.globalAlpha=1;
      for(let y=133;y<975;y+=244){
        const g=c.createRadialGradient(a/2,y,3,a/2,y,51);
        g.addColorStop(0,'#371c16');g.addColorStop(.3,'#a1512a');g.addColorStop(1,'#84473300');
        c.fillStyle=g;c.fillRect(0,y-70,a,140);
      }
    },'#42534c','iron',1.1);
    const greenSteel=mat(0x526457,'iron');
    // U-channel jambs, floor guides and the roller box are attached to the
    // building. Only the tracked concertina folds into the right-hand jamb.
    for(let i of [-1,1]){
      const x=.45+i*.754;
      box(S,greenSteel,x,1.078,.039,.079,2.156,.129);
      box(S,iron,x-i*.042,1.074,.044,.019,2.161,.162);
      for(let j=0;j<4;j++){
        panel(S,rustPanel,x,.27+j*.537,.104,.073,.538);
        for(let y of [.196,.344])bolt(S,x,y+j*.537,.106,.0115,oxide);
      }
      solid(S,x,1.077,.031,.092,2.154,.175);
    }
    for(const z of [.014,.085])box(S,pewter,.45,.006,z,1.465,.012,.016);
    box(S,iron,.45,2.14,.057,1.604,.076,.148);
    box(S,greenSteel,.45,2.244,-.051,1.684,.191,.326,.016);
    line(S,oxide,[-.368,2.178,.113],[1.274,2.178,.113],.009,8);
    const sign=group(S,.354,2.257,.134);
    const clinicSign=print(1260,192,(c,a,b)=>{
      border(c,a,b,9,6,'#913420');border(c,a,b,17,2,'#913420');
      title(c,'樓 上 牙 科',630,99,145,'#a63424',brush,400,852);
      for(let i of [-1,1]){
        stroke(c,[[630+487*i,45],[630+487*i,147]],'#a63424',4);
        const x=630+i*534;
        stroke(c,[[x,145],[x,48]],'#a63424',12);
        stroke(c,[[x-29,81],[x,48],[x+29,81]],'#a63424',12);
      }
    },'#ead9ab','paint',.99);
    box(sign,aged,0,0,0,.916,.141,.024,.005);
    panel(sign,clinicSign,0,0,.0124,.91,.138);
    for(let u of [-1,1]){
      for(let y of [-.048,.048])bolt(sign,.427*u,y,.013,.0048,tin);
      box(S,iron,.45+.722*u,1.074,-.078,.027,2.136,.156);
      box(S,dark,.45+.704*u,1.077,-.124,.015,2.14,.016);
    }
    // A set of hinged scissor rails and upright pickets. Each articulated part
    // keeps its own dimensions through the fold. Instances avoid hundreds of
    // separate draw calls while still moving independently around their rivets.
    const gr=group(S);
    hot('gate',gr,{point:[.431,1.033,.119]});
    function repeated(geometry,material,n,parent=gr) {
      const o=new T.InstancedMesh(geometry,material,n);
      o.instanceMatrix.setUsage(T.DynamicDrawUsage);
      o.castShadow=true;o.receiveShadow=true;dynamic(o);parent.add(o);
      return o;
    }
    const count=12,rows=5,railHeight=2.039;
    const bars=repeated(new T.BoxGeometry(.021,railHeight,.033),greenSteel,count+1);
    const rails=repeated(new T.BoxGeometry(.007,railHeight,.011),tin,count+1);
    const web=repeated(new T.BoxGeometry(.018,.341,.009),iron,count*rows*2);
    const rivets=repeated(new T.CylinderGeometry(.011,.012,.038,8).rotateX(PI/2),oldBrass,count*rows);
    const pins=repeated(new T.CylinderGeometry(.0077,.008,.048,6).rotateX(PI/2),tin,(count+1)*rows*2);
    const bloom=repeated(new T.BoxGeometry(.022,.12,.034),oxide,2*(count+1));
    const moveMat=new T.Matrix4();
    const place=(o,n,x,y,z,angle=0)=>{moveMat.makeRotationZ(angle);moveMat.setPosition(x,y,z);o.setMatrixAt(n,moveMat)};
    const carriage=group(gr,-.24,0,.038);dynamic(carriage);
    box(carriage,greenSteel,.022,1.065,.009,.055,2.092,.057);
    for(let j=0;j<4;j++)panel(carriage,rustPanel,.021,.276+.524*j,.038,.051,.525);
    box(carriage,iron,.125,1.001,.069,.25,.651,.057,.011);
    box(carriage,oldBrass,.125,1.001,.101,.235,.624,.014);
    box(carriage,burgundy,.125,1.001,.114,.215,.609,.018,.007);
    tube(carriage,brass,[[.023,1.363,.039],[.023,1.391,.112],[.023,1.525,.112],[.023,1.558,.039]],.012,8);
    for(let i of [-1,1])for(let j of [-1,1])bolt(carriage,.125+i*.108,1.001+.302*j,.117,.007,gold);
    for(const isDragon of [true,false]){
      const id=isDragon?'dragon':'phoenix',h=isDragon?1.154:.872;
      const socket=group(carriage,.125,h,.129);
      hot(id+'Socket',socket,{point:[0,0,.018],small:true});
      face(socket,brass,0,0,0,.098,.015,28);
      face(socket,dark,0,0,.01,.087,.008,28);
      bezel(socket,gold,0,0,.014,.09,.0045,26);
      const glyph=print(248,248,(c,a,b)=>title(c,isDragon?'龍':'鳳',a/2,b*.542,166,'#f0bf6b'),'#2d302a','iron',.26);
      mesh(socket,glyph,new T.CircleGeometry(.081,26),0,0,.0145);
      const tag=print(430,80,(c,a,b)=>title(c,isDragon?'DRAGON':'PHOENIX',a/2,b*.517,67,'#ffdd8b','Georgia,serif',700),'#60271c','paint',.53);
      panel(socket,tag,0,-.117,.002,.172,.031);
      medallion(hideUntil(socket,id+'Placed',0),isDragon,0,0,.025);
    }
    // Use a single sliding collision envelope for the connected lattice.
    const gateSolid=solid(gr,.45,1.07,.06,1.433,2.132,.125);
    solid(carriage,.123,1.003,.097,.255,.649,.162);
    motion('gate',t=>{
      const start=-.24+t*1.078,end=1.138,pitch=(end-start)/count;
      const alpha=Math.asin(pitch/.341);
      carriage.position.x=start;
      for(let i=0;i<=count;i++){
        const x=start+i*pitch;
        place(bars,i,x,1.069,.031);
        place(rails,i,x+.006,1.069,.051);
        place(bloom,2*i,x,.12+.046*cos(9*i),.031);
        place(bloom,2*i+1,x,1.915+.104*sin(13*i),.031);
        for(let j=0;j<rows;j++){
          const n=i*rows+j,y=.268+j*.397;
          const spread=.167*cos(alpha);
          place(pins,n*2,x,y-spread,.064);
          place(pins,n*2+1,x,y+spread,.064);
          if(i===count)continue;
          place(web,n*2,x+pitch*.5,y,.063,alpha);
          place(web,n*2+1,x+pitch*.5,y,.075,-alpha);
          place(rivets,n,x+pitch*.5,y,.073);
        }
      }
      for(const o of [bars,rails,web,rivets,bloom,pins]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.computeBoundingBox()}
      if(gateSolid){gateSolid.w=end-start+.026;gateSolid.x=(start+end)/2}
      w.hots.gate.point[0]=(start+end)/2;
    });
    const shutter=group(S,.45,0,-.098);
    hot('shutter',shutter,{point:[0,1.712,0],edges:[[-.23,1.93,.021],[.25,1.82,.021],[-.47,1.446,.021]]});
    const curtain=group(shutter);dynamic(curtain);
    // Each corrugation is a single folded sheet. Repeat its cross section
    // along the track and articulate the top blades around the drum.
    const section=new T.Shape();
    [[-.0375,.008],[-.034,.018],[-.029,.019],[-.023,.009],[-.018,.007],[.015,.007],[.026,.018],[.036,.018],[.0375,.012],[.03,.006],[.024,-.004],[-.028,-.004]].forEach(([y,z],i)=>section[i?'lineTo':'moveTo'](-z,y));
    section.closePath();
    const stock=new T.ExtrudeGeometry(section,{depth:1.436,bevelEnabled:false,steps:1}).translate(0,0,-.718).rotateY(PI/2);
    const slats=repeated(stock,mat(0x84948a,'zinc'),17,shutter);
    for(let i=0;i<17;i++)slats.setColorAt(i,new T.Color([0xffffff,0xdbdfd4,0xe5e8de,0xfbfce6,0xf2f6fd][i%5]));
    box(curtain,iron,0,.884,.014,1.45,.053,.054);
    for(let j=0;j<7;j++)bolt(curtain,-.638+.212*j,.883,.041,.009,oxide);
    const guard=solid(shutter,0,1.504,.003,1.44,1.286,.061);
    const roller=group(shutter,0,2.201,.084);dynamic(roller);
    line(roller,pewter,[-.71,0,0],[.71,0,0],.069,18);
    motion('shutter',t=>{
      const rise=1.29*t,r=.084;
      curtain.position.y=rise;
      roller.rotation.x=rise/r;
      guard.y=1.504+rise/2;guard.h=Math.max(.018,1.292-rise);
      w.hots.shutter.point[1]=Math.min(2.12,1.712+rise*.66);
      let visible=0;
      for(let i=0;i<17;i++){
        const y=.9+i*.075+rise,angle=Math.max(0,(y-2.201)/r);
        if(angle>PI*.84)break;
        moveMat.makeRotationX(angle);
        moveMat.setPosition(0,angle?2.201+r*sin(angle):y,r*(1-cos(angle)));
        slats.setMatrixAt(i,moveMat);visible++;
      }
      slats.count=visible;slats.instanceMatrix.needsUpdate=true;
      slats.computeBoundingSphere();slats.computeBoundingBox();
    });
    const slot=group(S,1.438,1.142,.094);
    hot('slot',slot,{point:[0,0,.051]});
    box(slot,iron,0,0,-.021,.252,.309,.125,.018);
    box(slot,oldBrass,0,0,.052,.208,.264,.029,.008);
    for(const i of [-1,1])for(const j of [-1,1])bolt(slot,.082*i,.107*j,.071,.01,iron);
    const wheel=group(slot,0,0,.077);dynamic(wheel);
    face(wheel,pewter,0,0,0,.073,.026,22);
    bezel(wheel,gold,0,0,.016,.063,.007);
    face(wheel,brass,0,0,.021,.044,.011,9);
    box(wheel,black,0,0,.028,.031,.031,.006);
    const fitted=group(hideUntil(wheel,'shutter',0),.107,0,.124);
    windingHandle(fitted);
    solid(fitted,0,0,0,.24,.038,.026);
    solid(fitted,.107,0,.067,.045,.046,.137);
    const marked=print(326,100,(c,a,b)=>title(c,'捲閘',a/2,b*.52,91,'#331d10'), '#c6964c','paint');
    panel(slot,marked,0,-.098,.067,.132,.042);
    tube(S,iron,[[1.438,1.266,.038],[1.438,2.127,.038],[1.421,2.243,.021],[1.279,2.243,.022]],.02,8);
    solid(slot,0,0,0,.246,.319,.192);
    motion('shutter',t=>{wheel.rotation.z=-TAU*2.5*t});
  }
  // Supplies arrive in narrow slatted boxes and get stacked against the end
  // of the counter. The outside edges leave the ticket board within reach.
  function supplies(){
    const cases=group(root,-1.69,0,-1.239,1.31);
    hot('stall-veg',cases,{title:'Morning delivery',note:'Six catties of pak choi and four of radishes. The delivery slip is still pinned to the crate.',point:[0,.478,.16]});
    const pine=[mat(0xa87746,'wood'),mat(0xa07345,'wood'),mat(0x8b5932,'wood'),mat(0xbe8d54,'wood')];
    const woodTag=print(568,107,(c,a,b)=>{
      border(c,a,b,5,3,'#4e301c');
      title(c,'陳 記 菜 欄',a*.42,b*.499,77,'#592f20',ming,700);
      title(c,'九龍',a*.888,b*.503,42,vermilion);
      c.strokeStyle=vermilion;c.lineWidth=3;c.strokeRect(459,14,91,79);
      for(let i=0;i<300;i++){
        c.fillStyle=pick(['#e6bf7588','#5c3d201c','#f0bc7888']);
        c.fillRect(R()*a,R()*b,between(2,61),between(.8,2.3));
      }
    },'#bb8a58','wood',1.45);
    const order=print(218,272,(c,a,b)=>{
      title(c,'送貨單',109,38,56,'#934033');
      stroke(c,[[9,73],[209,73]],'#934033',3);
      for(let j=0;j<4;j++){
        title(c,['榮記','白菜  六斤','蘿蔔  四斤','7 / 10 / 87'][j],108,105+42*j,j===3?22:32,'#283048',j===3?typeset:brush,400,196);
        stroke(c,[[9,124+42*j],[209,124+42*j]],'#934033',1);
      }
    },'#d3b281','paper',1);
    for(let level=0;level<2;level++){
      const crate=group(cases,level?.011:0,level*.264,level?.006:0,level?-.075:0);
      const w=.609,d=.415,h=.264;
      solid(crate,0,h/2,0,w,h,d);
      for(let i=-2;i<=2;i++)box(crate,pine[(i+2)%4],i*.117,.022,0,.115,.018,d-.022);
      for(let k of [-1,1]){
        const edge=group(crate,0,0,0,k===1?0:PI);
        for(let a of [-1,1])box(edge,pick(pine),a*.271,h/2,.174,.043,h,.039);
        for(let j=0;j<3;j++){
          const y=.05+j*.087;
          box(edge,pick(pine),0,y,.199,w,.071,.016);
          box(edge,pick(pine),.296,y,0,.016,.073,d-.034);
          for(let i of [-1,1]){
            face(edge,j===1?oxide:dark,i*.273,y+between(-.011,.011),.2075,.004,.0022,6);
            line(edge,dark,[.303,y+between(-.011,.011),i*.168],[.306,y,i*.168],.0035,5);
          }
        }
        // Broken rough-sawn corners, cord handles and rust stains.
        for(let a of [-1,1])box(edge,pine[2],a*.264,.131,.209,.017,.244,.007);
        for(let a of [-1,1])box(edge,dark,.305,.222,.054*a,.0015,.018,.019);
        tube(edge,rattan,[[.301,.22,-.054],[.327,.203,-.045],[.329,.197,.043],[.301,.22,.054]],.007,6);
        panel(edge,woodTag,0,.137,.2078,.342,.064);
        if(k===1&&level){
          const slip=group(edge,-.203,.152,.218);
          slip.rotation.z=-.149;slip.rotation.x=-.134;
          box(slip,paper,0,0,0,.094,.121,.001);
          panel(slip,order,0,0,.00062,.094,.121);
          face(slip,oxide,0,.054,.001,.004,.0031,6);
        }
      }
      // A few of the lower box's radishes show through the gaps.
      if(!level){
        const skin=mat(0xddd4a1,'fruit');
        for(let i=-2;i<=2;i++){
          const v=group(crate,.099*i,.105+R()*.055,0,between(-.13,.14));
          v.rotation.x=-1.31+R()*.26;
          profile(v,skin,0,0,0,[[.003,-.191],[.015,-.142],[.041,-.088],[.052,.035],[.043,.116],[.021,.134],[0,.137]],9);
        }
      }
    }
    // Each pak choi leaf folds along its rib. Both edges curl upwards and
    // the tip nods back, so the heads hold their shape from above and below.
    const greens=[0x44662b,0x607735,0x3e5928,0x859441,0x779235].map(c=>mat(c,'fruit',{roughness:.48,side:T.DoubleSide}));
    const pale=mat(0xc6cc86,'fruit'),heart=mat(0xa1ba61,'fruit');
    function cabbage(x,z,tilt,sz){
      const g=group(cases,x,.337,z,R()*TAU);
      g.rotation.z=tilt;g.scale.setScalar(sz);
      ball(g,pale,0,.105,0,.071,.121,.067,9);
      ball(g,heart,0,.202,0,.041,.068,.041,8);
      for(let j=0;j<9;j++){
        let leaf=group(g,0,0,0,j*2.39996+R()*.21);
        const verts=[],uv=[],indices=[];
        const len=between(.242,.318)+.004*j,reach=(j<5?between(.099,.142):between(.046,.093));
        const twist=between(-.046,.046),width=between(.035,.067);
        const pts=[];
        // Compress the leaves against the upper slats. From the rim up
        // they spring open again over the edges of the crate.
        const outer=new T.Matrix4().makeRotationY(.075).multiply(new T.Matrix4().makeTranslation(-.011,0,-.006));
        g.updateMatrix();leaf.updateMatrix();
        const relative=outer.multiply(g.matrix).multiply(leaf.matrix),inverse=relative.clone().invert();
        const bent=new T.Vector3();
        const fold=(u,v,w)=>{
          const p=bent.set(u,v,w).applyMatrix4(relative);
          const give=Math.max(0,p.y-.524);
          const limit=(v,n)=>Math.max(-n-give,Math.min(n+give,v));
          p.z=limit(p.z,.174);p.x=limit(p.x,abs(p.z)>.119?.239:.269);
          return p.applyMatrix4(inverse).toArray();
        };
        for(let k=0;k<=8;k++){
          let v=k/8;
          const x=twist*v*v,y=.049+v*len-Math.pow(v,5)*reach*.63,z=.046+.048*sin(PI*v)+v*v*v*(reach-.044);
          const span=width*Math.pow(Math.max(.001,sin(PI*Math.pow(v,1.44))),.67);
          for(let i=-1;i<=1;i++){
            const idx=verts.length/3;
            verts.push(...fold(x+i*span*(.916+R()*.174),y+abs(i)*span*(.23+R()*.22),z+abs(i)*span*(.27+R()*.27)));
            uv.push((i+1)/2,v);
            if(i>-1&&k)indices.push(idx-4,idx-3,idx,idx-4,idx,idx-1);
          }
          if(k<7)pts.push(fold(x,y,z+.001));
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        geo.setIndex(indices);geo.computeVertexNormals();
        mesh(leaf,j<5?pick(greens.slice(0,3)):pick(greens.slice(3)),geo);
        // Broad cream petioles taper to a fine central vein.
        const rib=sweep(pts,.011,4,6),p=rib.attributes.position,center=new T.Vector3();
        for(let n=0;n<p.count;n++){
          let u=Math.floor(n/5)/6,s=1-u*.91;
          let c=rib.parameters.path.getPointAt(u,center);
          p.setXYZ(n,c.x+(p.getX(n)-c.x)*1.56*s,c.y+(p.getY(n)-c.y)*s,c.z+(p.getZ(n)-c.z)*s);
        }
        rib.computeVertexNormals();mesh(leaf,pale,rib);
      }
    }
    for(let i=-1;i<=1;i++)for(let k of [-1,1])cabbage(.18*i+.021*k,.079*k+between(-.014,.014),between(-.206,.206),between(.86,1.12));
    solid(cases,0,.582,0,.566,.111,.376);
    // A round, upholstered stool with splayed tube legs, rubber feet and
    // an over-sewn split on the edge where the outer layer has worn through.
    const seat=group(root,-1.116,0,-1.197,.38);
    hot('stall-stool',seat,{title:'Counter stool',note:'Someone stitched the split in the seat with fishing line. The foot ring is polished bright on one side.',point:[0,.424,0]});
    const vinyl=mat(0x952e20,'vinyl'),piping=mat(0xb24b32,'vinyl');
    const upholstery=print(558,558,(c,a,b)=>{
      const grad=c.createRadialGradient(215,191,24,279,279,279);
      grad.addColorStop(0,'#bd5a3e');grad.addColorStop(.51,'#ab3b29');
      grad.addColorStop(.89,'#8b1e16');grad.addColorStop(.96,'#b44333');grad.addColorStop(1,'#952e20');
      c.fillStyle=grad;c.fillRect(0,0,a,b);
      c.setLineDash([6,5]);stroke(c,ellipsePath(252,252,279,279,128),'#ecab7885',2.7);
      c.setLineDash([]);
      for(let j=0;j<90;j++){
        const x=R()*a,y=R()*b;
        stroke(c,[[x,y],[x+between(5,26),y+between(-25,20)]],j%4?'#5a281f4e':'#efb07c65',R()*2.7);
      }
      const split=[[439,444],[451,431],[456,396],[463,378],[479,367],[479,358]];
      stroke(c,split,'#e89f60',14);stroke(c,split,'#391f13',8);
      stroke(c,split,'#c4955e',3);
      for(let j=0;j<10;j++){
        const x=443+4*j+3*sin(j),y=439-j*8.6;
        stroke(c,[[x-10,y-6],[x+9,y+2]],'#352821',3.3);stroke(c,[[x-9,y-6],[x+8,y+2]],'#dfba92',1.8);
      }
      for(const [x,y,r] of [[124,201,7],[142,208,4],[193,497,5]]){
        const burn=c.createRadialGradient(x,y,0,x,y,r*2);
        for(const [k,col] of [[0,'#271a12'],[.35,'#22140e'],[.50,'#d18c48'],[.68,'#672419'],[1,'#6b271600']])burn.addColorStop(k,col);
        c.fillStyle=burn;c.fillRect(x-r*2,y-r*2,r*4,r*4);
      }
    },'#a93420','vinyl',.77,{roughness:.47});
    profile(seat,vinyl,0,.39,0,[[0,0],[.142,0],[.163,.008],[.169,.024],[.166,.045],[.158,.054],[.15,.056]],32);
    mesh(seat,upholstery,new T.CircleGeometry(.1502,32),0,.446,0).rotation.x=-PI/2;
    ring(seat,piping,0,.436,0,.165,.0028,28);
    ring(seat,tin,0,.399,0,.163,.0045,28);
    cyl(seat,aged,0,.385,0,.149,.143,.018,22);
    ring(seat,pewter,0,.154,0,.171,.008,23);
    mesh(seat,steel,sweep(arcPoints(10,t=>[.171*cos(t),.154,.171*sin(t)],.71,2.32),.0085,7,10));
    for(let j=0;j<4;j++){
      const leg=group(seat,0,0,0,.7854+j*PI/2);
      const bend=[[.192,.009,0],[.187,.076,0],[.164,.176,0],[.118,.334,0],[.101,.364,0],[.079,.369,0],[.019,.369,0]];
      mesh(leg,tin,sweep(bend,.011,8,13));
      cyl(leg,black,.191,.014,0,.015,.017,.028,10).rotation.z=.06;
      cyl(leg,oxide,.190,.036,0,.0115,.0117,.02,8).rotation.z=.079;
      box(leg,iron,.078,.372,0,.028,.025,.043);
      solid(leg,.177,.084,0,.061,.168,.035);
      solid(leg,.142,.269,0,.07,.201,.026);
    }
    // Intersecting short boxes follow the seat's circular rim closely.
    for(let j=0;j<4;j++)solid(group(seat,0,0,0,j*PI/4),0,.41,0,.308,.073,.128);
  }
  wallKitchen();buildNeon();worktop();counterMechanisms();
  makeAltar();lottery();pedestals();
  calendar();plasterMechanism();cupboard();plumbing();
  planter();gateHardware();supplies();
}
