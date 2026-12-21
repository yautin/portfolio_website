import {
  BufferGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, Int8BufferAttribute,
  Matrix3, Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, Uint8BufferAttribute, Vector3,
} from 'three'

export type Pose = {
  time: number
  attack: number
  anticipation: number
  evolve: number
  hit: number
  move: number
  pearls: number
  spent: boolean
  reduce: boolean
  ghost?: 'valid' | 'invalid' | 'recall'
}
export type Point = [number,number,number]
export type Section = [number,number,number,number]
type Motion = (object:Group, frame:Pose)=>void
export type Joint = {name:string; parent:number; frame:Matrix4; pose?:Motion}
export type Pattern = {joints:Joint[]; solid:BufferGeometry; glass?:BufferGeometry}
export const maxJoints = 40
export const pi = Math.PI, both = [-1,1] as const
const origin:Point=[0,0,0], unit:Point=[1,1,1]
const spheres = [6,8,10,12,16,20].map(n=>new SphereGeometry(1,n,n*.5))
const hoop = new TorusGeometry(1,1,6,18), trim = new TorusGeometry(1,1,5,12)

function transform(point:Point, angle:Point, scale:Point) {
  return new Matrix4().compose(new Vector3(...point),new Quaternion().setFromEuler(new Euler(...angle,'YXZ')),new Vector3(...scale))
}

// Extruded plates duplicate edge vertices so the bevel can shade separately.
// For an unbroken ink line, inflate those copies along one shared normal.
function bevelNormals(g:ExtrudeGeometry){
  const p=g.attributes.position, n=g.attributes.normal, face=new Vector3()
  const merged=new Map<number,Vector3>(), edges:Vector3[]=[]
  for(let i=0;i<p.count;i++){
    // Local plate dimensions are below 100 units. Quantise sub-pixel
    // differences so triangulation noise cannot split a seam.
    const x=Math.round(p.getX(i)*1000),y=Math.round(p.getY(i)*1000),z=Math.round(p.getZ(i)*1000)
    const key=(x*100000+y)*100000+z
    let axis=merged.get(key)
    if(!axis){axis=new Vector3();merged.set(key,axis)}
    face.fromBufferAttribute(n,i)
    axis.addScaledVector(face,Math.abs(face.z)>.99?.3:1)
    edges.push(axis)
  }
  return edges
}
function pack(out:number[],v:Vector3){
  out.push(Math.round(127*v.x),Math.round(127*v.y),Math.round(127*v.z))
}

/** A patch is baked once in its joint's local coordinates. The GPU moves
 * each vertex with a single rigid transform. Decals use zero outline. */
class Surface {
  positions:number[]=[]
  normals:number[]=[]
  edges:number[]=[]
  paint:number[]=[]
  links:number[]=[]
  indices:number[]=[]
  put(geometry:BufferGeometry, frame:Matrix4, joint:number, paint:number, ink:number) {
    const start=this.links.length, p=geometry.attributes.position, n=geometry.attributes.normal
    const normalMatrix=new Matrix3().getNormalMatrix(frame)
    const shared=ink&&geometry instanceof ExtrudeGeometry?bevelNormals(geometry):null
    const point=new Vector3(), normal=new Vector3()
    for(let i=0;i<p.count;i++){
      point.fromBufferAttribute(p,i).applyMatrix4(frame)
      normal.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix)
      this.positions.push(point.x,point.y,point.z)
      pack(this.normals,normal)
      if(shared&&shared[i].lengthSq()>1e-8)normal.copy(shared[i]).applyNormalMatrix(normalMatrix)
      pack(this.edges,normal)
      this.links.push(joint)
      this.paint.push(paint>>16, (paint>>8)&255, paint&255, Math.round(ink*255))
    }
    if(geometry.index){
      const index=geometry.index.array
      for(let i=0;i<index.length;i++)this.indices.push(index[i]+start)
    }else for(let i=0;i<p.count;i++)this.indices.push(start+i)
  }
  bake() {
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(this.positions,3))
    g.setAttribute('normal',new Int8BufferAttribute(this.normals,3,true))
    g.setAttribute('edgeAxis',new Int8BufferAttribute(this.edges,3,true))
    g.setAttribute('paint',new Uint8BufferAttribute(this.paint,4,true))
    g.setAttribute('joint',new Uint8BufferAttribute(this.links,1))
    g.setIndex(this.indices)
    // Static culling must include all flying accessories and lunges, even
    // though the stored vertices are local to dozens of different pivots.
    g.computeBoundingSphere()
    g.boundingSphere!.center.set(0,0,0)
    g.boundingSphere!.radius=105
    return g
  }
}

/** Shared construction tool for spots, ridges, antlers, curved tails,
 * hand grips and tapered limbs. Carry the circle along the path without
 * spinning its seam at an inflection in the spine. */
function loft(points:Section[], sides:number, smooth:boolean) {
  const rings:Section[]=[], end=points.length-1
  for(let i=0;i<end;i++){
    const a=points[i], b=points[i+1]
    rings.push(a)
    if(smooth&&end>1) {
      const l=points[Math.max(i-1,0)], r=points[Math.min(i+2,end)]
      for(const t of [1/3,2/3]){
        const next:Section=[0,0,0,0]
        for(let j=0;j<4;j++)next[j]=j===3?a[j]+(b[j]-a[j])*t:
          a[j]+.5*t*((b[j]-l[j])+t*((2*l[j]-5*a[j]+4*b[j]-r[j])+t*(-l[j]+3*a[j]-3*b[j]+r[j])))
        rings.push(next)
      }
    }
  }
  rings.push(points[end])
  const position:number[]=[], indices:number[]=[]
  const v=new Vector3(), tangent=new Vector3(), u=new Vector3(), center=new Vector3()
  for(let i=0;i<rings.length;i++){
    const a=rings[Math.max(i-1,0)], b=rings[Math.min(i+1,rings.length-1)]
    tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
    if(!i||Math.abs(u.dot(tangent))>.99) {
      if(Math.abs(tangent.y)>.9)u.set(1,0,0)
      else u.set(0,1,0)
    }
    v.crossVectors(tangent,u).normalize()
    u.crossVectors(v,tangent)
    const [x,y,z,r]=rings[i]
    for(let j=0;j<sides;j++){
      const a=2*pi*j/sides
      center.set(x,y,z).addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a))
      position.push(center.x,center.y,center.z)
      const left=i*sides+j, right=i*sides+(j+1)%sides
      if(i)indices.push(left-sides,right-sides,right,left-sides,right,left)
    }
  }
  const back=(rings.length-1)*sides
  for(let i=1;i<sides-1;i++)indices.push(0,i+1,i,back,back+i,back+i+1)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(position,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export class Sculpt {
  solid=new Surface()
  glass=new Surface()
  joints:Joint[]=[]
  root(name:string,pose?:Motion) {
    this.joints.push({name,parent:-1,frame:new Matrix4(),pose})
    return new Part(this,0)
  }
  finish():Pattern{
    if(this.joints.length>maxJoints)throw Error('Cell Sentinels articulation budget exceeded')
    return {solid:this.solid.bake(),glass:this.glass.indices.length?this.glass.bake():undefined,joints:this.joints}
  }
}

/** A frame is a static offset within one merged mesh. A joint becomes a
 * named runtime attachment, usable by effects via getObjectByName. */
export class Part {
  constructor(private sculpt:Sculpt, private index:number, private local=new Matrix4()){}
  frame(p:Point, rot:Point=origin, scale:Point=unit) {
    return new Part(this.sculpt,this.index,this.local.clone().multiply(transform(p,rot,scale)))
  }
  joint(name:string, p:Point, pose?:Motion, rot:Point=origin){
    const frame=this.local.clone().multiply(transform(p,rot,unit))
    const count=this.sculpt.joints.push({name,parent:this.index,frame,pose})
    return new Part(this.sculpt,count-1)
  }
  oval(c:number, p:Point, size:Point, rot:Point=origin, ink=1, glass=false){
    const span=Math.max(...size)
    // At play scale most decorative studs cover only one or two pixels.
    const g=spheres[span<1.9?0:span<3.4?1:span<5.4?2:span<8.3?3:span<14?4:5]
    const surface=glass?this.sculpt.glass:this.sculpt.solid
    surface.put(g,this.local.clone().multiply(transform(p,rot,size)),this.index,c,ink)
  }
  dot(c:number, p:Point, r:number, ink=.7){
    this.oval(c,p,[r,r,r],origin,ink)
  }
  ring(c:number,p:Point,r:number,wire:number,rot:Point=origin,ink=.7){
    const g=(r<5.4?trim:hoop).clone(), pos=g.attributes.position, normal=g.attributes.normal
    // Start from a unit torus so the number of unique hoop diameters has
    // no effect on runtime resource count.
    for(let i=0;i<pos.count;i++)pos.setXYZ(i,
      r*pos.getX(i)+(wire-r)*normal.getX(i),
      r*pos.getY(i)+(wire-r)*normal.getY(i),
      wire*normal.getZ(i))
    this.sculpt.solid.put(g,this.local.clone().multiply(transform(p,rot,unit)),this.index,c,ink)
  }
  tube(c:number, path:Section[], ink=.85, smooth=true){
    const sides=path.some(p=>p[3]>3)?10:7
    this.sculpt.solid.put(loft(path,sides,smooth),this.local,this.index,c,ink)
  }
  rod(c:number,a:Point,b:Point,r:number,end=r,ink=.8){
    this.tube(c,[[...a,r],[...b,end]],ink,false)
  }
  /** A shaped, rounded plate in local XY, facing +Z. */
  plate(c:number, outline:[number,number][], thickness:number, bevel=.45, ink=1){
    const shape=new Shape()
    outline.forEach(([x,y],i)=>{if(i)shape.lineTo(x,y);else shape.moveTo(x,y)})
    shape.closePath()
    const g=new ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1})
    g.translate(0,0,-thickness/2)
    this.sculpt.solid.put(g,this.local,this.index,c,ink)
  }
}
