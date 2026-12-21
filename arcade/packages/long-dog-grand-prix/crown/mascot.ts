import * as T from 'three'
import {fragmentHead,vertexHead,vertexTail} from './light'

// One skinned draw per pilot. Each surface carries a finish and a soft occlusion
// weight in UV1. Only the seven face islands sample the shared colour atlas.
export function mascot(body:T.ShaderMaterial,atlas:T.Texture,driver:number){
 const {key,ghost,shade,armor,turbo}=body.uniforms
 return new T.ShaderMaterial({
  vertexColors:true,lights:true,
  transparent:body.transparent,depthWrite:body.depthWrite,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),key,ghost,shade,armor,turbo,
   atlas:{value:atlas},driverId:{value:driver},gaze:{value:new T.Vector2()},lids:{value:new T.Vector2(1,1)}},
  vertexShader:vertexHead+`
   #include <skinning_pars_vertex>
   #ifndef USE_UV1
    attribute vec2 uv1;
   #endif
   varying vec2 finish;
   #ifdef PORTRAIT
    uniform vec3 acting;
    uniform vec2 lids;
    uniform float speech;
    uniform vec4 coatShape,mouthShape;
    uniform float driverId;

    // Match the cheek and snout of the original sculpt as a lip slides
    // over it. A flat scale would bury the corners in the round muzzle.
    float surface(vec2 point){
     float x=point.x/coatShape.y,z=point.y/coatShape.z;
     float cheek=driverId==1.?.119:driverId==0.?.122:driverId==6.?.071:.09;
     float w=.915*(1.-.066*z+.157*min(z,0.)*min(z,0.)+cheek*exp(-(z+.311)*(z+.311)/.159));
     float radius=sqrt(max(0.,1.-z*z-x*x/(w*w)));
     float dx=abs(x)-.51;
     float puff=driverId==6.?0.:.051*exp(-dx*dx/.064-(z+.347)*(z+.347)/.052);
     float nose=(driverId==3.?.089:.033)*exp(-x*x/.1089-(z+.09)*(z+.09)/.065);
     return coatShape.w*radius+(puff+nose)*smoothstep(0.,.4,radius)+.024*max(0.,-z);
    }
    vec3 animateFace(vec3 p,int kind){
     float joy=acting.x,gasp=acting.y*(1.-.82*joy),laugh=joy*(1.-.87*acting.y);
     float rest=1.-smoothstep(.08,.96,joy+acting.y);
     // Relax between laughs without hiding the rabbit's front teeth or
     // shadowing the chin where the open mouth used to be.
     float close=driverId==2.||driverId==4.?.41:driverId==6.?.37:.59;
     float lift=close*rest+.173*laugh;
     lift=mix(lift,speech>0.?close:.018,abs(speech));
     if(kind==21&&p.z<0.){
      float jaw=coatShape.x+mouthShape.x-(1.-lift)*mouthShape.z;
      float fade=(1.-smoothstep(.09,.19,abs(p.x)))*(1.-smoothstep(jaw-.061,jaw+.057,p.y));
      finish.y*=1.-.89*fade*smoothstep(0.,.26,lift);
      // As each eye shuts, clear the baked shadow of the open cornea.
      float lid=p.x<0.?lids.x:lids.y;
      vec2 socket=vec2(abs(p.x)-(driverId==6.?.286:.238),p.y-coatShape.x-(driverId==6.||driverId==3.?.09:.034));
      finish.y*=1.-.94*(1.-smoothstep(.091,.201,length(socket)))*(1.-smoothstep(0.,.90,lid));
     }
     // The rolled lip and Bosun's darker whisker dots share a finish.
     bool lip=kind==25||(kind==20&&color.r<.29);
     bool tooth=kind==24&&(driverId==1.||driverId==2.)&&p.y>1.47&&p.y<1.583;
     bool brow=kind==16&&(driverId==1.||driverId==2.||driverId>=5.)&&
       p.y>coatShape.x+.201&&p.y<coatShape.x+.293&&p.z<-.08&&abs(p.x)<.332;
     if(lip||tooth||brow||(kind==18&&mouthShape.w>0.)){
      vec2 before=vec2(p.x,p.y-coatShape.x),after=before;
      if(kind==18){
       // Free the tear duct from the muzzle while keeping the outer
       // edge of the painted eye on the same patch of fur.
       after.x=.932*p.x+sign(p.x)*(driverId==4.?.034:.027);
       after.y=.976*before.y+.008;
      }else if(brow){
       after.y+=.017*joy+.042*gasp+(.24*gasp-.18*joy)*(.25-abs(p.x));
      }else if(tooth){
       // Keep the rabbit's pair distinct even on the smallest gasp.
       if(driverId==1.)after.x*=.93-.25*gasp;
       after.y+=.006*laugh-.003*gasp;
      }else{
       float u=clamp(p.x/mouthShape.y,-1.,1.);
       float low=clamp((mouthShape.x-before.y)/mouthShape.z,0.,1.);
       float tuck=mouthShape.w;
       float corner=u*u*(1.-.87*low);
       // Leave width in the lower jaw. The inner lid sits much closer to
       // the muzzle on the cat and red panda than on Biscuit or Bosun.
       float narrow=tuck/mouthShape.y;
       float spread=tuck>0.?.124:.213;
       after.x*=1.-.92*narrow*(1.-low)+spread*joy-(.392-.46*narrow)*gasp-.067*max(speech,0.);
       // Sprout's naturally lopsided grin dips on the left.
       if(driverId==4.)tuck*=.49+.44*u;
       after.y+=(.015*joy-tuck*(1.+.26*joy))*corner+lift*low*mouthShape.z;
       after.y-=gasp*(.009+(.031+.416*mouthShape.z-tuck)*corner);
      }
      p.xy+=after-before;
      p.z+=surface(before)-surface(after);
     }else if(driverId==3.&&kind==16&&abs(p.x)<.124&&p.y>1.22&&p.y<1.401&&p.z<-.18){
      // Biscuit's free tongue follows the jaw, curling at its loose tip.
      float tip=smoothstep(0.,.152,1.401-p.y);
      p+=vec3(0.,.072,-.023)*mix(rest,speech>0.?1.:0.,abs(speech));
      p+=vec3(.047*laugh-.023*gasp,.069*laugh+.047*gasp+.011*rest,.041*gasp-.023*joy+.025*rest)*tip;
     }
     return p;
    }
   #endif
   void main(){
    vInk=color.rgb;
    vUv=uv;
    finish=uv1;
    vec3 objectNormal=normal;
    vec3 transformed=position;
    #ifdef PORTRAIT
     if(acting.x+acting.y+acting.z>0.)transformed=animateFace(position,int(floor(uv1.x*64.+.5)));
    #endif
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
   `+vertexTail,
  fragmentShader:fragmentHead+`
   varying vec2 finish;
   uniform sampler2D atlas;
   uniform float shade,armor,turbo,driverId;
   uniform vec2 gaze,lids;
   #ifdef PORTRAIT
    uniform vec3 acting;
   #endif
   uniform bool ghost;

   // The highlight is locked to the illustrated eye. It remains readable in
   // the clock tower shade and survives the small portrait downsampling.
   vec3 cornea(vec2 uv,vec3 dye){
    float side=uv.x<.5?-1.:1.;
    vec2 p=vec2((uv.x-.5-.25*side)/.246,uv.y*2.-1.);
    // Blinking clips along a curved lid on the same surface. Flattening
    // the cornea in 3D would push its edges through the rounded cheeks.
    float open=side<0.?lids.x:lids.y;
    float arc=.09-.327*p.x*p.x;
    #ifdef PORTRAIT
     float joy=acting.x*(1.-.82*acting.y);
     float gasp=acting.y*(1.-.72*acting.x);
     arc+=.156*joy*(1.-p.x*p.x);
    #endif
    float lidDistance=abs(p.y-arc*(1.-open))-(.086+open);
    bool cub=driverId>5.5;
    vec2 r=p-gaze+vec2(side*(cub?.035:.171),.062);
    #ifdef PORTRAIT
     r*=1.+.184*gasp-.049*joy;
    #endif
    float thick=max(.014,fwidth(p.x)*.57);
    float rad=length(vec2(r.x*1.062,r.y*.968+.035));
    float rim=length(p);
    vec3 rimInk=vec3(.049,.012,.018), dark=mix(vec3(.021,.008,.012),dye*.039,.24);
    vec3 c=mix(dye*1.09,dark,smoothstep(-.852,.439,r.y));
    c=mix(c,dark,smoothstep(.66,.87,rad)*.96);
    vec2 lens=vec2(r.x,r.y-.086);
    float pupil=length(lens*vec2(1.,.856));
    c=mix(dark*(.73+.31*smoothstep(-.5,.52,r.y)),c,smoothstep(.619-thick,.619+thick,pupil));
    if(!cub)c=mix(c,mix(vec3(.99,.978,.89),vec3(.68,.524,.476),smoothstep(.31,.964,p.y)),
      smoothstep(.932-thick,.932+thick,rad));
    c=mix(c,rimInk,smoothstep(.995-.127*smoothstep(.12,.88,p.y)-thick,1.-thick*.12,rim));
    c+=vec3(.19,.143,.13)*smoothstep(.052,.72,r.y)*.44;
    float glint=length((r-vec2(.237,.352))*vec2(1.,1.1));
    float pin=length(r-vec2(-.36,-.31));
    #ifdef PORTRAIT
     // A rising lower lid and a generous catchlight carry the smile at
     // phone size. Leave each animated upper lid free to blink or wink.
     if(joy>0.){
      float floorY=-1.06*sqrt(max(0.,1.-p.x*p.x));
      float edge=mix(floorY,-.70+.13*p.x*p.x,smoothstep(.3,1.,joy))-p.y;
      if(edge>0.)discard;
      c=mix(c,rimInk,joy*smoothstep(-.115,-.047,edge));
      glint*=1.-.185*joy;
     }
    #endif
    if(open<.999){
     if(lidDistance>0.)discard;
     #ifdef PORTRAIT
      if(acting.z>.5&&(driverId==1.||driverId==4.))rimInk=vec3(.004,.002,.009);
     #endif
     if(lidDistance>-.116||open<.186)return rimInk;
    }
    return mix(c,vec3(1.48),max(1.-smoothstep(.216-thick,.226+thick,glint),
      .27*(1.-smoothstep(.021-thick,.044+thick,pin))));
   }
   void main(){
    int kind=int(floor(finish.x*64.+.5));
    vec3 n=normalize(vN), eye=normalize(cameraPosition-vPos);
    float edge=1.-max(0.,dot(eye,n)), fres=edge*edge*edge;
    float lit=mix(getShadowMask(),.92,smoothstep(28.,52.,depth))*(1.-shade*.9);
    float keyLight=smoothstep(-.66,.84,dot(n,key))*(.18+.82*lit);
    float up=n.y*.5+.5;
    vec3 ink=vInk;
    if(kind==21){
     // The face markings taper to the sampled coat colour before the rear
     // seam. Interpolating through the island would draw a second chin.
     vec2 coat=(vec2(mod(driverId,4.),floor(driverId*.25))+vec2(.5,.057))/vec2(4.,2.);
     ink=mix(texture2D(atlas,coat).rgb,texture2D(atlas,vUv).rgb,vInk.r);
     #ifdef PORTRAIT
      vec2 cheek=fract(vUv*vec2(4.,2.))-.5;
      cheek=vec2(abs(cheek.x),cheek.y)-vec2(.241,.138);
      float flush=1.-smoothstep(.24,1.,length(cheek*vec2(8.,14.)));
      ink=mix(ink,vec3(1.,.182,.214),flush*.27*acting.x*vInk.r);
     #endif
    }
    // Broad sky and ground cards, warm light through the cheek silhouette.
    float gloss=kind==19||kind==23?1.:kind==17?.39:0.;
    float shine=max(0.,dot(n,normalize(eye+key)));
    float soft=pow(shine,18.),spec=pow(shine,81.);
    vec3 bounce=mix(vec3(.59,.295,.295),vec3(.41,.55,.789),up);
    vec3 outColor=ink*(bounce+vec3(.921,.721,.469)*keyLight);
    vec3 ref=reflect(-eye,n);
    float rim=smoothstep(.11,.7,ref.y);
    float strip=smoothstep(.998,1.,dot(normalize(vec3(.44,.81,.39)),ref));
    vec3 film=mix(vec3(1.,.47,.22),vec3(.98,.929,1.),up);
    outColor+=ink*(.11+.291*edge)+vec3(.008,.004,.013);
    outColor+=film*(.081*soft+(.022+.679*gloss)*spec+.283*gloss*strip)*(.2+.8*lit);
    outColor+=film*(.061+.178*gloss+.106*rim)*fres;
    if(kind==23)outColor+=rim*ink*.57;
    if(kind==18)outColor=cornea(vUv,ink)*(.82+.24*lit);
    if(kind==25){
      vec2 pos=vec2((vUv.x-.5)*2.,vUv.y);
      if(driverId==4.)pos.x-=.193;
      #ifdef PORTRAIT
       pos.y+=.481*acting.y*(1.-.82*acting.x)-.044*acting.x;
      #endif
      float line=length(vec2(pos.x*1.042,(pos.y+.012)*1.57))+.045*exp(-pos.x*pos.x*51.);
      float a=max(fwidth(line),.018);
      vec3 lip=mix(vec3(.126,.004,.021),vec3(.487,.018,.051),1.-smoothstep(.01,.65,vUv.y));
      vec3 tongue=mix(vec3(1.,.211,.258),vec3(.787,.044,.098),smoothstep(.05,.43,vUv.y));
      tongue*=1.-.173*exp(-pos.x*pos.x*145.)*smoothstep(.084,.45,pos.y);
      outColor=driverId==3.?lip:mix(tongue,lip,smoothstep(.784-a,.784+a,line));
    }
    if(kind==20||kind==24)outColor=ink*(.869+.22*keyLight)+(kind==24?.059*soft:0.);
    outColor*=mix(vec3(.31,.159,.241),vec3(1.),1.-finish.y);
    outColor+=vec3(.23,.93,1.)*fres*.12*turbo;
    if(armor>0.)outColor+=vec3(.124,.71,1.)*armor*(.28+edge);
    if(ghost)outColor=mix(outColor,vec3(.24,.91,1.),.55);
    gl_FragColor=vec4(aerial(outColor),ghost?.54:1.);
    #include <colorspace_fragment>
   }`
 })
}
