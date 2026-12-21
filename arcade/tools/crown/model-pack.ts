import {filteredModel,modelStreams,plainModel} from '../../packages/long-dog-grand-prix/crown/model-codec'

// Split bytes by significance and component to expose repeated values to
// gzip. Every transform is reversible, including padding and signed zero.
export function packModel(source:Uint8Array){
 const out=Uint8Array.from(source)
 const header=new DataView(out.buffer)
 if(header.getUint32(0,true)!==plainModel)throw Error('Expected a GLB export')
 for(const {positions,indices,count:n,bytes} of modelStreams(out.buffer)){
  const raw=bytes.slice()
  if(positions){
   const xyz=new Float32Array(raw.buffer)
   bytes.fill(0,6*n)
   for(let j=0;j<3;j++){
    let prev=0
    for(let i=0;i<n;i++){
     const value=xyz[3*i+j]
     if(!Number.isInteger(value*8192)||Math.abs(value)>=4)throw Error('Model exceeds the export grid')
     const x=Object.is(value,-0)?-32768:value*8192,d=x-prev
     bytes[j*n+i]=d
     bytes[j*n+i+3*n]=d>>8
     prev=x
    }
   }
  }else if(indices){
   // New vertices usually arrive in order. Encode a zero on first use
   // and a short backward distance when an adjacent face reuses a corner.
   const ids=new Uint16Array(raw.buffer)
   let next=0
   for(let i=0;i<n;i++){
    const index=ids[i],d=next-index
    bytes[i]=d
    bytes[n+i]=d>>8
    if(index>=next)next=index+1
   }
  }else{
   for(let j=0;j<4;j++){
    let prev=0
    for(let i=0;i<n;i++){
     const x=raw[i*4+j]
     bytes[j*n+i]=x-prev
     prev=x
    }
   }
  }
 }
 header.setUint32(0,filteredModel,true)
 return out
}
