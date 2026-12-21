import type * as T from 'three'
import {firmament} from './firmament'
import {picture} from './stable'
import type {Village} from './village'
import {harbourWater} from './sea'
import {LookingGlass} from './reflection'

export async function horizon(signal:AbortSignal){
 const paint=await picture('sky.webp',signal)
 const sky=firmament(paint)
 const mirror=new LookingGlass()
 const sea=harbourWater(paint,mirror)
 return {
  sky,sea,
  bind(village:Village){
   const u=sea.material.uniforms
   u.daylight.value=village.sun
   village.mat.uniforms.ripples.value=u.ripples.value
   village.glazing.uniforms.sky.value=paint
   u.coast.value=village.coast
   u.region.value.copy(village.bounds)
   mirror.bind(village)
  },
  update(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,t:number,low:boolean){
   sky.position.copy(camera.position)
   sky.material.uniforms.clock.value=t
   sea.material.uniforms.clock.value=t
   mirror.draw(renderer,camera,low)
  },
  dispose(){
   sea.material.uniforms.ripples.value.dispose()
   for(const m of [sky,sea]){m.geometry.dispose();m.material.dispose()}
   mirror.dispose()
   paint.dispose()
  }
 }
}

