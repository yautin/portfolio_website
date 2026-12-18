varying vec2 st;
uniform float wetness,shade,clock,low,reduced,distanceS;
uniform vec4 lights;
float rand(float i){return fract(sin(i*15.13)*4876.245);}
void main(){
  float d=dot(st,st);
  float edges=smoothstep(.28,2.1,d);
  vec3 c=vec3(.025,.019,.115);
  float a=edges*.41;
  if(reduced<.5){
    float line=floor((st.x+.23*st.y)*262.);
    float r=rand(line);
    float y=fract(st.y*.39+clock*(2.47+r*.8)+r*18.);
    float rain=step(.946,r)*smoothstep(.934,.98,y)*(1.-smoothstep(.98,1.,y))*(1.-shade)*wetness;
    float theta=atan(st.x,st.y);
    float spark=rand(floor(theta*371.));
    float streak=step(.962,spark)*fract(spark*11.+distanceS*.24);
    float jet=streak*edges*lights.y;
    float w=rain*.08+jet*.37;
    c=mix(c,vec3(.79,.779,1.),w/(a+w+.001));
    a+=w;
  }
  c=mix(c,vec3(1.,.232,.041),lights.z*.632);
  a+=edges*lights.z*.35;
  gl_FragColor=vec4(c,a);
}
