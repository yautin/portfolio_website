// Artist-side mesh tools. A part is a reusable casting in its own frame.
// Large sets are painted here, offline. No primitive constructors ship with the course.
import {bake} from './skyLight'
import * as T from 'three'
import {gzipSync,gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {packCircuit} from '../../packages/long-dog-grand-prix/crown/packet'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {clamp,mix} from '../../packages/platform/math'
import {Kingdom,offset} from '../../packages/long-dog-grand-prix/crown/course'
// Keep artist previews fast. For release, spend the extra search time
// offline to deliver the exact same CPD2 data to the native gzip decoder.
function compress(bytes:Uint8Array,release:boolean){
 if(!release)return gzipSync(bytes,{level:9,memLevel:6})
 const dir=mkdtempSync(join(tmpdir(),'crownpaw-'))
 try{
  const raw=join(dir,'kingdom.cpd')
  writeFileSync(raw,bytes)
  const result=execFileSync('zopfli',['--gzip','--i5','-c',raw],{maxBuffer:bytes.length+1024})
  if(!gunzipSync(result).equals(bytes))throw Error('Course compression failed verification')
  return result
 }finally{rmSync(dir,{recursive:true,force:true})}
}

export const pi=Math.PI,turn=pi*2,white=0xffffff,cream=0xfff1bd,gold=0xffb921,red=0xf53034,blue=0x1871cc,
 navy=0x21345d,sky=0x4dd9f2,teal=0x0c98ae,leaf=0x76ac35,sand=0xe8b676,wood=0x944635,oak=0x562938
export type V=[number,number,number]
type R=V|number
type Tint=number|((u:number,v:number,p:T.Vector3)=>number)
const vp=new T.Vector3(),vn=new T.Vector3(),m33=new T.Matrix3()
const orient=(r:R)=>typeof r==='number'?new T.Euler(0,r,0):new T.Euler(r[0],r[1],r[2],'YXZ')
const matrix=(p:V,r:R,s:V=[1,1,1])=>new T.Matrix4().makeRotationFromEuler(orient(r)).scale(new T.Vector3(...s)).setPosition(...p)
export const shade=(col:number,f:number)=>(
 (Math.min(255,(col>>16)*f)<<16)|(Math.min(255,((col>>8)&255)*f)<<8)|Math.min(255,(col&255)*f)|0)
export function tint(a:number,b:number,v:number){
 v=clamp(v)
 return (mix(a>>16,b>>16,v)<<16)|(mix(a>>8&255,b>>8&255,v)<<8)|mix(a&255,b&255,v)|0
}
export function rise(c:number,amount=.21):Tint{return (_u,v)=>tint(shade(c,1-amount),c,clamp(1.65*v))}
const geom=new Map<string,T.BufferGeometry>()
function ref(key:string,create:()=>T.BufferGeometry){
 if(!geom.has(key))geom.set(key,create())
 return geom.get(key)!
}
export class Clay {
 mat=new T.Matrix4()
 positions:number[]=[];normals:number[]=[];paint:number[]=[];ink:number[]=[];tiles:number[]=[];indices:number[]=[]
 glints:number[][]=[]
 wind=0
 glow(x:number,y:number,z:number,colour:number,size:number,strength:number){
  vp.set(x,y,z).applyMatrix4(this.mat)
  this.glints.push([vp.x,vp.y,vp.z,colour,size,strength])
 }
 at(x:number,y:number,z:number,r:R,fn:()=>void,scale:V=[1,1,1]){
  const before=this.mat
  this.mat=this.mat.clone().multiply(matrix([x,y,z],r,scale))
  fn()
  this.mat=before
 }
 push(g:T.BufferGeometry,p:V,r:R,s:V,c:Tint,tile=0,repeat:V=[1,1,0]){
  const prev=this.positions.length/3
  const {position,normal,uv}=g.attributes
  const m=this.mat.clone().multiply(matrix(p,r,s))
  m33.getNormalMatrix(m)
  for(let i=0;i<position.count;i++){
   vp.fromBufferAttribute(position,i).applyMatrix4(m)
   vn.fromBufferAttribute(normal,i).applyMatrix3(m33).normalize()
   this.positions.push(vp.x,vp.y,vp.z)
   this.normals.push(vn.x,vn.y,vn.z)
   const u=uv.getX(i),v=uv.getY(i)
   const col=typeof c==='number'?c:c(u,v,vp)
   this.ink.push(col>>16,col>>8&255,col&255)
   this.tiles.push(tile,this.wind)
   this.paint.push(u*repeat[0]+repeat[2],(1-v)*repeat[1])
  }
  if(g.index)for(const i of g.index.array)this.indices.push(prev+i)
  else for(let i=0;i<position.count;i++)this.indices.push(prev+i)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:Tint,r:R=0,tile=0,k=1){
  const g=ref('box',()=>new T.BoxGeometry(1,1,1))
  this.push(g,[x,y,z],r,[w,h,d],c,tile,[k,k,0])
 }
 face(x:number,y:number,z:number,w:number,h:number,c:Tint,tile=0,r:R=0,u=1,v=1){
  this.push(ref('face',()=>new T.PlaneGeometry()),[x,y,z],r,[w,h,1],c,tile,[u,v,0])
 }
 round(x:number,y:number,z:number,w:number,h:number,d:number,radius:number,c:Tint,r:R=0){
  // Eight bevelled corners. RoundedBoxGeometry carries a lot of redundant inner detail.
  const key=[w,h,d,radius].map(q=>q.toFixed(3)).join('b')
  const g=ref(key,()=>{
   const a=new T.BoxGeometry(w,h,d,3,3,3),p=a.attributes.position,n=a.attributes.normal
   const b=new T.Vector3(),rad=Math.min(radius,.499*Math.min(w,h,d))
   for(let i=0;i<p.count;i++){
    vp.fromBufferAttribute(p,i)
    b.set(Math.abs(vp.x)>w*.44?Math.sign(vp.x):0,Math.abs(vp.y)>h*.44?Math.sign(vp.y):0,Math.abs(vp.z)>d*.44?Math.sign(vp.z):0).normalize()
    n.setXYZ(i,b.x,b.y,b.z)
    p.setXYZ(i,Math.sign(vp.x)*(w/2-rad)+b.x*rad,Math.sign(vp.y)*(h/2-rad)+b.y*rad,Math.sign(vp.z)*(d/2-rad)+b.z*rad)
   }
   return a
  })
  this.push(g,[x,y,z],r,[1,1,1],c)
 }
 bulb(x:number,y:number,z:number,w:number,h:number,d:number,c:Tint,n=9,m=6,r:R=0,tile=0){
  this.push(ref('o'+n+'/'+m,()=>new T.SphereGeometry(1,n,m)),[x,y,z],r,[w,h,d],c,tile,[2,1,0])
 }
 drum(x:number,y:number,z:number,radius:number,h:number,c:Tint,n=10,top=1,r:R=0,tile=0,u=1,v=1,open=false){
  const g=ref('d'+n+','+top.toFixed(2)+open,()=>new T.CylinderGeometry(top,1,1,n,1,open))
  this.push(g,[x,y,z],r,[radius,h,radius],c,tile,[u,v,0])
 }
 ring(x:number,y:number,z:number,radius:number,tube:number,c:Tint,segments=24,r:R=0){
  this.push(ref('r'+segments+','+(tube/radius).toFixed(3),()=>new T.TorusGeometry(1,tube/radius,6,segments)),[x,y,z],r,[radius,radius,radius],c)
 }
 disc(x:number,y:number,z:number,rad:number,c:Tint,tile=0,n=18,r:R=0){
  this.push(ref('c'+n,()=>new T.CircleGeometry(1,n)),[x,y,z],r,[rad,rad,rad],c,tile)
 }
 strut(a:V,b:V,radius:number,c:Tint,n=6,top=1){
  const dir=new T.Vector3(...b).sub(new T.Vector3(...a))
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize())
  const e=new T.Euler().setFromQuaternion(q,'YXZ')
  this.drum((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,radius,dir.length(),c,n,top,[e.x,e.y,e.z])
 }
 /** u left-right, v bottom-top. Tangents describe exterior facing CCW triangles. */
 grid(cols:number,rows:number,fn:(a:number,b:number)=>V,c:Tint,tile=0,scale:V=[1,1,0],flip=false){
  const p=[],uv=[],ix=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const a=i/cols,b=j/rows
   p.push(...fn(a,b));uv.push(a,b)
   const k=j*(cols+1)+i
   if(i&&j){
    const x=k-1-cols-1,y=k-cols-1
    if(flip)ix.push(x,k,y,x,k-1,k)
    else ix.push(x,y,k,x,k,k-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals()
  this.push(g,[0,0,0],0,[1,1,1],c,tile,scale)
 }
 polygon(pts:[number,number][],z:number,depth:number,c:number,bevel=0){
  const profile=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(profile,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
  this.push(g,[0,0,z],0,[1,1,1],c)
 }
 crest(x:number,y:number,z:number,r:number,type=10,angle=0){
  this.disc(x,y,z,r,white,type,24,angle)
  this.ring(x,y,z,r*.946,.064*r,gold,24,angle)
 }
}
type Instance={i:number;p:V;r:R;k:V;t:number;hideInPhoto?:boolean}
export class Diorama {
 course=new Kingdom()
 parts:Clay[]=[];names=new Map<string,number>()
 spots:Instance[]=[]
 part(name:string,build:(b:Clay)=>void){
  if(!this.names.has(name)){
   const b=new Clay()
   this.names.set(name,this.parts.length);this.parts.push(b)
   build(b)
  }
  return this.names.get(name)!
 }
 place(i:number,x:number,y:number,z:number,r:R=0,scale:number|V=1,t=1){
  if(!Number.isFinite(x+y+z))throw Error('Nonfinite position')
  this.spots.push({i,p:[x,y,z],r,k:typeof scale==='number'?[scale,scale,scale]:scale,t})
 }
 at(i:number,s:number,d:number,h=0,rot=0,scale:number|V=1,t=1,bank=false){
  const p=this.course.at(s),q=offset(p,d)
  this.place(i,q.x,q.y+h,q.z,bank?[p.tilt,-p.yaw+rot,p.bank]:-p.yaw+rot,scale,t)
 }
 write(file:string,release=false){
  const data:Buffer[]=[]
  const sizes:unknown[]=[]
  const store=(a:ArrayBufferView)=>{
   const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
   data.push(b,Buffer.alloc((4-(b.length%4))%4))
  }
  // World pieces that meet at a seam must land on the same grid. Independent
  // rounding can open a bright hairline along the vault or through a bend.
  // Centre each unique static section on whole metres so components remain
  // signed shorts even at 1/512 m. Powers of two decode exactly in Float32.
  const origins=new Map<number,V>()
  const copies=new Uint16Array(this.parts.length)
  for(const spot of this.spots)copies[spot.i]++
  for(const {i,p,r,k,t} of this.spots){
   if(copies[i]!==1||p.some(Boolean)||r!==0||k.some(axis=>axis!==1)||t!==0&&t!==8)continue
   const pos=this.parts[i].positions
   const box=new T.Box3()
   for(let j=0;j<pos.length;j+=3)box.expandByPoint(vp.fromArray(pos,j))
   if(box.getSize(vp).toArray().some(size=>size>126))throw Error('Split large world part '+i)
   origins.set(i,box.getCenter(vp).round().toArray())
  }
  for(const [name,i] of this.names){
   const b=this.parts[i]
   if(!b.indices.length||b.ink.length/3>65535)throw Error('Invalid size '+name+' '+b.ink.length/3)
   let max=1
   for(const a of b.positions)max=Math.max(Math.abs(a),max)
   if(!Number.isFinite(max))throw Error('Invalid vertex '+name)
   const origin=origins.get(i)
   const factor=origin?512:Math.floor(32760/max)
   sizes.push([b.ink.length/3,b.indices.length,factor])
   store(Int16Array.from(b.positions,(n,j)=>Math.round((n-(origin?.[j%3]??0))*factor)))
   store(Int8Array.from(b.normals,n=>Math.round(n*127)))
   store(Int16Array.from(b.paint,n=>Math.round(clamp(n,-127,127)*256)))
   store(Uint8Array.from(b.tiles));store(Uint8Array.from(b.ink))
   store(Uint16Array.from(b.indices))
  }
  const sun=bake(this)
  store(sun.sky)
  store(sun.field)
  store(sun.depth)
  const lights:number[][]=[]
  for(const {i,p,r,k} of this.spots){
   const part=this.parts[i]
   if(!part.glints.length)continue
   const world=matrix(p,r,k)
   for(const [x,y,z,colour,size,a] of part.glints){
    vp.set(x,y,z).applyMatrix4(world)
    lights.push([vp.x,vp.y,vp.z,colour,size*k[1],a])
   }
  }
  const json=JSON.stringify([sizes,this.spots.map(o=>[o.i,...(origins.get(o.i)??o.p),...(typeof o.r==='number'?[0,o.r,0]:o.r),...o.k,o.hideInPhoto?8:o.t]),sun.size,lights,sun.region],(_,v)=>typeof v==='number'?Math.round(v*10000)/10000:v)
  const bytes=Buffer.from(json.padEnd(Math.ceil(json.length/4)*4,' '))
  const len=Buffer.alloc(4);len.writeUInt32LE(bytes.length,0)
  const raw=Buffer.concat([len,bytes,...data])
  const zipped=compress(packCircuit(raw),release)
  writeFileSync(file,zipped)
  console.log(file,this.names.size,'parts',this.spots.length,'placements',this.spots.reduce((q,i)=>q+this.parts[i.i].indices.length/3,0),'total triangles',zipped.length,'bytes')
 }
}
