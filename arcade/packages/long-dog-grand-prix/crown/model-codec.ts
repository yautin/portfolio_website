// CPG1 is a reversible filter applied before gzip. Keep the GLB length,
// JSON and accessor offsets intact. Only the magic and selected byte planes
// change. The original views are restored before Three.js sees the model.
export const filteredModel=0x31475043
export const plainModel=0x46546c67
type Layout={
 accessors:{componentType:number;type:string;count:number;bufferView:number;byteOffset?:number}[]
 bufferViews:{byteOffset?:number;byteStride?:number;byteLength:number}[]
}

export function modelStreams(buffer:ArrayBuffer){
 const header=new DataView(buffer)
 const length=header.getUint32(12,true)
 if(header.getUint32(8,true)!==buffer.byteLength||header.getUint32(20+length,true)!==buffer.byteLength-28-length)
  throw Error('Incomplete model')
 const json=new Uint8Array(buffer,20,length)
 const {accessors,bufferViews}=JSON.parse(new TextDecoder().decode(json)) as Layout
 const streams=[]
 for(const {type,componentType:t,count,bufferView,byteOffset=0} of accessors){
  // The exporter writes separate, aligned vertex streams. Several index
  // accessors share a view, each with its own byte offset and index origin.
  const positions=type==='VEC3'&&t===5126
  const indices=type==='SCALAR'&&t===5123
  const channels=type==='VEC3'&&t===5120||type==='VEC2'&&(t===5121||t===5123)
  if(!positions&&!indices&&!channels)continue
  const view=bufferViews[bufferView],stride=positions?12:indices?2:4
  const start=28+length+(view.byteOffset||0)+byteOffset
  if((view.byteStride||stride)!==stride||byteOffset+stride*count>view.byteLength)
   throw Error('Unsupported model layout')
  streams.push({positions,indices,count,bytes:new Uint8Array(buffer,start,count*stride)})
 }
 return streams
}

export function decodeModel(buffer:ArrayBuffer){
 const header=new DataView(buffer)
 const tag=header.getUint32(0,true)
 if(tag===plainModel)return buffer // older gzip-only models from a warm cache
 if(tag!==filteredModel)throw Error('Unknown model format')
 const streams=modelStreams(buffer)
 const scratch=new Uint8Array(Math.max(...streams.map(s=>s.positions?s.count*6:s.bytes.length)))
 for(const {positions,indices,count:n,bytes} of streams){
  scratch.set(positions?bytes.subarray(0,6*n):bytes)
  if(positions){
   // The sculpt exports already lie on a 1/8192 m grid. Accumulate signed
   // 16-bit differences per axis. The spare -32768 code preserves -0.
   const xyz=new Float32Array(buffer,bytes.byteOffset,3*n)
   for(let j=0;j<3;j++){
    let prev=0
    for(let i=0;i<n;i++){
     const k=j*n+i
     prev=(prev+(scratch[k]|scratch[k+3*n]<<8))<<16>>16
     xyz[3*i+j]=prev===-32768?-0:prev/8192
    }
   }
  }else if(indices){
   const out=new Uint16Array(buffer,bytes.byteOffset,n)
   let next=0
   for(let i=0;i<n;i++){
    const index=(next-(scratch[i]|scratch[n+i]<<8))&65535
    out[i]=index
    if(index>=next)next=index+1
   }
  }else{
   for(let j=0;j<4;j++){
    let prev=0
    for(let i=0;i<n;i++)bytes[i*4+j]=(prev+=scratch[j*n+i])
   }
  }
 }
 header.setUint32(0,plainModel,true)
 return buffer
}
