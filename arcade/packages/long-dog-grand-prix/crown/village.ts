import * as T from 'three'
import {spill,bouncedLight} from './bounce'
import {cutGlass,windows} from './glass'
import {cascadeShader,cascadeVertex} from './cascade'
import {boosterShader} from './boosters'
import {flyCourier,courierVertex,courierFragment} from './courier'
import {gulls} from './gulls'
import {lanterns} from './lanterns'
import {wakes,type Hull} from './wakes'
import type {Kingdom} from './course'
import {picture} from './stable'
import {sunbeam,sunProjection,vertexHead,vertexTail,fragmentHead} from './light'

import {circuitLayers,type Piece} from './packet'
type Collection={level:number;w:number;h:number;parts:number[][]}
// Level 8 is static artwork on the finish camera's side of the track.
// Batch those pieces as usual, then hide that group only in the replay.
const moves=(layer:number)=>layer>=5&&layer!==8
function unpack(bytes:ArrayBuffer){
 const {parts,spots,side,glows,region,offset}=circuitLayers(bytes)
 const cells=new Map<string,Collection>()
 if(side!==2048)throw Error('The circuit artwork needs to be refreshed')
 const end=bytes.byteLength-side*side
 // Packs before the harbour extension have no distance-to-shore field.
 const [ox,oz,width,height,spacing]=region??[0,0,1,1,1]
 const edge=end-(region?width*height:0)
 const sky=new Uint8Array(bytes,offset,edge-offset)
 let cursor=0
 spots.forEach((spot,j)=>{
  const [i,x,,z,,,,,,,level]=spot
  const sz=level===4?104:level===3?36:level===0?67:57
  // Sculpted roads, cliffs and hall sections are in world coordinates.
  // Grouping them all around their shared origin keeps the entire route
  // in both the chase and shadow frusta. Use the real span of each piece.
  let cx=x,cz=z
  if(!x&&!z&&level<4){
   const {pos,step}=parts[i]
   let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
   for(let k=0;k<pos.length;k+=3){
    west=Math.min(west,pos[k]);east=Math.max(east,pos[k])
    north=Math.min(north,pos[k+2]);south=Math.max(south,pos[k+2])
   }
   cx=(west+east)/(step*2);cz=(north+south)/(step*2)
  }
  const key=moves(level)?'motion'+j:Math.round(cx/sz)+'/'+Math.round(cz/sz)+'/'+level
  let cell=cells.get(key)
  if(!cell){cell={level,w:0,h:0,parts:[]};cells.set(key,cell)}
  cell.w+=parts[i].pos.length/3
  cell.h+=parts[i].ix.length
  cell.parts.push([...spot,cursor]);cursor+=parts[i].pos.length/3
 })
 if(cursor>sky.length)throw Error('Incomplete circuit')
 // Decode into its own buffer so the compressed geometry can be reclaimed.
 const light=new Uint8Array(bytes.slice(end))
 for(let j=1;j<light.length;j++)light[j]+=light[j-1]
 const sun=new T.DataTexture(light,side,side,T.RedFormat)
 sun.needsUpdate=true
 const mask=region?new Uint8Array(bytes.slice(edge,end)):new Uint8Array([255])
 for(let j=1;j<mask.length;j++)mask[j]+=mask[j-1]
 const coast=new T.DataTexture(mask,width,height,T.RedFormat)
 coast.magFilter=coast.minFilter=T.LinearFilter
 coast.needsUpdate=true
 const bounds=new T.Vector4(ox,oz,width*spacing,height*spacing)
 return {parts,cells,sky,sun,glows,coast,bounds}
}

// Expand static placements once per session, in small neighbourhoods. Both
// triangles and transforms are shared on disk, while draw cost scales by block.
function geometry(group:Collection,models:Piece[],sky:Uint8Array){
 const {w,h,level}=group
 const positions=new Float32Array(3*w),normal=new Int8Array(3*w),uv=new Int16Array(2*w)
 const shade=new Uint8Array(w),color=new Uint8Array(3*w),paint=new Uint8Array(2*w)
 const index=w<65536?new Uint16Array(h):new Uint32Array(h)
 const mat=new T.Matrix4(),norm=new T.Matrix3(),v=new T.Vector3(),e=new T.Euler()
 let vertex=0,triangle=0
 for(const [id,x,y,z,pitch,yaw,roll,sx,sy,sz,,cursor] of group.parts){
  const model=models[id]
  mat.makeRotationFromEuler(e.set(pitch,yaw,roll,'YXZ')).scale(v.set(sx,sy,sz))
  if(!moves(level))mat.setPosition(x,y,z)
  else if(level===5)mat.makeScale(sx,sy,sz)
  norm.getNormalMatrix(mat)
  for(let j=0;j<model.pos.length;j+=3){
   const dest=vertex*3+j
   v.fromArray(model.pos,j).multiplyScalar(1/model.step).applyMatrix4(mat)
   v.toArray(positions,dest)
   v.fromArray(model.nrm,j).applyMatrix3(norm).normalize().multiplyScalar(127).round()
   v.toArray(normal,dest)
  }
  uv.set(model.uv,vertex*2)
  color.set(model.ink,vertex*3)
  shade.set(sky.subarray(cursor,cursor+model.ink.length/3),vertex)
  paint.set(model.kind,vertex*2)
  // The spectators use solid colours. Give every vertex of one spectator
  // its shared origin in the spare UV channel, including the waving flag.
  if(model.kind[1]===211){
   for(let j=vertex*2;j<vertex*2+model.kind.length;j+=2){
    uv[j]=x*64;uv[j+1]=z*64
    paint[j+1]=paint[j+1]===75?212:211
   }
  }
  for(let j=0;j<model.ix.length;j++)index[triangle++]=model.ix[j]+vertex
  vertex+=model.pos.length/3
 }
 const geom=new T.BufferGeometry()
 geom.setIndex(new T.BufferAttribute(index,1))
 geom.setAttribute('position',new T.BufferAttribute(positions,3))
 geom.setAttribute('normal',new T.BufferAttribute(normal,3,true))
 geom.setAttribute('occlusion',new T.BufferAttribute(shade,1,true))
 geom.setAttribute('uv',new T.BufferAttribute(uv,2))
 geom.setAttribute('color',new T.BufferAttribute(color,3,true))
 geom.setAttribute('paint',new T.BufferAttribute(paint,2))
 geom.computeBoundingSphere()
 return geom
}

function ceramic(atlas:T.Texture,sun:T.DataTexture,bulbs:number[][]){
 return new T.ShaderMaterial({
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),key:{value:sunbeam},
   tiles:{value:atlas},spill:{value:spill(bulbs)},ripples:{value:null as T.DataTexture|null},daylight:{value:sun},clock:{value:0},interior:{value:0},leader:{value:350}},
  lights:true,vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide,
  defines:{CROWN_RELIEF:1},
  vertexShader:vertexHead+`
  uniform vec3 key;
  attribute vec2 paint;
  attribute float occlusion;
  varying float which,fx,ao;
  uniform float clock,leader;
  void main(){
    vInk=color.rgb*color.rgb;
    which=paint.x;
    ao=occlusion;
    fx=paint.y;
    vUv=uv/256.;
    vec3 transformed=position;
    vec3 objectNormal=normal;
    ${courierVertex}
    ${cascadeVertex}
    if(fx>0. && fx<128.){
      float w=fx/127.;
      float phase=clock*4.5+position.x*.93+position.z*.61;
      transformed.x+=sin(phase)*w*.29;
      transformed.z+=cos(phase)*w*.45;
      transformed.y+=sin(phase*.86)*w*.12;
    }
    if(fx>=211.&&fx<=212.&&clock!=0.){
      vec2 stand=vUv*4.;
      float seed=stand.x*2.+stand.y*2.9;
      float nearKart=1.-smoothstep(16.,52.,distance(stand,cameraPosition.xz));
      float finale=1.-smoothstep(.0,19.,abs(leader-stand.y-22.));
      float cycle=clock*5.42+seed;
      float jump=max(.0,sin(cycle));
      transformed.y+=jump*(.075+.33*nearKart)+.69*finale;
      transformed.x+=cos(.47*cycle)*(.046+.112*nearKart);
      if(fx>211.){
       transformed.z+=sin(1.43*cycle)*.14;
       transformed.y+=cos(1.33*cycle)*.116;
      }
    }
    if(fx==213.){
      float wave=clock*6.48+4.828*vUv.x;
      float tip=vUv.x;
      transformed.z+=tip*.654*sin(wave+.822*vUv.y);
      transformed.y+=tip*(.442*cos(wave*.89)+.683*(1.-smoothstep(38.,92.,leader))*sin(clock*7.53));
    }
    if(fx==204.)vUv.y+=clock*.68;
    if(fx==209. || fx==210.){
      float stalk=fx==209.?clamp(1.-vUv.y,.0,1.):1.;
      float wind=sin(clock*3.2+position.x*.6-position.z*.36)*.125;
      transformed.x+=stalk*wind;
      transformed.y-=stalk*abs(wind)*.281;
      transformed.z+=stalk*wind*.453;
    }
    if(fx==208.){
      float surf=position.x*1.32+position.z*.623;
      float h=sin(surf+clock*4.62)+.62*sin(2.61*surf-clock*5.2);
      transformed.y+=h*.693;
      transformed.x+=.291*sin(clock*2.16+surf);
    }
  `+vertexTail,
  fragmentShader:fragmentHead+`
  uniform float clock,interior;
  uniform sampler2D tiles;
  varying float which,fx,ao;
  `+sunProjection+boosterShader+cascadeShader+bouncedLight+`
  void main(){
    vec3 n=normalize(vN);
    float index=which-1.;
    vec2 cell=vec2(mod(index,4.),floor(index*.25));
    vec2 st=cell*.25+(.015625+.96875*fract(vUv))*.25;
    vec3 pat=textureGrad(tiles,st,dFdx(vUv)*.242,dFdy(vUv)*.242).rgb;
    float texAmount=1.-smoothstep(71.,221.,depth)*.48;
    vec3 tex=index<-.5?vec3(1.):mix(vec3(.74,.725,.72),pat,texAmount);
    vec3 ink=vInk*tex;
    // A small height response from the filtered print. World tangents
    // keep it independent of the road's slope and the direction of travel.
    // Taper the relief out before its bevels become subpixel.
    vec3 dx=dFdx(vPos),dy=dFdy(vPos);
    float h=dot(tex,vec3(.28,.56,.16));
    vec2 grad=vec2(dFdx(h),dFdy(h));
    vec3 a=cross(dy,n),b=cross(n,dx);
    float det=dot(dx,a);
    float scale=which<.5?0.:which<1.5?.041:which<4.5?.094:which<7.5?.048:0.;
    float fade=1.-smoothstep(.002,.063,abs(det));
    vec3 slope=scale*fade*sign(det)*(grad.x*a+grad.y*b)/max(abs(det),.00031);
    slope/=1.+2.8*length(slope);
    vec3 normal=normalize(n-slope);
    // The paired Carillon borders borrow the turquoise, gold pinline
    // and pearl diamonds from the mechanism above the harbour. The
    // inlay follows the stone bond, filtered before its lines get too thin.
    if(fx>224.5&&fx<225.5){
      float shore=1.-abs(vUv.x-1.);
      float w=clamp(fwidth(vUv.x)*.54,.001,.032);
      float diamond=abs(fract(2.*vUv.y)-.5)+abs(shore-.108)*3.27;
      float dw=clamp(fwidth(diamond)*.54,.011,.24);
      vec3 enamel=mix(vec3(.031,.173,.292),vec3(.026,.546,.623),smoothstep(.044,.135,shore));
      float cap=abs(shore-.108);
      float pin=1.-smoothstep(.006-w,.006+w,abs(cap-.063));
      float fine=1.-smoothstep(.003-w,.003+w,abs(cap-.084));
      float jewel=1.-smoothstep(.128-dw,.128+dw,diamond);
      float gem=1.-smoothstep(.068-dw,.068+dw,diamond);
      float band=1.-smoothstep(.064-w,.064+w,cap);
      vec3 inlay=mix(ink,tex*enamel,band*.91);
      inlay=mix(inlay,tex*vec3(1.16,.561,.059),max(pin,jewel));
      ink=mix(inlay,tex*vec3(1.16,1.071,.765),max(fine,gem));
    }
    float baked=visibilityAt(vPos,n);
    float visibility=.15+.85*baked;
    #ifdef USE_SHADOWMAP
      visibility=mix(getShadowMask(),visibility,smoothstep(19.,43.,depth));
    #endif
    vec3 eye=normalize(cameraPosition-vPos);
    float edge=1.-abs(dot(n,eye));
    float fill=clamp(.52+.55*n.y,0.,1.);
    vec3 c=matte(ink,normal,visibility*(1.-ao*.32));
    c*=mix(vec3(1.),vec3(.414,.347,.581),ao);
    // The sun catches the glaze on the roof tiles, window frames and fruit.
    vec3 halfLight=normalize(key+eye);
    float spec=pow(max(.0,dot(normal,halfLight)),42.);
    float sky=visibility*max(.0,dot(n,key));
    float gloss=which<.5?.223:abs(which-8.)<.5?.66:abs(which-5.)<.5?.045:.119;
    c+=vec3(.91,.719,.508)*spec*sky*gloss;
    c+=vec3(.39,.56,.91)*edge*edge*edge*fill*.063*(1.-ao);
    // Wax on the sunlit sides and green transmission through the canopy.
    float wax=pow(edge,3.)*smoothstep(-.34,.72,dot(n,key))*visibility;
    c+=wax*vec3(.178,.122,.07)*(.57+.41*ink);
    if(abs(which-14.)<.4){
      float flank=1.-smoothstep(-.26,.49,dot(n,key));
      c+=vec3(.17,.21,.07)*flank*fill*ink*(1.-ao);
    }
    if(abs(which-8.)<.4){
     // A reflection band tracks the viewer across the high windows.
     vec3 ref=reflect(-eye,n);
     float glare=1.-smoothstep(.033,.16,abs(.26-ref.y-.19*ref.x-.23*ref.z));
     c+=vec3(.112,.214,.346)*pat*(.57+glare*.91+edge*edge);
    }
    vec2 forest=abs(vPos.xz-vec2(167.,-219.));
    float grove=(1.-smoothstep(30.,52.,forest.x))*(1.-smoothstep(32.,57.,forest.y));
    c=mix(c,c*vec3(.261,.466,.94)+vec3(.004,.012,.039),grove);
    c+=bounceFromLamps(ink,n);
    if(fx==201. || abs(which-9.)<.34)c+=ink*(.48+.36*interior+grove*.59);
    if(fx==202.)c+=ink*.18;
    if(fx==203.)c=ink;
    if(fx==204.){
      float k=sin(vUv.x*6.283+cos(vUv.y*6.283+.57*vUv.x)*.75);
      float streak=smoothstep(.38,.92,k)*smoothstep(-.25,.83,sin(vUv.y*9.42+floor(vUv.x)*8.42));
      float flash=sin(17.*vUv.x+vUv.y*1.09);
      float cap=smoothstep(29.,33.,vPos.y+sin(vUv.x*2.99+clock)*1.65);
      c=mix(ink*vec3(.79,.94,1.17),vec3(.226,.85,.884),.263+.139*flash);
      c=mix(c,vec3(.93,1.,1.),.55*streak+cap*.64);
      c=mix(c,vec3(.58,1.,1.),1.-smoothstep(2.,13.,vPos.y+flash*1.42));
    }
    if(fx==208.){
      c=mix(c,vec3(.745,1.,1.),.587);
    }
    if(fx==213.){
      float check=mod(floor(vUv.x*8.)+floor(vUv.y*5.),2.);
      c=mix(vec3(.016,.026,.079),vec3(1.04,.98,.87),check);
      c*=.874+.13*sin(clock*6.48+4.828*vUv.x+.822*vUv.y);
    }
    if(fx==205.)c=ink*(1.+.62*sin(clock*6.+vUv.y*9.42));
    if(fx>219.5&&fx<224.5)c=boosterInk(vUv,floor(fx+.5),clock);
    if(fx==206.)c=vec3(.075,.086,.17)+ink*.49;
    if(abs(which-13.)<.32){
      c+=vec3(.109,.014,.039)*pat;
    }
    if(fx==207.)c=mix(ink,matte(ink,n,0.),.5);
    if(fx>213.5&&fx<216.5)c=flume(vUv,vPos,n,ink,fx,visibility,eye);
    ${courierFragment}
    gl_FragColor=vec4(aerial(c),1.);
    #include <colorspace_fragment>
  }`
 })
}

export class Village {
 group=new T.Group()
 blocks:{mesh:T.Mesh;level:number;range:number}[]=[]
 mat!:T.ShaderMaterial
 glazing!:T.ShaderMaterial
 reflections?:T.Texture
 panes:T.BufferGeometry[]=[]
 map!:T.Texture
 sun!:T.DataTexture
 coast!:T.DataTexture
 bounds!:T.Vector4
 readonly flock=gulls()
 ambient?:ReturnType<typeof lanterns>
 wash?:ReturnType<typeof wakes>
 propellers:{mesh:T.Mesh;level:number;origin:T.Vector3}[]=[]
 async load(signal:AbortSignal,course:Kingdom){
  const [art,view,file]=await Promise.allSettled([picture('tiles.webp',signal),picture('reflections.webp',signal),
   fetch('/arcade/long-dog-grand-prix/crown/kingdom.pack',{signal}).then(r=>{
    if(!r.ok||!r.body)throw Error('Missing course')
    return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
   })])
  if(view.status==='fulfilled')this.reflections=view.value
  if(art.status==='rejected')throw art.reason
  this.map=art.value
  if(file.status==='rejected')throw file.reason
  signal.throwIfAborted()
  const {parts,cells,sky,sun,glows,coast,bounds}=unpack(file.value)
  this.group.add(this.flock.mesh)
  this.coast=coast
  this.bounds=bounds
  this.sun=sun
  this.mat=ceramic(this.map,sun,glows)
  this.glazing=windows(sun,this.reflections)
  this.ambient=lanterns(course,glows,this.map)
  this.group.add(this.ambient)
  const counts=parts.map(p=>p.pos.length/3)
  const hulls:Hull[]=[]
  for(const cell of cells.values()){
   const level=cell.level
   const geo=geometry(cell,parts,sky)
   const mesh=new T.Mesh(geo,this.mat)
   const glazing=cutGlass(geo,cell.parts,counts)
   if(glazing){
    this.panes.push(glazing)
    const pane=new T.Mesh(glazing,this.glazing)
    pane.renderOrder=-3
    mesh.add(pane)
   }
   mesh.castShadow=level!==4
   mesh.receiveShadow=level!==4
   this.group.add(mesh)
   if(moves(level)){
    const [,x,y,z,,yaw]=cell.parts[0]
    if(level===5)mesh.rotation.y=yaw
    mesh.position.set(x,y,z)
    this.propellers.push({mesh,level,origin:mesh.position.clone()})
    if(level===7||level===9)hulls.push({mesh,yaw,size:cell.parts[0][7],ferry:level===9})
   }
   this.blocks.push({mesh,level,range:geo.boundingSphere!.radius})
  }
  if(hulls.length){
   this.wash=wakes(hulls,this.mat.uniforms)
   this.group.add(this.wash.mesh)
  }
 }
 update(pos:T.Vector3,t:number,low:boolean,interior:number,photo=false,leader=350){
  if(this.ambient){
   this.ambient.material.uniforms.clock.value=t
   this.ambient.material.uniforms.lightweight.value=low
  }
  this.glazing.uniforms.clock.value=t
  this.mat.uniforms.clock.value=t
  this.mat.uniforms.interior.value=interior
  this.mat.uniforms.leader.value=leader
  for(const {mesh,level,range} of this.blocks){
   const distance=mesh.geometry.boundingSphere!.center.distanceTo(pos)-range
   const limit=level===1?205:level===2?129:level===3?77:490
   mesh.visible=level>=4||distance<(low?limit*(level===1?.94:.76):limit)
   if(photo&&level===8)mesh.visible=false
   mesh.castShadow=level!==4&&(level>=5||distance<63)
  }
  // Paddle and hull share one excursion. At each end of the harbour the
  // wheels slow to a stop, then turn back with the ferry.
  const passage=t*.184,travel=Math.sin(passage),paddle=-6.87*travel
  for(const {mesh,level,origin} of this.propellers){
   if(level===15)flyCourier(mesh,origin,t)
   if(level===5)mesh.rotation.z=t*.82+origin.x
   if(level===11)mesh.rotation.y=t*.33
   // Aim the captain at the arrival pier. The smaller bells keep orbiting.
   if(level===13)mesh.rotation.y=t===0?0:.18*Math.sin(t*1.28)+
    .64*Math.sin(Math.atan2(pos.x-origin.x,pos.z-origin.z)-1.19)
   if(level===12)mesh.rotation.y=t===0?0:.49*Math.sin(Math.atan2(pos.x-origin.x,pos.z-origin.z)-1.17)
   if(level===6)mesh.rotation.x=t*.65+origin.z
   if(level===9||level===10){
    mesh.position.x=origin.x+9.76*travel
    mesh.position.y=origin.y+Math.sin(t*1.87)*.168-.04
    if(level===10)mesh.rotation.z=paddle
   }
   if(level===7){
    mesh.position.y=origin.y+Math.sin(origin.x+t*1.49)*.145
    mesh.rotation.z=.041*Math.cos(origin.z+t*.983)
   }
  }
  this.wash?.update(pos,Math.cos(passage),paddle)
  this.flock.update(pos,t)
 }
 dispose(){
  this.wash?.dispose()
  this.flock.dispose()
  this.ambient?.material.dispose();this.ambient?.geometry.dispose()
  this.map?.dispose();this.sun?.dispose();this.coast?.dispose()
  this.glazing?.uniforms.grain.value.dispose()
  this.glazing?.dispose()
  this.reflections?.dispose()
  for(const pane of this.panes)pane.dispose()
  this.mat?.uniforms.spill.value.dispose()
  this.mat?.dispose()
  for(const {mesh} of this.blocks)mesh.geometry.dispose()
  this.group.clear()
 }
}
