import {useCallback,useEffect,useSyncExternalStore} from 'react'

/** Gamepad events do not always grant a browser's audio activation. Keep
 * play available and allow the next real keyboard or tap gesture to unlock it. */
export function useAudioGate(audio:AudioContext|null,active=true){
  const subscribe=useCallback((callback:()=>void)=>{
    audio?.addEventListener('statechange',callback)
    return ()=>audio?.removeEventListener('statechange',callback)
  },[audio])
  const state=useSyncExternalStore(subscribe,()=>audio?.state)
  const locked=active&&!!audio&&state!=='running'&&state!=='closed'
  useEffect(()=>{
    if(!locked||!audio)return
    const options=new AbortController()
    function resume(event:Event){
      if(document.hidden||!event.isTrusted||audio?.state==='running')return
      if(event.target instanceof Element&&event.target.closest('[data-unlock]'))return
      if(event instanceof KeyboardEvent&&['KeyP','Escape'].includes(event.code))return
      void audio?.resume().catch(()=>{})
    }
    window.addEventListener('keydown',resume,{signal:options.signal})
    window.addEventListener('pointerup',resume,{signal:options.signal})
    return ()=>options.abort()
  },[locked,audio])
  return locked
}
