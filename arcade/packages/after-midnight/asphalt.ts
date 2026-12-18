import * as T from 'three'
import {rng} from '../platform/math'
import {skyFunctions} from './graphics'
import type {Lights} from './graphics'
import type {Track} from './routes'
import asphalt from './shaders/asphalt.frag?raw'

function grain(){
  const r=rng(30891)
  const data=new Uint8Array(256*256*4)
  for(let i=0;i<data.length;i+=4){
    data[i]=r()*255
    data[i+1]=r()*255
    data[i+2]=r()*255
    data[i+3]=255
  }
  const texture=new T.DataTexture(data,256,256)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

export function tarmac(track:Track,lights:Lights){
  const noise=grain()
  const cars=Array.from({length:6},()=>new T.Vector2(0,-1000))
  const cameraLocal=new T.Vector3()
  const signal=new T.Vector2()
  const shader=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{ ...lights,noise:{value:noise},finish:{value:track.length},others:{value:cars},cameraLocal:{value:cameraLocal},signalGate:{value:signal} },
    vertexShader:`
    attribute vec4 data;
    varying vec4 vRoad;
    varying vec3 world;
    void main(){
      world=position;
      vRoad=data;
      gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
    fragmentShader:skyFunctions+asphalt
  })
  function strip(a:number,b:number){
    const verts:number[]=[],uv:number[]=[],faces:number[]=[]
    for(let s=a;s<=b;s+=2){
      const w=track.half(s)
      const t=track.tunnel(s)
      const start=verts.length/3
      for(const sign of [-1,1]){
        const p=track.at(s,(w+.49)*sign)
        verts.push(p.x,p.y,p.z)
        uv.push((w+.49)*sign,s,w,+t)
      }
      if(s>a)faces.push(start-2,start-1,start,start,start-1,start+1)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    g.setAttribute('data',new T.Float32BufferAttribute(uv,4))
    g.setIndex(faces)
    const mesh=new T.Mesh(g,shader)
    mesh.renderOrder=-6
    return mesh
  }
  return {shader,noise,strip,signal,cars,cameraLocal}
}
