import * as T from 'three'
import {fragmentHead,vertexHead,vertexTail} from './light'

// Turned enamel and gilt. A shared profile keeps the fine highlights on the
// bevel when the stand goes from a narrow portrait to a broad vehicle deck.
export function stage(key:T.Vector3){
 const profile=[
  [0,-.124],[.957,-.124],[.972,-.119],[.982,-.109],[.985,-.093],
  [.985,-.082],[.98,-.066],[.98,-.056],[.996,-.052],[1,-.042],
  [1,-.031],[.996,-.019],[.989,-.009],[.978,-.003],[.969,0],[0,0]
 ]
 const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),120)
 const material=new T.ShaderMaterial({
  lights:true,
  uniforms:{
   ...T.UniformsUtils.clone(T.UniformsLib.lights),key:{value:key},
   heading:{value:new T.Vector2()},size:{value:new T.Vector2()},
   ankle:{value:new T.Vector2()},hip:{value:new T.Vector2()},
   shoes:{value:new T.Vector4()},driver:{value:false},lift:{value:0}
  },
  vertexShader:vertexHead+`
   varying vec3 point;
   void main(){
    point=position;
    vec3 objectNormal=normal;
    vec3 transformed=position;
   `+vertexTail,
  fragmentShader:fragmentHead+`
   varying vec3 point;
   uniform vec2 heading,size,ankle,hip;
   uniform vec4 shoes;
   uniform bool driver;
   uniform float lift;

   float pool(vec2 d){
    return exp(-dot(d,d));
   }
   void main(){
    vec3 n=normalize(vN);
    vec3 v=normalize(cameraPosition-vPos);
    vec3 r=reflect(-v,n);
    float h=-point.y,rad=length(point.xz);
    float light=dot(key,n)*.5+.5;
    float gleam=pow(max(0.,dot(r,key)),24.);
    vec3 ivory=mix(vec3(.412,.183,.157),vec3(1.11,1.008,.828),light);
    vec3 gold=mix(vec3(.313,.066,.007),vec3(1.16,.529,.025),light);
    float streak=smoothstep(.735,.98,cos(r.x*8.5+r.z*1.8));
    gold+=vec3(1.,.861,.474)*(.369*streak+.249*max(0.,r.y)+1.5*gleam);
    gold*=mix(vec3(.641,.41,.168),vec3(1.),(1.-smoothstep(.052,.098,h)));
    vec3 paint=mix(ivory,gold,smoothstep(.038,.043,h));
    paint=mix(paint,ivory*vec3(.731,.64,.63),smoothstep(.098,.104,h));
    if(h<.001){
     float aa=max(fwidth(rad)*.65,.0001);
     float rule=1.-smoothstep(.007-aa,.007+aa,abs(rad-.924));
     paint=mix(ivory,vec3(1.,.569,.099),rule*.79);
     // Contact and reflected light beneath the body survive low quality.
     // Undo only the yaw so these shadows turn with the boots and tyres.
     vec2 p=point.xz*size;
     p=mat2(heading.x,heading.y,-heading.y,heading.x)*p;
     float ao;
     if(driver){
      // The narrow sole imprint vanishes first. Spread the soft shadow
      // with height and divide its strength by the enlarged footprint.
      vec2 boot=vec2(.147,.212);
      vec2 focus=1./(1.+4.*ankle);
      vec2 foot=vec2(pool((p-shoes.xy)*focus.x/boot),pool((p-shoes.zw)*focus.y/boot));
      vec2 soft=foot*focus*focus;
      vec2 sole=foot*foot*foot*(1.-smoothstep(vec2(.003),vec2(.074),ankle));
      // Follow the pelvis toward the supporting boot. Compress the pool
      // as the knees bend and soften it again when both feet leave.
      float bend=smoothstep(.029,.112,-hip.y);
      float jump=smoothstep(.022,.25,max(hip.y,min(ankle.x,ankle.y)));
      float weight=1.+.072*bend-.139*jump;
      vec2 centre=vec2(.86*hip.x,0.);
      float body=pool((p-centre)*weight/vec2(.61,.45))*weight*weight;
      ao=.39*body+.32*(soft.x+soft.y)+.32*(sole.x+sole.y);
     }else{
      p.x=abs(p.x);
      vec2 tread=vec2(.256,.311);
      float l=pool((p-shoes.xy)/tread),q=pool((p-shoes.zw)/tread);
      ao=.43*pool(p/vec2(.85,1.3))+(.46*(l+q)+.49*(l*l*l+q*q*q))*(1.-lift);
      ao*=1.-lift*.48;
     }
     float shadow=1.-getShadowMask();
     paint*=mix(vec3(1.),vec3(.53,.5,.65),shadow*(1.-lift*.47));
     paint*=mix(vec3(1.),vec3(.115,.023,.062),min(1.,ao));
    }
    gl_FragColor=vec4(paint,1.);
    #include <colorspace_fragment>
   }`
 })
 const plate=new T.Mesh(geometry,material)
 plate.receiveShadow=true
 return plate
}
