// Run with "node arcade/tools/cell-playtest.mjs audio" against local Vite.
// The live score is scheduled on an offline clock. Nothing reaches the speakers.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

function wav(samples,rate){
  const pcm=Buffer.from(samples,'base64')
  const out=Buffer.alloc(44+pcm.length)
  out.write('RIFF',0)
  out.writeUInt32LE(36+pcm.length,4)
  out.write('WAVEfmt ',8)
  out.writeUInt32LE(16,16)
  out.writeUInt16LE(1,20)
  out.writeUInt16LE(2,22)
  out.writeUInt32LE(rate,24)
  out.writeUInt32LE(rate*4,28)
  out.writeUInt16LE(4,32)
  out.writeUInt16LE(16,34)
  out.write('data',36)
  out.writeUInt32LE(pcm.length,40)
  pcm.copy(out,44)
  return out
}

export async function soundCheck(page,folder){
  const {mixes,samples,rate}=await page.evaluate(async()=>{
    const {Rack}=await import('/arcade/packages/audio/rack.ts')
    const {score,voices}=await import('/arcade/packages/cell-sentinels/sound.ts')
    const {defaultPrefs}=await import('/arcade/packages/platform/settings.ts')
    const mixes={}
    const rate=44100
    const samples={}
    async function render(label,seconds,prefs,events=[],music=false){
      const ctx=new OfflineAudioContext(2,rate*seconds,rate)
      const rack=new Rack(ctx,score)
      rack.settings({...defaultPrefs().audio,...prefs})
      let row=0
      for(let i=0;i<seconds*60;i++){
        const t=i/60
        if(music)rack.update({area:t>8?15:1,energy:t<2?.05:1,finale:t>8},t)
        while(row<events.length&&events[row][0]<=t){
          const [at,kind,pan=0]=events[row++]
          rack.cue(voices[kind],pan,at)
        }
      }
      const rendered=await ctx.startRendering()
      const l=rendered.getChannelData(0),r=rendered.getChannelData(1)
      let peak=0,left=0,right=0,change=0
      const pcm=['sampler','music','cues'].includes(label)?new Int16Array(2*l.length):null
      for(let i=0;i<l.length;i++){
        left+=l[i]*l[i];right+=r[i]*r[i]
        peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]))
        if(i>0)change+=Math.abs(l[i]-l[i-1])
        if(pcm){
          pcm[i*2]=Math.round(l[i]*32767)
          pcm[i*2+1]=Math.round(r[i]*32767)
        }
      }
      const round=n=>Number(n.toFixed(6))
      const rms=x=>round(Math.sqrt(x/l.length))
      mixes[label]={peak:round(peak),left:rms(left),right:rms(right),change:round(change/l.length)}
      if(pcm){
        const bytes=new Uint8Array(pcm.buffer),chunks=[]
        for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)))
        samples[label]=btoa(chunks.join(''))
      }
      rack.destroy()
    }
    const counters=['Peel','Reveal','Extract']
    for(const name of counters)await render(name,1,{},[[.1,name]])
    for(const pan of [-1,1])await render(pan<0?'west':'east',1,{},[[.1,'place',pan]])
    const sample=[
      [.2,'place',-.63],[1.1,'evolve',-.6],[2.1,'start'],[3.2,'Peel',-.8],[4.4,'Reveal'],[5.6,'Extract',.8],
      [6.7,'recall',-.6],[7.6,'payout'],[8.7,'transform'],[9.5,'burst',-.4],[9.9,'hit'],[10.1,'bite'],[10.5,'win']
    ]
    await render('sampler',12,{},sample,true)
    await render('muted',2,{mute:true},sample,true)
    await render('noFX',2,{fx:0},sample)
    await render('zero',2,{master:0},sample,true)
    await render('music',19,{fx:0,ambience:0},[],true)
    await render('cues',12,{music:0,ambience:0},sample)
    await render('ambience',3,{fx:0,music:0},[],true)
    await render('noScore',3,{ambience:0,music:0},[],true)
    // A deliberately crowded series of simultaneous hits and counter cues
    // exercises voice spacing and the limiter at the highest user gain.
    const rush=Array.from({length:100},(_,i)=>['hit','hit','boost',counters[i%3]].map(k=>[i*.035,k,i%2?-.7:.7])).flat()
    await render('rush',4,{master:1,music:1,ambience:1,fx:1},rush,true)
    await render('soft',4,{master:1,music:1,ambience:1,fx:1,soft:true},rush,true)
    return {mixes,samples,rate}
  })
  console.table(mixes)
  await writeFile(folder+'/audio.json',JSON.stringify(mixes,null,2))
  for(const [key,pcm] of Object.entries(samples)){
    await writeFile(folder+'/pulse-garden'+(key==='sampler'?'':'-'+key)+'.wav',wav(pcm,rate))
  }
  for(const [label,m] of Object.entries(mixes)){
    if(['muted','noFX','zero','noScore'].includes(label))assert.equal(m.peak,0,label)
    else assert.ok(m.left>.0001&&m.right>.0001&&m.peak<.99,label)
  }
  assert.ok(mixes.west.left>mixes.west.right*2&&mixes.east.right>mixes.east.left*2)
  assert.equal(new Set(['Peel','Reveal','Extract'].map(k=>mixes[k].change)).size,3)
  assert.ok(mixes.soft.left<mixes.rush.left&&mixes.soft.peak<mixes.rush.peak)
}
