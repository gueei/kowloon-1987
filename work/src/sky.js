import * as T from 'three'
export function sky(w){
 const m=new T.ShaderMaterial({
  uniforms:{time:{value:0},noiseMap:{value:w.assets.detail}},
  side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:`
   varying vec3 vRay;
   void main(){vRay=position;
    vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;
   }`,
  fragmentShader:`
   uniform float time;
   uniform sampler2D noiseMap;
   varying vec3 vRay;
   const vec3 sun=vec3(.371,.044,.928);
   void main(){
    vec3 ray=normalize(vRay);
    float sunRadius=distance(ray,sun);
    float alt=max(.0,ray.y);
    float dusk=exp(-sunRadius*2.12);
    vec3 horizon=mix(vec3(.53,.34,.34),vec3(1.24,.504,.183),dusk*1.32);
    vec3 air=mix(horizon,vec3(.072,.119,.265),smoothstep(-.048,.674,alt));
    air+=vec3(.41,.14,.024)*dusk;
    if(ray.y>0.){
     // Evaluate the cloud field on successive altitude shells around the city.
     vec2 p=ray.xz/(ray.y+.045);
     vec2 heading=vec2(.0033,.00048)*time;
     float n=texture2D(noiseMap,p*vec2(.057,.086)+heading).g+.43*texture2D(noiseMap,p*.173+heading).r+.15*texture2D(noiseMap,p*.47+heading).g;
     float cloud=smoothstep(.86,1.14,n)*smoothstep(.0,.065,alt);
     vec3 shade=mix(vec3(.118,.129,.224),vec3(.57,.295,.223),dusk+.16);
     air=mix(air,shade+vec3(.15,.042,.007)*smoothstep(.7,.96,n),cloud*.65);
     float m=distance(ray,normalize(vec3(-.37,.062,-.927)));
     air+=vec3(1.,.88,.68)*(1.-smoothstep(.0098,.0105,m))*1.3;
     air+=vec3(1.,.87,.63)*exp(-m*21.)*.12;
    }
    air+=vec3(1.,.6,.205)*.75*exp(-sunRadius*9.);
    air+=vec3(1.,.74,.38)*4.5*(1.-smoothstep(.014,.0155,sunRadius));
    if(ray.y<0.)air=mix(horizon,vec3(.147,.093,.089),smoothstep(.0,.34,-ray.y));
    gl_FragColor=vec4(max(vec3(.0),air),1.);
   }`
 })
 let a=new T.Mesh(new T.SphereGeometry(920,32,16),m)
 a.frustumCulled=false;a.renderOrder=-2500;a.raycast=()=>{}
 w.scene.add(a)
 return (camera,time,on)=>{a.visible=on;a.position.copy(camera.position);m.uniforms.time.value=time}
}
