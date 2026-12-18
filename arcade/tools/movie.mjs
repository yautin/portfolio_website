// Run node arcade/tools/movie.mjs [after-midnight|last-lantern] with the
// local Vite studio serving. Pipe frames directly to FFmpeg. No frame dumps.
import {mkdtemp,rm,mkdir,copyFile,stat} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright'

const programmes={
  // Each cut is [level, in point, frames, vehicle, paint, replay camera].
  'after-midnight':[
    [0,6.4,76],[0,10.9,48,0,0,true],[5,9.8,62,1,1],
    [5,13.05,62,1,1],[6,13.6,77,2,3],[0,21.7,47,0,0,true],[0,18.23,62]
  ],
  'last-lantern':[
    [0,6.32,91],[0,16.47,47],[3,72.34,69],[7,95.2,69],[9,43.9,88],[10,52.76,54]
  ]
}
const title=process.argv[2]
const edit=programmes[title]
if(!edit)throw Error('Specify a title.')
const base=(process.env.ARCADE_BASE||'http://127.0.0.1:4196')+'/arcade/apps/playground/?'
const game=title==='last-lantern'?'ll':'am'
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
const music=game==='ll'?8*12*15/78:16*60/116
const stem=new Map()
let pieces=[]
const samples=seconds=>Math.round(seconds*44100)
await page.exposeFunction('sample',bytes=>{pieces.push(Buffer.from(bytes,'base64'))})
async function bounce(mode,level,vehicle,duration){
  pieces=[]
  await page.goto(base+'monitor&'+game)
  await page.waitForFunction(()=>window.monitor)
  const report=await page.evaluate(params=>window.monitor(...params),[Math.ceil(duration),mode,level,vehicle])
  if(report.peak>1||report.peak<.02)throw Error('Check audio level')
  return Buffer.concat(pieces)
}
function wave(path,data){
  execFileSync('ffmpeg',['-v','error','-f','s16le','-ar','44100','-ac','2','-i','pipe:0',path],{input:data})
}
try{
  let previous=''
  for(const [level,start,count,car=0,paint=0,cut=false] of edit){
    const location=base+game+'&level='+level+'&car='+car+'&paint='+paint
    if(previous!==location){
      await page.goto(location)
      await page.waitForFunction(()=>window.draw!=null)
      previous=location
    }
    console.log(title,'rendering',level,start,count)
    for(let i=0;i<count;i++){
      const jpeg=await page.evaluate(([sec,cut])=>{
        window.draw(sec,cut)
        return document.querySelector('canvas').toDataURL('image/jpeg',.969)
      },[start+i/fps,cut])
      if(jpeg.length<28000||errors.length)throw errors[0]||Error('Empty frame at '+start)
      if(!movie.stdin.write(Buffer.from(jpeg.split(',')[1],'base64')))await once(movie.stdin,'drain')
    }
  }
  movie.stdin.end()
  if((await finished)[0])throw Error('Video export failed')
  const bed=await bounce('music',0,0,music+length+1)
  const score=join(dir,'score.wav')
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
