import * as T from 'three'
import {Clay} from './clay'

// The finish line's racing type. Units within a 100 high cap, baseline at y=0.
// Use a flattened O, kicked leg on the R and a wide W to keep it legible at speed.
const glyphs:Record<string,number[][]>={
 C:[[79,65,52,65,52,74,47,79,34,79,28,73,28,27,34,21,47,21,52,26,52,37,79,37,79,17,63,0,16,0,0,17,0,83,16,100,63,100,79,83]],
 R:[[0,0,0,100,66,100,82,84,82,51,68,39,85,0,55,0,41,35,28,35,28,0],[28,56,50,56,54,60,54,75,50,79,28,79]],
 O:[[0,83,15,100,66,100,82,83,82,17,66,0,16,0,0,17],[28,27,34,21,48,21,54,27,54,73,48,79,34,79,28,73]],
 W:[[0,100,28,100,34,34,48,97,69,97,82,34,88,100,116,100,99,0,69,0,58,51,46,0,16,0]],
 N:[[0,100,30,100,59,46,59,100,85,100,85,0,56,0,26,54,26,0,0,0]],
 P:[[0,0,0,100,65,100,81,84,81,46,65,31,28,31,28,0],[28,52,48,52,53,57,53,74,48,79,28,79]],
 A:[[0,0,25,100,66,100,91,0,62,0,59,17,32,17,28,0],[36,38,54,38,45,79]]
}
export function inscription(b:Clay){
 let cursor=0
 const letters=[...'CROWNPAW'].map(ch=>{
  const start=cursor
  const loops=glyphs[ch].map(coords=>{
   const p=[]
   for(let j=0;j<coords.length;j+=2){
    cursor=Math.max(cursor,start+coords[j])
    p.push(new T.Vector2(start+coords[j]+.146*(coords[j+1]-50),coords[j+1]-50))
   }
   return p
  })
  cursor+=8
  const shape=new T.Shape(loops[0])
  if(loops.length>1)shape.holes.push(new T.Path(loops[1]))
  return shape
 })
 const scale=.0178
 for(const [dz,y,ink] of [[-.034,-.081,0xff8a13],[.055,.023,0xfff7cf]]){
  const type=new T.ExtrudeGeometry(letters,{depth:5,bevelEnabled:true,bevelSegments:1,bevelSize:.86,bevelThickness:.8})
  b.push(type,[-(cursor-8)*scale*.5,y,dz],0,[scale,scale,scale],ink)
 }
}
