import * as T from 'three'
const params={
// roughness, metalness, texture scale, wear amount, material index
 paint:[.49,.07,1.26,.6,0],iron:[.56,.54,1.34,1.14,1],steel:[.285,.78,1,.5,2],brass:[.36,.69,1.35,.64,1],
 gold:[.275,.72,1.14,.35,2],copper:[.41,.67,1.22,.93,1],zinc:[.45,.62,1,.88,1],wood:[.59,.02,1,.97,3],
 lacquer:[.31,.12,1,.34,3],ceramic:[.23,.04,1.3,.27,0],stone:[.89,.01,1,.94,4],concrete:[.92,0,.72,1.11,4],
 rust:[.92,.18,1.7,1.46,5],rubber:[.69,0,1.7,.48,0],vinyl:[.39,.06,1.6,.65,0],cloth:[.9,0,1.95,.65,4],
 paper:[.83,0,1.48,.37,6],glass:[.059,.01,1.8,.04,0],chalk:[.89,.01,1.53,.86,4],dirt:[.99,0,1.24,1.54,4],
 bamboo:[.55,.03,1.5,.59,3],fruit:[.49,.01,1.52,.42,4],plain:[.62,.01,1,0,0],floor:[.38,.1,1,.084,7],
 wall:[.8,.03,1,.12,8],lid:[.23,.76,1,.55,9],ceiling:[.86,.015,1,.15,8],
}
export async function loadAssets(files){
 const result={}
 await Promise.all(Object.entries(files).map(async([name,url])=>{
  if(name==='volume'){const blob=await (await fetch(url)).blob()
   const stream=blob.stream().pipeThrough(new DecompressionStream('deflate'))
   result.volume=new Uint8Array(await new Response(stream).arrayBuffer());return}
  const img=new Image();img.src=url;await img.decode()
  const t=new T.Texture(img);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  if(!name.endsWith('-n')&&!['detail','timber'].includes(name))t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true;result[name]=t
 }))
 return result
}
function volume(data){
 let size=data?[96,120,420]:[1,1,1]
 let tex=new T.Data3DTexture(data||new Uint8Array([91,89,70,212]),...size)
 tex.format=T.RGBAFormat;tex.type=T.UnsignedByteType;tex.minFilter=tex.magFilter=T.LinearFilter
 tex.unpackAlignment=1;tex.needsUpdate=true;return tex
}
export function createMaterials(assets){
 const common={
  uNoise:{value:assets.detail},uWood:{value:assets.timber},uLight:{value:volume(assets.volume)},
  uTime:{value:0},uTubes:{value:1},uHasBake:{value:assets.volume?1:0},uInspection:{value:0},
  uPlaneMatrix:{value:new T.Matrix4()},uPlaneMap:{value:null},uPlaneMix:{value:0},
  uSteelMatrix:{value:new T.Matrix4()},uSteelMap:{value:null},uSteelMix:{value:0},
  uRoomMap:{value:null},uRoomMix:{value:0},uLantern:{value:new T.Vector3()},uLanternPower:{value:0}
 }
 const cache=new Map()
 function mat(color,kind='paint',opt){
  let key=String(color)+'-'+kind
  if(!opt&&cache.has(key))return cache.get(key)
  let [roughness,metalness,scale,wear,type]=params[kind]||params.paint
  if(opt?.map)wear*=.5
  let isGlass=kind==='glass',arch=type===7||type===8
  let m=isGlass?new T.MeshPhysicalMaterial({color,roughness,metalness,transmission:.91,ior:1.5,thickness:.037,specularIntensity:1,side:T.FrontSide,...opt}):
   new T.MeshStandardMaterial({color,roughness,metalness,...opt})
  m.userData.kind=kind
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,common,{uSurface:{value:new T.Vector3(scale,wear,type)}})
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`
    #include <common>
    varying vec3 worldP, worldN;
    varying vec3 patinaP;`).replace('#include <worldpos_vertex>',`
    #include <worldpos_vertex>
    #ifdef USE_INSTANCING
    worldP=(modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz;
    #else
    worldP=(modelMatrix*vec4(transformed,1.0)).xyz;
    #endif
    worldN=inverseTransformDirection(transformedNormal,viewMatrix);
    patinaP=worldP;`)
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
     #include <common>
     uniform sampler2D uNoise,uWood;
     uniform highp sampler3D uLight;
     uniform samplerCube uRoomMap;
     uniform float uTime,uTubes,uHasBake,uInspection,uRoomMix,uLanternPower;
     uniform vec3 uLantern;
     uniform vec3 uSurface;
     varying vec3 worldP,worldN,patinaP;
     ${type===7?'uniform mat4 uPlaneMatrix;uniform sampler2D uPlaneMap;uniform float uPlaneMix;':''}
     ${type===2||type===9?'uniform mat4 uSteelMatrix;uniform sampler2D uSteelMap;uniform float uSteelMix;':''}
     vec3 wearAt(vec3 p,vec3 n){
       vec3 weight=n*n;weight*=weight;weight/=max(.001,dot(weight,vec3(1.0)));
       vec3 d=texture2D(uNoise,p.zy).rgb*weight.x+texture2D(uNoise,p.xz).rgb*weight.y+texture2D(uNoise,p.xy).rgb*weight.z;
       if(uSurface.z>2.5&&uSurface.z<3.5){
        float f=texture2D(uWood,abs(n.y)>.68?p.xz:(abs(n.x)>.66?p.zy:p.xy)).r;
        d=mix(d,vec3(f,d.g*.6+f*.4,d.b),.82);
       }
       return d-.5;
     }
    `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec3 geomN=normalize(worldN);
     vec3 dust=wearAt(patinaP*uSurface.x,geomN);
     float wear=uSurface.y;
     float style=uSurface.z;
     float metalGrain=step(1.5,style)*step(style,2.5)+step(8.5,style);
     float scratch=dot(dust,vec3(.56,.63,.12+metalGrain*.54))*wear;
     float pits=smoothstep(.20,.54,dust.g+.53*dust.r)*wear;
     diffuseColor.rgb*=clamp(1.+scratch-pits*.62,.24,1.64);
     if(abs(style-1.)<.1||abs(style-5.)<.1){
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.055,.022)*(.85+dust.r),clamp(pits*.79,0.,.92));
     }
     roughnessFactor=clamp(roughnessFactor+scratch*.27+pits*.35,.04,1.);
     ${arch?'roughnessFactor=clamp(texture2D(normalMap,vNormalMapUv).b,.07,.98);':''}
    `).replace('#include <normal_fragment_maps>',`
     ${arch?`vec2 enc=texture2D(normalMap,vNormalMapUv).rg*2.-1.;
       vec3 tNormal=vec3(enc*normalScale,sqrt(max(.001,1.-dot(enc,enc))));
       normal=normalize(tbn*tNormal);`:'#include <normal_fragment_maps>'}
     vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
     vec3 crossX=cross(dpdy,normal),crossY=cross(normal,dpdx);
     float den=dot(dpdx,crossX);
     vec3 bump=sign(den)*(dFdx(scratch)*crossX+dFdy(scratch)*crossY);
     normal=normalize(normal-clamp(bump*(.00046/max(1.e-9,abs(den))),-.17,.17));
     ${type===7?`
       float dr=distance(worldP.xz,vec2(1.61,.2));
       vec2 ax=worldP.xz-vec2(1.61,.2);
       float impulse=exp(-pow(abs(12.*(dr-.29*mod(uTime,.984))),2.0))*max(0.,1.-dr*2.45);
       vec2 ripple=ax*impulse*sin(dr*169.-uTime*48.)*.38;
       normal=normalize(normal+mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y));
     `:''}
    `).replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     vec3 normW=inverseTransformDirection(normal,viewMatrix);
     vec3 inc=normalize(worldP-cameraPosition);
     vec3 refl=reflect(inc,normW);
     vec3 crd=(worldP+vec3(2.25,.10,2.75)+geomN*.039)/vec3(4.5,5.625,19.6875);
     float bounds=(1.-step(1.,max(max(crd.x,crd.y),crd.z)))*step(.0,min(min(crd.x,crd.y),crd.z))*(1.-uInspection);
     vec4 bake=texture(uLight,clamp(crd,vec3(.003),vec3(.997)));
     vec3 lamp=worldP.z<3.?vec3(-.22,2.22,-.46):worldP.z<7.5?vec3(-.39,3.46,4.87):worldP.z<13.56?vec3(0.,5.06,10.04):vec3(-.95,4.51,14.4);
     vec3 toLight=lamp-worldP;
     float shine=dot(normW,normalize(toLight));
     float front=max(.0,shine);
     float ao=mix(1.,bake.a,uHasBake*bounds);
     vec3 roomIrr=3.25*bake.rgb*bake.rgb;
     vec3 falloff=vec3(.83,1.,.83)*(.32+1.45/(1.05+dot(toLight,toLight)));
     roomIrr=mix(falloff,roomIrr,uHasBake);
     vec3 light=roomIrr*(.45+front*.77)*uTubes;
     reflectedLight.indirectDiffuse+=bounds*light*material.diffuseColor;
     reflectedLight.indirectSpecular+=bounds*light*material.specularColor*(.24+.52*pow(max(0.,dot(refl,normalize(toLight))),8.));
     reflectedLight.indirectDiffuse*=.55+.45*ao;
     reflectedLight.directDiffuse*=.74+.26*ao;
     if(abs(style-6.)<.1){
       vec3 trans=vec3(.8,.5,.24)*.14;
       trans+=pow(max(.0,dot(inc,normalize(toLight))),2.)*roomIrr*.36;
       vec3 toLantern=uLantern-worldP;
       trans+=uLanternPower*vec3(1.,.31,.065)*.073/(.052+dot(toLantern,toLantern));
       reflectedLight.indirectDiffuse+=trans*diffuseColor.rgb*(.58+.42*abs(shine))*(1.-uInspection);
     }
     if(uRoomMix>.0){
       vec3 env=textureLod(uRoomMap,refl,clamp(roughnessFactor*6.-.72,0.,6.)).rgb;
       float rim=pow(1.-max(0.,dot(-inc,normW)),4.);
       reflectedLight.indirectSpecular+=env*uRoomMix*(.9-.49*roughnessFactor)*mix(material.specularColor,vec3(.91),rim)*ao;
     }
     ${type===7?`
       if(uPlaneMix>.0&&roughnessFactor<.72){
        vec4 rpos=uPlaneMatrix*vec4(worldP,1.);
        vec2 ruv=rpos.xy/rpos.w*.5+.5+normW.xz*(.043+roughnessFactor*.065);
        vec3 planar=textureLod(uPlaneMap,ruv,clamp((roughnessFactor-.07)*8.6,0.,4.5)).rgb;
        float grazing=pow(1.-clamp(dot(-inc,normW),0.,1.),3.);
        float amt=mix(.46,.065,smoothstep(.13,.45,roughnessFactor))+.35*grazing;
        reflectedLight.indirectSpecular+=planar*amt*uPlaneMix*(1.-smoothstep(.45,.72,roughnessFactor));
       }`:''}
     ${type===2||type===9?`
       if(uSteelMix>.0&&worldP.z< -1.36&&abs(worldP.y-.924)<.085&&normW.y>.86){
        vec4 rpos=uSteelMatrix*vec4(worldP,1.);
        vec2 ruv=rpos.xy/rpos.w*.5+.5+normW.xz*.052;
        vec3 planar=textureLod(uSteelMap,ruv,clamp((roughnessFactor-.08)*9.,.0,4.)).rgb;
        reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,planar*material.specularColor,uSteelMix*.75);
       }`:''}
    `)
  }
  m.customProgramCacheKey=()=> 'kwc5-'+(arch?'arch'+type:type===2||type===9?'polished':'base')
  if(!opt)cache.set(key,m)
  return m
 }
 function finish(name,kind='wall',tiling=[1,1],normal=1){
  let map=assets[name].clone(),normalMap=assets[name+'-n'].clone()
  for(let t of [map,normalMap]){t.repeat.set(...tiling);t.needsUpdate=true}
  return mat(0xffffff,kind,{map,normalMap,normalScale:new T.Vector2(normal,normal)})
 }
 return {mat,common,finish}
}
