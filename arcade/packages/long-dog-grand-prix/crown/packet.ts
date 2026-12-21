// CPD2 and CPD1 are little-endian four-byte tags in the inflated stream.
const marker=0x32445043,previous=0x31445043
const groupSize=64
type Header=[number[][],number[][],number,number[][],number[]?]
type Values=Int16Array|Int8Array|Uint16Array
const decode=new TextDecoder()

function layers(data:Uint8Array){
 const bytes=data.buffer
 let offset=data.byteOffset
 const len=new DataView(bytes,offset).getUint32(0,true)
 const [sizes,spots,side,glows=[],region]=JSON.parse(decode.decode(data.subarray(4,4+len))) as Header
 offset+=4+len
 const mem=(length:number)=>{
  const from=offset
  offset+=Math.ceil(length/4)*4
  if(offset>data.byteOffset+data.byteLength)throw Error('Incomplete circuit geometry')
  return from
 }
 const parts=sizes.map(([n,count,step])=>({
  pos:new Int16Array(bytes,mem(6*n),3*n),step,nrm:new Int8Array(bytes,mem(3*n),3*n),
  uv:new Int16Array(bytes,mem(4*n),2*n),kind:new Uint8Array(bytes,mem(2*n),2*n),
  ink:new Uint8Array(bytes,mem(3*n),3*n),ix:new Uint16Array(bytes,mem(2*count),count)
 }))
 return {parts,spots,side,glows,region,offset}
}
type Parts=ReturnType<typeof layers>['parts']
export type Piece=Parts[number]

// Cached CPD1 assets use interleaved differences in their original layout.
function restorePrevious(parts:Parts){
 const run=(a:Values,step:number)=>{
  for(let j=step;j<a.length;j++)a[j]+=a[j-step]
 }
 for(const p of parts){
  run(p.pos,3);run(p.nrm,3);run(p.uv,2);run(p.ix,1)
 }
}

// CPD2 keeps runs of similar attributes together within gzip's history.
// Split 16-bit deltas into low and high bytes, one axis at a time. Each
// group fits back in the original space, including the alignment bytes.
function transpose(parts:Parts,encode:boolean){
 if(!parts.length)return
 const data=new Uint8Array(parts[0].pos.buffer)
 const groups=[]
 let peak=0
 for(let i=0;i<parts.length;i+=groupSize){
  const pieces=parts.slice(i,i+groupSize)
  const from=pieces[0].pos.byteOffset
  const last=pieces[pieces.length-1].ix
  const length=last.byteOffset+Math.ceil(last.byteLength/4)*4-from
  groups.push({pieces,from,length})
  peak=Math.max(peak,length)
 }
 // Reuse one buffer across the entire course. The baked textures are never copied.
 const channels=new Uint8Array(peak)
 let at=0
 const words=(pieces:Parts,field:'pos'|'uv'|'ix',step:number)=>{
  // Use the same unsigned arithmetic on either side of a signed wrap.
  const lanes=pieces.map(piece=>{
   const a=piece[field]
   return new Uint16Array(data.buffer,a.byteOffset,a.length)
  })
  let i=at
  const span=lanes.reduce((total,a)=>total+a.length,0)
  for(let axis=0;axis<step;axis++)for(const a of lanes){
   let value=0
   if(encode)for(let j=axis;j<a.length;j+=step){
    const d=a[j]-value
    channels[i]=d
    channels[i+span]=d>>8
    value=a[j]
    i++
   }
   else for(let j=axis;j<a.length;j+=step){
    value+=channels[i]|channels[i+span]<<8
    a[j]=value
    i++
   }
  }
  at=i+span
 }
 const normals=(pieces:Parts)=>{
  let i=at
  for(let axis=0;axis<3;axis++)for(const {nrm} of pieces){
   let value=0
   if(encode)for(let j=axis;j<nrm.length;j+=3){
    channels[i++]=nrm[j]-value
    value=nrm[j]
   }
   else for(let j=axis;j<nrm.length;j+=3){
    value+=channels[i++]
    nrm[j]=value
   }
  }
  at=i
 }
 const copy=(start:number,n:number)=>{
  if(encode)channels.set(data.subarray(start,start+n),at)
  else data.set(channels.subarray(at,at+n),start)
  at+=n
 }
 for(const {pieces,from,length} of groups){
  if(!encode)channels.set(data.subarray(from,from+length))
  at=0
  words(pieces,'pos',3)
  normals(pieces)
  words(pieces,'uv',2)
  for(const p of pieces)copy(p.kind.byteOffset,p.kind.length)
  for(const p of pieces)copy(p.ink.byteOffset,p.ink.length)
  words(pieces,'ix',1)
  // UV pairs already occupy a whole number of four-byte words.
  for(const p of pieces)for(const a of [p.pos,p.nrm,p.kind,p.ink,p.ix]){
   const padding=(-a.byteLength)&3
   if(padding)copy(a.byteOffset+a.byteLength,padding)
  }
  if(at!==length)throw Error('Incomplete circuit geometry')
  if(encode)data.set(channels.subarray(0,length),from)
 }
}

export function packCircuit(raw:Uint8Array){
 const out=new Uint8Array(4+raw.byteLength)
 new DataView(out.buffer).setUint32(0,marker,true)
 out.set(raw,4)
 transpose(layers(out.subarray(4)).parts,true)
 return out
}

// Restore geometry in the decompression buffer. Unfiltered development
// packs and cached CPD1 files still expose the same pieces and byte offsets.
export function circuitLayers(bytes:ArrayBuffer){
 const format=new DataView(bytes).getUint32(0,true)
 const map=layers(new Uint8Array(bytes,format===marker||format===previous?4:0))
 if(format===marker)transpose(map.parts,false)
 if(format===previous)restorePrevious(map.parts)
 return map
}
