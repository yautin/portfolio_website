// Coast Road, 32 bars in 4/4. The dancers shift their weight in half time.
// The recording includes 120 ms of the neighbouring bar at each end to
// keep encoder padding and transient smearing outside the audible loop.
export const quarter=60/150
export const dancePulse=quarter*2
export const loopDuration=32*4*quarter
const handle=.12

export function leadIn(clip:AudioBuffer,encodedRate=48000){
 const pad=1105/encodedRate
 const x=clip.getChannelData(0)
 for(let i=0;i<Math.round(clip.sampleRate*(pad+.016));i++){
  if(Math.abs(x[i])>.012)return i/clip.sampleRate>pad*.73?pad:0
 }
 return 0
}

export function validBank(song:AudioBuffer){
 const excess=song.duration-loopDuration-2*handle
 return song.numberOfChannels===2&&excess>=-.004&&excess<.072
}

export function loopStart(song:AudioBuffer){
 const rate=song.sampleRate
 const start=Math.round((handle+leadIn(song))*rate)
 const end=start+Math.round(loopDuration*rate)
 // Join the decoded room tone to its continuation before the opening
 // strum. Leave the performance and the clock alone during playback.
 const n=Math.round(.018*rate)
 for(let c=0;c<song.numberOfChannels;c++){
  const x=song.getChannelData(c)
  for(let i=0;i<n;i++){
   const t=i/(n-1),j=end-n+i
   x[j]+=(x[start-n+i]-x[j])*t*t*(3-2*t)
  }
 }
 return start/rate
}
