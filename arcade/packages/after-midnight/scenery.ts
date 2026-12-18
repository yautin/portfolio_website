import * as T from 'three'
import {palette,type Lights} from './graphics'
import type {Track} from './routes'
import structure from './shaders/city.frag?raw'
const UP=new T.Vector3(0,1,0)
const colours=new Map<string,T.Color>()
const tone=(c:string)=>{
  if(!colours.has(c))colours.set(c,palette('#'+c))
  return colours.get(c)!
}

/** Batches opaque scenery into one mesh per world section. Texels are authored
    in metres, so a distant tower and a close shop keep consistent floor sizes. */
export class Block {
  private pos:number[]=[]
  private details:number[]=[]
  private normals:number[]=[]
  private colours:number[]=[]
  private elements:number[]=[]
  private flares:number[]=[]
  private corners:number[]=[]
  private tints:number[]=[]
  private glowElements:number[]=[]
  constructor(public track:Track){}
  at(s:number,u:number,h:number){
    const p=this.track.at(s,u)
    return new T.Vector3(p.x,p.y+h,p.z)
  }
  panel(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,hex:string,style=0){
    const start=this.pos.length/3
    const col=tone(hex)
    const normal=new T.Vector3().crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize()
    const w=a.distanceTo(b),h=a.distanceTo(d)
    let i=0
    for(const p of [a,b,c,d]){
      this.pos.push(p.x,p.y,p.z)
      this.normals.push(normal.x,normal.y,normal.z)
      this.colours.push(col.r,col.g,col.b)
      this.details.push(i===1||i===2?(style<0?1:w):0,i>=2?(style<0?1:h):0,style)
      i++
    }
    this.elements.push(start,start+1,start+2,start+2,start+3,start)
  }
  beam(a:T.Vector3,b:T.Vector3,w:number,h:number,col:string,style=0,cap=false){
    const z=b.clone().sub(a).normalize()
    const x=z.clone().cross(Math.abs(z.y)>.998?new T.Vector3(0,0,-1):UP).normalize()
    const y=x.clone().cross(z).normalize().multiplyScalar(h/2)
    x.multiplyScalar(w/2)
    const ring=(p:T.Vector3)=>[
      p.clone().sub(x).sub(y),p.clone().add(x).sub(y),p.clone().add(x).add(y),p.clone().sub(x).add(y)
    ]
    const f=ring(a),g=ring(b)
    for(let i=0;i<4;i++){
      const k=(i+1)%4
      this.panel(f[i],f[k],g[k],g[i],col,style)
    }
    if(cap){
      this.panel(f[0],f[1],f[2],f[3],col,style)
      this.panel(g[1],g[0],g[3],g[2],col,style)
    }
  }
  box(s:number,u:number,y:number,w:number,h:number,d:number,col:string,style=0){
    const p=this.track.at(s,u)
    const offset=new T.Vector3(Math.sin(p.h),0,-Math.cos(p.h)).multiplyScalar(d*.5)
    const mid=new T.Vector3(p.x,p.y+y,p.z)
    this.beam(mid.clone().sub(offset),mid.add(offset),w,h,col,style,true)
  }
  glow(p:T.Vector3,r:number,col:string,stretch=1){
    const c=tone(col)
    const start=this.flares.length/3
    for(let i=0;i<4;i++){
      this.flares.push(p.x,p.y,p.z)
      this.corners.push(i===1||i===2?1:-1,i<2?-1:1,r,stretch)
      this.tints.push(c.r,c.g,c.b)
    }
    this.glowElements.push(start,start+1,start+2,start+2,start+3,start)
  }
  mesh(mat:T.ShaderMaterial,glow:T.ShaderMaterial){
    const group=new T.Group()
    if(this.pos.length){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3))
      g.setAttribute('tint',new T.Float32BufferAttribute(this.colours,3))
      g.setAttribute('detail',new T.Float32BufferAttribute(this.details,3))
      g.setIndex(this.elements)
      group.add(new T.Mesh(g,mat))
    }
    if(this.flares.length){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(this.flares,3))
      g.setAttribute('corner',new T.Float32BufferAttribute(this.corners,4))
      g.setAttribute('tint',new T.Float32BufferAttribute(this.tints,3))
      g.setIndex(this.glowElements)
      const m=new T.Mesh(g,glow)
      m.renderOrder=1
      group.add(m)
    }
    return group
  }
}
export function cityMaterial(lights:Lights,signs:T.Texture,trees:T.Texture){
  return new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:{...lights,signs:{value:signs},trees:{value:trees}},
    vertexShader:`
      attribute vec3 tint;
      attribute vec3 detail;
      varying vec3 tone, data, world, dir;
      void main(){
        data=detail;
        tone=tint;
        world=(modelMatrix*vec4(position,1.)).xyz;
        dir=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:structure
  })
}
export function glows(lights:Lights){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:lights,
    vertexShader:`
      attribute vec4 corner;
      attribute vec3 tint;
      varying vec3 tone;
      varying vec2 st;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        st=corner.xy;
        p.xy+=st*corner.z*vec2(corner.w,1.);
        p.z+=.17;
        tone=tint*(1.-smoothstep(55.,290.,-p.z));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 tone;
      varying vec2 st;
      void main(){
        float d=length(st);
        float b=pow(max(0.,1.-d),3.)*.72+exp(-d*d*86.)*.44;
        gl_FragColor=vec4(tone,b);
      }`
  })
}
