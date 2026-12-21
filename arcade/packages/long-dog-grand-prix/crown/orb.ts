import * as T from 'three'

// Two twisted hexagonal cuts along a common axis. Every triangle has its
// own normal and barycentrics, so reflection bands stop at a cut and the
// jeweller's narrow bevel stays legible when the gem is only 22px wide.
const tau=2*Math.PI
function cut(){
 const xyz:number[]=[],rim:number[]=[]
 function facet(a:T.Vector3,b:T.Vector3,c:T.Vector3){
  for(const v of [a,b,c])xyz.push(v.x,v.y,v.z)
  rim.push(1,0,0,0,1,0,0,0,1)
 }
 function point(i:number,r:number,y:number){
  const angle=tau*i/6
  return new T.Vector3(r*Math.sin(angle),y,r*Math.cos(angle))
 }
 const top=point(0,0,1.148),tip=point(0,0,-1.134)
 for(let i=0;i<6;i++){
  const a=point(i,.997,.37),b=point(i+1,.997,.37)
  const c=point(i+.5,.947,-.354),d=point(i+1.5,.947,-.354)
  facet(top,a,b)
  facet(a,c,b)
  facet(c,d,b)
  facet(tip,d,c)
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 shell.setAttribute('rim',new T.Float32BufferAttribute(rim,3))
 shell.computeVertexNormals()
 shell.computeBoundingBox()
 return shell
}

// A flat-faced refracting shell around a pearl-inlaid sign. Project that
// sign onto a plane through the core in the viewer's sightline. This keeps
// it facing a driver who is passing on either side of a rotating pickup.
export function crystal(){
 const shell=cut()
 const glass=new T.ShaderMaterial({
  uniforms:{clock:{value:0}},
  vertexShader:`
   attribute vec3 rim;
   varying vec3 gem,face,edge,look;
   varying float phase;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    vec3 front=normalize(-modelViewMatrix[3].xyz);
    vec3 right=abs(front.y)>.9999?vec3(1.,0.,0.):normalize(vec3(front.z,0.,-front.x));
    mat3 local=mat3(right,cross(front,right),front);
    gem=mat3(modelViewMatrix)*position*local/length(modelViewMatrix[0].xyz);
    face=normalMatrix*normal*local;
    edge=rim;
    look=p.xyz*local;
    phase=dot(modelMatrix[3].xz,vec2(.153,.083));
   }`,
  fragmentShader:`
   varying vec3 gem,face,edge,look;
   varying float phase;
   uniform float clock;

   vec3 prism(float h){
    vec3 hue=clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);
    return hue*hue*(3.-2.*hue);
   }

   // A rounded crook, a reverse arc for the stem and a separate pearl.
   float letter(vec2 p){
    vec2 head=p-vec2(.0,.278);
    float joint=length(p-vec2(.1253,.0434));
    float upper=abs(length(head)-.266);
    if(head.y<head.x*(head.x<0.?-.268:-1.873))
     upper=min(joint,length(p-vec2(-.257,.347)));
    vec2 stem=p-vec2(.204,-.104);
    float lower=abs(length(stem)-.167);
    if(stem.y<0.||stem.y>-1.873*stem.x)
     lower=min(joint,length(p-vec2(.037,-.104)));
    return min(min(upper,lower)-.125,length(p-vec2(.037,-.519))-.132);
   }

   void main(){
    vec3 n=normalize(face),ray=normalize(look);
    float facing=clamp(dot(n,-ray),0.,1.);
    float t=.84*clock+phase;
    vec3 v=normalize(gem);
    vec2 p=gem.xy;
    float r=length(p);
    float detail=smoothstep(.02,.143,fwidth(p.x)+fwidth(p.y));

    // Separate spectral planes with a pale reflected sky, dark internal
    // reflections and a pair of warm, sharply cut studio highlights.
    float h=atan(v.x+.17*n.x,v.y+.17*n.y+.00001)*.159155+.135;
    h+=.047*sin(t*.73)+.072*n.z-.039*n.y;
    vec3 hue=prism(h);
    vec3 rayOut=reflect(ray,n);
    float side=.5+.5*dot(n,normalize(vec3(-.6,.8,.3)));
    vec3 caustic=prism(h+.119+.12*rayOut.x);
    float band=smoothstep(-.09,.049,rayOut.y+rayOut.x*.37);
    vec3 col=(hue*(.63+side*.71)+caustic*.31+.018)*(.58+.51*band);
    float shadowPlane=smoothstep(.02,.556,abs(rayOut.y+.292*rayOut.x));
    col*=.55+shadowPlane*.64;
    // Twice reflected light exits through a second, smaller triangular
    // cut. Cooler lower facets pick up the blue of the shaded pavement.
    vec2 fold=gem.xz*vec2(2.7,2.1)+n.zx*1.089+gem.y*2.61;
    float twinkle=abs(fract(fold.x+fold.y*.483+.066*sin(t))-.5);
    float inside=smoothstep(.166,.197,twinkle);
    col*=.61+.24*inside+.24*side;
    col+=vec3(.053,.047,.127)*band;
    col+=prism(h-.145)*(.229-.178*inside)*(.65+.35*n.z);
    col=mix(vec3(.013,.007,.124)+hue*.078,col,smoothstep(.11,.696,r));
    col+=vec3(.54,.91,1.03)*(.29*pow(1.-facing,2.));
    float sky=dot(rayOut,normalize(vec3(-.62,.75,-.29)));
    float flash=smoothstep(.93,.999,sky);
    col+=vec3(1.,1.,.93)*flash*.535*smoothstep(.28,.71,r);

    float nearest=min(min(edge.x,edge.y),edge.z);
    float aaCut=max(.002,fwidth(nearest));
    float polish=1.-smoothstep(.001,.016+.68*aaCut,nearest);
    float trim=smoothstep(.272,.6,r)*(1.-detail*.83);
    col+=mix(vec3(.246,.383,.622),vec3(1.,.93,.76),side)*polish*trim;
    float border=(1.-smoothstep(.021,.124,facing));
    col=mix(col,vec3(.039,.008,.159),border*.837);

    vec3 rd=refract(ray,v,.888);
    vec2 q=(p-rd.xy*(gem.z-.106)/min(rd.z,-.45))*1.112;
    float roll=.058*sin(t*1.337)+.019;
    q+=vec2(-q.y,q.x)*roll;

    float front=letter(q);
    float back=letter(q+vec2(-.018,.032));
    float aa=max(.003,fwidth(q.x)*.48+fwidth(q.y)*.14);
    float shadow=min(front,back);
    float ledge=.057+.04*smoothstep(.011,.06,aa*2.);
    col=mix(col,vec3(.011,.017,.084),1.-smoothstep(ledge-aa,ledge+aa,shadow));
    col=mix(col,vec3(.179,.246,.559),1.-smoothstep(.009-aa,.009+aa,back));
    vec3 white=mix(vec3(.622,.814,1.),vec3(1.,1.,.954),smoothstep(-.262,.33,q.y));
    float bevel=smoothstep(-.034,-.002,front)*(1.-detail);
    white+=vec3(.438,.279,.115)*bevel;
    col=mix(col,white,1.-smoothstep(-aa,aa,front-detail*.011));

    // A small travelling four-point glint lights one cut at a time.
    float a=.77+.31*sin(t*1.23);
    vec2 spot=vec2(-.792*sin(a),.925*cos(a));
    vec2 delta=abs(p-spot);
    float shine=.5+.5*sin(t*2.56+.18);
    float sparkle=exp2(-17.*(delta.x+delta.y+6.4*sqrt(delta.x*delta.y)));
    float corona=exp2(-52.*dot(delta,delta));
    col+=vec3(1.,.967,.85)*(.21+shine*.79)*(sparkle*6.*(1.-detail)+corona*.48);

    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 return new T.Mesh(shell,glass)
}

// The transmitted light and contact shadow share one stamp on the banked
// road. Keep it in the plane of the pickup even when the shell is floating.
export function orbShadow(orb:ReturnType<typeof crystal>){
 const ground=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms:orb.material.uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 point;
   varying float phase;
   void main(){
    point=uv*2.-1.;
    phase=dot(modelMatrix[3].xz,vec2(.153,.083));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 point;
   varying float phase;
   uniform float clock;
   void main(){
    float shade=.681*(1.-smoothstep(.06,.963,dot(point,point)));
    float y=point.y-.278*point.x*point.x+.263;
    float d=abs(y+.039*sin(clock*2.36+phase));
    float arc=(1.-smoothstep(.021,.23,d))*(1.-smoothstep(.14,.696,abs(point.x)));
    float hue=.5+.5*sin(.84*clock+phase+point.x*4.14);
    vec3 tint=mix(vec3(.039,.957,1.),vec3(1.,.163,.645),hue);
    vec3 c=mix(vec3(.041,.015,.093),tint,.763*arc);
    gl_FragColor=vec4(c,shade);
    #include <colorspace_fragment>
   }`
 }))
 ground.renderOrder=1
 return ground
}
