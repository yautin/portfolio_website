// UV.y increases down the flume. A particle covers more vertical metres for
// each unit of UV travel as it accelerates over the lip. The sheet, leading
// ribbons, impact foam and suspended mist have separate speeds.
export const cascadeVertex=`
 if(fx==214.||fx==215.){
   float drop=fx==214.?1.18*vUv.y-.18:vUv.y+.012;
   float h=smoothstep(-.11,.32,drop);
   float seed=position.x*.245+position.z*.197;
   float crest=sin(seed*3.57+clock*4.6-drop*9.33);
   float drag=cos(seed*7.73+drop*17.41-clock*7.38);
   float amplitude=fx==214.?(.072+.105*h):.039;
   transformed+=objectNormal*amplitude*(.76*crest+.43*drag);
   transformed.y+=.093*(1.-h)*drag;
 }
 if(fx==216.){
   float rush=position.x*.991+position.z*1.384;
   float lift=.53+.365*sin(rush-clock*4.91)+.24*sin(rush*1.614-clock*3.12);
   transformed.y+=lift*max(.08,position.y*.329);
   transformed.xz+=objectNormal.xz*(.058+.12*lift);
 }
`
export const cascadeShader=`
 uniform sampler2D ripples;
 vec3 flume(vec2 st,vec3 p,vec3 n,vec3 ink,float kind,float lit,vec3 eye){
  float phase=.019*p.x+.011*p.z;
  float drop=st.y*1.18-.18;
  float u=st.x,t=clock;
  if(kind>215.5){
   // Let the foam roll over the lip of the splash and spread down its
   // outside face. The low edge meets the same mint as the boiling pool.
   vec2 q=vec2(p.x*.089,st.y*.58+phase*.17);
   float spray=textureLod(ripples,q+vec2(0.,t*.24),1.04).b;
   vec4 shimmer=textureLod(ripples,q*2.53+vec2(.018*t,.537*t),1.67);
   float bubbles=smoothstep(.568,.953,.46*spray+.72*shimmer.b);
   float tops=smoothstep(.111,1.44,.247*n.y+spray*.52+.401*p.y+.36*bubbles);
   vec3 foam=mix(vec3(.074,.527,.619),vec3(.756,.965,.994),tops);
   foam+=vec3(.192,.112,.097)*(.55*bubbles+.56*smoothstep(.397,.791,shimmer.a));
   return foam*mix(vec3(.731,.858,.956),vec3(1.),lit);
  }
  if(kind>214.5){
   float water=sin(31.9*(st.y-t*.476)+phase*16.)+.48*sin(st.y*71.65-t*27.62);
   float bright=smoothstep(-.62,1.18,water+.69*u);
   float glint=1.-smoothstep(.04,.44,abs(u-.63));
   float lip=1.-smoothstep(.033,.16,st.y);
   return mix(vec3(.024,.368+.279*lip,.718),vec3(.898,.992,1.),.079+.492*bright+.121*ink.r+.197*glint+.093*lip);
  }
  float feed=smoothstep(-.08,.024,drop);
  float trail=drop*.71-t*.392;
  vec2 stream=vec2(u+phase*.48,trail+phase*.17);
  float lod=smoothstep(15.,135.,depth)*1.84;
  vec4 rolling=textureLod(ripples,stream*vec2(.915,.59),.43+lod);
  float x=u+.019*(rolling.r-.5)+.008*sin(13.4*drop-6.273*t+9.*u);
  vec4 fast=textureLod(ripples,vec2(x*1.64+phase,drop*.394-t*.226),.32+lod);
  vec4 spray=textureLod(ripples,vec2(x*2.841+phase,trail*.835+rolling.b*.046),.57+lod);
  float current=dot(vec3(rolling.b,fast.b,spray.b),vec3(.327,.47,.203));
  float flute=.47*sin(x*48.71+phase*11.)+.23*sin(x*109.-3.*drop)+.3*sin(24.*x);
  float body=smoothstep(.075,.325,drop)*(1.-smoothstep(.62,1.,drop));
  float glow=abs(dot(n,eye));
  float silk=sin(x*139.+3.34*current+1.37*drop)*.28+sin(77.*x+.973*rolling.g)*.29+.689*flute;
  vec3 water=mix(vec3(.008,.674,.692),vec3(.009,.166,.594),.173+.763*body);
  // Deepen the pool behind the lip where the rock overhangs it.
  float inlet=1.-smoothstep(-.15,.013,drop+.043*(current-.5));
  water=mix(water,vec3(.006,.318,.453),inlet*.92);
  water=mix(water,ink,(.163+.15*flute)*feed);
  water+=vec3(.024,.183,.141)*(.486*silk+current-.37);
  water+=vec3(.105,.169,.189)*smoothstep(.17,.66,flute+silk*.32)*(.3+.61*glow);
  float dash=sin(43.*drop-22.19*t+6.*current+38.*u);
  float foam=smoothstep(.66,1.02,current+.166*silk+.103*dash+.148*spray.a);
  foam+=.26*smoothstep(.62,.964,fast.g+.24*spray.b+.072*silk);
  float crest=1.-smoothstep(.014,.103,abs(drop-.067+(rolling.b-.5)*.123));
  float foot=smoothstep(.698,.988,drop-.054*flute-.108*(rolling.g-.5));
  foam=foam*mix(.38,1.,feed)+.647*crest+.808*foot;
  foam+=smoothstep(.594,.913,spray.a)*(.081+.193*foot+.125*crest);
  water=mix(water,vec3(.832,.986,1.),clamp(foam,.0,.955));
  // Light passes through the curtain. Grazing sunlight on the ridges
  // carries the modelling where the thin sheet can shadow itself.
  float facing=smoothstep(-.39,.72,dot(n,key));
  float light=.24*lit+.39*facing+.37*feed;
  return water*mix(vec3(.631,.754,.878),vec3(1.),light);
 }
`

