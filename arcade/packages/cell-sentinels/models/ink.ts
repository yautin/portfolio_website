import { BackSide, FrontSide, Group, Matrix4, Mesh, ShaderMaterial } from 'three'
import {maxJoints,type Pattern,type Pose} from './sculpt'

export type Rig = {root:Group; pose(pose:Pose):void; dispose():void}
const rest:Pose = {time:0,attack:0,anticipation:0,evolve:0,hit:0,move:0,pearls:0,spent:false,reduce:false}
const vertexShader=`
  attribute float joint;
  attribute vec4 paint;
  #ifdef CONTOUR
    attribute vec3 edgeAxis;
  #endif
  uniform mat4 bones[${maxJoints}];
  varying vec4 tint;
  varying vec3 axis;
  varying float height;
  void main(){
    mat4 bone=bones[int(joint)];
    vec4 local=bone * vec4(position,1.);
    vec4 p=modelViewMatrix * local;
    height=local.y;
    #ifdef CONTOUR
      vec3 n=normalMatrix * mat3(bone) * edgeAxis;
    #else
      vec3 n=normalMatrix * mat3(bone) * normal;
    #endif
    axis=n;
    tint=paint;
    #ifdef CONTOUR
      // A dark reverse hull follows the articulated surface and remains
      // readable on the pale vessel as well as its deeper green banks.
      p.xyz+=normalize(n)*paint.a*1.03;
      p.z-=.35;
    #endif
    gl_Position=projectionMatrix*p;
  }
`
const fragmentShader=`
  varying vec4 tint;
  varying vec3 axis;
  varying float height;
  uniform float hit;
  uniform float evolve;
  uniform float ghost;
  void main(){
    vec3 n=normalize(axis);
    vec3 lightDir=normalize(vec3(-.52,.69,.49));
    float fill=dot(n,lightDir);
    float lit=smoothstep(.05,.15,fill);
    float edge=1.-max(0.,n.z);
    float gleam=max(0.,dot(n,normalize(lightDir+vec3(0.,0.,1.))));
    float shine=smoothstep(.956,.984,gleam);
    vec3 outColor;
    float alpha=1.;
    #ifdef CONTOUR
      if(tint.a<.01)discard;
      outColor=vec3(.081,.09,.19)+tint.rgb*.12;
    #else
      // Paint and shading are authored in perceptual colour space.
      vec3 shadow=tint.rgb*vec3(.73,.68,.78)+vec3(.016,.045,.071);
      outColor=mix(shadow,tint.rgb,lit*.68+.32*smoothstep(-.6,.95,fill));
      outColor*=mix(vec3(.77,.8,.86),vec3(1.),smoothstep(-3.,14.,height));
      outColor+=vec3(1.,.94,.79)*(.055*max(0.,fill)+.13*shine*tint.a);
      outColor+=vec3(.57,.91,1.)*.15*edge*edge*(.3+.7*smoothstep(.13,.69,-n.y));
      outColor=mix(outColor,vec3(1.,.93,.63),min(.76,hit*.66+evolve*.75*edge));
      #ifdef GLASS
        outColor=mix(tint.rgb,vec3(1.),.2+shine*.8);
        alpha=.13+.52*edge+.35*shine;
      #endif
    #endif
    float gray=dot(outColor,vec3(.22,.66,.12));
    if(ghost>2.5)outColor=mix(vec3(.05,.34,.52),vec3(.92,1.,1.),gray)+vec3(0.,.13,.1)*edge;
    else if(ghost>1.5)outColor=mix(outColor,vec3(.18+gray,.07+gray*.24,.18+gray*.28),.72);
    else if(ghost>.5)outColor+=vec3(.09,.19,.13)*edge;
    gl_FragColor=sRGBTransferEOTF(vec4(clamp(outColor,0.,1.),alpha));
    #include <colorspace_fragment>
  }
`
function enamel(mode:'SOLID'|'CONTOUR'|'GLASS') {
  return new ShaderMaterial({
    name:'Cell Sentinels · '+mode,
    vertexShader,fragmentShader,defines:{[mode]:1},
    side:mode==='CONTOUR'?BackSide:FrontSide,
    transparent:mode==='GLASS',depthWrite:mode!=='GLASS',
    uniforms:{bones:{value:null},hit:{value:0},evolve:{value:0},ghost:{value:0}},
  })
}

export function inks() {
  return {solid:enamel('SOLID'),contour:enamel('CONTOUR'),glass:enamel('GLASS')}
}

export function articulate(key:string, pattern:Pattern, materials:ReturnType<typeof inks>, release:()=>void):Rig {
  const root=new Group(), bones=new Float32Array(maxJoints*16)
  root.name=key
  const links=pattern.joints.map(j=>{
    const group=new Group()
    group.name=j.name
    group.matrixAutoUpdate=false
    j.frame.decompose(group.position,group.quaternion,group.scale)
    group.matrix.copy(j.frame)
    return {group,position:group.position.clone(),rotation:group.quaternion.clone(),scale:group.scale.clone(),world:new Matrix4()}
  })
  links.forEach(({group},i)=>{
    const parent=pattern.joints[i].parent
    ;(parent<0?root:links[parent].group).add(group)
  })
  let ghost=0, hit=0, evolve=0, done=false
  function draw(material:ShaderMaterial,geometry=pattern.solid) {
    const mesh=new Mesh(geometry,material)
    mesh.name=material.name
    mesh.onBeforeRender=()=>{
      // Only three materials are needed across the entire collection.
      // Force a uniform upload when adjacent rigs share that material.
      material.uniforms.bones.value=bones
      material.uniforms.ghost.value=ghost
      material.uniforms.hit.value=hit
      material.uniforms.evolve.value=evolve
      material.uniformsNeedUpdate=true
    }
    root.add(mesh)
  }
  draw(materials.solid)
  draw(materials.contour)
  if(pattern.glass)draw(materials.glass,pattern.glass)
  function pose(p:Pose) {
    ghost=p.ghost==='recall'?3:p.ghost==='invalid'?2:p.ghost==='valid'?1:0
    hit=p.hit
    evolve=p.evolve
    for(let i=0;i<links.length;i++){
      const {group,position,rotation,scale,world}=links[i]
      const joint=pattern.joints[i]
      if(joint.pose){
        group.position.copy(position)
        group.quaternion.copy(rotation)
        group.scale.copy(scale)
        joint.pose(group,p)
        group.updateMatrix()
      }
      if(joint.parent<0)world.copy(group.matrix)
      else world.multiplyMatrices(links[joint.parent].world,group.matrix)
      world.toArray(bones,i*16)
    }
  }
  pose(rest)
  return {root,pose,dispose(){
    if(done)return
    done=true
    root.removeFromParent()
    root.clear()
    release()
  }}
}
