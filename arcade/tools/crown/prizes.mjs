// Run with a local Vite server. Render the miniature models to a single
// transparent strip so the roulette never waits on an individual item.
import {chromium} from 'playwright'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'

const sharp=createRequire(resolve('../Arcade-Studio/Tools/package.json'))('sharp')
const base='http://127.0.0.1:'+(process.env.ARCADE_PORT||4241)
const size=120
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.route('**/*',route=>{
  const url=route.request().url()
  if(url===base+'/studio')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Prizes</title>'})
  return url.startsWith(base+'/')?route.continue():route.abort()
 })
 await page.goto(base+'/studio')
 const renders=await page.evaluate(async()=>{
  const {render}=await import('/arcade/tools/crown/prize-stage.ts')
  return render()
 })
 const cells=[]
 for(const [i,data] of renders.entries()){
  const crop=await sharp(Buffer.from(data,'base64')).trim({threshold:3}).toBuffer()
  const edge=[114,107,110,114,107,117,114,115][i]
  const {data:input,info}=await sharp(crop).resize(edge,edge,{fit:'inside'}).png().toBuffer({resolveWithObject:true})
  cells.push({input,left:size*i+Math.round((size-info.width)*.5),top:Math.round((size-info.height)*.5)})
 }
 const plate=sharp({create:{width:size*cells.length,height:size,channels:4,background:'#00000000'}})
 await plate.composite(cells).webp({quality:88,effort:6,alphaQuality:94}).toFile('public/arcade/long-dog-grand-prix/crown/prizes.webp')
}finally{await browser.close()}
