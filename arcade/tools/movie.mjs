// Run node arcade/tools/movie.mjs [long-dog-grand-prix|last-lantern] with the
// local Vite studio serving. Pipe frames directly to FFmpeg. No frame dumps.
import {writeFileSync} from "node:fs"
import {mkdtemp,rm,mkdir,copyFile,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright'

const programmes={
  // Crownpaw cuts are [vehicle, in point, frames, pilot, close-up, final pass, controller spacing].
  // 52 beats of Special Delivery at 156 bpm. Keep zero-based levels for The Last Lantern.
  'long-dog-grand-prix':[
    [0,.42,46,0,true],[1,6.93,69,1],[4,12.8,35,3],[5,17.81,58,4,false,false,5],
    [6,68.4,46,5],[3,29.05,92,2],[5,34.4,46,4,false,false,7],
    [2,42.52,58,6,false,false,14],[0,45.91,58,0,false,false,5],
    [2,155.53,46,6,false,true],[2,157.07,46,6,false,true]
  ],
  'last-lantern':[
    [0,6.32,91],[0,16.47,47],[3,72.34,69],[7,95.2,69],[9,43.9,88],[10,52.76,54]
  ]
}
const title=process.argv[2]
const edit=programmes[title]
if(!edit)throw Error('Specify a title.')
const base=(process.env.ARCADE_BASE||'http://127.0.0.1:4196')+'/arcade/apps/playground/?'
if(new URL(base).hostname!=='127.0.0.1')throw Error('Capture locally')
const game=title==='last-lantern'?'ll':'royal'
const fps=30
const length=edit.reduce((n,cut)=>n+cut[2],0)/fps
const dir=await mkdtemp(join(tmpdir(),'arcade-'))
const silent=join(dir,'silent.mp4')
const scored=join(dir,'preview.mp4')
const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome',args:['--enable-webgl']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
await page.routeWebSocket('**/*',()=>{})
const errors=[]
page.on('pageerror',e=>errors.push(e))
page.on('console',m=>{if(m.type()==='error')errors.push(Error(m.text()))})
const movie=spawn('ffmpeg',['-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps),
  '-i','pipe:0','-an','-c:v','libx264','-preset','slow','-crf','21','-maxrate','2850k','-bufsize','4M',
  '-vf','scale=1152:648:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
  '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','60',silent],
{stdio:['pipe','ignore','inherit']})
const finished=once(movie,'close')
const music=8*12*15/78
const stem=new Map()
let pieces=[]
const samples=seconds=>Math.round(seconds*44100)
await page.exposeFunction('sample',bytes=>{pieces.push(Buffer.from(bytes,'base64'))})
async function bounce(mode,level,vehicle,duration){
  pieces=[]
  await page.goto(base+'monitor&'+game)
  await page.waitForFunction(()=>window.monitor)
  const report=await page.evaluate(params=>window.monitor(...params),[Math.ceil(duration),mode,level,vehicle,game==='royal'?edit:[]])
  if(report.peak>1||report.peak<.02)throw Error('Check audio level')
  return Buffer.concat(pieces)
}
function wave(path,data){
  const header=Buffer.alloc(44)
  header.write('RIFF',0);header.writeUInt32LE(36+data.length,4)
  header.write('WAVEfmt ',8);header.writeUInt32LE(16,16)
  header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
  header.writeUInt32LE(44100,24);header.writeUInt32LE(44100*4,28)
  header.writeUInt16LE(4,32);header.writeUInt16LE(16,34)
  header.write('data',36);header.writeUInt32LE(data.length,40)
  writeFileSync(path,Buffer.concat([header,data]))
}
try{
  let previous=''
  for(const [level,start,count,dog=0,cut=false,duel=false,cadence=0] of edit){
    const location=base+game+'&level='+level+'&dog='+dog+(duel?'&duel':'')+(cadence?'&cadence='+cadence:'')
    if(previous!==location){
      await page.goto(location)
      await page.waitForFunction(()=>window.draw!=null)
      previous=location
    }
    console.log(title,'rendering',level,start,count)
    for(let i=0;i<count;i++){
      const jpeg=await page.evaluate(([sec,cut,card])=>{
        window.draw(sec,cut)
        if(card>=0)return window.endCard(card)
        return document.querySelector('canvas').toDataURL('image/jpeg',.969)
      },[start+i/fps,cut,game==='royal'&&start===edit.at(-1)[1]?(i-10)/(count-10):-1])
      if(jpeg.length<28000||errors.length)throw errors[0]||Error('Empty frame at '+start)
      if(!movie.stdin.write(Buffer.from(jpeg.split(',')[1],'base64')))await once(movie.stdin,'drain')
    }
  }
  movie.stdin.end()
  if((await finished)[0])throw Error('Video export failed')
  const score=join(dir,'score.wav')
  if(game==='royal'){
    const mix=await bounce('mix',0,0,length+.5)
    wave(score,mix)
    execFileSync('ffmpeg',['-v','error','-i',silent,'-i',score,'-af',
      'alimiter=limit=.86:level=0,afade=t=in:d=0.12,afade=t=out:st='+(length-.64)+':d=0.62',
      '-t',String(length),'-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',scored])
  }else{
  const bed=await bounce('music',0,0,music+length+1)
  wave(score,bed.subarray(samples(music)*4))
  const foley=[]
  for(const [level,start,frames,vehicle=0] of edit){
    if(!stem.has(level)){
      const end=Math.max(...edit.filter(c=>c[0]===level).map(c=>c[1]+c[2]/fps))
      console.log('Performing',level,'to',end,'seconds')
      stem.set(level,await bounce('fx',level,vehicle,end+.5))
    }
    const src=stem.get(level)
    const n=samples(frames/fps)
    const buf=Buffer.from(src.subarray(samples(start)*4,(samples(start)+n)*4))
    for(let i=0;i<Math.min(n/2,717);i++){
      for(const j of [i,n-1-i])for(const k of [0,2]){
        const at=j*4+k
        buf.writeInt16LE(Math.round(buf.readInt16LE(at)*i/717),at)
      }
    }
    foley.push(buf)
  }
  const effects=join(dir,'foley.wav')
  wave(effects,Buffer.concat(foley))
  if(errors.length)throw errors[0]
  execFileSync('ffmpeg',['-v','error','-i',silent,'-i',score,'-i',effects,
    '-filter_complex',"[1:a][2:a]amix=inputs=2:duration=shortest:weights='1 .79':normalize=0,alimiter=limit=.86:level=0,afade=t=in:d=0.12,afade=t=out:st="+(length-.74)+":d=0.72[a]",
    '-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','144k','-movflags','+faststart',scored])
  }
  if(errors.length)throw errors[0]
  const dest='public/arcade/'+title
  await mkdir(dest,{recursive:true})
  await copyFile(scored,dest+'/preview.mp4')
  console.log('Duration',length,'Size',(await stat(scored)).size)
}finally{
  if(!movie.stdin.destroyed)movie.stdin.destroy()
  if(movie.exitCode===null)movie.kill()
  await browser.close()
  await rm(dir,{recursive:true,force:true})
}
