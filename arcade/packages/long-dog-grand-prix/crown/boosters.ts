// Same material tags in the road generator and the fragment shader.
export const boosterPaint={turbo:220,jump:221,sail:222,falls:223,canopy:224} as const

// Carry the arrows in one continuous UV frame per road casting. UV.y is 1
// at entry and 0 at takeoff. The village clock freezes on pause
// and holds a stable first frame with reduced motion.
export const boosterShader=`
vec3 boosterInk(vec2 uv,float kind,float time){
  float x=abs(uv.x*2.-1.),y=1.-uv.y;
  bool hop=kind==${boosterPaint.jump}.;
  bool flight=kind==${boosterPaint.sail}. || kind==${boosterPaint.falls}.;
  bool turbo=!hop && !flight;
  float rows=kind==${boosterPaint.falls}.?4.:kind==${boosterPaint.canopy}.?5.:3.;
  float speed=turbo?1.94:1.6;
  // A low chevron gives speed, an acute one means hop. The glider tips
  // fold back up like gull wings and pick up the gold of the sky rings.
  float wing=flight?max(x-.48,0.):0.;
  float along=rows*y+(flight?.98:hop?.96:.718)*x-wing*1.46;
  float phase=along-speed*time;
  float distanceToCrest=fract(phase+.31)-.5;
  float gap=abs(distanceToCrest);
  float wx=clamp(.5*fwidth(x),.002,.092);
  float wy=clamp(.5*fwidth(along),.006,.285);
  float arrow=1.-smoothstep(.157-wy,.157+wy,gap);
  float detail=1.-smoothstep(.036,.136,wy);
  float trace=(1.-smoothstep(.028-wy,.028+wy,abs(fract(phase+.584)-.5)))*detail;
  float wave=.5+.5*cos(6.283185*(along/rows-time*1.18));
  float strip=.5+.5*cos(6.283185*(rows*y-speed*time));
  float endCap=rows*min(y,1.-y);

  vec3 gold=vec3(1.,.57,.026);
  vec3 glass=turbo?vec3(.564,.003,.018):hop?vec3(.001,.213,.298):vec3(.05,.016,.389);
  vec3 hot=turbo?vec3(1.,.169,.002):hop?vec3(.002,.746,.762):vec3(.002,.226,.959);
  vec3 glow=turbo?gold:hop?vec3(.177,1.,.605):vec3(.031,.883,1.);
  vec3 core=turbo?vec3(1.,1.,.715):vec3(.925,1.,1.);
  float goldTip=flight?smoothstep(.496-wx,.496+wx,x):0.;
  vec3 trim=mix(glow,gold,goldTip);
  vec3 c=mix(glass,hot,.095+.81*wave);
  c*=1.-.39*x*x;
  c=mix(c,glow,(1.-smoothstep(.1,.44,gap))*.317);
  c=mix(c,trim,trace*.88);
  float split=flight?smoothstep(.019-wx,.019+wx,abs(x-.48)):1.;
  // Bright leading facets, a narrow trailing stroke and reflected skylight
  // along each edge. Fade the detail away below a pixel, keeping the main V.
  float face=smoothstep(-.18,.16,distanceToCrest)*detail;
  float shine=(.11+.63*wave+.255*face)*(1.-goldTip*.53);
  vec3 chevron=mix(trim,core,shine);
  c=mix(c,chevron,arrow*split);
  float streak=abs(fract(uv.x*1.8+y*.68+.11)-.5);
  c+=vec3(.084,.123,.181)*(1.-smoothstep(.0,.093,streak))*detail;
  c+=trim*(1.-smoothstep(.0,.046,abs(distanceToCrest-.145)))*detail*.34;

  // Piped edge with a travelling reflection and warm inlaid segments.
  vec3 rim=mix(glow,gold,flight?1.:0.);
  float foil=1.-smoothstep(.044-wx,.044+wx,abs(x-.912));
  float join=smoothstep(.41,.477,abs(fract(rows*y)-.5));
  float joint=1.-.61*join*detail;
  vec3 rail=mix(vec3(.017,.019,.074),rim,foil*(.63+.37*strip)*joint);
  rail=mix(rail,core,(1.-smoothstep(.007,.025+wx,abs(x-.896)))*strip*joint);
  float edge=1.-smoothstep(.012-wx,.012+wx,abs(x-.82));
  c=mix(rail,c,1.-smoothstep(.821-wx,.821+wx,x));
  c=mix(c,core,edge*.736);
  return mix(vec3(.016,.024,.064),c,smoothstep(.006,.062,endCap));
}
`
