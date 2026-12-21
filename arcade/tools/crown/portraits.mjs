// Headshots come from the exact in-game meshes, bone poses and shaders.
import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import {tsImport} from 'tsx/esm/api'
const {cast}=await tsImport('../../packages/long-dog-grand-prix/crown/info.ts',import.meta.url)
import {resolve} from 'node:path'
const tools=createRequire(resolve('../Arcade-Studio/Tools/package.json'))
const sharp=tools('sharp')
const root=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix/signatures')
const base='http://127.0.0.1:'+(process.env.ARCADE_PORT||4196)+'/arcade/apps/playground/?crown&cutout&solo'
const browser=await chromium.launch({channel:'chrome'})
const sheets=[]
try{
 const page=await browser.newPage({viewport:{width:640,height:640}})
 await page.routeWebSocket('**/*',()=>{})
 const framing={
  Mochi:[1.637,165,2.83],Pip:[1.643,187,2.76],Mallow:[1.716,173,3.03],
  Biscuit:[1.595,163,2.78],Sprout:[1.639,190,2.93],Maple:[1.649,193,2.95],
  Bosun:[1.608,173,2.714]
 }
 for(const [i,name] of cast.entries()){
  const [y,angle,distance]=framing[name]
  await page.goto(base+'&driver='+i+'&y='+y)
  await page.waitForFunction(()=>!!window.shot)
  const png=await page.evaluate(([angle,distance])=>{
   window.shot(0,angle,0,.16,.058,distance)
   return document.querySelector('#stage canvas').toDataURL().split(',')[1]
  },[angle,distance])
  const input=Buffer.from(png,'base64')
  sheets.push({input,left:i*640,top:0})
 }
}finally{await browser.close()}
const sheet=await sharp({create:{width:640*cast.length,height:640,channels:4,background:'#00000000'}}).composite(sheets).png().toBuffer()
await mkdir(resolve(root,'source'),{recursive:true})
await sharp(sheet).toFile(resolve(root,'source/champions.png'))
await sharp(sheet).resize(cast.length*192,192).webp({quality:90,effort:6}).toFile('public/arcade/long-dog-grand-prix/crown/pilots.webp')

