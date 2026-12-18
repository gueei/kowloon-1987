import * as T from 'three'
// One HDR colour buffer, layered glow and a depth-aware finishing pass.
const vert=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const blurFS=`
 varying vec2 v;
 uniform sampler2D base;
 uniform vec2 delta;
 uniform bool cut;
 void main(){
  vec3 sum=texture2D(base,v).rgb*.2;
  sum+=texture2D(base,v+delta*vec2(1.,1.)).rgb*.125;
  sum+=texture2D(base,v+delta*vec2(-1.,1.)).rgb*.125;
  sum+=texture2D(base,v+delta*vec2(1.,-1.)).rgb*.125;
  sum+=texture2D(base,v+delta*vec2(-1.,-1.)).rgb*.125;
  sum+=texture2D(base,v+delta*vec2(2.,0.)).rgb*.075;
  sum+=texture2D(base,v+delta*vec2(-2.,0.)).rgb*.075;
  sum+=texture2D(base,v+delta*vec2(0.,2.)).rgb*.075;
  sum+=texture2D(base,v+delta*vec2(0.,-2.)).rgb*.075;
  float lum=max(max(sum.r,sum.g),sum.b);
  if(cut)sum*=smoothstep(.47,1.62,lum);
  gl_FragColor=vec4(min(sum,vec3(5.7)),1.);
 }`
const gradeFS=`
 varying vec2 v;
 uniform sampler2D base,depthA,g1,g2,g3;
 uniform vec2 px,clip,rayScale;
 uniform vec3 eye,beam;
 uniform mat3 invView;
 uniform float expo,quality,lt,tm;
 float zAt(vec2 uv){
  float z=texture2D(depthA,uv).r;
  return clip.x*clip.y/max(.000001,clip.y*(1.-z)+z*clip.x);
 }
 vec3 pointAt(vec2 uv){
  float z=zAt(uv);return vec3((uv*2.-1.)*rayScale,-1.)*z;
 }
 float obscurance(vec3 p){
  vec2 s=px*1.34;
  vec3 a=pointAt(v+vec2(s.x,0.))-p,b=p-pointAt(v-vec2(s.x,0.));
  vec3 c=pointAt(v+vec2(0.,s.y))-p,d=p-pointAt(v-vec2(0.,s.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
  float f=fract(52.982*(fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
  float a0=f*6.2832;
  vec2 stepD=vec2(cos(a0),sin(a0));
  vec2 span=.5*min(.235/-p.z,.28)/rayScale;
  float sum=0.;
  for(int i=0;i<12;i++){
    float k=(float(i)+.42)/12.;
    vec2 pick=stepD*span*(.044+.956*k*k);
    vec3 diff=pointAt(v+pick)-p;
    float l=length(diff);
    sum+=max(0.,dot(n,diff)/(l+.004)-.08)*max(0.,1.-l*3.91);
    stepD=mat2(-.7374,-.67549,.67549,-.7374)*stepD;
  }
  return clamp(1.-sum*.211,.44,1.);
 }
 vec3 film(vec3 color){
  color=max(vec3(0.),color);
  return clamp((color*(2.42*color+.055))/(color*(2.2*color+.59)+.19),0.,1.);
 }
 float brightness(vec3 x){return dot(x,vec3(.299,.587,.114));}
 vec3 smoothEdge(vec3 raw){
  vec3 n=texture2D(base,v+vec2(0.,px.y)).rgb,s=texture2D(base,v-vec2(0.,px.y)).rgb;
  vec3 w=texture2D(base,v+vec2(px.x,0.)).rgb,e=texture2D(base,v-vec2(px.x,0.)).rgb;
  float u=brightness(raw),l=brightness(n),r=brightness(s),t=brightness(w),b=brightness(e);
  float hi=max(u,max(max(l,r),max(t,b))),lo=min(u,min(min(l,r),min(t,b)));
  float weight=smoothstep(.18,.78,(hi-lo)/(.09+hi));
  vec3 avg=(n+s+e+w)*.25;
  return mix(max(raw+(raw-avg)*.082,0.),mix(raw,avg,.24),weight);
 }
 void main(){
  vec3 col=texture2D(base,v).rgb;
  if(quality>.5)col=smoothEdge(col);
  vec3 p=pointAt(v);
  if(quality>.75&&p.z>-10.)col*=obscurance(p);
  if(beam.y>0.){
   vec3 ray=normalize(invView*p),origin=eye-beam;
   float d=length(p);
   vec3 axis=normalize(vec3(beam.z>14.?1.:-.32,-.52,beam.z>14.?.12:beam.z>5.?1.:-1.));
   float light=0.;
   float jitter=fract(dot(gl_FragCoord.xy,vec2(.717,.423)));
   for(int i=0;i<9;i++){
    float t=(float(i)+jitter)*.48;
    vec3 q=origin+ray*t;
    float h=dot(q,axis);
    vec3 rad=q-axis*h;
    float r=length(rad);
    float strip=.5+.5*sin((q.x+.17*q.y+q.z*.12)*37.3);
    light+=(1.-smoothstep(.08,.62+.1*h,r))*(1.-smoothstep(0.,3.8,h))*step(0.,h)*step(t,d)*(.57+.46*strip);
   }
   col+=light*vec3(.012,.016,.017);
  }
  vec3 glare=texture2D(g1,v).rgb*.119+texture2D(g2,v).rgb*.16+texture2D(g3,v).rgb*.21;
  col+=glare*lt;
  vec2 frame=v*(1.-v);
  float vignette=clamp(pow(frame.x*frame.y*16.,.21),.38,1.);
  col*=.39+.61*vignette;
  vec3 tint=mix(vec3(.918,1.024,1.038),vec3(1.05,1.009,.957),smoothstep(.02,.46,brightness(col)));
  col=film(col*expo*tint);
  col=mix(vec3(brightness(col)),col,1.031);
  col=pow(max(vec3(0.),col),vec3(.458));
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(tm*24.),vec2(.06711,.00584))));
  col+=(grain-.5)*.018;
  gl_FragColor=vec4(col,1.);
 }`
export function compositor(renderer){
 let scalar=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 const newTarget=(depth=false)=>new T.WebGLRenderTarget(64,64,{type:scalar,depthBuffer:depth})
 const rt=newTarget(true),blurs=[newTarget(),newTarget(),newTarget(),newTarget()]
 rt.depthTexture=new T.DepthTexture(64,64,T.UnsignedIntType)
 rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter
 // Use only sample counts advertised for both the HDR colour and depth attachments.
 const gl=renderer.getContext()
 const counts=fmt=>Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,fmt,gl.SAMPLES)||[])
 const depthSamples=counts(gl.DEPTH_COMPONENT24)
 const colourSamples=counts(scalar===T.HalfFloatType?gl.RGBA16F:gl.RGBA8)
 const available=colourSamples.filter(n=>n<=4&&n>1&&depthSamples.includes(n))
 let scene=new T.Scene(),camera=new T.Camera()
 let uniform=entries=>Object.fromEntries(Object.entries(entries).map(([k,value])=>[k,{value}]))
 let post=(fragmentShader,values)=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,uniforms:uniform(values),depthWrite:false,depthTest:false})
 let blur=post(blurFS,{base:null,delta:new T.Vector2(),cut:true})
 let grade=post(gradeFS,{base:rt.texture,depthA:rt.depthTexture,g1:blurs[0].texture,g2:blurs[1].texture,g3:blurs[3].texture,
  px:new T.Vector2(),clip:new T.Vector2(),rayScale:new T.Vector2(),eye:new T.Vector3(),beam:new T.Vector3(),invView:new T.Matrix3(),expo:1,lt:1,quality:1,tm:0})
 let mesh=new T.Mesh(new T.PlaneGeometry(2,2),blur);mesh.frustumCulled=false;scene.add(mesh)
 function resize(width,height,q){
  const samples=q==='high'?Math.max(0,...available):0
  if(samples!==rt.samples){
   rt.dispose()
   rt.samples=samples
  }
  rt.setSize(width,height)
  let n=q==='low'?4:3
  blurs.forEach(b=>{b.setSize(Math.max(4,Math.round(width/n)),Math.max(4,Math.round(height/n)));n*=2})
  grade.uniforms.px.value.set(1/width,1/height)
 }
 function show(cam,time,quality,exposure,beam,glow){
  let source=rt
  mesh.material=blur
  for(let i=0;i<blurs.length;i++){
   let dest=blurs[i]
   blur.uniforms.base.value=source.texture
   blur.uniforms.delta.value.set(.94/source.width,.94/source.height)
   blur.uniforms.cut.value=i===0
   renderer.setRenderTarget(dest);renderer.render(scene,camera);source=dest
  }
  mesh.material=grade
  let u=grade.uniforms
  u.expo.value=exposure;u.tm.value=time
  u.quality.value=quality==='high'?1:quality==='balanced'?.91:.4
  u.lt.value=glow
  u.clip.value.set(cam.near,cam.far);u.rayScale.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
  u.invView.value.setFromMatrix4(cam.matrixWorld);u.eye.value.copy(cam.position);u.beam.value.copy(beam)
  renderer.setRenderTarget(null)
  renderer.render(scene,camera)
 }
 return {target:rt,resize,show}
}
