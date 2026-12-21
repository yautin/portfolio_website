// ARCADE_PORT=4241 node arcade/tools/crown/showroom.mjs   (local Vite playground)
import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {tsImport} from 'tsx/esm/api'

const sharp=createRequire(resolve('../Arcade-Studio/Tools/package.json'))('sharp')
const {machines}=await tsImport('../../packages/long-dog-grand-prix/crown/fleet.ts',import.meta.url)
const base='http://127.0.0.1:'+(process.env.ARCADE_PORT||4241)
const clear='#00000000',width=256,height=180
const cells=[]
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:960}})
 await page.routeWebSocket('**/*',()=>{})
 await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort())
 await page.goto(base+'/arcade/apps/playground/?crown&cutout')
 await page.waitForFunction(()=>!!window.shot)
 for(const [index,machine] of machines.entries()){
  const data=await page.evaluate(i=>{
   const rig=window.rigs[i]
   rig.pilot.visible=false
   for(const child of rig.root.children)if(child.isMesh)child.material.visible=false
   rig.mat.uniforms.key.value=rig.mat.uniforms.key.value.clone().set(-.29,.97,-.83).normalize()
   window.shot(i,-130,.12,0,.356,7.97,.95)
   return document.querySelector('#stage canvas').toDataURL().split(',')[1]
  },index)
  // Trim to the silhouette before resampling so short roadsters and tall bikes
  // share a visual centre. Leave a transparent gutter on every side of each cell.
  const {data:input,info}=await sharp(Buffer.from(data,'base64')).trim({threshold:1}).png().toBuffer({resolveWithObject:true})
  if(!info.trimOffsetLeft||!info.trimOffsetTop||info.width-info.trimOffsetLeft>=1280||info.height-info.trimOffsetTop>=960)
   throw Error('Clipped silhouette for '+machine.key)
  const png=await sharp(input).resize(width-14,height-14,{fit:'contain',background:clear}).png().toBuffer()
  cells.push({input:png,left:index*width+7,top:7})
 }
}finally{await browser.close()}
const output='public/arcade/long-dog-grand-prix/crown/rides.webp'
const info=await sharp({create:{width:cells.length*width,height,channels:4,background:clear}})
 .composite(cells).webp({quality:94,smartSubsample:true,effort:6,alphaQuality:100}).toFile(output)
console.log(output,info)
