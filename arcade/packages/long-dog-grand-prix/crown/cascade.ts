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
   transformed+=objectNormal*(.072+.115*h)*(.76*crest+.43*drag);
   transformed.y+=.093*(1.-h)*drag;
 }
 if(fx==216.){
   float rush=position.x*.991+position.z*1.384;
   float lift=.53+.365*sin(rush-clock*4.91)+.24*sin(rush*1.614-clock*3.12);
   transformed.y+=.965*lift*max(.16,position.y*.39);
   transformed.xz+=objectNormal.xz*(.153+.21*lift);
 }
`
export const cascadeShader=`
 uniform sampler2D ripples;
 vec3 flume(vec2 st,vec3 p,vec3 n,vec3 ink,float kind,float lit,vec3 eye){
  float phase=.019*p.x+.011*p.z;
  float drop=st.y*1.18-.18;
  float u=st.x,t=clock;
  if(kind>215.5){
   vec2 q=(p.xz+vec2(p.y*.36,-p.y*.53))*.051;
   float spray=textureLod(ripples,q+vec2(0.,t*.071),.7).b;
   float shimmer=textureLod(ripples,q*2.53-vec2(.092*t,.076*t),.42).a;
   float tops=smoothstep(.11,1.16,.38*(n.y+.27)+spray*.54+.111*p.y+shimmer*.194);
   vec3 foam=mix(vec3(.019,.298,.503),vec3(.833,.958,.986),tops);
   foam+=vec3(.141,.134,.163)*smoothstep(.43,.91,shimmer)*smoothstep(.4,1.55,p.y);
   return foam*mix(.785,.96,lit);
  }
  if(kind>214.5){
   float water=sin(31.9*(st.y-t*.526)+phase*16.)+.48*sin(st.y*71.65-t*29.62);
   float bright=smoothstep(-.55,.94,water+.211*sin(52.*st.x+3.*t));
   return mix(vec3(.037,.45,.846),vec3(.912,.991,1.),.099+.552*bright+.227*ink.r);
  }
  float feed=smoothstep(-.08,.024,drop);
  float trail=drop*.71-t*.392;
  vec2 stream=vec2(u+phase*.48,trail+phase*.17);
  vec4 rolling=textureLod(ripples,stream*vec2(.915,.59),.49);
  float x=u+.013*(rolling.r-.5)+.004*sin(13.4*drop-6.273*t+9.*u);
  vec4 fast=textureLod(ripples,vec2(x*1.64+phase,drop*.324-t*.226),.34);
  vec4 spray=textureLod(ripples,vec2(x*2.841+phase,trail*.735+rolling.b*.046),.15);
  float current=dot(vec3(rolling.b,fast.b,spray.b),vec3(.327,.47,.203));
  float flute=.47*sin(x*48.71+phase*11.)+.23*sin(x*109.-3.*drop)+.3*sin(24.*x);
  float body=smoothstep(.015,.348,drop)*(1.-smoothstep(.69,1.,drop));
  float glow=dot(n,eye);
  float silk=sin(x*154.+3.34*current+1.37*drop)*.39+sin(82.*x+.973*rolling.g)*.35+.669*flute;
  vec3 water=mix(vec3(.018,.725,.742),vec3(.002,.236,.65),.307+.684*body);
  water=mix(water,ink,(.144+.173*flute)*feed);
  water+=vec3(.024,.203,.189)*(.513*silk+current-.29);
  water+=vec3(.148,.183,.194)*smoothstep(.17,.66,flute+silk*.32)*(.36+.49*glow);
  float dash=sin(43.*drop-22.19*t+6.*current+38.*u);
  float foam=smoothstep(.63,1.09,current+.17*silk+.142*dash+.17*spray.a);
  foam+=.32*smoothstep(.56,.948,fast.g+.24*spray.b+.072*silk);
  float crest=1.-smoothstep(.016,.14,abs(drop-.046+(rolling.b-.5)*.17));
  float foot=smoothstep(.62,.998,drop-.071*flute-.13*(rolling.g-.5));
  foam=foam*mix(.5,1.,feed)+.753*crest+.755*foot;
  foam+=smoothstep(.607,.794,spray.a)*(.096+.328*foot+.211*crest);
  water=mix(water,vec3(.739,.997,1.),clamp(foam,.0,.91));
  return water*mix(vec3(.693,.844,.918),vec3(1.),.619*lit+.381*feed);
 }
`

