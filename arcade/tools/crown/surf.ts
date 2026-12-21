// Cut the static world at the waterline. Distances to the nearest
// segment give the wave shader a shoreline that includes every bridge
// foot and sea wall, with no collision textures or runtime raycasts.
export function shoreline(xyz:Float32Array,indices:Uint32Array){
 const x0=-306,z0=-136,width=1008,height=736,metres=.75
 const distance=new Float32Array(width*height).fill(27)
 const base=.067
 let x=0,z=0,first=false
 function edge(i:number,j:number){
  const a=xyz[i+1]-base,b=xyz[j+1]-base
  if((a>0)===(b>0))return
  const t=a/(a-b)
  const u=(xyz[i]+t*(xyz[j]-xyz[i])-x0)/metres
  const v=(xyz[i+2]+t*(xyz[j+2]-xyz[i+2])-z0)/metres
  if(!first){x=u;z=v;first=true;return}
  const steps=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)*2))
  for(let k=0;k<=steps;k++){
   const px=x+(u-x)*k/steps,py=z+(v-z)*k/steps
   const i=Math.floor(px),j=Math.floor(py)
   if(i<1||j<1||i>=width-1||j>=height-1)continue
   for(let r=j-1;r<=j+1;r++)for(let q=i-1;q<=i+1;q++){
    const at=r*width+q
    distance[at]=Math.min(distance[at],Math.hypot(q+.5-px,r+.5-py))
   }
  }
 }
 for(let n=0;n<indices.length;n+=3){
  const a=indices[n]*3,b=indices[n+1]*3,c=indices[n+2]*3
  if(xyz[a+1]>base&&xyz[b+1]>base&&xyz[c+1]>base)continue
  first=false
  edge(a,b);edge(b,c);edge(c,a)
 }
 // Two sweeps carry shallow water into the bay. A subpixel contour
 // at the contact matters more than exact distances farther offshore.
 for(const s of [1,-1])for(let j=s>0?1:height-2;j>0&&j<height-1;j+=s){
  for(let i=s>0?1:width-2;i>0&&i<width-1;i+=s){
   const k=j*width+i,r=k-s*width
   distance[k]=Math.min(distance[k],distance[k-s]+1,distance[r]+1,
    distance[r-1]+Math.SQRT2,distance[r+1]+Math.SQRT2)
  }
 }
 let prior=0
 const field=Uint8Array.from(distance,value=>{
  const d=Math.min(255,Math.round(value*metres*16)),delta=d-prior
  prior=d
  return delta
 })
 return {field,region:[x0,z0,width,height,metres]}
}
