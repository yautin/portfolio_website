import * as T from 'three'

// Two rooms of hand-placed lights. Their footprint is small compared with
// the whole island, so give each its own local coordinates within one 3D
// texture. The shader pays for one trilinear fetch, regardless of lamp count.
const nx=80,ny=18,nz=80
const wood=[100,4,-280,144,38,134]
const hall=[240,24,-118,171,43,244]

export function spill(lights:readonly number[][]){
 const data=new Uint8Array(nx*ny*nz*2*4)
 const colour=new T.Color()
 for(const [x,y,z,hex,size,alpha] of lights){
  const inside=x>=hall[0]
  const [ox,oy,oz,w,h,d]=inside?hall:wood
  if(x<ox||x>ox+w||y<oy||y>oy+h||z<oz||z>oz+d)continue
  const dx=w/nx,dy=h/ny,dz=d/nz
  const row=inside?nz:0
  const lamp=colour.setHex(hex)
  const overhead=!inside&&(hex===0x48fff7||hex===0xffbb31||hex===0xffce58)
  const radius=inside?5.8+size*.81:overhead?4.72:3.97+size*1.25
  // The road lies below the bulbs. A broader lower lobe is the pool on
  // the pavement and a shorter one washes the brackets and the foliage.
  const cx=(x-ox)/dx-.5,cy=(y-oy)/dy-.5,cz=(z-oz)/dz-.5
  const vertical=overhead?.298:.51
  const low=(c:number,v:number,scale=1)=>Math.max(0,Math.ceil(c-radius/(v*scale)))
  const hi=(c:number,v:number,n:number)=>Math.min(n-1,Math.floor(c+radius/v))
  const gain=(inside?.93:overhead?1.06:.66)*alpha*255
  const red=lamp.r*gain,green=lamp.g*gain,blue=lamp.b*gain
  const x0=low(cx,dx),x1=hi(cx,dx,nx),y0=low(cy,dy,vertical),y1=hi(cy,dy,ny)
  const z0=low(cz,dz),z1=hi(cz,dz,nz)
  for(let k=z0;k<=z1;k++)for(let j=y0;j<=y1;j++){
   const a=(k-cz)*dz/radius,b=(j-cy)*dy/radius*(j>cy?1.43:vertical)
   const q=a*a+b*b
   if(q>=1)continue
   let at=4*(x0+nx*(j+ny*(k+row)))
   for(let i=x0;i<=x1;i++,at+=4){
    const c=(i-cx)*dx/radius
    const dist=q+c*c
    if(dist>=1)continue
    const bounce=(1-dist)**2/(1+(overhead?.58:2.42)*dist)
    data[at]=Math.min(255,data[at]+Math.round(red*bounce))
    data[at+1]=Math.min(255,data[at+1]+Math.round(green*bounce))
    data[at+2]=Math.min(255,data[at+2]+Math.round(blue*bounce))
   }
  }
 }
 const tex=new T.Data3DTexture(data,nx,ny,nz*2)
 tex.name='Crownpaw • wood and palace lamp pools'
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

const box=(a:number[])=>`(vPos-vec3(${a.slice(0,3)}))/vec3(${a.slice(3)})`
export const bouncedLight=`
 uniform highp sampler3D spill;
 vec3 bounceFromLamps(vec3 ink,vec3 n){
  bool hall=vPos.x>=${hall[0]}.;
  vec3 uvw=hall?${box(hall)}:${box(wood)};
  if(any(greaterThan(abs(uvw-.5),vec3(.493))))return vec3(0.);
  uvw.z=uvw.z*.5+(hall?.5:0.);
  vec3 energy=textureLod(spill,uvw,0.).rgb;
  return energy*(.142+.87*ink)*(.79+.21*n.y);
 }
`
