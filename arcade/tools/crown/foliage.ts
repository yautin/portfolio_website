import {Clay,turn,tint,rise,type V} from './clay'

const {cos,sin}=Math

// Keep the wrap in the paint atlas, but give both copies of each vertex
// at the cut the same smooth normal. Silhouettes close on whole waves.
export function lathe(b:Clay,n:number,rows:number,form:(a:number,v:number)=>V,
 colour:(a:number,v:number)=>number,tile=0,uv:V=[1,1,0],reverse=false){
 const k=b.normals.length
 b.grid(n,rows,(u,v)=>form(turn*(u%1),v),(u,v)=>colour(turn*(u%1),v),tile,uv,reverse)
 for(let j=0;j<=rows;j++){
  const left=k+j*(n+1)*3,right=left+n*3
  const vec=[0,1,2].map(i=>b.normals[left+i]+b.normals[right+i])
  const length=Math.hypot(...vec)||1
  for(let i=0;i<3;i++)b.normals[left+i]=b.normals[right+i]=vec[i]/length
 }
}

// Cupped leaf with a raised central fold. One casting works at the foot
// of a bell or at the tip of an orchard branch.
export function leaf(b:Clay,x:number,y:number,z:number,a:number,length:number,height:number,width:number,c:number){
 const along=sin(a),across=cos(a)
 b.grid(2,3,(u,v)=>{
  const bend=sin(Math.PI*v)
  const edge=(u-.5)*width*(.04+1.06*bend)
  return [x+along*v*length+across*edge,y+height*v+width*bend*(.5-.36*Math.abs(u-.5)),
   z+across*v*length-along*edge]
 },(u,v)=>tint(0x107647,c,.23+.75*v+.21*sin(Math.PI*u)),0,[1,1,0],true)
}

// Painted corollas face local +Z. Broad cupped petals keep the silhouette
// readable when the view drops to the height of the kart.
export function bloom(b:Clay,c:number,r:number,petals=5){
 lathe(b,petals*3,2,(a,v)=>{
  const tip=cos(petals*a)
  const d=(.819-.19*tip*v)*v*r
  return [sin(a)*d,cos(a)*d,r*(.14+.21*v-.123*tip)*v]
 },(_a,v)=>tint(0xff9425,c,v*1.53))
 b.bulb(0,0,r*.23,r*.312,r*.309,r*.215,rise(0xffc220),6,3)
}
