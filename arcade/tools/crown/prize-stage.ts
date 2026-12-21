import * as T from 'three'
import {prizeModel} from '../../packages/long-dog-grand-prix/crown/prize-models'

import {prizeShapes} from '../../packages/long-dog-grand-prix/crown/reels'

// The course and the two reels use the same eight models. Pose each
// one for a circular window, rather than shooting the back of a kart.
const angles=[
 [.02,-.19,-.53],[.095,-.21,.221],[.18,.206,-.147],[.11,-.255,.158],
 [.049,.147,-.221],[.09,-.17,.192],[.021,.007,-.127],[.038,.134,-.094]
]
export function render(){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(768,768)
 const camera=new T.OrthographicCamera(-.76,.76,.76,-.76,.1,10)
 camera.position.z=5
 const scene=new T.Scene()
 try{
  return angles.map(([x,y,z],i)=>{
   const mesh=prizeModel(prizeShapes[i])
   mesh.rotation.set(x,y,z,'ZXY')
   const bounds=new T.Box3().setFromObject(mesh,true)
   const centre=bounds.getCenter(new T.Vector3())
   mesh.position.set(-centre.x,-centre.y,0)
   scene.add(mesh)
   renderer.render(scene,camera)
   const image=renderer.domElement.toDataURL().split(',')[1]
   scene.remove(mesh)
   mesh.geometry.dispose()
   mesh.material.dispose()
   return image
  })
 }finally{renderer.dispose()}
}
