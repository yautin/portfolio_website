// Crownpaw title film. Run from the portfolio root with the local Vite studio
// on port 4241. Default output is private. --proof [shot...] scouts stills,
// --install also copies the checked silent film and first frame to the site.
import {copyFile,mkdir,mkdtemp,rm,stat,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'

const studio=resolve(process.env.ARCADE_STUDIO||'../Arcade-Studio/Long-Dog-Grand-Prix','marquee/render')
const target=resolve('public/arcade/long-dog-grand-prix/crown')
const url=new URL(process.env.ARCADE_BASE||'http://127.0.0.1:4241')
if(url.hostname!=='127.0.0.1')throw Error('Capture locally')
const proof=process.argv.includes('--proof')
const install=process.argv.includes('--install')
if(proof&&install)throw Error('Proofs stay in the studio')
const width=proof?Number(process.env.WIDTH||640):1920
const height=width*9/16
const fps=30,frames=576,bpm=150
const atBeat=n=>Math.round(n*60*fps/bpm)

// 48 beats of Coast Road. The first two and last two beats form
// one tracking shot. Start the loop in the middle of the overtake. Model
// chooses a real grid, seat picks the subject from that grid. Times in race
// seconds. Keys are orbit (0 faces driver), radius, height, point of aim,
// vertical field of view, roll, then the optical centre.
const edit=[
 {id:'hero',beat:2,model:6,seat:3,start:1.41,end:3,aperture:.97,
   from:[49,6.09,1.81,1.13,37,-9,.595,.52], to:[5,5.18,1.75,1.2,43,-1,.606,.506]},
 {id:'pip',beat:6,model:6,seat:1,start:3.3,end:4.39,aperture:.91,
   from:[-81,5.03,1.12,1.14,39,4,.586,.526], to:[-16,5.71,2.34,1.11,42,-4,.596,.509]},
 {id:'pack',beat:10,model:6,seat:0,start:2.973,end:3.573,aperture:.33,
   from:[141,7.11,5.48,1.14,44,4,.592,.511], to:[194,5.47,2.04,1.12,47,-3,.61,.521]},
 {id:'moon',beat:13,model:0,seat:3,start:6.48,end:7.67,aperture:.53,
   from:[-25,7.32,3.79,1.41,42,4,.62,.52], to:[27,5.44,1.64,1.4,43,-6,.6,.53]},
 {id:'leaf',beat:18,model:0,seat:5,start:10.24,end:11.59,aperture:.85,
   from:[10,6.62,1.71,1.23,44,5,.62,.529], to:[81,4.95,1.25,1.22,43,-3,.602,.502]},
 {id:'sugar',beat:22,model:4,seat:1,start:18.56,end:19.39,aperture:.53,
   from:[36,7.53,2.61,1.34,44,-6,.64,.48], to:[-11,6.24,3.22,1.3,42,5,.605,.51]},
 {id:'royal',beat:24,model:4,seat:0,start:20.36,end:21.69,aperture:.34,
   from:[194,5.4,2.46,1.12,49,5,.62,.557], to:[173,7.12,3.69,1.18,49,-3,.607,.582]},
 {id:'leap',beat:29,model:5,seat:0,cadence:4,start:26.26,end:28.03,aperture:.35,
   from:[171,5.49,2.74,1.17,52,-3,.624,.58], to:[188,8.71,4.66,1.26,54,2,.595,.51]},
 {id:'skipper',beat:34,model:5,seat:1,start:31.49,end:32.52,aperture:.69,
   from:[-29,6.74,1.29,1.39,32,-4,.627,.5], to:[22,5.57,2.14,1.32,41,5,.604,.52]},
 {id:'rise',beat:39,model:5,seat:4,start:39.09,end:40.84,aperture:.42,
   from:[157,6.53,3.19,1.1,50,5,.621,.56], to:[114,6.12,9.3,1.18,48,-5,.661,.47]},
 {id:'fan',beat:43,model:5,seat:0,start:40.84,end:42.12,aperture:.85,
   from:[-64,7.28,2.42,1.14,41,-1,.453,.459], to:[-11,5.33,1.61,1.14,41,-8,.471,.511]},
 {id:'finish',beat:46,model:0,seat:0,start:-1.04,end:-.014,cadence:20,phase:13,aperture:.43,
   from:[194,6.35,2.3,1.14,49,-1,.62,.582], to:[181,5.84,3.11,1.17,53,-2,.606,.594]}
]
const rollover=frames-atBeat(edit.at(-1).beat)
const timeline=edit.map((take,i)=>({
  ...take,pace:atBeat(take.beat)-(i?atBeat(edit[i-1].beat):-rollover)
}))
if(rollover<=0||timeline.some(s=>s.pace<=0||s.start>=s.end))throw Error('Check shot timing')
const cuts=timeline.map(s=>atBeat(s.beat)/fps).join(',')

async function shoot(write){
  const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL||'chrome',args:['--enable-webgl']})
  try{
    const page=await browser.newPage({viewport:{width,height}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e))
    page.on('console',m=>{if(m.type()==='error')errors.push(Error(m.text()))})
    await page.routeWebSocket('**/*',()=>{})
    await page.route('**/*',r=>{
      const request=new URL(r.request().url())
      if(request.origin!==url.origin)return r.abort()
      if(request.pathname==='/arcade/apps/playground/')return r.fulfill({contentType:'text/html',body:'<link rel="icon" href="data:,"><div id="stage"></div>'})
      return r.continue()
    })
    await page.goto(url.origin+'/arcade/apps/playground/')
    await page.evaluate(async()=>{
      const {camera}=await import('/arcade/apps/playground/crown-title.ts')
      window.film=await camera()
    })
    const tail=[]
    let count=0
    for(const shot of timeline){
      if(proof&&process.argv.length>3&&!process.argv.includes(shot.id))continue
      await page.evaluate(s=>window.film.open(s),shot)
      console.log(shot.id,shot.pace,'frames')
      const n=proof?5:shot.pace
      for(let i=0;i<n;i++){
        const bytes=await page.evaluate(u=>window.film.frame(u),proof?i/(n-1):i/n)
        if(!bytes||bytes.length<width*7||errors.length)throw errors[0]??Error('Empty frame at '+shot.id+' / '+i)
        const jpeg=Buffer.from(bytes,'base64')
        if(proof)await writeFile(resolve(studio,shot.id+'-'+i+'.jpg'),jpeg)
        else if(shot===timeline[0]&&i<rollover)tail.push(jpeg)
        else await write(jpeg,count++)
      }
    }
    for(const jpeg of tail)await write(jpeg,count++)
    if(!proof&&count!==frames)throw Error('Unexpected film duration')
    if(errors.length)throw errors[0]
  }finally{await browser.close()}
}

async function record(){
  const scratch=await mkdtemp(resolve(studio,'capture-'))
  const master=resolve(scratch,'negative.mkv'),poster=resolve(scratch,'first.jpg')
  const film=resolve(scratch,'title.mp4'),still=resolve(scratch,'title.webp')
  const movie=spawn('ffmpeg',['-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg',
    '-i','pipe:0','-an','-vf','scale=1280:720:flags=lanczos:in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-preset','veryfast','-qp','0',master],{stdio:['pipe','ignore','inherit']})
  const finished=once(movie,'close')
  try{
    await shoot(async(jpeg,i)=>{
      if(!i)await writeFile(poster,jpeg)
      if(!movie.stdin.write(jpeg))await once(movie.stdin,'drain')
    })
    movie.stdin.end()
    if((await finished)[0])throw Error('Master failed')
    if(process.argv.includes('--keep-master'))await copyFile(master,resolve(studio,'negative.mkv'))
    execFileSync('cwebp',['-quiet','-m','6','-q','81',poster,'-o',still])
    // Use the same cut list for both encodes so a browser with an older
    // decoder sees every shot. Neither file contains an audio track.
    const fallback=resolve(scratch,'title-h264.mp4')
    const colour=['-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
    const keys=['-g','90','-force_key_frames',cuts]
    execFileSync('ffmpeg',['-y','-v','error','-i',master,'-c:v','libsvtav1','-preset','3','-crf','55',
      '-svtav1-params','tune=5:enable-overlays=1:lp=4',...colour,...keys,'-an','-movflags','+faststart',film],{stdio:'inherit'})
    for(const pass of ['1','2']){
      execFileSync('ffmpeg',['-y','-v','error','-i',master,'-an','-c:v','libx264','-preset','veryslow',
        '-threads','6','-vf','scale=1024:576:flags=lanczos','-tune','ssim',
        '-b:v','1065k','-maxrate','2870k','-bufsize','3880k',...colour,
        '-profile:v','high','-level:v','3.1','-refs','5',...keys,'-pass',pass,'-passlogfile',resolve(scratch,'pass'),
        ...(pass==='1'?['-f','null','-']:['-movflags','+faststart',fallback])],{stdio:'inherit'})
    }
    for(const [path,codec,w] of [[film,'av1',1280],[fallback,'h264',1024]]){
      const info=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-show_streams','-of','json',path]))
      const [s]=info.streams,bytes=(await stat(path)).size
      if(info.streams.length!==1||s.codec_name!==codec||s.width!==w||s.height!==w*9/16||s.pix_fmt!=='yuv420p'||
        Number(s.nb_read_frames)!==frames||s.avg_frame_rate!==fps+'/1'||bytes>2.68e6)throw Error('Check film '+codec+' format and size')
      console.log(codec,frames,'frames,',bytes,'bytes')
    }
    for(const dir of install?[studio,target]:[studio]){
      await copyFile(film,resolve(dir,'title.mp4'))
      await copyFile(fallback,resolve(dir,'title-h264.mp4'))
      await copyFile(still,resolve(dir,'title.webp'))
    }
    console.log('Poster',(await stat(still)).size,'bytes')
  }finally{
    movie.stdin.destroy()
    if(movie.exitCode===null)movie.kill()
    await rm(scratch,{recursive:true,force:true})
  }
}

await mkdir(studio,{recursive:true})
if(proof)await shoot()
else await record()
