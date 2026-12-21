// Capture live circuit thumbnails and a private rig study in the local Vite studio.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {path} from './path.mjs'
import {tracks} from '../packages/long-dog-grand-prix/grid.ts'
const dir=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix','art')
const base=process.env.ARCADE_BASE||'http://127.0.0.1:4196'
if(new URL(base).hostname!=='127.0.0.1')throw Error('Use the local studio')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:384,height:384}})
 const film=async i=>{
  await p.goto(base+'/arcade/apps/playground/?film&level='+i+'&dog=1')
  await p.waitForFunction(()=>!!window.headshot)
 }
 await film(0)
 const poses=await p.evaluate(()=>{
  const sheet=document.createElement('canvas')
  sheet.width=5*144;sheet.height=4*144
  const g=sheet.getContext('2d')
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   window.headshot(j<2?1:0,i,!!(j%2))
   g.drawImage(document.querySelector('#stage canvas'),i*144,j*144,144,144)
  }
  return sheet.toDataURL().split(',')[1]
 })
 await writeFile(resolve(dir,'Poses.png'),Buffer.from(poses,'base64'))
 await p.setViewportSize({width:640,height:360})
 const stills=[]
 for(const [i] of tracks.entries()){
  const {race}=path(i,false)
  await film(i)
  // Same first-lap sight line for each race. Seek the approach to the first split.
  const at=race.course.islands[0]
  const s=(at-40)/33+(i===9?1.66:i===6?4.38:3.46)
  stills.push(await p.evaluate(t=>{
   window.draw(t)
   return document.querySelector('#stage canvas').toDataURL()
  },s))
 }
 const atlas=await p.evaluate(async stills=>{
  const sheet=document.createElement('canvas')
  sheet.width=256*4;sheet.height=144*Math.ceil(stills.length/4)
  const g=sheet.getContext('2d')
  g.imageSmoothingQuality='high'
  for(const [i,url] of stills.entries()){
   const img=new Image()
   img.src=url;await img.decode()
   g.drawImage(img,i%4*256,(i>>2)*144,256,144)
  }
  return sheet.toDataURL().split(',')[1]
 },stills)
 const file=resolve(dir,'Circuits.png')
 await writeFile(file,Buffer.from(atlas,'base64'))
 execFileSync('cwebp',['-quiet','-q','86',file,'-o','public/arcade/long-dog-grand-prix/circuits.webp'])
}finally{await browser.close()}
