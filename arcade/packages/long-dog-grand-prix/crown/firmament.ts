import * as T from 'three'
import {sunbeam} from './light'

// A single panorama lights the open sky and its reflection. Red and green hold
// the sunlit colour of the cloud, blue its coverage. Keep the clear-air gradient
// in linear space here, so compression cannot leave steps in a cloudless sky.
export const firmamentGLSL=`
vec3 readSky(sampler2D sky,vec3 dir,vec3 key,float clock){
 float h=clamp(dir.y,0.,1.);
 float az=h>.9999?0.:atan(dir.x,-dir.z);
 float sun=clamp(dot(dir,key),0.,1.);
 if(textureSize(sky,0).x==3072){
  // Previous local builds can still have the full-colour painting in cache.
  vec2 p=vec2(.5+az*.15915494+clock*.00067,1.-asin(h)*.784);
  return textureLod(sky,p,0.).rgb+vec3(1.,.66,.35)*(.22*pow(sun,7.)+.49*pow(sun,81.)+smoothstep(.9967,.9976,sun));
 }
 float breeze=smoothstep(.012,.55,h);
 // A bounded shear keeps the towers intact and the upper wind moving
 // in one direction, even on long replays.
 float drift=clock*.000119+.00154*breeze*sin(clock*.065+az*2.);
 float swell=sin(az*5.+h*11.+clock*.118)*sin(clock*.09-az*3.);
 // The 4096 by 576 strip spans the first 50.625 degrees of elevation.
 vec2 uv=vec2(.5+az*.15915494+drift,1.-asin(h)*1.131768+.005*breeze*swell);
 vec3 puff=textureLod(sky,uv,0.).rgb;
 // At zero elevation the air and the distant water share one haze colour.
 vec3 blue=vec3(.011,.127,.556)+vec3(.414,.599,.43)*exp(-h*vec3(8.7,3.21,1.09));
 blue+=vec3(.165,.129,.004)*exp(-26.*h);
 // Keep the bases cool. Warm only the highlights, leaving headroom for
 // the aureole and reflected sun on the face of a bright cloud.
 vec3 lit=puff*vec3(1.043,.987,.957)-vec3(.0,.009,.116)*smoothstep(.43,1.,puff.r);
 vec3 col=blue*(1.-puff.b)+lit;
 col+=vec3(1.,.741,.428)*(.116*pow(sun,7.)+.45*pow(sun,79.)+smoothstep(.9967,.9976,sun));
 return col;
}
`

export function firmament(paint:T.Texture){
 // Both readers sample the base level, including the reflected ray.
 paint.wrapS=T.RepeatWrapping
 paint.generateMipmaps=false
 paint.minFilter=T.LinearFilter
 paint.anisotropy=1
 const sky=new T.Mesh(new T.SphereGeometry(690,40,18),
  new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
   uniforms:{sky:{value:paint},key:{value:sunbeam},clock:{value:0}},
   vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform sampler2D sky;
   varying vec3 ray;
   uniform vec3 key;
   uniform float clock;
   ${firmamentGLSL}
   void main(){
    gl_FragColor=vec4(readSky(sky,normalize(ray),key,clock),1.);
    #include <colorspace_fragment>
   }`
  }))
 sky.renderOrder=5
 sky.frustumCulled=false
 return sky
}
