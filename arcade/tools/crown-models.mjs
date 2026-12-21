// Package the local sculpt exports. The editable art, tools and uncompressed
// GLBs stay in the sibling studio. The game imports no production tooling.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {tsImport} from 'tsx/esm/api'

const {cast,machines}=await tsImport('../packages/long-dog-grand-prix/crown/fleet.ts',import.meta.url)
const {packModel}=await tsImport('./crown/model-pack.ts',import.meta.url)
const {decodeModel}=await tsImport('../packages/long-dog-grand-prix/crown/model-codec.ts',import.meta.url)
const studio=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix')
const tools=createRequire(resolve(studio,'../Tools/package.json'))
const {validateBytes}=tools('gltf-validator')
const sharp=tools('sharp')
const src=resolve(studio,'signatures/source')
const out=resolve('public/arcade/long-dog-grand-prix/crown')
const check=process.argv.includes('--check')
const packs=new Map()
for(const name of [...machines.map(m=>m.key),...cast.map(n=>n.toLowerCase()),'gliders']){
 const glb=await readFile(resolve(src,name+'.glb'))
 const {issues}=await validateBytes(glb,{maxIssues:12})
 if(issues.numErrors||issues.numWarnings)throw Error(name+' '+JSON.stringify(issues.messages))
 const data=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)))
 if(data.buffers.length!==1||data.buffers[0].uri||data.images?.length)throw Error('External resource in '+name)
 const packed=gzipSync(packModel(glb),{level:9})
 const decoded=decodeModel(Uint8Array.from(gunzipSync(packed)).buffer)
 if(!glb.equals(Buffer.from(decoded)))throw Error('Model round-trip failed for '+name)
 packs.set(name+'.glbz',packed)
}
const face=sharp(resolve(src,'faces.png'))
const {width,height}=await face.metadata()
if(width!==2048||height!==1024||cast.length>8)throw Error('Update the 4 × 2 face layout before repacking')
packs.set('crew.webp',await face.webp({quality:97,effort:6,smartSubsample:true}).toBuffer())

// Validate the whole batch before writing any public files.
if(!check)await mkdir(out,{recursive:true})
let total=0
for(const [name,bytes] of packs){
 const path=resolve(out,name)
 if(check){
  if(!bytes.equals(await readFile(path)))throw Error('Repack '+name+' with node arcade/tools/crown-models.mjs')
 }else await writeFile(path,bytes)
 total+=bytes.length
}
console.log(check?'Verified':'Packed',cast.length,'drivers,',machines.length,'vehicles with individual gliders, 1 shared face atlas,',total,'bytes')
