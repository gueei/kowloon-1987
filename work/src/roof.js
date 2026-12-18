/*
 * Kowloon, October 1987. The east and west halves of the roof are built as
 * sets of actual cast slabs and overlapping additions. Nothing on the horizon
 * is a billboard. Metres, Y up. Roof datum = 0. Looking out of the door = +Z.
 */
import * as T from 'three';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const clamp = (v,lo=0,hi=1) => Math.max(lo, Math.min(hi,v));
const mix = (a,b,t) => a + (b-a)*t;
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const pt = t => V(...t);
const between = (a,b,t) => a.map((v,i)=>mix(v,b[i],t));
const euler = (x=0,y=0,z=0,order='YXZ') => new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order));
const add = (p,x=0,y=0,z=0) => [p[0]+x,p[1]+y,p[2]+z];
const color = (c,scale=1) => new T.Color(c).multiplyScalar(scale);

// Append indexed primitives to a small set of vertex-coloured meshes. This
// avoids an Object3D and a draw call per window, peg, aerial element, etc.
class Batch {
  constructor(source) {
    this.shapes = source;
    this.parts = new Map();
    this.rotation = new T.Quaternion();
    this.matrix = new T.Matrix4();
    this.normal = new T.Matrix3();
    this.vector = V();
  }
  slot(m) {
    if(!this.parts.has(m)) this.parts.set(m,{p:[],n:[],c:[],uv:[],ix:[]});
    return this.parts.get(m);
  }
  add(m,c,g,x,y,z,sx=1,sy=1,sz=1,q=null) {
    const dest=this.slot(m), offset=dest.p.length/3;
    const a=g.attributes, rgb=color(c);
    if(!a.normal)g.computeVertexNormals();
    const obj=this.matrix.compose(V(x,y,z),q||this.rotation,V(sx,sy,sz));
    const nm=this.normal.getNormalMatrix(obj),v=this.vector;
    for(let i=0;i<a.position.count;i++) {
      v.fromBufferAttribute(a.position,i).applyMatrix4(obj); dest.p.push(v.x,v.y,v.z);
      const vx=v.x,vy=v.y,vz=v.z;
      v.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm); dest.n.push(v.x,v.y,v.z);
      if(a.color) dest.c.push(rgb.r*a.color.getX(i),rgb.g*a.color.getY(i),rgb.b*a.color.getZ(i));
      else dest.c.push(rgb.r,rgb.g,rgb.b);
      if(m.userData.metres) {
        const k=m.userData.metres;
        const ax=Math.abs(v.x),ay=Math.abs(v.y),az=Math.abs(v.z);
        if(ay>ax&&ay>az)dest.uv.push(vx/k,-vz/k);
        else dest.uv.push((ax>az?vz:vx)/k,vy/k);
      } else if(a.uv) dest.uv.push(a.uv.getX(i),a.uv.getY(i));
      else dest.uv.push(0,0);
    }
    if(g.index) for(let i=0;i<g.index.count;i++) dest.ix.push(offset+g.index.getX(i));
    else for(let i=0;i<a.position.count;i++)dest.ix.push(offset+i);
  }
  box(m,c,x,y,z,w,h,d,q) {this.add(m,c,this.shapes.box,x,y,z,w,h,d,q)}
  ball(m,c,x,y,z,w,h=w,d=w,q) {this.add(m,c,this.shapes.ball,x,y,z,w,h,d,q)}
  drum(m,c,x,y,z,r,h,n=12,q) {this.add(m,c,this.shapes.cylinder(n),x,y,z,r,h,r,q)}
  rod(m,c,a,b,r,n=6) {
    const dir=pt(b).sub(pt(a)), l=dir.length();
    if(l<0.00001)return;
    const center=between(a,b,.5);
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize());
    this.drum(m,c,...center,r,l,n,q);
  }
  path(m,c,points,r,n=6) {
    for(let i=1;i<points.length;i++) this.rod(m,c,points[i-1],points[i],r,n);
  }
  wire(m,c,a,b,sag,r=.009,n=8,segments=5,side=0) {
    const pts=[];
    for(let i=0;i<=n;i++) {
      const t=i/n;
      pts.push(add(between(a,b,t),side*sin(PI*t),-4*t*(1-t)*sag,0));
    }
    this.path(m,c,pts,r,segments);
  }
  quad(m,c,a,b,d,e,uv=[0,0,1,0,1,1,0,1],weights=null) {
    const s=this.slot(m),i=s.p.length/3;
    const normal=pt(b).sub(pt(a)).cross(pt(e).sub(pt(a))).normalize();
    const rgb=color(c);
    s.p.push(...a,...b,...d,...e);
    for(let n=0;n<4;n++){
      s.n.push(normal.x,normal.y,normal.z);
      const weight=weights?weights[n]:1;
      s.c.push(rgb.r*weight,rgb.g*weight,rgb.b*weight);
    }
    s.uv.push(...uv);
    s.ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Rectangular parametric surface, including optionally welded cyclic seams.
  surface(m,c,nu,nv,point,shade,flip=false,wrapU=false,mapUV=null,normalAt=null) {
    const p=[],uv=[],rgb=[],ix=[];
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++) {
      const u=i/nu,v=j/nv;
      const vtx=point(u,v,i,j);p.push(...vtx);
      if(mapUV)uv.push(...mapUV(u,v));else uv.push(u,v);
      if(shade) { const col=color(shade(u,v,i,j,vtx)); rgb.push(col.r,col.g,col.b); }
      if(i&&j){
        const end=j*(nu+1)+i,a=end-nu-2,b=a+1,d=end-1;
        if(flip)ix.push(a,d,b,b,d,end);else ix.push(a,b,d,b,end,d);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    if(shade)g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setIndex(ix);
    if(normalAt){
      const ns=[];
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)ns.push(...normalAt(i/nu,j/nv,i,j));
      g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));
    }else g.computeVertexNormals();
    if(wrapU) {
      const n=g.attributes.normal;
      for(let j=0;j<=nv;j++) {
        const a=j*(nu+1), b=a+nu;
        const v=V().fromBufferAttribute(n,a).add(V().fromBufferAttribute(n,b)).normalize();
        n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z);
      }
    }
    this.add(m,c,g,0,0,0);
    g.dispose();
  }
  flush(parent,label,shadow=false) {
    let count=0;
    for(const [mat,data] of this.parts) {
      if(!data.ix.length)continue;
      const g=new T.BufferGeometry();
      for(const [attr,key,stride] of [['position','p',3],['normal','n',3],['uv','uv',2],['color','c',3]]) {
        g.setAttribute(attr,new T.Float32BufferAttribute(data[key],stride));
      }
      g.setIndex(data.ix);
      g.computeBoundingSphere(); g.computeBoundingBox();
      const obj=new T.Mesh(g,mat);
      obj.name=label+' / '+mat.name;
      obj.userData.noBatch=true;
      obj.castShadow=shadow;
      obj.receiveShadow=shadow;
      parent.add(obj);
      count+=data.ix.length/3;
    }
    this.parts.clear();
    return count;
  }
}

function primitives() {
  const cylinders=new Map();
  return {
    box:new T.BoxGeometry(1,1,1),
    ball:new T.SphereGeometry(1,12,7),
    grit:new T.IcosahedronGeometry(1,0),
    cylinder(n) {
      if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n,1,n<7));
      return cylinders.get(n);
    }
  };
}
function standard(name,roughness,metalness,extras={}) {
  return new T.MeshStandardMaterial({name,vertexColors:true,side:T.DoubleSide,roughness,metalness,...extras});
}
function matte(name,extras={}) {
  return new T.MeshLambertMaterial({name,vertexColors:true,side:T.DoubleSide,...extras});
}
function luminous(name,extras={}) {
  return new T.MeshBasicMaterial({name,vertexColors:true,side:T.DoubleSide,toneMapped:false,...extras});
}

// A real volume with view-dependent optical falloff around the physical lens.
function beacon(parent,xyz,radius,c,falloff=3.4) {
  const mat=new T.ShaderMaterial({
    uniforms:{uColour:{value:new T.Color(c)},uPower:{value:1},uFalloff:{value:falloff}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      varying vec3 vNormal;
      varying vec3 vEye;
      void main(){
        vNormal=normalize(normalMatrix*normal);
        vec4 p=modelViewMatrix*vec4(position,1.0);
        vEye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 vNormal;
      varying vec3 vEye;
      uniform vec3 uColour;
      uniform float uPower,uFalloff;
      void main(){
        float f=max(dot(normalize(vEye),normalize(vNormal)),0.0);
        float halo=pow(f,uFalloff)*0.19+pow(f,uFalloff*9.0)*0.43+pow(f,280.)*1.6;
        gl_FragColor=vec4(uColour,halo*uPower);
        #include <colorspace_fragment>
      }`
  });
  const o=new T.Mesh(new T.SphereGeometry(radius,16,10),mat);
  o.position.set(...xyz);o.name='Optical bloom';parent.add(o);
  return mat.uniforms.uPower;
}

// Piecewise cubic Hermite interpolation of loft stations.
// End slopes flatten at local extrema to keep the skin free of overshoots.
function profile(rows,z) {
  const n=rows.length;
  let j=0; while(j<n-2 && rows[j+1][0]<z) j++;
  const a=rows[j],b=rows[j+1],p=rows[Math.max(0,j-1)],q=rows[Math.min(n-1,j+2)];
  const span=b[0]-a[0], t=clamp((z-a[0])/span),u=1-t, out=[];
  for(let i=1;i<a.length;i++) {
    const s0=a[i]-p[i],s1=b[i]-a[i],s2=q[i]-b[i];
    let m0=(b[i]-p[i])/(b[0]-p[0]),m1=(q[i]-a[i])/(q[0]-a[0]);
    if(s0*s1<=0&&a!==p)m0=0;
    if(s2*s1<=0&&b!==q)m1=0;
    out.push(a[i]*u*u*(1+2*t)+b[i]*t*t*(1+2*u)+span*(m0*u*u*t-m1*t*t*u));
  }
  return out;
}

// Original loft of a short-upper-deck 747-200B, before the winglet era.
// Stations are longitudinal z, half beam, centre, radius to keel and crown,
// and the extra height of the distinctively stepped upper cabin.
const SECTIONS=[
  [-35.35,.025,.02,.02,.02,0],[-35.23,.55,.01,.51,.49,0],
  [-34.86,1.08,.025,1,1.03,0],[-34.2,1.55,.04,1.53,1.54,.12],
  [-33.35,1.94,.015,1.87,1.99,.28],[-31.7,2.49,.02,2.36,2.44,1.32],
  [-30.15,2.89,.045,2.76,2.84,1.91],[-27,3.16,.06,3.08,3.13,2.01],
  [-23,3.24,.05,3.19,3.23,1.97],[-19,3.25,.05,3.21,3.24,1.64],
  [-15,3.25,.05,3.21,3.24,.43],[-12,3.25,.05,3.21,3.24,0],
  [16,3.25,.05,3.21,3.24,0],[21,3.2,.13,3.12,3.12,0],
  [25,2.93,.44,2.75,2.8,0],[29,2.18,1.12,1.95,1.99,0],
  [33,1.28,1.86,1.05,1.1,0],[35.3,.22,2.37,.21,.22,0],
  [35.35,.04,2.37,.04,.04,0]
];
function skin(z,theta,out=.0) {
  const [rx,cy,rb,rt,bump]=profile(SECTIONS,z);
  const c=cos(theta);
  return [(rx+out)*sin(theta),cy+c*((c<0?rb:rt)+out)+bump*Math.pow(Math.max(0,c),1.62),z];
}
function atHeight(z,y,side,offset=.022) {
  let a=0,b=PI;
  for(let i=0;i<10;i++){
    const mid=(a+b)*.5;
    if(skin(z,mid)[1]>y)a=mid;else b=mid;
  }
  return skin(z,side*(a+b)*.5,offset);
}

function aircraft(w,root,shapes) {
  const jet=w.jet=w.group(root);w.dynamic(jet);
  jet.name='Runway 13 · classic 747';
  const shell=new Batch(shapes), fine=new Batch(shapes);
  const paint=standard('Airframe',.39,.16);
  const metal=standard('Brushed aluminium',.41,.47);
  const rubber=matte('Tyres and inlets');
  const lamp=luminous('Cabin and leading-edge lights');
  const W=0xfaf4df, steel=0x9aa4a9, dark=0x26232d, charcoal=0x151823, jade=0x075e5b, gold=0xf3af3d;
  const rng=w.rng(870713);
  const detail=w.group(jet);
  detail.name='Deployed gear, rivets, windows and vanes';
  const beacons=[],strobes=[],landing=[];

  // Off-white upper shell and exposed aluminium underside. The curved
  // two-colour cheatline follows the section through the nose and tail.
  const rings=[];
  for(let i=0;i<SECTIONS.length-1;i++){
    const a=SECTIONS[i][0],b=SECTIONS[i+1][0];
    const n=Math.max(2,Math.ceil((b-a)/1.2));
    for(let j=0;j<n;j++)rings.push(mix(a,b,j/n));
  }
  rings.push(35.35);
  const serviceMap=w.tex(256,1536,(ctx,W,H)=>{
    const wear=w.rng(49138);
    ctx.fillStyle='#e5e6e8';ctx.fillRect(0,0,W,H);
    for(let i=0;i<38;i++){
      const y=H*i/38;
      ctx.fillStyle=wear()<.5?'#55575009':'#ffffff14';ctx.fillRect(0,y,W,H/38);
      ctx.fillStyle='#63656858';ctx.fillRect(0,y,W,1);
      for(let j=0;j<W;j+=5)ctx.fillRect(j,y+2,.86,.86);
    }
    for(let j=0;j<7;j++){
      const x=W*(j+.5)/7;
      ctx.fillStyle='#7a7b7f9f';ctx.fillRect(x,0,1,H);
    }
    for(const [x,z,s] of [[51,-21,26],[154,-20,42],[111,-12,37],[98,17,51],[167,22,20],[71,25,34]]){
      const y=H*(35.35-z)/70.7;
      ctx.lineWidth=1.3;ctx.strokeStyle='#696f73d4';ctx.strokeRect(x,y,s*.76,s);
      ctx.fillStyle='#bbbbc47a';ctx.fillRect(x,y,s*.76,s);
      ctx.fillStyle='#5f5d54aa';ctx.fillRect(x+3,y+7,s*.2,3);
    }
    for(let i=0;i<175;i++){
      const y=H*wear(),x=W*wear(),s=18+wear()*154;
      const grad=ctx.createLinearGradient(x,y,x,y-s);
      grad.addColorStop(0,'#3b342b24');grad.addColorStop(1,'#4e494500');
      ctx.fillStyle=grad;ctx.fillRect(x,y-s,.61+wear()*4,s);
    }
  });
  const belly=standard('Alloy skin and service panels',.45,.33,{map:serviceMap});
  // Shared station coordinates and continuous normals at each colour break
  // keep the skin watertight. Overlaid paint shimmers at approach distance.
  const strip=(m,c,start,end,n)=>{
    const angle=u=>mix(start,end,u);
    shell.surface(m,c,n,rings.length-1,(u,v,i,j)=>skin(rings[j],angle(u)),null,end>start,false,
      (u,v)=>[u,(rings[Math.round(v*(rings.length-1))]+35.35)/70.7],
      (u,v,i,j)=>{
        const z=rings[j],a=angle(u);
        const lengthwise=pt(skin(z+.009,a)).sub(pt(skin(z-.009,a)));
        const tangent=pt(skin(z,a+.003)).sub(pt(skin(z,a-.003)));
        return lengthwise.cross(tangent).normalize();
      });
  };
  strip(paint,W,-1.125,1.125,21);
  strip(belly,0xd3dce2,1.986,TAU-1.986,24);
  for(const s of [-1,1]) {
    strip(paint,jade,s*1.125,s*1.555,4);
    strip(paint,gold,s*1.555,s*1.606,1);
    strip(paint,0x393948,s*1.606,s*1.705,1);
    strip(paint,W,s*1.705,s*1.986,3);
    // Darkened flight deck with angled outer panes and narrow mullions.
    for(const arr of [
      [[-32.78,2.68],[-32.29,3.29],[-31.79,3.48],[-32.15,2.74]],
      [[-32.05,2.76],[-31.69,3.47],[-30.95,3.57],[-30.98,2.77]],
      [[-30.88,2.76],[-30.86,3.54],[-30.11,3.46],[-29.97,2.74]]
    ]) {
      const p=arr.map(([z,y])=>atHeight(z,y,s,.05));
      shell.quad(rubber,charcoal,...p);
      fine.path(metal,steel,[...p,p[0]],.038,5);
    }
    const doorStations=[-25.45,-12.7,-.6,12.9,23.25];
    const pane=(z,y,width,height)=>{
      const mid=atHeight(z,y,s,.07), trig=atHeight(z,y+.12,s,.07);
      const angle=Math.atan2(mid[0]-trig[0],trig[1]-mid[1]);
      const q=euler(0,0,angle);
      fine.box(rubber,0x17212a,...mid,.08,height+.055,width+.05,q);
      if(rng()>.23)fine.box(lamp,rng()>.2?0xffcb78:0xffecd1,mid[0]+s*.048,mid[1]+.01,z,.04,height*.79,width*.89,q);
    };
    for(let i=0;i<76;i++) {
      const z=-28.1+i*.715;
      if(doorStations.some(h=>Math.abs(h-z)<.88))continue;
      pane(z,.72,.3,.4);
    }
    for(let i=0;i<10;i++)pane(-27.7+i*.75,3.58,.28,.34);
    for(const z of doorStations) {
      const ring=[];
      for(const [zz,y] of [[-.53,1.52],[-.54,.5],[-.54,-.54],[-.42,-.67],[.42,-.67],[.54,-.54],[.54,.5],[.53,1.52],[.42,1.62],[-.42,1.62],[-.53,1.52]]) {
        ring.push(atHeight(z+zz,y,s,.077));
      }
      fine.path(rubber,0x565456,ring,.027,4);
      pane(z,.73,.24,.29);
      fine.box(metal,0xe2d6b5,...atHeight(z,.11,s,.065),.055,.077,.34);
    }
    for(const z of [-23.7,-15,16,20.5]) {
      fine.path(metal,0x7a7c81,Array.from({length:10},(_,i)=>skin(z,s*(2.1+i*.114),.02)),.013,4);
    }
  }

  // Airfoils use defined stations, leading edges and split surfaces. Chords
  // fall away behind the deployed landing flaps in the outboard view.
  function wing(rows,s,isTail=false) {
    const blade=(x,f,bottom=false,delta=0)=>{
      const [lead,trail,y,thick]=profile(rows,x);
      const bulge=Math.max(0,sin(PI*Math.pow(clamp(f),.69)));
      return [s*x,y+(bottom?-.38:.62)*thick*Math.pow(bulge,.58)-.08*f+delta,mix(lead,trail,f)];
    };
    const first=rows[0][0], last=rows[rows.length-1][0], subdivisions=isTail?10:19;
    const endF=isTail?1:.84;
    for(const lower of [false,true]) {
      shell.surface(paint,lower?0xb1b7b8:0xc4c9c8,12,subdivisions,(u,v)=>{
        const f=mix(.11,endF,u);
        return blade(mix(first,last,v),f,lower);
      },null,(s<0)!==lower);
      shell.surface(metal,0xc8c8bd,4,subdivisions,(u,v)=>blade(mix(first,last,v),u*u*.11,lower),null,(s<0)!==lower);
    }
    shell.surface(metal,steel,9,1,(u,v)=>blade(last,u*endF,v===1));
    if(isTail)return;
    shell.surface(metal,0x747577,2,subdivisions,(u,v)=>blade(mix(first,last,v),endF,u>.5));
    for(const [x0,x1,droop] of [[3.34,8.9,1.46],[9.06,13.6,1.26],[13.76,19.14,1.06],[19.28,24.8,.77],[24.92,29.8,.21]]) {
      const flap=(u,v,off)=>{
        const x=mix(x0,x1,v);
        const a=blade(x,mix(.824,1.03,u),true);
        return add(a,0,off-u*droop-.045,.055+u*.16);
      };
      for(const h of [-.05,.08])shell.surface(paint,h>0?0xc4c7bd:0x858d94,4,3,(u,v)=>flap(u,v,h),null,(s<0)===(h>0));
      shell.quad(metal,0x515562,flap(1,0,-.05),flap(1,1,-.05),flap(1,1,.08),flap(1,0,.08));
      fine.path(metal,0x575966,[flap(.56,0,-.061),flap(.56,.5,-.061),flap(.56,1,-.061)],.035);
      if(x1<26) {
        const x=x1-.3,p=blade(x,.757,true);
        shell.ball(paint,0xb5b9b5,p[0],p[1]-.18,p[2]+.87,.265,.326,1.72,euler(.19,0,0));
      }
    }
    for(const x of [5.1,8.85,13.65,16.6,19.22,24.92,27.62]) {
      fine.path(metal,0x6e7782,Array.from({length:8},(_,i)=>blade(x,i*.117,true,-.018)),.016,4);
    }
    const nav=blade(last,.06);
    shell.ball(lamp,s<0?0xff1910:0x00ff6f,...nav,.135,.124,.36);
    beacon(jet,nav,1.23,s<0?0xff340d:0x24fa6b);
    strobes.push(beacon(jet,blade(last,.77),2.15,0xe9fcff,3.7));
    for(const x of [4.08,4.69,9.94]) {
      const pos=blade(x,.006,true,-.12);
      shell.ball(lamp,0xfff6d2,...pos,.193,.185,.16);
      landing.push(beacon(jet,add(pos,0,0,-.11),x>5?1.72:2.23,0xffe0a4,2.9));
    }
  }
  const WING=[[1.35,-11.1,10.1,-1.32,2.06],[3.28,-9.74,10.26,-1.25,1.9],
    [8.6,-5.76,10.5,-.62,1.31],[12.05,-3.16,10.42,-.21,1.04],
    [21.52,4.12,11.58,.92,.68],[27.6,8.73,12.7,1.81,.45],[29.8,10.71,13.37,2.22,.29]];
  const STAB=[[.82,22.6,33,1.12,1.13],[2.4,23.28,32.97,1.27,.99],[11.1,30,34.15,2.6,.34]];
  shell.add(paint,0xa5afb5,new T.SphereGeometry(1,32,20),0,-1.8,1.84,3.91,1.77,12.76);
  for(const s of [-1,1]){wing(WING,s);wing(STAB,s,true);}
  // Distinctive wide fin and independent rudder.
  const fin=[[1.8,17.9,34.1,.86],[3.59,20.95,34.12,.76],[4.6,22.55,34.16,.69],
             [11.88,28.31,34.22,.34],[13.34,29.54,34.27,.19]];
  for(const s of [-1,1]){
    const point=(f,y,extra=0)=>{
      const [a,b,h]=profile(fin,y);
      return [s*(h*Math.pow(Math.max(0,sin(f*PI)),.42)+extra),y,mix(a,b,f)];
    };
    shell.surface(paint,jade,9,11,(u,v)=>point(u,mix(1.8,13.34,v)),null,s>0);
    for(const [h,c] of [[5.75,gold],[6.53,W]]) {
      shell.surface(paint,c,8,2,(u,v)=>point(u,h+(1-u)*3.67+v*.56,.054),null,s>0);
    }
    fine.path(rubber,0x144247,Array.from({length:9},(_,i)=>point(.78,2.8+1.31*i,.015)),.032,4);
  }
  shell.ball(lamp,0xffffcf,0,2.47,35.34,.12,.13,.18);
  beacon(jet,[0,2.47,35.4],1.86,0xfff3e0);

  // Four turbofans with rolled intake lip, recessed vane ring, exhaust,
  // spinner cone, cowling seams and separately lofted pylons.
  const cowl=[[-3.19,1.32],[-3.11,1.415],[-2.69,1.48],[-1.56,1.48],[.55,1.39],
    [1.63,1.21],[1.77,1.09],[1.86,.89],[2.68,.78],[3.02,.63]];
  for(const s of [-1,1])for(const [x,y,z] of [[9.69,-3.36,-5.92],[20.74,-1.54,2.17]]) {
    const axis=[s*x,y,z],round=(a,r,v)=>add(axis,r*sin(a),r*cos(a),v);
    const patch=(dest,m,c,z0,z1,r0,r1,nu=20)=>dest.surface(m,c,nu,1,(u,v)=>round(u*TAU,mix(r0,r1,v),mix(z0,z1,v)),null,true,true);
    const [lead,,wy]=profile(WING,x);
    for(const side of [-1,1]) {
      const ox=side*.32+s*x;
      shell.quad(paint,0x9da3a6,[ox,y+.93,z-1.62],[ox,wy+.12,lead-.07],[ox,wy-.11,lead+3.1],[ox,y+.94,z+1.68]);
    }
    shell.box(metal,0x86929a,s*x,y+1.29,z+.46,.67,.61,3.12);
    const cowlRings=[[-3.11,W],[-3.02,W],[-2.83,W],[-2.62,jade],[-2.44,W],[-2.37,gold],[-2.31,W],[-1.45,steel],[-1.397,W],[-.6,W],[.37,steel],[.423,W],[.86,W],[1.19,W],[1.63,W]];
    for(let i=0;i<cowlRings.length-1;i++){
      const [start,c]=cowlRings[i],end=cowlRings[i+1][0];
      patch(shell,paint,c,start,end,profile(cowl,start)[0],profile(cowl,end)[0]);
    }
    patch(shell,metal,0xe2ddcc,-3.11,-3.25,1.415,1.26);
    patch(shell,metal,0xaeb6b8,-3.25,-2.82,1.26,1.22);
    patch(shell,rubber,0x262c32,-2.82,-2.16,1.22,1.17);
    patch(shell,metal,0x8b918c,1.63,1.82,1.21,.86);
    patch(shell,metal,0x63676a,1.82,2.82,.85,.71);
    patch(shell,rubber,dark,2.82,3.31,.69,.21);
    shell.drum(rubber,charcoal,...add(axis,0,0,-2.14),1.24,.08,22,euler(PI*.5));
    shell.ball(metal,0x59616b,...add(axis,0,0,-2.32),.28,.28,.52);
    for(let k=0;k<26;k++) {
      const a=k*TAU/26;
      fine.quad(metal,k%2?0x515962:0x414450,round(a,.26,-2.42),round(a+.08,1.18,-2.31),round(a+.21,1.18,-2.21),round(a+.18,.26,-2.26));
    }
  }
  // Four four-wheel main bogies and the twin-wheel nose assembly.
  function gear(x,y,z,nose=false) {
    const side=x<0?-1:1;
    const top=nose?-2.5:-1.84, bottom=y;
    const r=nose?.455:.644;
    shell.rod(metal,0xc3c2ad,[x,top,z],[x,bottom,z],nose?.116:.185,8);
    shell.rod(metal,0x92908a,[x,nose?-3:-2.94,z],[x,y+.73,z],nose?.182:.236,8);
    const dz=nose?1.73:-1.5;
    shell.rod(metal,steel,[x-side*(nose?0:1.2),top,z+dz],[x,y+.57,z],.116,6);
    const wheelOffsets=nose?[0]:[-.83,.83];
    for(const ax of wheelOffsets) {
      const h=y-ax*.145;
      shell.rod(metal,0x797c7d,[x-.65,h,z+ax],[x+.65,h,z+ax],.17,7);
      for(const k of [-1,1]) {
        const xx=x+k*(nose?.271:.493);
        const q=euler(0,0,PI*.5);
        shell.drum(rubber,0x1c1b22,xx,h,z+ax,r,nose?.353:.51,14,q);
        fine.drum(metal,0x9f9c8e,xx,h,z+ax,r*.61,nose?.37:.531,12,q);
        fine.drum(rubber,0x33333a,xx,h,z+ax,r*.28,nose?.41:.55,10,q);
      }
    }
    if(!nose)shell.rod(metal,steel,[x,y+.13,z-.86],[x,y-.13,z+.86],.14,7);
    if(nose) {
      shell.box(rubber,0x282729,0,-3.063,z+.11,.96,.149,2.28);
      for(const k of [-1,1]) {
        shell.box(paint,0x9c9d99,k*.48,-3.32,z+.17,.07,.87,2.2,euler(0,0,k*.05));
        const pos=[k*.185,y+.77,z-.22];
        shell.ball(lamp,0xfffacd,...pos,.14);
        landing.push(beacon(jet,pos,1.86,0xffe4a8));
      }
    } else {
      shell.box(paint,0x94999a,x+.54*side,top-.53,z-.04,.088,1.69,2.52,euler(0,0,-side*.33));
      if(Math.abs(x)>4){
        shell.box(rubber,0x35363a,x,-1.76,z,.98,.101,2.53,euler(0,0,side*.12));
      }else{
        shell.box(rubber,0x48484b,x,-3.177,z,.87,.11,2.29,euler(0,0,side*.234));
        shell.box(paint,0x7c8586,x+side*.43,-3.27,z,.082,.53,2.34,euler(0,0,-side*.26));
      }
      fine.rod(metal,0xa7a496,[x+.12,y+.46,z],[x+.12,y+.22,z+.69],.068,6);
      fine.rod(metal,0xc4bfb3,[x-.12,y+.46,z],[x-.12,y+.22,z-.69],.068,6);
    }
    fine.rod(rubber,0x2a2533,[x+.14,top,z+.12],[x+.27,y+.19,z+.1],.047,5);
  }
  gear(0,-5.77,-25.09,true);
  for(const s of [-1,1]) {
    gear(s*5.39,-5.69,3.11);
    gear(s*1.91,-5.72,6.27);
  }
  for (const p of [[0,3.42,-5.2],[0,-3.64,1.24]]) {
    shell.ball(lamp,0xeb3824,...p,.165,.103,.165);
    beacons.push(beacon(jet,p,2.75,0xff2b16));
  }
  shell.flush(jet,'747 · primary structure');
  fine.flush(detail,'747 · small parts');
  jet.visible=false;

  // Constant-speed descending right turn. Integrate horizontal velocity once
  // to avoid tying the flight path, bank angle or strobe cadence to frame rate.
  const rate=60, samples=[], speed=63.6, turn=47*PI/180, finish=12;
  const heading=t=>{
    const p=clamp(t/finish);
    return .46 - turn*(p<.78?p:(.78+(p-.78)*(1-(p-.78)/.44)))/.89;
  };
  let x=0,z=0;
  for(let i=0;i<=rate*25;i++){
    const t=i/rate, h=heading(t);
    samples.push([x,54-(t-9)*3.34,z,h,-Math.atan(speed*(h-heading(t+.01))*100/9.81)]);
    x-=sin(h)*speed/rate;
    z-=cos(h)*speed/rate;
  }
  const origin=samples[rate*9];
  function animate(time){
    const t=Math.max(0,time)%45;
    jet.visible=time>=0 && t<24.9;
    const idx=Math.min((samples.length-2),Math.floor(t*rate)), k=clamp(t*rate-idx);
    const [x,y,z,hdg,roll]=between(samples[idx],samples[idx+1],k);
    jet.position.set(13+x-origin[0],y,5+z-origin[2]);
    jet.rotation.set(.047,hdg,roll,'YXZ');
    detail.visible=Math.abs(t-9)<(w.quality==='low'?3.8:6);
    const beat=t%1.19;
    for (const u of beacons) u.value=w.steady?.39:.025+2.9*Math.exp(-Math.pow((beat-.42)/.069,2));
    for (const u of strobes) u.value=w.steady?.27:(beat<.055||beat>.155&&beat<.207)?3.1:0;
    for (const u of landing) u.value=.18+1.42*clamp((11.16-t)/2.65);
  }
  animate(w.state.roofTime);
  return animate;
}

// Local coordinates of a frontage. The same joinery and plumbing can face
// any one of the four narrow alleys around this particular tenement.
function frontage(batch,x,y,z,angle=0) {
  const sx=sin(angle), sz=cos(angle), rotation=euler(0,angle);
  const P=(u,v,d)=>[x+u*sz+d*sx,y+v,z-u*sx+d*sz];
  return {
    P,
    box:(m,c,u,v,d,w,h,t,q)=>batch.box(m,c,...P(u,v,d),w,h,t,q?rotation.clone().multiply(q):rotation),
    line:(m,c,a,b,r,n=5)=>batch.rod(m,c,P(...a),P(...b),r,n),
    surface:(m,c,u,v,d,w,h,shade,uv)=>batch.quad(m,c,P(u-w*.5,v-h*.5,d),P(u+w*.5,v-h*.5,d),P(u+w*.5,v+h*.5,d),P(u-w*.5,v+h*.5,d),uv,shade)
  };
}

// Recessed steel casements, some open, some backed with roller blinds.
// All the glazing bars, slats, folds and shelves are at separate depths.
function casement(f,m,u,v,d,width,height,light,rnd,close) {
  const w=width,h=height;
  const c=light||0x344853;
  const glow=light?m.lit:m.distant;
  const left=u-w*.5,right=u+w*.5,top=v+h*.5,bottom=v-h*.5;
  const shade=.6+.52*rnd();
  f.surface(glow,color(c,shade),u,v,d,w,h,[.32,.45,.93,.77]);
  if(!close)return;
  const frame=rnd()>.58?0x615d54:0x34393a;
  const split=.24+rnd()*.52;
  const side=rnd()>.42?1:-1;
  const windowCentre=u+side*w*(.5-split*.5);
  // Glimpses of fabric inside and rows of partly shut metal venetians.
  const type=rnd();
  if(type<.31) {
    const blind=.25+.51*rnd();
    const counter=5+Math.floor(rnd()*4);
    for(let k=0;k<counter;k++){
      const y=top-(k+.5)*h*blind/counter;
      f.surface(glow,color(c,.16+.23*rnd()),u,y,d+.014,w,h*blind*.69/counter,[.48,.44,.94,.88]);
    }
  }else if(type<.84){
    const cloth=light?color(c,.22+rnd()*.31):color(0x705b49,.75);
    for(let k=0;k<7;k++){
      const x=windowCentre+w*split*((k+.5)/7-.5);
      const alpha=k%2===0?.48:.92;
      f.surface(glow,cloth,x,v,d+.016+.002*(k%2),split*w*.147,h,[alpha*.65,.51,alpha*.95,1.05]);
    }
  }
  if(light&&rnd()<.56)f.surface(m.lit,color(c,1.45),u+.046,top-.079,d+.023,w*.58,.034);
  f.box(m.distant,frame,u,bottom,d+.027,w+.14,.064,.19);
  // Deep reveals make the lit interior disappear gradually at a grazing angle.
  for(const x of [left,right])f.box(m.distant,frame,x,v,d+.043,.041,h+.063,.162);
  if(w>1.4)for(const s of [-1,1])f.box(m.distant,frame,u+s*w*.247,v,d+.051,.027,h,.049);
  if(rnd()<.47){
    const z=.07+ .025*rnd();
    const height=.11+.29*rnd();
    const x=u+(rnd()-.5)*w*.61;
    f.box(m.distant,rnd()<.5?0x755042:0x386359,x,bottom+height*.5,d+z,.18+height*.26,height,.131);
    for(let k=0;k<4;k++)f.line(m.distant,0x263d2e,[x,bottom+height,d+z],[x+.28*(rnd()-.5),bottom+height+.29*rnd(),d+z+.06*rnd()],.017,4);
  }
}

const octant=(x,z)=>Math.floor((Math.atan2(x,z)/TAU+1)%1*8);
function terrain(land,blocks,materials,rng) {
  const {mountain,distant,lit}=materials;
  // Rings are 3D ridges with irregular spurs and valleys, not a skydome.
  land.box(distant,0x373c42,0,-35.5,0,2000,3,2000);
  const ridges=[[510,58,0x5d6374],[694,91,0x57576b],[867,155,0x535d77]];
  ridges.forEach(([radius,height,shade],n)=>{
    const samples=380, rough=Array.from({length:samples},()=>rng()-.5);
    const elevation=(a,i)=>{
      const b=a+n*.37;
      let peak=.63+.18*sin(b*7)+.125*cos(b*11)+.131*sin(b*4)+.048*cos(b*19)
        +.035*sin(b*53)+.03*sin(b*82)+.021*sin(b*104)+rough[i%samples]*.05;
      // Preserve an open corridor out over the bay toward the runway.
      const lane=clamp((1-Math.cos(a-2.78))*7.5);
      peak*=.06+lane*.94;
      if(n===1)peak+=.38*Math.exp(-Math.pow((a-1.47)/.11,2));
      return Math.max(0,peak*height);
    };
    land.surface(mountain,shade,samples,8,(u,v,i,j)=>{
      const a=u*TAU,f=j<5?v*1.6:(8-j)/3;
      const r=radius+(v-.625)*225+15*sin(7*a)+9*cos(22*a)+6*sin(34*a+v*5);
      const slope=(1-f)*f*17*sin(a*25+v*4);
      return [sin(a)*r,mix(-37,elevation(a,i),f)+slope,cos(a)*r];
    },(u,v,i,j,p)=>{
      const fine=sin(u*TAU*56+v*3)*.062+cos(u*TAU*17)*.128+rough[i%samples]*.074;
      return color(0xffffff,.61+.28*v+fine);
    },true,true);
  });
  // Housing-estate blocks beyond the perimeter roads. The stacked gallery
  // ledges, cores and setbacks matter more at this distance than the paint.
  const tones=[0x9d9c98,0xa5a9ac,0xad9d88,0x8e9499,0x98a9a1,0xaa9d99,0xb7b4a4];
  const windows=[0xffc37e,0xffac74,0xc7e8cd,0xf0c890,0x94b2b2];
  const pick=arr=>arr[Math.floor(rng()*arr.length)];
  for(let i=-10;i<=10;i++)for(let j=-9;j<=9;j++) {
    const x=i*42+(rng()-.5)*16,z=j*42+(rng()-.5)*18,r=Math.hypot(x,z);
    if((Math.abs(x)<113&&Math.abs(z)<77)||Math.abs(x+.37*z)<70&&z<0||r>485||rng()<.29)continue;
    const b=blocks[octant(x,z)];
    const heightBias=clamp((r-98)/225);
    const upper=3+heightBias*(24+rng()*46), h=upper*(.28+.72*rng())-(1-heightBias)*rng()*9;
    const width=17+rng()*18,depth=12+rng()*17,c=pick(tones);
    b.box(distant,c,x,(h-33)*.5,z,width,33+h,depth);
    b.box(distant,color(c,.75),x+(rng()-.5)*5,h+1.45,z,width*.44,2.9,depth*.58);
    if(rng()>.5) {
      const d=1.7+5.1*rng();
      b.box(distant,0x514f54,x,h+2.9+d*.5,z,.22,d,.22);
      if(rng()>.65)b.box(lit,0xd43726,x,h+2.94+d,z,.74,.47,.47);
    }
    for(const side of [0,1]) {
      if(side&&Math.abs(x)<r*.3||!side&&Math.abs(z)<r*.28)continue;
      const yAngle=side?(x<0?PI*.5:-PI*.5):(z<0?0:PI);
      const span=(side?width:depth)*.5;
      const face=frontage(b,x+sin(yAngle)*span,h,z+cos(yAngle)*span,yAngle);
      const w=side?depth:width, floors=Math.min(17,Math.max(2,Math.ceil((h+6)/3.1)));
      const count=Math.round(w/3.55);
      const weather=(i*3+j*4)%7;
      for(let f=0;f<floors;f++) {
        const v=-1.7-f*3.1;
        face.surface(distant,color(0x3f5062,.65+rng()*.67),0,v,.105,w*.949,1.68,[.7,.84,1,.87]);
        if((i+j)%3===0)face.box(distant,0x888c8e,0,v-.78,.23,w*.97,.42,.58);
        if(weather===1||weather===-2)face.surface(distant,0x575c61,0,v+.96,.136,w*.98,.325);
        const litCount=rng()*count*.51;
        for(let k=0;k<litCount;k++){
          const col=Math.floor(rng()*count);
          const cx=w*.94*((col+.5)/count-.5);
          const width=w/count*(k%2===0?.606:.46),strength=.36+.12*Math.abs((k+f+weather)%6);
          face.surface(lit,color(pick(windows),strength),cx,v,.277,width,1.27,[.52,.7,1,.98]);
          if(r<267&&k%3===0)face.surface(distant,0x5e615e,cx,v,.36,.193,1.52);
        }
      }
      for(let k=1;k<count;k++){
        const u=w*.94*(k/count-.5);
        if(k%2===1&&r>240)face.surface(distant,c,u,-floors*1.58,.21,.58,floors*3.05);
        else face.box(distant,color(c,.83),u,-floors*1.58,.24,k%3?1.16:1.82,floors*3.06,.79);
      }
      if(rng()>.6)face.box(distant,c,-w*.12,1.38-floors*1.52,1.4,3.18,floors*3.1+2.76,3.18);
    }
  }
  // The airport is low and screened by apartment blocks, but its approach
  // lights occupy real positions in the corridor beyond the nearest roofs.
  const runway=frontage(land,172,-30,-452,2.78);
  runway.box(distant,0x353841,0,-.36,261,58,.72,532);
  for(const side of [-1,1])for(let k=0;k<27;k++) {
    runway.box(lit,k<6?0xffb14d:0xe1edeb,28*side,.28,k*19.2,.71,.65,.66);
  }
}

function yagi(b,m,x,y,z,h,angle,tier,rng) {
  const pipe=tier>1?m.pipe:m.distant;
  const lead=tier>1?m.lead:m.distant;
  const oxides=[0x63554c,0x606568,0x855b44,0x424347,0x626064,0x786455];
  const c=oxides[Math.floor(rng()*oxides.length)];
  const rod=tier>1?0x848484:0x55595e;
  const a=[x,y,z],lean=tier===3?.079:.12;
  const top=add(a,(rng()-.5)*lean*2,h,(rng()-.5)*lean*2);
  const pole=tier===3?.023:tier===2?.027:.032;
  const n=tier===3?10:tier===2?6:4;
  b.rod(pipe,c,a,top,pole,n);
  if(tier>1) {
    b.rod(pipe,0x574c42,a,between(a,top,.32),pole+.008,n);
    for(const v of [.31,.69,.908])b.rod(pipe,0x998979,between(a,top,v),between(a,top,v+.016),pole+.014,n);
    b.box(m.stone,0x807667,x,y+.108,z,.46,.216,.36);
  }
  if(tier===3){
    // Zinc plate screwed through two rusting straps into the ballast.
    b.box(pipe,c,x,y+.222,z,.216,.013,.217);
    for(const k of [-1,1])for(const d of [-1,1])b.drum(pipe,0x797268,x+k*.079,y+.24,z+d*.079,.014,.039,6);
    b.rod(lead,0x2b2929,add(a,.026,.1,.029),add(top,.026,-.21,.029),.009);
  }
  const count=tier>0&&h>2.4&&rng()<.35?2:1;
  for(let beam=0;beam<count;beam++) {
    const pivot=between(a,top,1-(.24+.84*beam)/h);
    const frame=frontage(b,...pivot,angle+beam*.79);
    const length=(.89+rng()*.9)*(beam===1?.81:1);
    const width=(.53+rng()*.68)*(beam===1?1.4:1);
    const elements=tier<1?4:Math.floor(5+rng()*6);
    const radius=tier===3?.008:tier===2?.0105:tier===1?.013:.017;
    const tilt=(rng()-.4)*.2;
    const front=-length*.31;
    const rear=front+length;
    const point=(u,v,d)=>[u,v+d*tilt,d];
    frame.line(pipe,rod,point(0,0,front),point(0,0,rear),radius*1.64,n);
    for(let k=0;k<elements;k++) {
      const f=k/(elements-1),d=mix(front+.028,rear-.028,f);
      const half=width*(.53-.21*f);
      const bent=k===elements-1&&rng()<.18?.064:0;
      frame.line(pipe,rod,point(-half,.013,d),point(half,.013+bent,d),radius,tier>1?6:4);
      if(tier===3)frame.box(lead,0x453a37,0,d*tilt+.011,d,.052,.044,.04);
    }
    if(tier>0){
      for(const s of [-1,1]){
        const d=front-.08;
        frame.line(pipe,c,point(0,0,front),point(0,s*.231,d),radius*1.25,n);
        frame.line(pipe,rod,point(-width*.51,s*.231,d),point(width*.51,s*.231,d),radius,n);
      }
    }
    if(tier>1) {
      frame.box(lead,0x373134,0,-.043,0,.113,.099,.12);
      b.wire(lead,0x222527,frame.P(.049,0,front+.18),frame.P(.031,-.42,.016),.183,.009,6,4);
      const d=front+length*.29;
      const w=width*.38;
      for(const s of [-1,1]) {
        frame.line(pipe,rod,point(0,-.04,d+s*.044),point(w,-.04,d+s*.044),radius,n);
        frame.line(pipe,rod,point(s*w,-.04,d-.044),point(s*w,-.04,d+.044),radius,n);
        frame.line(pipe,rod,point(-w,-.04,d+s*.044),point(0,-.04,d+s*.044),radius,n);
      }
    }
  }
  return top;
}

function neighbourhood(w,root,shapes,m) {
  const rng=w.rng(19890114),pick=a=>a[Math.floor(rng()*a.length)];
  const panorama=w.group(root); w.dynamic(panorama);
  panorama.name='Kowloon · basin and ridgelines';
  const terrainBatch=new Batch(shapes);
  const apartments=Array.from({length:8},()=>new Batch(shapes));
  terrain(terrainBatch,apartments,m,rng);
  terrainBatch.flush(panorama,'Basin');
  apartments.forEach((b,i)=>b.flush(panorama,'Distant housing '+i));

  function plots(lo,hi,n,w0,w1) {
    const a=[[lo,hi]];
    for(let i=0;i<n;i++) {
      const left=a[0][0]-.1-rng()*.55, right=a[a.length-1][1]+.1+rng()*.55;
      a.unshift([left-mix(w0,w1,rng()),left]);
      a.push([right,right+mix(w0,w1,rng())]);
    }
    return a;
  }
  const X=plots(-5,5,10,6,11);
  const Z=plots(-4,9,8,4.7,8.1);
  const body=[0x9c9381,0xb2aba0,0x97a297,0xa2aaa2,0xb2a483,0x8c7d7a,0xb0a18b,0x94939a];
  const lower=[0x5a625d,0x65605b,0x605e5d,0x56626a];
  const paint=[0x427575,0x657568,0x937260,0x21686e,0x576156,0x8d5142,0x836960,0x396679];
  const warm=[0xffb967,0xffcf8e,0xffd1aa,0xcadfa8,0x9ed9ca,0xe4cb94];
  const lead=c=>color(c,.64);
  const volumes=[];
  for(let ix=0;ix<X.length;ix++) for(let iz=0;iz<Z.length;iz++) {
    if(ix===10&&iz===8)continue;
    const dx=ix-10,dz=iz-8;
    const [a,b]=X[ix],[c,d]=Z[iz];
    const x=(a+b)*.5,z=(c+d)*.5;
    const distance=Math.hypot(x,z-2.5);
    let h=-5.7+7.8*rng();
    if(Math.abs(dx)<2&&dz===1)h=dx===0?-3.25:dx>0?-1.32:-2.61;
    if(dx===0&&dz===-1)h=-2.2;
    if(dz===0&&Math.abs(dx)<2)h=dx===1?-2.84:-1.55;
    if(dz>0&&Math.abs(dx)<2)h=Math.min(h,-1.22);
    const width=b-a-.02,depth=d-c-.02;
    volumes.push({x,z,h,width,depth,dx,dz,distance});
  }
  // Sector batches are culled independently. Fine fixtures are attached to
  // a Three LOD with a short exterior range. Silhouettes remain continuous.
  const sectors=Array.from({length:16},()=>({core:new Batch(shapes),fine:new Batch(shapes)}));
  for(const block of volumes) {
    const {x,z,h,width,depth,dx,dz,distance:r}=block;
    const trimRand=w.rng(197711+(dx+13)*379+(dz+16)*43);
    const tier=r<23?2:(r<46?1:0);
    const part=sectors[octant(x,z-2.5)+(r>23?8:0)];
    const b=part.core, fine=part.fine;
    const c=pick(body),flat=pick(lower);
    const wall=pick(paint);
    b.box(m.distant,c,x,(h-33)*.5,z,width,33+h,depth);
    b.box(m.distant,flat,x,h-.015,z,width+.07,.14,depth+.07);
    const outerWallY=.23+rng()*.6;
    for(const angle of [0,PI*.5,PI,PI*1.5]) {
      const isZ=Math.abs(cos(angle))>.5;
      const outer=(isZ?depth:width)*.5,w=isZ?width:depth;
      const face=frontage(b,x+sin(angle)*outer,h,z+cos(angle)*outer,angle);
      face.box(m.distant,color(c,.76),0,outerWallY*.5,0,w,.05+outerWallY,.125);
      if(r<27) face.box(m.distant,flat,0,outerWallY+.048,0,w+.022,.065,.182);
      if(x*sin(angle)+(z-2.5)*cos(angle)>-.2||r>38)continue;
      const count=Math.max(2,Math.floor(w/2.4)), step=(w-.53)/count;
      const levels=r<16?3:r<24?2:1;
      const fx=frontage(fine,...face.P(0,0,.0),angle);
      for(let j=0;j<levels;j++){
        const vy=-1.61-2.73*j;
        face.box(m.distant,color(c,.61),0,vy-1.14,.049,w+.1,.186,.26);
        for(let k=0;k<count;k++) {
          const u=(k+.5-count*.5)*step;
          const sw=step*(.67+rng()*.22);
          const lamp=rng()<.46;
          const pc=pick(warm);
          face.box(m.distant,0x33343a,u,vy,.026,sw+.134,1.62,.078);
          casement(face,m,u,vy,.074,sw,1.49,lamp?pc:null,trimRand,r<17&&j===0);
          const trim=pick(lower);
          fx.box(m.distant,trim,u,vy+.22,.132,sw+.057,.058,.053);
          fx.box(m.distant,trim,u,vy,.142,.069,1.51,.058);
          fx.box(m.distant,0x4c4947,u,vy+.9,.137,sw+.22,.082,.449,euler(.23));
          if(r>23)continue;
          // Caged balconies, small box AC units, and rusted cages.
          if(rng()<.58) {
            const wire=pick(lower);
            for(const v of [-.77,.18,.76])fx.box(m.distant,wire,u,vy+v,.424,sw,.047,.04);
            for(let j=0;j<=10;j++)fx.box(m.distant,wire,u+sw*(j/10-.5),vy,.424,.029,1.54,.035);
            for(const su of [-1,1]) {
              fx.box(m.distant,wire,u+su*sw*.5,vy,.26,.049,1.57,.35);
            }
            fx.box(m.distant,0x635b50,u,vy-.77,.23,sw+.035,.129,.437);
            if(rng()<.6)fx.box(m.distant,pick(paint),u-.14,vy-.304,.238,.88,.81,.263);
          } else {
            const hu=u+(rng()-.5)*.6;
            fx.box(m.distant,0xb2a989,hu,vy-.47,.25,.75,.53,.56);
            for(let k=0;k<7;k++)fx.box(m.distant,0x383535,hu,vy-.64+k*.054,.539,.6,.032,.029);
            fx.box(m.distant,0x694d42,hu,vy-.785,.24,.813,.06,.54);
            for(let a=0;a<3;a++)fx.surface(m.distant,0x81533a,hu-.3+.274*a,vy-1.076,.008,.042,.7);
          }
        }
      }
      if(r<22) {
        for(let k=0;k<2;k++){
          const u=w*.5-.21-k*.21;
          fx.line(m.pipe,k?0x87563d:0x585851,[u,-8,.194],[u,.63,.194],k?.045:.071,7);
          fx.line(m.pipe,0x5b5757,[u,.63,.194],[u,.66,-.87],.062,7);
          for(let a=0;a<4;a++)fx.box(m.pipe,0x403d3e,u,-2.22*a-.42,.133,.191,.085,.261);
        }
      }
    }

    const hutX=x+(rng()-.5)*width*.31,hutZ=z+(rng()-.5)*depth*.29;
    const ww=width*(.34+rng()*.26),dd=depth*(.32+rng()*.32);
    const occupied=rng()<.69;
    let cap=h+.06;
    if(occupied) {
      const hh=1.88+rng()*.95;
      cap=h+hh+.13;
      const tin=rng()<.6;
      const body=tin?wall:color(c,.92);
      b.box(m.distant,body,hutX,h+hh*.5,hutZ,ww,hh,dd);
      b.box(m.distant,tin?pick(lower):0x80786e,hutX,h+hh+.025,hutZ,ww+.44,.149,dd+.38);
      const angle=Math.abs(x)>Math.abs(z)?(x>0?-PI/2:PI/2):(z>0?PI:0);
      const reach=Math.abs(x)>Math.abs(z)?ww*.5:dd*.5;
      const spread=Math.abs(x)>Math.abs(z)?dd:ww;
      const F=frontage(b,hutX+sin(angle)*reach,h,hutZ+cos(angle)*reach,angle);
      const F2=frontage(fine,...F.P(0,0,0),angle);
      F.box(m.distant,pick(lower),spread*.24,hh*.44,.059,Math.min(.87,spread*.35),hh*.861,.094);
      F.box(m.distant,0x3c3a3b,-spread*.21,hh*.57,.054,spread*.35,.89,.103);
      const glow=rng()>.39?pick(warm):null;
      casement(F,m,-spread*.21,hh*.583,.122,spread*.31,.74,glow,trimRand,tier>1);
      if(tier>0) {
        F2.box(m.distant,pick(lower),-spread*.21,hh*.57,.176,.061,.858,.068);
        F2.box(m.distant,pick(lower),-spread*.21,hh*.58,.184,spread*.34,.049,.064);
        F2.box(m.distant,0x55534b,-spread*.21,hh*.57+.54,.263,spread*.412,.059,.61,euler(.26));
        if(tin) {
          for(let k=-spread*.49;k<spread*.49;k+=.118)F2.box(m.distant,lead(wall),k,hh*.5,.018,.036,hh,.028);
          for(let k=-ww*.49;k<ww*.5;k+=.16)fine.box(m.distant,0x77716c,hutX+k,h+hh+.113,hutZ,.056,.045,dd+.358);
        }
      }
      if(rng()>.45) {
        const cx=hutX+.19,cy=h+hh+.13,cz=hutZ-.09, size=.39+rng()*.56;
        b.drum(m.distant,0x87887f,cx,cy+.635,cz,size,1.27,tier>0?10:7);
        b.drum(m.distant,0x504d4b,cx,cy+1.31,cz,size+.06,.104,tier>0?10:7);
        if(tier>0)for(const lev of [.09,.61,1.14])fine.drum(m.distant,0x474c4c,cx,cy+lev,cz,size+.026,.069,10);
      }
    }
    const n=tier===2?2+Math.floor(rng()*3):tier===1?1+Math.floor(rng()*2):rng()<.62?1:0;
    let last=null;
    for(let i=0;i<n;i++) {
      const ax=x+width*((i%2?.46:-.46)),az=z+(rng()-.5)*depth*.94;
      const height=(2.1+rng()*3.56)+(tier>0&&occupied?1.21:0);
      const top=yagi(b,m,ax,h+.05,az,height,.64+(rng()-.5)*.98+(rng()<.19?1.25:0),tier,rng);
      if(last&&tier>0) {
        const sag=.73+rng()*.47;
        // Do not draw an unsupported span straight through a roof extension.
        // At lower poles the wire is tied off at the eaves on each side.
        const span=(a,d,drop,t)=>{
          if(Math.min(a[1],d[1])-drop>cap+.04){
            fine.wire(m.lead,0x302d2c,a,d,drop,t,8,4);
          }else{
            for(const point of [a,d]){
              const corner=[hutX+Math.sign(point[0]-hutX)*(ww*.5+.128),cap-.036,hutZ+Math.sign(point[2]-hutZ)*(dd*.5+.1)];
              fine.wire(m.lead,0x34302e,point,corner,.12,t,5,4);
            }
          }
        };
        span(add(last,0,-1.21),add(top,0,-.79),sag,tier===2?.013:.021);
        if(tier>1)span(add(last,0,-1.13),add(top,0,-1.05),.58,.011);
      }
      last=top;
    }
  }
  for(let i=0;i<sectors.length;i++){
    const {core,fine}=sectors[i];
    const group=w.group(panorama);
    core.flush(group,'Concrete blocks '+i);
    if(!fine.parts.size)continue;
    const lod=new T.LOD(),hi=new T.Group();
    lod.name='Local roof details · sector '+i;
    fine.flush(hi,'Fine roofs '+i);
    lod.addLevel(hi,0);lod.addLevel(new T.Group(),65, .1);
    group.add(lod);
  }
  // The sphere of a long wedge can wrap around the eye, even when every
  // building is behind the camera. Clip the actual per-material boxes too.
  // The roof has no mirrored passes, and only these distant batches are
  // eligible. Everything that can cast a shadow on the deck remains live.
  const batches=[],planes=new T.Frustum(),matrix=new T.Matrix4();
  panorama.traverse(o=>{
    if(!o.isMesh)return;
    const far=o.name.startsWith('Fine roofs ')&&Number.parseInt(o.name.slice(11),10)>=8;
    batches.push({o,box:o.geometry.boundingBox,far});
  });
  let eye;
  w.tick(()=>{
    if(!eye)eye=w.scene?.children.find(c=>c.isPerspectiveCamera);
    if(eye){
      eye.updateWorldMatrix(true,false);
      root.updateWorldMatrix(true,false);
      matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(root.matrixWorld);
      planes.setFromProjectionMatrix(matrix);
      // Room transitions update the far plane just before the render call.
      planes.planes[4].constant=1600;
      for(let i=0;i<4;i++)planes.planes[i].constant+=.15;
    }
    for(const {o,box,far} of batches)o.visible=!(far&&w.quality==='low')&&(!eye||planes.intersectsBox(box));
  });
}

export function buildRoof(w,root) {
  const geom=primitives();
  const grain=aggregate(w);
  const m={
    distant:matte('Weathered building shells',{map:grain}),
    mountain:matte('Kowloon ridges'),
    stone:standard('Concrete',.94,.02,{map:grain,bumpMap:grain,bumpScale:.012}),
    pipe:standard('Old galvanised iron',.58,.34,{map:grain,bumpMap:grain,bumpScale:.001}),
    lead:matte('Cables'),
    lit:luminous('Apartment lights')
  };
  m.stone.userData.metres=2.85;m.pipe.userData.metres=.76;m.distant.userData.metres=6.14;
  neighbourhood(w,root,geom,m);
  const animate=aircraft(w,root,geom);
  const breeze=roofDeck(w,root,geom,m);
  w.tick((time,dt)=>{animate(w.state.roofTime);breeze(time,dt);});
}

// Multi-scale, tileable mineral grain. Modulate warm cement with a colder
// wet component and sparse orange aggregate. Also drives bump on near props.
function aggregate(w) {
  const rnd=w.rng(4274);
  const t=w.tex(512,512,(ctx,N)=>{
    const a=ctx.createImageData(N,N),d=a.data;
    const f=new Float32Array(N*N);
    for(let p=3;p<=9;p++) {
      const m=1<<p,count=m*m;
      const samples=Float32Array.from({length:count},()=>rnd()-.5);
      const scale=(p===3||p===9)?37:24;
      for(let y=0;y<N;y++){
        const v=y*m/N,n=Math.floor(v),ky=v-n;
        const a=n*m,b=(n+1)%m*m;
        for(let x=0;x<N;x++){
          const u=x*m/N,i=Math.floor(u),j=(i+1)%m;
          f[y*N+x]+=scale*mix(mix(samples[a+i],samples[a+j],u-i),mix(samples[b+i],samples[b+j],u-i),ky);
        }
      }
    }
    for(let y=0;y<N;y++)for(let x=0;x<N;x++) {
      const i=y*N+x,k=i*4;
      const q=f[i];
      const salt=rnd(),p=222+q+(salt<.028?-42:salt>.985?31:0);
      d[k]=p+q*.09;d[k+1]=p+q*.04;d[k+2]=p-q*.12;d[k+3]=255;
    }
    ctx.putImageData(a,0,0);
    for(let i=0;i<680;i++){
      const x=rnd()*N,y=rnd()*N;
      const len=1+rnd()**4*52;
      const c=ctx.createLinearGradient(x,y,x+.3,y+len);
      c.addColorStop(0,rnd()>.5?'rgba(66,55,44,.22)':'rgba(22,46,41,.17)');
      c.addColorStop(1,'rgba(77,64,64,0)');
      ctx.fillStyle=c;ctx.fillRect(x,y,.71+rnd()*2.8,len);
    }
  });
  t.wrapS=t.wrapT=T.RepeatWrapping;
  return t;
}
function deckSurface(w,m,posts) {
  const rng=w.rng(87876);
  const density=128;
  const canvas=w.tex(10*density,13*density,(g,W,H)=>{
    const pattern=g.createPattern(m.stone.map.image,'repeat');
    g.fillStyle=pattern;g.fillRect(0,0,W,H);
    g.save();g.globalCompositeOperation='multiply';
    g.fillStyle='#a9a192';g.fillRect(0,0,W,H);
    g.restore();
    g.scale(density,density);g.translate(5,4);
    function stroke(points,colour,width) {
      g.beginPath();g.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
      g.strokeStyle=colour;g.lineWidth=width;g.stroke();
    }
    function patch(x,z,rx,rz,intensity,rot=0,ink='34,37,42') {
      g.save();g.translate(x,z);g.rotate(rot);g.scale(rx,rz);
      const s=g.createRadialGradient(0,0,.04,0,0,1);
      s.addColorStop(0,'rgba('+ink+','+intensity+')');
      s.addColorStop(.53,'rgba('+ink+','+intensity*.64+')');
      s.addColorStop(1,'rgba('+ink+',0)');
      g.fillStyle=s;g.fillRect(-1,-1,2,2);
      g.restore();
    }
    for(let i=0;i<190;i++) {
      const area=.19+1.4*rng()**2;
      patch(-5+rng()*10,-4+rng()*13,area,area*(.27+.76*rng()),.045+.21*rng(),rng()*PI,rng()>.33?'61,58,57':'203,194,171');
    }
    for(let i=0;i<960;i++) {
      patch(-5+rng()*10,-4+rng()*13,.02+.06*rng(),.021+.09*rng(),.09+.21*rng(),rng()*PI);
    }
    // Cold-poured joints, grit at their margins and repaired cracks.
    function fissure(p,q,n,lateral,colour,r) {
      const points=[p];
      for(let j=1;j<=n;j++){
        const v=between(p,q,j/n);
        const s=rng()-.5;
        points.push([v[0]+s*lateral,v[1]+(rng()-.5)*lateral]);
      }
      stroke(points,colour,r);
      return points;
    }
    for(const x of [-3.16,-.81,1.74,3.68]) {
      const pts=fissure([x,-4],[x,9],142,.02,'rgba(36,37,40,.76)',.013);
      stroke(pts,'rgba(47,37,28,.14)',.041);
      stroke(pts.map(([x,z])=>[x+.012,z]),'rgba(230,219,192,.39)',.009);
    }
    for(const z of [-2.98,-.39,2.16,4.58,7.23]){
      const pts=fissure([-5,z],[5,z],134,.018,'rgba(34,37,42,.69)',.013);
      stroke(pts,'rgba(31,24,19,.15)',.039);
      stroke(pts.map(([x,z])=>[x,z-.017]),'rgba(201,193,171,.31)',.011);
    }
    for(let k=0;k<23;k++) {
      const p=[-5+rng()*10,-4+rng()*13],q=[p[0]+rng()*1.2-.6,p[1]+rng()*2.2-1.1];
      const points=fissure(p,q,16,.084,'rgba(38,33,27,.58)',.012);
      for(let i=2;i<14;i+=5) {
        const v=points[i];
        fissure(v,[v[0]+rng()*.52-.26,v[1]+rng()*.22-.11],7,.042,'rgba(48,40,33,.38)',.007);
      }
    }
    g.lineCap='round';
    // Footing AO and baked low-angle shading on the roof surface.
    for(const [P,Q] of [[[-5,-4],[5,-4]],[[5,-4],[5,9]],[[5,9],[-5,9]],[[-5,9],[-5,-4]],
      [[-1.22,-2.5],[-1.22,0]],[[1.22,-2.5],[1.22,0]],[[-1.22,-2.5],[1.22,-2.5]],[[-1.22,0],[1.22,0]]]) {
      const edge=Math.abs(P[0])===5;
      for(const width of [1.38,.97,.73,.59,.48,.37,.31,.24,.19,.15,.12,.09,.07,.04]){
        stroke([P,Q],'rgba(26,30,33,.127)',width+(edge?.34:0));
      }
      for(let j=0;j<65;j++){
        const v=between(P,Q,rng());
        patch(...v,.12+rng()*.37,.19+rng()*.36,.32*rng(),rng()*PI,'40,48,27');
      }
    }
    function shade(a,b,width,opacity) {
      stroke([a,b],'rgba(44,39,52,'+(opacity*.63)+')',width);
      stroke([a,b],'rgba(31,39,53,'+(opacity*.29)+')',width*1.37);
    }
    for(const [x,z] of posts) {
      patch(x,z,.64,.53,.57);patch(x,z,.36,.31,.62);
      shade([x,z],[x-.31,z-.77],.36,.16);
      for(let i=0;i<4;i++)shade([x-.212,z+.15-i*.098],[x+.212,z+.15-i*.098],.159,.39);
      for(let i=0;i<13;i++)patch(x+rng()*.58-.29,z+rng()*.62-.31,.07,.09,.46,0,'104,50,30');
    }
    for(const [x,z,rx,rz] of [[-3.19,-2.27,1.72,1.66],[-3.19,-2.27,1,1],[3.06,3.86,.87,1.07],[4.1,7.54,1.04,.8],[3.48,7.95,.52,.53],[-4.21,4.14,.49,2.71]]) {
      patch(x,z,rx,rz,.44);
    }
    const chair=(x,z)=>[3.068+x*cos(.29)-z*sin(.29),3.852+z*cos(.29)+x*sin(.29)];
    for(const s of [-1,1]) {
      for(const [x,z] of [[s*.294,-.37],[s*.267,.306]]) {
        const foot=chair(x,z);
        patch(...foot,.18,.22,.47);patch(...foot,.068,.068,.77);patch(...foot,.037,.037,.84);
      }
      const shoe=chair(-.424+s*.085,.278+s*.026);
      patch(...shoe,.089,.18,.56,-.68+s*.21);
      patch(...shoe,.062,.132,.82,-.68+s*.21);
      for(const t of [-1,1]){
        const x=-3.17+s*.545,z=-2.177+t*.545;
        patch(x,z,.31,.27,.65);patch(x,z,.14,.17,.89);
      }
    }
    for(const [x,z,r] of [[4.086,7.714,.327],[3.464,7.999,.187],[4.412,7.024,.139],[-3.17,-1.208,.31],[-4.36,1.01,.17],[-4.36,7.04,.17]]) {
      patch(x,z,r*1.86,r*1.55,.63);patch(x,z,r*1.12,r*1.12,.77);
      patch(x,z,r*.91,r*.91,.93);
      for(let i=0;i<20;i++){
        const a=TAU*rng(),rr=(.77+rng()*.7)*r;
        patch(x+rr*sin(a),z+rr*cos(a),.05,.024,.29,rng()*TAU,'57,51,38');
      }
    }
    // Dark wet concrete between the water stand and basin. Capillary marks
    // around the drains look lighter where the wash water has evaporated.
    for(let i=0;i<51;i++){
      const x=-3.17+(rng()-.5)*1.06,z=-1.235+(rng()-.42)*1.04;
      patch(x,z,.08+rng()*.17,.08+rng()*.21,.24,rng()*TAU,'50,53,45');
    }
    for(let s of [-1,1])for(let z of [8.42,-3.42]){
      patch(s*4.61,z,.44,.45,.52);
      patch(s*4.61,z,.18,.18,.66);
    }
    for(let i=0;i<53;i++) {
      const x=-5+rng()*10,z=-4+rng()*13;
      const p=ctxRing(x,z,.02+.089*rng(),.1+rng()*.14);
      stroke(p,'rgba(86,52,33,.25)',.013);
    }
    function ctxRing(x,z,r,drift){
      const a=[];
      for(let i=0;i<=16;i++)a.push([x+cos(i*PI/8)*r*(1+drift*rng()),z+sin(i*PI/8)*r*(1+drift*rng())]);
      return a;
    }
  });
  const mat=standard('Weathered tar and cement',.88,.028,{map:canvas,bumpMap:canvas,bumpScale:.012});
  return mat;
}

// Four continuous strips of aged render. Damp starts at individual coping
// joints. Capillary runs branch and fade, with a darker tar return below.
function copingRender(w,m) {
  const rng=w.rng(194879);
  const map=w.tex(2048,768,(g,W,H)=>{
    const strip=H/4;
    g.fillStyle=g.createPattern(m.stone.map.image,'repeat');g.fillRect(0,0,W,H);
    g.fillStyle='rgba(109,95,78,.24)';g.fillRect(0,0,W,H);
    const line=(points,c,weight)=>{
      g.beginPath();g.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
      g.strokeStyle=c;g.lineWidth=weight;g.stroke();
    };
    g.lineCap='round';
    for(let row=0;row<4;row++){
      g.save();g.translate(0,row*strip);
      g.beginPath();g.rect(0,0,W,strip);g.clip();
      const band=g.createLinearGradient(0,0,0,strip);
      for(const [t,c] of [[.03,'#191716e0'],[.09,'#332b2384'],[.21,'#57432e31'],[.39,'#75523900'],[.6,'#564a2a11'],[.81,'#35432378'],[.96,'#141711ee']])band.addColorStop(t,c);
      g.fillStyle=band;g.fillRect(0,0,W,strip);
      const n=row%2?15:12;
      for(let i=0;i<n*3;i++){
        const centre=i<n?W*(i+1)/n:W*rng();
        const spread=12+47*rng();
        const extent=23+139*rng()**1.3;
        const tones=['#372322','#473830','#333329','#4b5230','#924820'];
        const base=tones[Math.floor(rng()*tones.length)];
        const pressure=rng();
        for(let j=0;j<24;j++){
          const fraction=rng()*2-1,x=centre+fraction*spread;
          const length=extent*(1-.66*fraction*fraction)*(.27+.83*rng());
          const run=g.createLinearGradient(0,5,0,length+12);
          run.addColorStop(0,base+'a0');run.addColorStop(.69,base+'63');run.addColorStop(1,base+'00');
          g.globalAlpha=.16+pressure*.28;
          let s=x;
          const segments=[];
          for(let y=4;y<length+14;y+=4)segments.push([s+=rng()*1.4-.7,y]);
          line(segments,run,.6+rng()**3*12);
          if(j%6===0)line(segments,run,11+rng()*14);
        }
      }
      g.globalAlpha=1;
      // Blistered paint with a flake edge, old coats of green and pink,
      // grey substrate and warm sand lodged against the cracks.
      const tones=['#8b8061','#67826d','#b18774','#998263','#645953'];
      for(let i=0;i<123;i++){
        const x=W*rng(),y=rng()>.4?12+95*rng()**3:154-rng()*28;
        const s=1.3+11*rng()**2;
        const c=tones[Math.floor(rng()*tones.length)];
        g.save();g.translate(x,y);g.scale(.6+rng()*1.7,.69+rng()*.94);
        g.beginPath();
        for(let j=0;j<=23;j++){
          const a=j*TAU/23,r=s*(.54+.79*rng());
          g.lineTo(r*cos(a),r*sin(a));
        }
        g.closePath();g.fillStyle=c+'9f';g.fill();
        g.lineWidth=.9;g.strokeStyle='#2e272347';g.stroke();
        for(let j=0;j<33;j++){
          g.fillStyle=rng()>.5?c+'bc':'#69573e71';g.fillRect((rng()-.5)*3*s,(rng()-.5)*3*s,.35+rng()*2,.49+rng()*2);
        }
        g.restore();
      }
      for(let i=0;i<10;i++){
        const x=W*rng(),y=8+85*rng(),s=rng()*1.6-.8;
        const path=[[x,y]];
        for(let j=0;j<29;j++){
          const p=path.at(-1);path.push([p[0]+s*3+rng()*7-3.5,p[1]+rng()*6.4-1]);
          if(j%9===6)line([p,[p[0]-s*9,p[1]+5],[p[0]-s*14,p[1]+12]],'#4736278a',.7);
        }
        line(path,'#382d2036',4);line(path,'#3f3225a9',1.35);line(path.map(([x,y])=>[x+1.1,y]),'#e6d1af94',.73);
      }
      g.restore();
    }
  });
  return standard('Damp render',.91,.022,{map,bumpMap:map,bumpScale:.006});
}

function builtRoof(b,w,root,m,posts,rng) {
  const mat=deckSurface(w,m,posts);
  const plaster=copingRender(w,m);
  function slab(x0,z0,x1,z1) {
    b.box(m.stone,0x74695c,(x0+x1)/2,-.14,(z0+z1)/2,x1-x0,.274,z1-z0);
    const a=(x0+5)/10,c=(x1+5)/10,j=(9-z0)/13,k=(9-z1)/13;
    b.quad(mat,0xffffff,[x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0],[a,k,c,k,c,j,a,j]);
  }
  slab(-5,-4,-1.22,9);slab(1.22,-4,5,9);
  slab(-1.22,-4,1.22,-2.5);slab(-1.22,0,1.22,9);

  // Rendered parapet, its tar upstand, moss, rust scars and thin tiled caps.
  for(let i=0;i<4;i++) {
    const a=i*PI/2;
    const width=i%2?12.72:10, dist=i%2?4.91:6.41;
    const x=sin(a)*dist,z=2.5+cos(a)*dist, h=i===0?.745:.804;
    const F=frontage(b,x,0,z,a+PI);
    w.solid(root,x,h*.5,z,i%2?.206:width,h+.09,i%2?width:.206);
    F.box(m.stone,0x918679,0,h*.5,0,width,h,.183);
    const hi=1-(i+.038)/4,lo=1-(i+.962)/4;
    F.surface(plaster,0xbab3a7,0,h*.5,.094,width,h,null,[0,lo,1,lo,1,hi,0,hi]);
    F.box(m.stone,0x3e3b36,0,.081,.103,width,.162,.054);
    F.box(m.stone,0x575244,0,.026,.144,width,.052,.073);
    const segments=Math.ceil(width/.88);
    for(let j=0;j<segments;j++) {
      const u=width*((j+.5)/segments-.5);
      const cap=color(0xa9a294,.75+.27*rng());
      F.box(m.stone,cap,u,h+.036,.002,width/segments-.006,.075,.227,euler((rng()-.5)*.026));
      F.box(m.stone,0x575549,u,h-.012,.093,width/segments,.024,.009);
    }
    for(let j=0;j<segments;j++){
      const u=width*(j/segments-.5);
      F.box(m.stone,0x6a6157,u,h+.026,.003,.009,.057,.222);
    }
    for(let j=1;j<=3;j++) {
      const u=(j/4-.5)*width;
      F.box(m.stone,0x8c7e72,u,h*.5,.119,.172,h,.088);
      F.box(m.stone,0x9b9081,u,h+.028,.136,.204,.073,.119);
      const center=F.P(u,h*.5,.149);
      w.solid(root,...center,i%2?.092:.2,h+.082,i%2?.2:.092);
    }
  }
  for(const s of [-1,1]) {
    const x=s*4.61;
    for(let i=0;i<2;i++){
      const z=i?8.42:-3.42;
      b.box(m.pipe,0x695845,x,.003,z,.197,.017,.197);
      b.box(m.lead,0x242328,x,.014,z,.171,.009,.171);
      for(let k=0;k<7;k++)b.box(m.pipe,0x615042,x-.073+k*.024,.021,z,.012,.012,.164);
    }
  }
  // Spalled fragments catch the grazing light along the fillet.
  for(let i=0;i<174;i++) {
    let x=rng()*9.5-4.75,z=rng()*12.5-3.75;
    if(rng()<.83) {
      if(rng()<.5)x=(rng()<.5?-1:1)*(4.71-rng()*.33);
      else z=2.5+(rng()<.5?-1:1)*(6.21-rng()*.29);
    }
    if(Math.abs(x)<1.25&&z<0&&z>-2.6)continue;
    const scale=.012+rng()**3*.053;
    b.add(m.stone,color(0xada897,.38+rng()*.63),b.shapes.grit,x,scale*.1,z,scale*.64,scale*.285,scale*.483,euler(.21,rng()*TAU,-.19));
  }
}

function roofAntennas(b,w,root,m,posts,rng) {
  const tops=[];
  for(let i=0;i<posts.length;i++) {
    const [x,z,h,a]=posts[i],top=yagi(b,m,x,0,z,h,a,3,rng);
    tops.push(top);
    w.solid(root,x,.111,z,.46,.226,.36);
    const middle=between([x,0,z],top,1/h);
    w.solid(root,...middle,.085,2,.085);
    const bend=add(top,.041,-.467,-.015);
    const loop=[bend];
    for(let j=0;j<=22;j++) {
      const angle=TAU*j/22;
      loop.push(add(bend,.134*(1-cos(angle)),-.08-.164*sin(angle),.025*sin(angle*2)));
    }
    loop.push(add(top,.05,-.88,.032));
    b.path(m.lead,0x211f25,loop,.006,5);
    if(Math.abs(x)>4) {
      const side=Math.sign(x);
      const connection=[side*4.75,.51,z+.15];
      b.wire(m.lead,0x242228,add([x,0,z],.033,1.22),connection,.12,.009,8);
      b.box(m.pipe,0x6c675d,...connection,.064,.221,.144);
      for(let k=0;k<3;k++)b.box(m.lead,0x353131,connection[0]-side*.043,.461+.053*k,connection[2],.03,.021,.095);
    }
  }
  for(const [from,to,sag] of [[0,1,.44],[1,2,.43],[2,3,.51],[4,5,.24],[6,5,.69],[6,7,.37],[7,8,.23],[0,8,.32]]) {
    const A=add(tops[from],0,-.73), B=add(tops[to],0,-.68);
    b.wire(m.lead,0x322b2d,A,B,sag,.009,14,5,.055);
    if(rng()>.35)b.wire(m.lead,0x171923,add(A,0,-.063),add(B,0,-.13),sag*.72,.007,12,5,.032);
  }
  for(const [sx,idx] of [[1,1],[-1,6]]) {
    const end=[sx*1.219,2.38,-.54];
    b.box(m.pipe,0x675e57,...end,.118,.19,.214);
    for(let k=0;k<3;k++){
      const A=add(end,sx*.052,k*.042,k*.027),B=add(tops[idx],0,-.697-.062*k);
      b.wire(m.lead,0x25262b,A,B,.28+.11*k,.009,12,5);
    }
    for(let k=0;k<2;k++) {
      const x=sx*(4.765-k*.036),y=.312+k*.041;
      b.rod(m.lead,k?0x393236:0x222127,[x,y,-3.8],[x,y,8.8],.013,6);
      for(let z=-3.54;z<8.66;z+=.83)b.box(m.pipe,0x5a514b,x,y,z,.084,.055,.037);
    }
  }
}

function washing(b,w,root,m,rng) {
  const wind={value:0};
  const clothMap=w.tex(512,512,(ctx,N)=>{
    ctx.fillStyle='#f2efe7';ctx.fillRect(0,0,N,N);
    for(let i=0;i<N;i+=2) {
      ctx.fillStyle='rgba(37,23,18,'+(.08*rng()+.014)+')';ctx.fillRect(i,0,1,N);
      ctx.fillStyle='rgba(46,49,53,'+(.07*rng()+.03)+')';ctx.fillRect(0,i,N,1);
    }
  });
  const cloth=standard('Sun-faded cotton',.99,.01,{map:clothMap,bumpMap:clothMap,bumpScale:.0011});
  cloth.onBeforeCompile=shader=>{
    shader.uniforms.uBreeze=wind;
    shader.vertexShader='uniform float uBreeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float freehang=smoothstep(0.0,1.33,max(0.0,2.025-position.y));
      float windphase=position.z*4.37+uBreeze*1.64-position.y*1.45;
      transformed.x+=freehang*(sin(windphase)*.064+sin(windphase*.47)*.036+.02);
      transformed.z+=freehang*.017*sin(windphase*.57);
      transformed.y+=freehang*.009*cos(windphase*.95);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight += diffuseColor.rgb*vec3(.078,.051,.032);
      #include <opaque_fragment>
    `);
  };
  cloth.customProgramCacheKey=()=> 'kowloon-wind-linen-v1';
  // Weave the checks and hems into one atlas, so individual threads and
  // borders stay sharp even on a hanging cloth viewed from half a metre.
  const towelColours=[
    ['#e3d2af','#406478','#a35237'],['#b75844','#602f2a','#efd5ae'],
    ['#bcd0bb','#586e6f','#845842'],['#ca9170','#344e59','#e9ddab']
  ];
  const terryMap=w.tex(1536,640,(ctx,W,H)=>{
    const stride=W/4;
    for(let k=0;k<4;k++) {
      const [c,trim,accent]=towelColours[k];
      ctx.save();ctx.translate(k*stride,0);
      ctx.beginPath();ctx.rect(0,0,stride,H);ctx.clip();
      ctx.fillStyle=c;ctx.fillRect(0,0,stride,H);
      if(k===1||k===2) {
        const step=k===1?76:92;
        for(let i=0;i<H;i+=step) {
          ctx.fillStyle=trim+'60';ctx.fillRect(i,0,17,H);ctx.fillRect(0,i,stride,17);
          ctx.fillStyle=trim+'dd';ctx.fillRect(i+6,0,3,H);ctx.fillRect(0,i+6,stride,3);
          ctx.fillStyle=accent+'af';ctx.fillRect(i+23,0,1,H);ctx.fillRect(0,i+23,stride,1);
        }
      }
      for(const side of [0,stride-7]){ctx.fillStyle=trim;ctx.fillRect(side,0,7,H)}
      for(const [y,h] of [[.072,3],[.1,9],[.133,2],[.17,21],[.203,7],[.225,3]]){
        ctx.fillStyle=h===7?accent:trim;ctx.fillRect(0,H*y,stride,h);
      }
      ctx.globalCompositeOperation='multiply';
      ctx.drawImage(clothMap.image,0,0,stride,H);
      ctx.restore();
    }
  });
  const terry=standard('Terry cotton',.995,.004,{map:terryMap,bumpMap:terryMap,bumpScale:.0012});
  terry.onBeforeCompile=cloth.onBeforeCompile;terry.customProgramCacheKey=cloth.customProgramCacheKey;
  const x=-4.36,z0=1.01,z1=7.04;
  const rod=0xac8b53;
  const rise=z=>2.18-.043*(z-z0)/(z1-z0);
  for(const z of [z0,z1]) {
    b.rod(m.pipe,0x6b6253,[x,0,z],[x,.72,z],.054,9);
    b.rod(m.stone,rod,[x,.69,z],[x,2.31,z],.036,10);
    for(let y=.69;y<2.34;y+=.35){
      b.drum(m.stone,0x765938,x,y,z,.042,.016,9);
      b.drum(m.stone,0xc9aa67,x,y+.021,z,.042,.01,9);
    }
    for(let y=.21;y<.81;y+=.42){
      b.box(m.pipe,0x554b42,x-.22,y,z,.464,.043,.083);
      b.drum(m.pipe,0x706654,x,y,z,.059,.058,9);
    }
    b.drum(m.pipe,0x4f4c44,x,.062,z,.137,.124,10);
    w.solid(root,x,1.115,z,.108,2.23,.108);
    w.solid(root,x,.064,z,.278,.13,.278);
    for(let j=0;j<6;j++)b.drum(m.lead,j%2?0x644c34:0x442f29,x,2.083+j*.022,z,.058,.019,10);
  }
  b.rod(m.stone,0xab8758,[x,rise(z0),z0-.27],[x,rise(z1),z1+.27],.023,12);
  for(let z=z0-.2;z<z1+.23;z+=.43)b.drum(m.stone,0x75553d,x,rise(z),z,.025,.023,10,euler(PI/2));
  function peg(z) {
    const y=rise(z);
    const a=rng()>.52?0x997445:0xc59565;
    for(const side of [-1,1])b.box(m.stone,a,x+side*.028,y+.014,z,.018,.116,.024,euler(0,0,side*.09));
    b.drum(m.pipe,0x3f3731,x,y+.031,z,.012,.037,8,euler(PI*.5));
  }
  function towel(z,width,height,pattern) {
    const phase=rng()*TAU;
    const vert=(u,v,isBack)=>{
      const drop=isBack?.22:height;
      const f=v*drop/height;
      const zz=z+width*(u-.5)+f*.031*sin(phase+5.4*u);
      const fold=.044*sin(phase+u*PI*5-f)+.023*cos(phase+u*PI*11+f*1.6);
      return [x+(isBack?-.029:.029)+f*(fold+.058*sin(f*PI)+.024),
        rise(zz)-drop*v-f*.023*sin(5*u+phase),zz];
    };
    for(const back of [false,true]) {
      b.surface(terry,0xffffff,32,back?7:28,(u,v)=>vert(u,v,back),(u,v)=>{
        const shade=.89+.11*sin(phase+u*PI*5-v)+.06*cos(phase+u*PI*11+v);
        return color(0xffffff,shade*(.89+.11*v)*(back?.74:1));
      },back,false,(u,v)=>[(pattern+.006+.988*u)*.25,back?v*.22/height:v]);
    }
    b.surface(terry,0xffffff,32,7,(u,v)=>{
      const zz=z+width*(u-.5);
      return [x+.029*cos(v*PI),rise(zz)+.029*sin(v*PI),zz];
    },null,false,false,(u,v)=>[(pattern+.006+.988*u)*.25,.005+v*.042]);
    for(let i=0;i<53;i++){
      const u=(i+.5)/53;
      const s=vert(u,1,false);
      b.rod(cloth,0xd6c9a5,s,add(s,(rng()-.5)*.012,-.013-.021*rng(),(rng()-.5)*.009),.0021,4);
    }
    for(const k of [-1,1])peg(z+width*k*.394);
    w.solid(root,x+.076,rise(z)-height*.5,z,.196,height,width+.023);
  }
  function workShirt(z,col) {
    const y=rise(z)-.18;
    const hook=[];
    for(let i=0;i<12;i++){
      const a=PI*(i/10*1.38-.43);
      hook.push([x+.047*sin(a),rise(z)+.049*cos(a)+.006,z]);
    }
    hook.push([x,y+.052,z]);
    b.path(m.pipe,0x706356,hook,.0065,5);
    b.path(m.pipe,0xa0998e,[[x,y+.052,z],[x,y-.089,z-.204],[x,y-.089,z+.204],[x,y+.052,z]],.005,6);
    const point=(a,v)=>{
      const hem=.024*cos(6*a+v*3)+.013*sin(4*a+v);
      const depth=(.064+v*.014+hem*v)*cos(a);
      return [x+depth+v*v*.051,y-v*.713-.088*Math.abs(sin(a))*(1-v)+.014*v*sin(5*a),z+(.21+.056*v+.012*sin(3*a))*sin(a)];
    };
    b.surface(cloth,col,36,20,(u,v)=>point(TAU*u,v),
      (u,v)=>color(0xffffff,.9+.11*cos(u*TAU*6+v*3)+.07*sin(5*v+12*u)),false,true);
    const collar=(a,v)=>[x+.055*cos(a),y+.03+v*.031-.028*cos(a),z+(.085+.004*v)*sin(a)];
    b.surface(cloth,col,32,6,(u,v)=>between(collar(TAU*u,0),point(TAU*u,0),v),
      (u,v)=>color(0xffffff,.69+.34*v),false,true);
    b.surface(cloth,col,24,4,(u,v)=>collar(TAU*u,v),null,false,true);
    b.surface(cloth,col,36,2,(u,v)=>add(point(TAU*u,.958+v*.039),.0018*cos(TAU*u),0,.0016*sin(TAU*u)),
      (u,v)=>color(0xffffff,.8+.11*v),false,true);
    for(const s of [-1,1]){
      const sleeve=(u,v)=>{
        const a=u*TAU;
        const dr=.073+.017*sin(v*PI)-.009*v+.007*sin(a*3+v*2);
        return [x+dr*cos(a)+v*v*.029,y-.138-v*.234+.92*dr*sin(a),z+s*(.166+v*.163+dr*sin(a)*.69)];
      };
      b.surface(cloth,col,20,9,sleeve,(u,v)=>color(0xffffff,.92+.078*cos(u*TAU*3+v*2)),s<0,true);
      b.surface(cloth,col,20,2,(u,v)=>add(sleeve(u,.904+v*.096),.002*cos(TAU*u),.001*sin(TAU*u),.002*s*sin(TAU*u)),(u,v)=>color(0xffffff,.75+.16*v),s<0,true);
      const flap=[[x-.025,y+.06,z+s*.073],[x+.057,y+.04,z+s*.041],[x+.088,y-.095,z+s*.087],[x+.046,y-.031,z+s*.138]];
      b.quad(cloth,color(col,.89),...flap);
      b.path(cloth,color(col,.65),flap.slice(1),.0018,4);
    }
    const pocket=(u,v)=>add(point(.23+.61*u,.27+.165*v-.013*Math.abs(2*u-1)),.004);
    b.surface(cloth,color(col,.94),7,5,pocket);
    b.surface(cloth,color(col,.79),7,2,(u,v)=>add(pocket(u,.13*v),.002));
    b.path(cloth,color(col,.67),[pocket(0,.06),pocket(0,1),pocket(.5,1),pocket(1,1),pocket(1,.06)],.0017,4);
    for(let i=0;i<6;i++) {
      const v=.172+i*.138;
      const p=point(0,v);
      b.drum(cloth,0xe6ddc3,...add(p,.005),.009,.009,9,euler(0,0,PI*.5));
      if(i<5)b.rod(cloth,color(col,.75),add(p,.002,0,-.016),add(point(0,v+.138),.002,0,-.016),.0038,4);
    }
    w.solid(root,x+.036,y-.347,z,.248,.758,.554);
    for(const s of [-1,1])w.solid(root,x+.028,y-.266,z+s*.307,.169,.287,.131);
  }
  towel(1.71,.85,1.23,0);
  workShirt(2.74,0x6c95ad);
  towel(3.62,.69,.91,1);
  towel(4.7,1.06,1.34,2);
  workShirt(5.84,0xefdfbc);
  towel(6.57,.47,.65,3);
  return t=>{wind.value=t};
}

function roofDeck(w,root,geom,m) {
  const b=new Batch(geom),rng=w.rng(19871007);
  const posts=[
    [4.38,-2.93,4.36,.33],[4.56,.83,4.12,.63],[4.24,5.98,4.63,.52],[2.05,8.38,3.63,.62],
    [-2.48,8.29,3.97,.94],[-4.33,7.78,4.77,.6],[-4.57,.19,3.98,.27],[-1.93,-3.43,3.22,.51],[2.02,-3.47,3.21,.48]
  ];
  builtRoof(b,w,root,m,posts,rng);
  roofAntennas(b,w,root,m,posts,rng);
  const breeze=washing(b,w,root,m,rng);
  b.flush(root,'Shared roof',true);
  roofChair(w,root,geom,m,rng);
  cistern(w,root,geom,m,rng);
  deckGarden(w,root,geom,m,rng);
  return breeze;
}

// A quiet sign of the people living below. The webbing is interlaced:
// crossing a strip alternates over and under its neighbour.
function roofChair(w,root,geom,m,rng) {
  const seat=w.group(root,3.068,.002,3.852,-.29);
  const b=new Batch(geom);
  const metal=m.pipe,rail=0xb5b6aa,clip=0x4b423c,web=matte('Woven chair straps',{map:m.pipe.map});
  const cream=0xdbcba9,red=0xa5422b,amber=0xc18e4e,blue=0x3d686a;
  const q=euler(0,0,PI/2);
  const worn=standard('Worn varnished armrests',.67,.03,{map:m.pipe.map,bumpMap:m.pipe.map,bumpScale:.00075});
  const chips=w.rng(3871);
  const P=(s,y,z)=>[s*.267,y,z];
  for(const s of [-1,1]){
    const x=s*.266;
    b.path(metal,rail,[P(s,.022,.306),P(s,.409,-.216),P(s,.901,-.422),P(s,.947,-.447)],.014,9);
    b.path(metal,rail,[[x+s*.028,.019,-.37],[x+s*.028,.303,.113],[x+s*.028,.559,.214]],.013,9);
    b.rod(metal,rail,[x,.414,-.247],[x,.416,.257],.013,9);
    b.rod(metal,rail,[x,.56,.18],[x,.557,-.289],.013,9);
    const arm=(u,v)=>{
      const a=u*TAU;
      const arc=n=>Math.sign(n)*Math.pow(Math.abs(n),.43);
      return [x+.03*arc(cos(a)),.578+.0175*arc(sin(a))+.006*(v-.5),-.28+.492*v];
    };
    b.surface(worn,0x985d37,16,17,arm,(u,v)=>color(0xffffff,.72+.19*sin(TAU*u)+chips()*.13),false,true);
    for(const side of [0,1])b.surface(worn,0x784020,16,1,(u,v)=>between([x,.578,-.28+.492*side],arm(u,side),v));
    for(let k=0;k<23;k++){
      const u=.125+chips()*.25,v=.048+chips()*.821;
      b.rod(worn,k%2?0xc6894b:0x644023,arm(u,v),arm(u+.006,v+.093*chips()),.00083,4);
    }
    for(const z of [.187,-.241])b.drum(metal,0xaa9062,x,.597,z,.007,.004,8);
    for(const [y,z] of [[.244,.015],[.41,-.216],[.414,.145],[.568,-.267],[.553,.193]]) {
      b.drum(metal,clip,x+s*.016,y,z,.026,.055,10,q);
      b.drum(metal,0xb8aa86,x+s*.045,y,z,.012,.012,6,q);
    }
    for(const z of [-.37,.306])b.drum(m.lead,0x312c2e,x+(z<0?s*.028:0),.024,z,.026,.046,11);
  }
  for(const [h,z] of [[.087,.219],[.072,-.278],[.416,.251],[.411,-.229],[.946,-.441]]) {
    b.rod(metal,rail,[-.269,h,z],[.269,h,z],.013,10);
  }
  const strips=9;
  const shade=[red,cream,amber,cream,blue,cream,amber,cream,red];
  for (let panel=0;panel<2;panel++){
    const point=(u,v,off)=>{
      const crown=.028*sin(v*PI)*sin(u*PI);
      if(panel)return [(u-.5)*.516,.421+v*.51,-.227-.216*v-crown+off];
      return [(u-.5)*.516,.417+.008*v-crown+off,-.231+.485*v];
    };
    for(let cross=0;cross<2;cross++)for(let i=0;i<strips;i++) {
      const stripe=shade[cross?i:8-i];
      b.surface(web,stripe,3,strips*3,(u,v)=>{
        const k=(i+.033+u*.934)/strips;
        const wave=.0029*sin(PI*strips*v)*(i%2?-1:1)*(cross?-1:1);
        return cross?point(v,k,wave):point(k,v,wave);
      },(u,v)=>{
        const w1=cross?v:(i+u)/strips,w2=cross?(i+u)/strips:v;
        const contact=panel?0:Math.exp(-((w1-.44)**2*23+(w2-.51)**2*17));
        return color(0xffffff,(.75+.13*sin(u*PI)+.073*rng())*(1-.61*contact));
      },!!cross);
    }
  }
  b.flush(seat,'Tube-frame folding chair',true);
  w.solid(seat,0,.229,-.043,.598,.447,.683);
  w.solid(seat,0,.699,-.333,.56,.543,.219);
  for(const s of [-1,1])w.solid(seat,.27*s,.489,-.024,.076,.22,.49);

  // A child's paper aeroplane with a biro window row and a series of tallies
  // on the underside, folded from a page of a squared school exercise book.
  const glider=w.group(seat,-.026,.426,.027,-.47);
  glider.rotation.x=.057;
  const p=new Batch(geom);
  const sheet=w.tex(512,512,(ctx,N)=>{
    ctx.fillStyle='#f3e9cb';ctx.fillRect(0,0,N,N);
    ctx.lineWidth=1;ctx.strokeStyle='#7a9fbc';
    ctx.beginPath();for(let i=0;i<=N;i+=24){ctx.moveTo(i,0);ctx.lineTo(i,N);ctx.moveTo(0,i);ctx.lineTo(N,i);}ctx.stroke();
    ctx.lineWidth=2;ctx.strokeStyle='#cc837e';
    ctx.beginPath();ctx.moveTo(55,0);ctx.lineTo(55,N);ctx.stroke();
    ctx.strokeStyle='#315b85';ctx.lineWidth=3.1;
    for(let i=0;i<4;i++){
      const x=130+i*53;
      ctx.beginPath();
      for(let j=0;j<4;j++){ctx.moveTo(x+j*9,423+rng()*3);ctx.lineTo(x+j*9-3,454+rng()*4);}
      ctx.moveTo(x-8,453);ctx.lineTo(x+33,426);ctx.stroke();
    }
    for(let i=0;i<3000;i++) {
      ctx.fillStyle='rgba(107,86,59,'+(.1*rng())+')';
      ctx.fillRect(rng()*N,rng()*N,2,1);
    }
  });
  const paper=standard('Squared exercise paper',.96,0,{map:sheet});
  const fold=matte('Paper edges');
  const tip=[0,-.014,.131],keel=[0,-.034,-.105];
  for(const s of [-1,1]){
    const base=[s*.011,.001,-.103],corner=[s*.084,.021,-.11];
    const wingtip=[s*.041,.008,.018],crease=between(keel,tip,.62);
    p.quad(paper,0xf5e7ca,tip,base,keel,crease,[.31,.96,.155,.286,.448,.26,.421,.67]);
    p.quad(paper,0xfffeea,tip,base,corner,wingtip,[.07,.965,.168,.32,.91,.31,.49,.63]);
    p.quad(paper,0xf7efd9,tip,wingtip,corner,add(corner,s*.004,.011,.002),[.03,.94,.57,.58,.96,.27,.999,.27]);
    // Return flap under the wing. Only its underside carries the tally.
    const inner=add(base,0,-.002,.002);
    p.quad(paper,0xf4edd5,add(tip,0,-.001),inner,add(corner,0,-.002,.001),add(wingtip,0,-.002),s<0?[.03,.68,.12,.001,.8,.024,.4,.38]:[.13,.91,.12,.29,.66,.3,.39,.57]);
    p.path(fold,0x9a896f,[tip,base,corner],.0004,4);
    p.rod(fold,0xdccfb3,keel,tip,.00066,5);
    for(let k=0;k<9;k++){
      const q1=.395+.06*k, dot=between(tip,base,q1);
      p.drum(fold,0x284970,...add(dot,-s*.0013,-.006),.00181,.00184,8,q);
    }
  }
  p.flush(glider,'Folded paper glider',true);
  w.hot('roof-plane',glider,{small:true,title:'Paper aeroplane',note:'Someone drew the windows in blue ink. The paper is ruled in squares, with a tally of flights on the underside.'});

  // Toe-strap sandals left untidily beside the chair.
  for(const s of [-1,1]){
    const shoe=w.group(seat,-.424+s*.085,.001,.278+s*.026,s*.21-.39);
    const rubber=matte('Faded rubber');
    const f=new Batch(geom);
    const shape=(a,y)=>[.047*sin(a)*(1+.125*cos(a)),y,.116*cos(a)];
    f.surface(rubber,0x2b4351,21,1,(u,v)=>shape(TAU*u,.003+v*.017),null,true,true);
    f.surface(rubber,0x4d8c8a,21,2,(u,v)=>{
      const p=shape(TAU*u,.021);return [p[0]*v,p[1],p[2]*v];
    },null,true,true);
    for(const t of [-1,1]) {
      f.surface(rubber,0xc4d7c6,4,10,(u,v)=>[.041*t*v,.026+.028*sin(v*PI*.91),.049-.066*v+.017*u]);
      f.rod(rubber,0x567b72,[.041*t,.021,-.006],[.041*t,.032,-.006],.007);
    }
    f.rod(rubber,0x446563,[0,.018,.058],[0,.037,.058],.006);
    f.flush(shoe,'Sandals',true);
    w.solid(shoe,0,.026,0,.089,.052,.228);
  }
}

function cistern(w,root,geom,m,rng) {
  const tank=w.group(root,-3.17,0,-2.177),b=new Batch(geom);
  const metal=m.pipe;
  const oxid=0x68503f, iron=0x695f55;
  const zinc=w.tex(1024,320,(g,W,H)=>{
    g.fillStyle=g.createPattern(m.pipe.map.image,'repeat');g.fillRect(0,0,W,H);
    const grad=g.createLinearGradient(0,0,0,H);
    for(const [stop,col] of [[0,'#41392f9c'],[.064,'#83563761'],[.34,'#64828547'],[.72,'#ab8d654c'],[.93,'#5d402ba1'],[1,'#2f291aef']])grad.addColorStop(stop,col);
    g.fillStyle=grad;g.fillRect(0,0,W,H);
    for(let i=0;i<1850;i++) {
      const x=rng()*W,y=rng()*H;
      const w=.33+rng()*2.1,len=3+rng()*71;
      const g1=g.createLinearGradient(0,y,0,y+len);
      g1.addColorStop(0,rng()<.75?'#42261b61':'#6c52374c');g1.addColorStop(1,'#42261b00');
      g.fillStyle=g1;g.fillRect(x,y,w,len);
    }
    for(let i=0;i<50;i++){
      const x=(i+.5)*W/50;
      for(let j=0;j<4;j++){
        const y=(j+.26)*H/4;
        const d=g.createRadialGradient(x,y,0,x,y,9+rng()*6);
        d.addColorStop(0,'#67452bb4');d.addColorStop(1,'#5b352300');
        g.fillStyle=d;g.fillRect(x-15,y-15,30,31);
      }
    }
  });
  const shell=standard('Galvanised cistern skin',.56,.27,{map:zinc,bumpMap:zinc,bumpScale:.002});
  for(const s of [-1,1]) {
    for(const side of [-1,1]){
      const x=.545*s,z=.545*side;
      b.box(metal,iron,x,.386,z,.065,.74,.072);
      b.box(metal,oxid,x,.054,z,.154,.071,.152);
      b.box(m.stone,0x73604d,x,.022,z,.216,.044,.216);
      b.drum(metal,0xaaa291,x+.064,.089,z-.015,.021,.022,6);
      w.solid(tank,x,.37,z,.091,.746,.093);
    }
    b.box(metal,iron,0,.749,s*.545,1.42,.112,.101);
    b.box(metal,iron,s*.545,.754,0,.123,.117,1.43);
    b.rod(metal,oxid,[.55*s,.072,-.54],[.55*s,.706,.54],.024,5);
    b.rod(metal,oxid,[.55*s,.693,-.54],[.55*s,.069,.54],.024,5);
    b.rod(metal,iron,[.55*s,.123,-.54],[-.55*s,.685,-.54],.023,5);
    w.solid(tank,.55*s,.39,0,.105,.69,1.111);
  }
  w.solid(tank,0,.375,-.56,1.17,.734,.067);
  w.solid(tank,0,.75,0,1.31,.119,1.37);
  const bottom=.8,top=2.24,R=.698;
  const on=(r,y,a)=>[sin(a)*r,y,cos(a)*r];
  b.surface(shell,0xbec7c5,48,9,(u,v)=>on(R,mix(bottom,top,v),u*TAU),null,false,true);
  b.drum(metal,0x848481,0,.807,0,R+.019,.047,44);
  b.drum(metal,0x807b75,0,top+.019,0,R+.037,.061,44);
  b.add(metal,0x9f9b8b,new T.CylinderGeometry(.315,R+.019,.111,36),0,top+.104,0);
  b.drum(metal,0x6c675f,0,top+.163,0,.353,.071,30);
  b.drum(metal,0x8e8779,0,top+.201,0,.332,.022,32);
  for(const s of [-1,1])b.rod(metal,iron,[.09*s,top+.201,0],[.09*s,top+.269,0],.013);
  b.rod(metal,iron,[-.09,top+.269,0],[.09,top+.269,0],.013);
  for(let j=0;j<4;j++) {
    const y=.875+j*.425;
    b.surface(metal,0xa7a194,48,7,(u,v)=>on(R+.006+.016*sin(PI*v),y+.067*v,TAU*u),null,false,true);
    for(let k=0;k<42;k++)b.drum(metal,k%6?0x875f47:0x6e5846,...on(R+.023,y+.036,TAU*k/42),.011,.023,6,euler(PI/2,TAU*k/42));
  }
  for(let i=0;i<7;i++){
    const z=(i-3)*.207;
    const width=2*Math.sqrt(.73*.73-Math.pow(Math.max(0,Math.abs(z)-.086),2));
    w.solid(tank,0,1.532,z,width,1.47,.208);
  }
  // Local stencilled enamel warning sign, curved to the tank.
  const signTexture=w.tex(768,180,(g,W,H)=>{
    g.fillStyle='#c3c2ae';g.fillRect(0,0,W,H);
    g.lineWidth=5;g.strokeStyle='#912b24';g.strokeRect(10,10,W-20,H-20);
    g.fillStyle='#93281f';g.font='bold 132px Ming, "PingFang TC", "Heiti TC", serif';
    g.textAlign='center';g.textBaseline='middle';
    Array.from('非飲用水').forEach((c,i)=>g.fillText(c,139+163*i,H*.547));
    for(let i=0;i<1800;i++) {
      const x=rng()*W,y=rng()*H;
      g.fillStyle=rng()>.53?'#e1e0bf7a':'#5e423872';
      g.fillRect(x,y,.4+rng()*2,.4+rng()*3);
    }
    for(const x of [32,W-32])for(const y of [32,H-32]){
      g.beginPath();g.arc(x,y,9,0,TAU);g.fillStyle='#5a4639';g.fill();
    }
  });
  const signMat=standard('Non-potable water enamel',.43,.09,{map:signTexture});
  const plate=w.group(tank);
  const sign=new Batch(geom);
  sign.surface(signMat,0xffffff,20,2,(u,v)=>on(.709,1.784+.156*v,(u-.5)*.926+.276),null,false);
  for(const a of [-.149,.701])for(const h of [1.813,1.909])sign.ball(metal,0x745747,...on(.713,h,a),.008);
  sign.flush(plate,'Water plate',true);
  w.hot('roof-water',plate,{title:'Non-potable water',note:'The enamel plate reads “非飲用水”. The water in this tank was for washing.'});

  const hose=0x807866;
  b.path(metal,hose,[[-1.44,.31,-.63],[-.891,.31,-.63],[-.818,.46,-.63],[-.818,2.349,-.63],[-.709,2.491,-.63],[-.41,2.491,-.63],[-.41,2.062,-.63]],.037,10);
  w.solid(tank,-.818,1.283,-.63,.11,2.18,.11);
  w.solid(tank,-1.129,.31,-.63,.623,.102,.108);
  for(const y of [.68,1.67,2.278])b.drum(metal,oxid,-.818,y,-.63,.055,.084,10);
  for(const y of [.95,1.94])b.box(metal,oxid,-.609,y,-.626,.415,.049,.057);
  // Bib tap and a chipped blue-rimmed enamel basin.
  const tap=0xac884a;
  b.rod(metal,tap,[0,.987,.661],[0,.987,.972],.039,10);
  b.rod(metal,0x776944,[0,.987,.691],[0,.987,.757],.081,10);
  b.rod(metal,tap,[0,.987,.96],[0,.898,.976],.041,10);
  b.drum(metal,tap,0,1.056,.862,.032,.154,10);
  b.drum(metal,oxid,0,1.117,.862,.034,.067,7);
  b.box(metal,0x80412c,0,1.151,.862,.183,.029,.049,euler(0,.41));
  w.solid(tank,0,1.018,.861,.136,.22,.324);
  const china=standard('Chipped enamel',.32,.16);
  b.surface(china,0xc6c4af,33,12,(u,v)=>[sin(u*TAU)*(.193+.113*sin(v*1.44)),.014+.174*v,.969+cos(u*TAU)*(.193+.113*sin(v*1.44))],null,false,true);
  b.drum(china,0xaeb8a8,0,.019,.969,.202,.026,32);
  const rim=new T.TorusGeometry(.305,.011,7,36);
  b.add(china,0x356888,rim,0,.187,.969,1,1,1,euler(PI/2));
  for(let j=0;j<12;j++){
    const a=rng()*TAU;
    b.rod(metal,oxid,add(on(.305,.187,a),0,0,.969),add(on(.305,.187,a+.048),0,0,.969),.012,7);
  }
  w.solid(tank,0,.097,.967,.578,.195,.56);
  b.flush(tank,'Shared washing water',true);
}

function deckGarden(w,root,geom,m,rng) {
  const b=new Batch(geom);
  const leaves=matte('Taro leaves',{map:m.pipe.map});
  const china=standard('Salted earthenware',.47,.13,{map:m.pipe.map,bumpMap:m.pipe.map,bumpScale:.002});
  const plant=(x,z,r,h,c,number,grassy)=>{
    const path=[[.0,.68],[.027,.721],[.066,.701],[.715,.91],[.764,.927],[.774,.986],[.919,1],[.983,.975],[1,.939],[.98,.85],[.79,.826]];
    b.surface(china,c,34,path.length-1,(u,v,i,j)=>{
      const [height,scale]=path[j];
      return [x+sin(u*TAU)*r*scale,h*height,z+cos(u*TAU)*r*scale];
    },(u,v,i,j)=>color(0xffffff,([.59,.83,.77,.93,.69,.97,1,.84,1,.8,.57][j])*(.94+rng()*.134)),false,true);
    b.drum(m.stone,0x382f25,x,h*.844,z,r*.83,h*.044,30);
    for(let i=0;i<33;i++){
      const a=rng()*TAU,l=rng()*r*.74;
      b.add(m.stone,rng()>.5?0x372c28:0x68553d,b.shapes.grit,x+sin(a)*l,h*.874,z+cos(a)*l,.011,.008,.016);
    }
    const ring=new T.TorusGeometry(r*.979,.007,6,32);
    b.add(china,0xd7ccac,ring,x,h*.943,z,1,1,1,euler(PI/2));
    w.solid(root,x,h*.5,z,r*1.86,h,r*1.86);
    const greens=[0x596f30,0x406331,0x82974b,0x344f32,0x738449];
    for(let i=0;i<number;i++){
      const a=i*2.395+rng()*.63;
      const height=(.58+rng()*.86)*(grassy?.52:.69);
      const out=r*(.42+rng()*.91);
      const width=grassy?.029:.102+rng()*.063;
      const length=grassy?.142+rng()*.16:.257+rng()*.19;
      const col=greens[Math.floor(rng()*greens.length)];
      const tip=[x+out*sin(a),h*.84+height,z+out*cos(a)];
      const rootPos=[x+sin(a)*r*.31,h*.855,z+cos(a)*r*.31];
      const stalk=[rootPos,between(rootPos,tip,.44),add(tip,-.09*sin(a),-.08,-.09*cos(a)),tip];
      b.path(m.stone,i%4===0?0x764938:0x5b7738,stalk,grassy?.006:.011,6);
      const edge=(u,v)=>{
        const s=2*u-1;
        const d=length*(v-.226);
        const flare=Math.pow(Math.max(0,sin(PI*Math.pow(v,.655))),.64);
        const lateral=width*flare*s;
        const drop=-v*v*.27+sin(PI*v)*.046;
        const veinHeight=.026*Math.abs(s)+.01*sin(32*v)*s*s;
        return [tip[0]+sin(a)*d+cos(a)*lateral,tip[1]+drop+veinHeight,tip[2]+cos(a)*d-sin(a)*lateral];
      };
      b.surface(leaves,col,6,10,edge,(u,v)=>color(0xffffff,.71+.33*u+.15*sin(v*42)+.072*rng()));
      // Both broad leaves and the grass project past their pots at crouched eye height.
      const leaf=w.group(root,...edge(.5,.54),a);
      w.solid(leaf,0,-.045,0,width*1.61,.312,length*.86);
      const vein=[];
      for(let j=0;j<=9;j++)vein.push(add(edge(.5,j/9),0,.002));
      b.path(leaves,0x93ab5b,vein,.0028,4);
      if(!grassy)for(const u of [.08,.92])for(const v of [.21,.38,.52,.69]) {
        b.rod(leaves,0x7d934b,add(edge(.5,v),0,.003),add(edge(u,v+.107),0,.003),.0019,4);
      }
    }
  };
  plant(4.086,7.714,.327,.439,0x306d62,11,false);
  plant(3.464,7.999,.187,.229,0xad603d,17,true);
  plant(4.412,7.024,.139,.166,0xb18054,11,true);
  b.flush(root,'Potted greens',true);
}
