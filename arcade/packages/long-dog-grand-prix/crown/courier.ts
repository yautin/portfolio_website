import type {Mesh,Vector3} from 'three'

// All five airships follow their own small circuit, entirely from the race
// clock. Lean after the change of heading. The gondola catches up a beat later.
// The flying corridor below the Sky Falls stays clear even at the low point.
export function flyCourier(mesh:Mesh,origin:Vector3,t:number){
 const phase=origin.z*.031
 const wind=t*.375+phase,heat=t*.82+phase
 mesh.position.set(origin.x+6.6*Math.sin(wind),origin.y+2.76*Math.sin(heat)+.84*Math.cos(wind),
  origin.z+4.5*Math.cos(wind))
 mesh.rotation.set(.048*Math.sin(wind+.7),.235*Math.sin(wind-.26),
  -.074*Math.cos(wind-.31)+.027*Math.sin(heat),'YXZ')
}

// Each balloon stays in one opaque draw including its burner. The
// unscaled local height in uv.y locates each hinge after placement and yaw.
// Pass burner energy down to the fragment shader once per vertex.
export const courierVertex=`
 if(fx>=230. && fx<=233.){
   float phase=modelMatrix[3].z*.031;
   float lift=clock*.82+phase;
   float heat=smoothstep(.28,.89,cos(lift+.46));
   if(fx==230. || fx==231.){
     float swing=1.-smoothstep(-.22,2.42,vUv.y);
     transformed.x+=swing*.47*sin(clock*1.29+phase);
     transformed.z+=swing*.36*cos(clock*1.29+phase);
     if(fx==231.){
       float pulse=sin(clock*10.43+phase)*.054+sin(clock*6.02)*.071;
       transformed.y+=position.y*(-.52+heat*.67+pulse);
       transformed.xz+=position.xz*(-.12+.19*heat);
     }
   }
   if(fx==233.)transformed.y+=vUv.x*(.19+1.28*sin(clock*4.47+phase-vUv.x*.62));
   vUv.x=heat;
 }
 if(fx==234.){
   float gust=1.66*clock+vUv.x;
   transformed.x+=vUv.y*.145*sin(gust);
   transformed.y-=vUv.y*.033*(1.-cos(gust*1.92));
   transformed.z+=vUv.y*.101*cos(gust*.87);
 }
 if(fx==235.){
   // Close the embroidered eye and its glint together.
   float wink=smoothstep(.968,.996,cos((clock+1.21)*1.489));
   transformed.y-=position.y*vUv.x*wink;
 }
`

export const courierFragment=`
 if(fx>229.5 && fx<232.5){
   float core=1.-smoothstep(1.1,5.81,abs(vUv.y-1.15));
   c+=vec3(1.,.334,.054)*core*(.059+vUv.x*(fx<230.5 ? .147 : .451));
   c+=ink*.118;
   if(abs(fx-231.)<.5){
     c=mix(vec3(.162,.94,1.37),vec3(1.46,.571,.056),smoothstep(.26,.91,vUv.y))
       +vUv.x*vec3(.529,.337,.205);
   }
 }
`
