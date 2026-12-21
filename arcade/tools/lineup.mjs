// Original driver portraits, taken from the same Three.js rig as the races.
// Run with the Vite studio open. Only the encoded sheet goes into public.
import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
const dir=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix','art')
const base=process.env.ARCADE_BASE||'http://127.0.0.1:4196'
if(new URL(base).hostname!=='127.0.0.1')throw Error('Local studio only')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:512,height:512}})
 await page.goto(base+'/arcade/apps/playground/?film&dog=1')
 await page.waitForFunction(()=>!!window.headshot)
 const png=await page.evaluate(()=>{
   const out=document.createElement('canvas')
   out.width=2048;out.height=1536
   const ctx=out.getContext('2d')
   for(let i=0;i<12;i++){
    window.headshot(i)
    ctx.drawImage(document.querySelector('#stage canvas'),(i%4)*512,(i>>2)*512)
   }
   return out.toDataURL('image/png').split(',')[1]
 })
 const path=resolve(dir,'Lineup.png')
 await writeFile(path,Buffer.from(png,'base64'))
 execFileSync('cwebp',['-quiet','-q','91','-resize','896','672',path,'-o','public/arcade/long-dog-grand-prix/lineup.webp'])
}finally{await browser.close()}
