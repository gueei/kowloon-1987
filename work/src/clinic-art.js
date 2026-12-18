// Original procedural print plates, upholstery grain and stippled enamel for the surgery.
// These are surface treatments. All silhouettes, controls, lettering panels and fixtures
// have separate geometry.
export function clinicPrints(font) {
  const tau = Math.PI * 2;
  let seed = 347261;
  function rand() {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  }
  function canvas(w,h) {
    const a=document.createElement('canvas');
    a.width=w; a.height=h; return a;
  }
  const noise=canvas(256,256), nc=noise.getContext('2d');
  const pixels=nc.createImageData(256,256);
  for(let i=0;i<pixels.data.length;i+=4) {
    const d=rand()*255;
    pixels.data[i]=d;
    pixels.data[i+1]=d*.91;
    pixels.data[i+2]=d*.78;
    pixels.data[i+3]=255;
  }
  nc.putImageData(pixels,0,0);
  function texture(w,h,base,paint) {
    const page=canvas(w,h), g=page.getContext('2d');
    if(base) { g.fillStyle=base; g.fillRect(0,0,w,h); }
    g.lineJoin='round';
    g.lineCap='round';
    paint(g,w,h);
    return page;
  }
  function grain(g,w,h,a=.11) {
    g.save(); g.globalAlpha=a;
    g.globalCompositeOperation='overlay';
    for(let y=0;y<h;y+=256) for(let x=0;x<w;x+=256) g.drawImage(noise,x,y);
    g.drawImage(noise,0,0,w,h);
    g.globalAlpha=a*.7;
    g.drawImage(noise,0,0,26,26,0,0,w,h);
    g.restore();
  }
  function text(g,str,x,y,sz,colour,weight=700,face=font,maxw) {
    g.fillStyle=colour; g.font=weight+' '+sz+'px '+face;
    g.textAlign='center'; g.textBaseline='middle';
    if (maxw) g.fillText(str,x,y,maxw); else g.fillText(str,x,y);
  }
  function stroke(g,col,width,points) {
    g.strokeStyle=col; g.lineWidth=width;
    g.beginPath();
    for(const [x,y] of points) g.lineTo(x,y);
    g.stroke();
  }
  function rect(g,x,y,w,h,c,b) {
    g.strokeStyle=c; g.lineWidth=b; g.strokeRect(x,y,w,h);
  }
  function wash(g,x,y,r,col,a) {
    const p=g.createRadialGradient(x,y,r*.08,x,y,r);
    p.addColorStop(0,col);
    p.addColorStop(1,col.slice(0,7)+'00');
    g.save(); g.globalAlpha=a; g.fillStyle=p;
    g.fillRect(x-r,y-r,2*r,2*r); g.restore();
  }
  function fox(g,w,h,scale=1) {
    g.save();
    for(let i=0;i<85;i++) {
      const r=rand()**2*w*.20+2;
      wash(g,rand()*w,rand()*h,r,'#724018',rand()*.063*scale);
    }
    for(let i=0;i<1300;i++) {
      const s=rand()**6*2+.5;
      g.globalAlpha=rand()**2*.31*scale;
      g.fillStyle=rand()<.2?'#ffedcf':'#462205';
      g.fillRect(rand()*w,rand()*h,s,s*rand()*2+.2);
    }
    g.restore();
  }
  // A cast, pebbled skin with abraded folds and irregular exposed textile backing.
  function vinyl() {
    return texture(512,512,'#283936',(g,w,h)=>{
      for(let i=0;i<100;i++) {
        wash(g,rand()*w,rand()*h,20+100*rand(),rand()>.45?'#517268':'#070e10',rand()*.24);
      }
      for(let j=0;j<4;j++) {
        g.save();
        g.translate(w*.5,h*.5); g.rotate(Math.PI*.5*j); g.translate(-w*.5,-h*.5);
        for(let i=0;i<15;i++) {
          const start=rand()*w,end=start+(w*.5-start)*(.2*rand()+.1),l=100*rand()**2+38;
          g.globalAlpha=.16*rand()+.05;
          const path=[[start,0],[start+(end-start)*.3,l*.4],[end,l]];
          stroke(g,'#020707',3+4*rand(),path);
          stroke(g,'#91c0a5',1+rand(),path.map(([x,y])=>[x+3,y]));
        }
        g.restore();
      }
      for(let i=0;i<11;i++) {
        const ox=rand()*400+50,oy=rand()*412+50;
        g.save();
        g.translate(ox,oy); g.rotate(rand()*tau);
        const length=6+rand()*74;
        const path=[];
        let f=0;
        for(let j=0;j<=length;j+=3) {
          f+=rand()*5-2.6;
          path.push([j,f]);
          if(rand()>.76) {
            const branch=[[j,f],[j+3,f-4],[j+7,f-6],[j+7,f-11]];
            stroke(g,'#080e0d',1,branch);
          }
        }
        stroke(g,'#7c8072',1.5,path.map(([x,y])=>[x,y+2]));
        stroke(g,'#090b08',3,path);
        if(i%3===0) {
          stroke(g,'#9b7960',1.7,path.slice(2,-2));
          for(const [x,y] of path) {
            if(rand()>.61) {
              g.fillStyle='#b09068';
              g.fillRect(x,y-2,1.1,3);
            }
          }
        }
        g.restore();
      }
      g.save();
      g.globalCompositeOperation='soft-light';
      g.globalAlpha=.28;
      g.drawImage(noise,0,0,w,h);
      g.restore();
      grain(g,w,h,.126);
    });
  }
  // Folded apron cut from one long strip. The stitch channel runs all the
  // way around the pads, with gathered folds and one short hand-sewn repair.
  function apron() {
    return texture(2048,160,'#243632',(g,w,h)=>{
      const edge=g.createLinearGradient(0,0,0,h);
      edge.addColorStop(0,'#0e1818');edge.addColorStop(.14,'#33443d');
      edge.addColorStop(.48,'#2d403c');edge.addColorStop(.9,'#1c2926');
      edge.addColorStop(1,'#111916');g.fillStyle=edge;g.fillRect(0,0,w,h);
      for(let j=0;j<154;j++){
        const x=rand()*w,y=rand()*h;
        wash(g,x,y,rand()*115+9,rand()<.6?'#678265':'#0d130f',rand()*.22);
        if(j%3===0) {
          const top=j%2===0?0:h,sign=top===0?1:-1,drift=(rand()-.5)*14;
          const rip=[[x,top],[x+drift*.5,top+sign*(7+rand()*13)],[x+drift,top+(30+rand()*57)*sign]];
          stroke(g,'#0919145a',rand()*2+1,rip);
          stroke(g,'#bacc9842',1.4,rip.map(([a,b])=>[a-2,b]));
        }
      }
      for(let i=1;i<w;i+=9){
        const y=10+rand()*1.4;
        stroke(g,'#121715bd',3,[[i,y+1.6],[i+6,y+1.8]]);
        stroke(g,'#a39876b8',1.4,[[i,y],[i+5,y+.2]]);
      }
      const split=[];
      for(let i=0;i<=32;i++)split.push([963+2*i,35+i*1.2+rand()*3]);
      stroke(g,'#90835f',5.5,split);stroke(g,'#141714',3.2,split);
      for(let i=1;i<32;i+=4){
        const [x,y]=split[i];
        stroke(g,'#b49d75',1.8,[[x-2,y+7],[x+5,y-9]]);
      }
      for(let i=0;i<109;i++){
        const x=rand()*w,y=rand()*h;
        stroke(g,'#b5b89142',rand()+.5,[[x,y],[x+8+rand()*27,y+rand()*13-5]]);
      }
      grain(g,w,h,.149);
    });
  }
  function enamel() {
    return texture(512,512,'#d5d3b8',(g,w,h)=>{
      for(let i=0;i<54;i++)
        wash(g,rand()*w,rand()*h,rand()*170+9,rand()>.45?'#7e7151':'#f2f1e0',rand()*.16);
      for(let j=0;j<4;j++) {
        g.save(); g.translate(256,256); g.rotate(j*Math.PI*.5); g.translate(-256,-256);
        const p=g.createLinearGradient(0,0,0,31);
        p.addColorStop(0,'#6a452476'); p.addColorStop(.22,'#8258323b'); p.addColorStop(1,'#79533600');
        g.fillStyle=p; g.fillRect(0,0,w,36);
        for(let i=0;i<14;i++) {
          const x=rand()*w,y=rand()**3*43,size=rand()**4*7+1.7;
          wash(g,x,y,size*4,'#965124',.39);
          for(let k=0;k<23;k++) {
            g.fillStyle=rand()>.5?'#8040268b':'#30282099';
            g.fillRect(x+(rand()-.5)*size*2,y+(rand()-.5)*size,rand()*size*.58,rand()*size*.48);
          }
        }
        g.restore();
      }
      for(let i=0;i<630;i++) {
        const x=rand()*w,y=rand()*h,r=rand()*26+1;
        stroke(g,rand()<.5?'#59391928':'#f6ebd049',rand()*.7+.2,[[x,y],[x+r,y-r*rand()]]);
      }
      grain(g,w,h,.10);
    });
  }
  function oldLacquer(){
    return texture(512,512,'#861d12',(g,w,h)=>{
      for(let i=0;i<91;i++){
        wash(g,w*rand(),h*rand(),8+rand()*140,rand()<.59?'#4c1d11':'#ca3e19',rand()*.22);
      }
      for(let i=0;i<4;i++){
        g.save();g.translate(256,256);g.rotate(Math.PI*.5*i);g.translate(-256,-256);
        const band=g.createLinearGradient(0,0,0,46);
        band.addColorStop(0,'#341005bd');band.addColorStop(.27,'#59170744');band.addColorStop(1,'#3a170700');
        g.fillStyle=band;g.fillRect(0,0,w,51);
        for(let j=0;j<31;j++){
          const x=rand()*w,y=rand()**2*11,len=rand()**3*18+.6;
          wash(g,x,y,len*2,'#c76326',.34);
          for(let q=0;q<8;q++){
            const sx=x+len*(rand()-.5),sy=y+rand()*3;
            g.fillStyle=rand()>.3?'#b5855380':'#36190acd';g.fillRect(sx,sy,1+rand()*2,1+rand()*3);
          }
        }
        g.restore();
      }
      for(let i=0;i<400;i++){
        const x=rand()*w,y=rand()*h,len=rand()**3*28+1;
        stroke(g,rand()<.56?'#ecc07724':'#3815063b',.3+rand()*.7,[[x,y],[x+len,y+rand()*5]]);
      }
      grain(g,w,h,.12);
    });
  }
  function sign(label,subtitle) {
    return texture(1536,384,'#ebe0c4',(g,w,h)=>{
      const ink='#a7241f';
      rect(g,15,15,w-30,h-30,ink,7); rect(g,30,30,w-60,h-60,ink,2);
      for(let i=0;i<label.length;i++) {
        const x=68+(w-136)*(i+.5)/label.length;
        text(g,label[i],x+6,157,214,'#b99572');
        text(g,label[i],x,153,214,ink);
      }
      text(g,subtitle,768,307,48,'#302e26',700,'Georgia, serif',1310);
      fox(g,w,h,1.35); grain(g,w,h,.13);
    });
  }
  function clock() {
    return texture(512,512,'#e2d8b4',(g,w,h)=>{
      for(let k=0;k<60;k++) {
        const a=k*tau/60,x=Math.sin(a),y=-Math.cos(a);
        const m=k%5===0;
        stroke(g,'#261e14',m?6:2,[[256+x*230,256+y*230],[256+x*(m?208:219),256+y*(m?208:219)]]);
        if(m) text(g,k===0?'12':''+k/5,256+x*173,257+y*173,53,'#332c22',500,'Georgia,serif');
      }
      text(g,'K W A N G',256,174,18,'#48301e',700,'Georgia,serif');
      text(g,'TRANSISTOR',256,322,12,'#584d35',600,'Arial,sans-serif');
      text(g,'HONG KONG',256,340,11,'#584d35',500,'Arial,sans-serif');
      const stain=g.createRadialGradient(253,252,125,258,250,257);
      stain.addColorStop(0,'#dcb47000'); stain.addColorStop(.75,'#a5864610'); stain.addColorStop(1,'#412d1290');
      g.fillStyle=stain; g.fillRect(0,0,w,h);
      fox(g,w,h); grain(g,w,h,.07);
    });
  }
  function washbowl(){
    return texture(1024,448,'#e1dec5',(g,w,h)=>{
      // The unwrapped profile starts at the outside of the waste fitting
      // and ends inside the drain. Each section maps to a row in the loft.
      for(let i=0;i<360;i++){
        const x=rand()*w, y=rand()*h, r=rand()**2*120+4;
        wash(g,x,y,r,rand()>.42?'#a68254':'#fdfcf0',rand()*.14);
      }
      for(const [row,spread] of [[31,12],[139,4],[256,5],[409,25]]){
        for(let i=0;i<450;i++){
          const r=1+rand()**3*spread, x=rand()*w, y=row+(rand()-.5)*spread;
          wash(g,x,y,r,rand()>.15?'#8a4822':'#543824',rand()**2*.26);
        }
      }
      for(let j=0;j<23;j++){
        const x=rand()*w,y=rand()*h,len=rand()**3*106;
        const path=[];
        let a=x;
        for(let k=0;k<Math.ceil(len/4);k++) {
          a+=(rand()-.49)*9;
          path.push([a,y+4*k]);
        }
        stroke(g,'#745f4e68',.86,path);
      }
      for(let k=0;k<24;k++){
        const x=rand()*w, y=208+rand()*29;
        wash(g,x,y,rand()**3*21+4,'#a65b35',.22);
        for(let i=0;i<12;i++){
          g.fillStyle=rand()>.22?'#815c39a0':'#44342191';
          g.fillRect(x+rand()*12-6,y+rand()*4-2,rand()*2,rand()*3);
        }
      }
      grain(g,w,h,.105);
    });
  }
  function handTowel(){
    return texture(256,768,'#b5b9a8',(g,w,h)=>{
      for(let i=0;i<120;i++)
        wash(g,rand()*w,rand()*h,rand()*65+7,rand()>.5?'#e9e3c5':'#73543a',rand()*.17);
      for(const x of [0,w-12]) {
        g.fillStyle='#7764516e';g.fillRect(x,0,12,h);
        for(let y=4;y<h;y+=7)stroke(g,'#e4dec47a',2,[[x+6,y],[x+6,y+3]]);
      }
      for(const y of [54,h-54]) {
        for(const s of [-22,-15,-8,8,15,22])stroke(g,'#506460',2,[[0,y+s],[w,y+s]]);
        stroke(g,'#354947',8,[[0,y],[w,y]]);
      }
      for(let x=0;x<w;x+=3)stroke(g,'#49372019',1,[[x,0],[x,h]]);
      for(let y=0;y<h;y+=3)stroke(g,'#ffeedd34',1,[[0,y],[w,y]]);
      grain(g,w,h,.32);
    });
  }
  function hours(mincho){
    return texture(448,656,'#e1d0a3',(g,w,h)=>{
      const ink='#8b2b20',black='#2c3b36';
      rect(g,13,13,w-26,h-26,ink,4);
      rect(g,22,22,w-44,h-44,ink,2);
      text(g,'永安鑲牙室',224,75,62,ink);
      text(g,'WING ON DENTAL CLINIC',224,126,23,black,600,'Georgia,serif');
      stroke(g,ink,3,[[38,155],[410,155]]);
      text(g,'診 症 時 間',224,222,53,black);
      text(g,'上午九時至十二時',224,321,38,black,500,mincho);
      text(g,'下午二時至六時',224,394,38,black,500,mincho);
      stroke(g,ink,2,[[38,446],[410,446]]);
      text(g,'星期日休息',224,507,49,ink);
      text(g,'敬 請 預 約',224,593,35,black);
      fox(g,w,h,1.4);grain(g,w,h,.18);
    });
  }
  function printPoster() {
    return texture(512,768,'#e5d3ab',(g,w,h)=>{
      const ink='#355458',carmine='#a7382b';
      rect(g,10,10,492,748,ink,3);
      g.fillStyle=ink; g.fillRect(20,20,472,106);
      text(g,'牙 齒 構 造 圖',256,65,48,'#f7ebd5',700);
      text(g,'A N A T O M Y   O F   A   T O O T H',256,105,14,'#efe5d4',600,'Arial,sans-serif');
      g.fillStyle='#be695b';
      g.beginPath(); g.moveTo(41,320); g.bezierCurveTo(132,316,149,370,234,354);
      g.bezierCurveTo(368,359,378,319,470,321); g.lineTo(470,551); g.lineTo(41,551); g.fill();
      g.fillStyle='#bc9668';
      g.beginPath(); g.moveTo(41,400); g.quadraticCurveTo(248,362,470,403);
      g.lineTo(470,560); g.lineTo(41,560); g.fill();
      for(let k=0;k<430;k++) {
        const x=43+rand()*414,y=403+rand()*149;
        g.fillStyle=rand()<.5?'#eed4a9':'#977242';
        g.beginPath(); g.ellipse(x,y,rand()*6+1,rand()*3+1,rand()*3,0,tau); g.fill();
      }
      function crown(col,scale,width,stroke) {
        g.save(); g.translate(258,322); g.scale(scale,scale);
        g.fillStyle=col; g.lineWidth=width; g.strokeStyle=stroke;
        g.beginPath(); g.moveTo(-98,-33);
        g.bezierCurveTo(-157,-142,-70,-191,-28,-147);
        g.bezierCurveTo(19,-123,45,-191,88,-146);
        g.bezierCurveTo(123,-107,94,-58,78,-6);
        g.bezierCurveTo(59,77,90,181,35,191);
        g.bezierCurveTo(15,191,32,56,-8,52);
        g.bezierCurveTo(-42,53,-42,201,-72,194);
        g.bezierCurveTo(-103,186,-61,55,-98,-33);
        g.fill(); g.stroke(); g.restore();
      }
      crown('#f2ebd5',1,5,ink); crown('#e7bb71',.84,3,'#b78538'); crown('#c96352',.48,4,carmine);
      stroke(g,carmine,5,[[278,390],[289,450],[289,497],[325,560]]);
      stroke(g,ink,3,[[218,399],[203,482],[180,559]]);
      for(const [label,x,y,u,v] of [
        ['琺瑯質',92,189,169,221],['象牙質',413,211,311,248],
        ['牙髓',76,270,230,294],['牙齦',423,350,376,364],['牙根',79,458,191,464]
      ]) {
        const left=x<256;
        g.fillStyle='#eddebc'; g.fillRect(x-42,y-16,84,32);
        text(g,label,x,y,23,ink);
        stroke(g,ink,2,[[x+(left?40:-40),y],[u,v]]);
        g.fillStyle=ink; g.beginPath(); g.arc(u,v,3,0,tau); g.fill();
      }
      stroke(g,ink,2,[[38,586],[474,586]]);
      text(g,'愛 護 牙 齒',256,634,52,carmine);
      text(g,'早晚刷牙　定期檢查',256,694,31,ink);
      text(g,'九 龍 城',256,734,16,ink);
      fox(g,w,h,1.52); grain(g,w,h,.19);
      for(const y of [225,471]) stroke(g,'#fff1d147',2,[[0,y],[w,y+7]]);
    });
  }
  return {texture,grain,text,stroke,rect,wash,fox,rand,vinyl,apron,enamel,oldLacquer,clock,sign,washbowl,handTowel,hours,printPoster};
}
