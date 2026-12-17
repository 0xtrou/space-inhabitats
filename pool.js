import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { colorMap } from './environment.js'
import { createSpectrum, periods } from './sierra.js'

// Lake optics and caustics adapted from Sierra Water by Rehan, MIT.
// The enclosed pool has a circular wall and one overhead light.
const surface = /* glsl */ `
  uniform float time;
  uniform vec4 impacts[4];
  varying vec3 world;
  varying vec4 mirrorCoord;
  const vec2 centre = vec2(0., -7.7);
  const float radius = 4.6;
  const float swell = ${periods[0]};
  const float chop = ${periods[1]};
  float shelter(vec2 p) {
    return 1. - smoothstep(4.08, radius, length(p-centre));
  }
  // Height and negative radial derivative share the same travelling packet.
  vec3 contact(vec2 p) {
    vec3 wave=vec3(0.);
    for(int i=0; i<4; ++i){
      vec4 impact=impacts[i];
      float age=time-impact.z;
      if(age<0. || age>4.) continue;
      vec2 d=p-impact.xy;
      float r=sqrt(dot(d,d)+.0025);
      float q=r-1.34*age;
      float phase=17.*q-3.2*age;
      float amp=impact.w*exp(-q*q*6.-age*.85)*smoothstep(.0,.09,age);
      float h=amp*sin(phase);
      wave+=vec3(d*(12.*q*h-17.*amp*cos(phase))/r,h);
    }
    return wave;
  }
`

const vertexShader =
  surface +
  /* glsl */ `
  uniform mat4 textureMatrix;
  uniform highp sampler2D windHeight;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    mirrorCoord=textureMatrix*p;
    float lift=texture2D(windHeight,p.xz/swell).r;
    p.y+=shelter(p.xz)*(.54*lift+contact(p.xz).z);
    world=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }
`

const fragmentShader =
  surface +
  /* glsl */ `
  uniform sampler2D normalSampler, mirrorSampler, pebbles;
  uniform vec3 eye, sunDirection;

  vec2 focusProjection(vec2 n,vec2 r){return n+r*dot(n,r);}
  float bedFocus(vec2 p,float h,vec3 L){
    float invCos=.7502*inversesqrt(.43720+.56280*L.y*L.y);
    vec2 r=L.xz*invCos;
    vec2 still=p+r*h;
    vec2 dx=dFdx(still),dz=dFdy(still);
    float footprint=max(dot(dx,dx),dot(dz,dz));
    float scale=float(textureSize(normalSampler,0).x)/chop;
    float lod=max(0.,.5*log2(max(.001,footprint*scale*scale)));
    if(lod>2.86)return 1.;
    float travel=.53*h*(1.-L.y*invCos);
    vec2 m=textureLod(normalSampler,still/swell,max(0.,lod-1.98)).rg-.5;
    vec2 q=still+travel*focusProjection(m,r)+.16*m;
    vec2 n0=textureLod(normalSampler,q/chop,lod).ba-.5;
    vec2 shift=travel*focusProjection(n0,r);
    q=(q+.545*shift*inversesqrt(1.+164.*dot(shift,shift)))/chop;
    float span=.032+.011*h;
    vec2 e=vec2(span/chop,0.);
    vec2 x=textureLod(normalSampler,q+e,lod).ba-textureLod(normalSampler,q-e,lod).ba;
    vec2 z=textureLod(normalSampler,q+e.yx,lod).ba-textureLod(normalSampler,q-e.yx,lod).ba;
    float power=.5*travel/span;
    vec2 a=power*focusProjection(x,r),b=power*focusProjection(z,r);
    vec2 N=.175*(m+n0);
    a-=r*N.x;
    b-=r*N.y;
    float trace=a.x+b.y;
    float J=1.-trace+a.x*b.y-a.y*b.x;
    float flux=1.+clamp(dot(N,L.xz)/max(.25,L.y),-.4,.47);
    float stretch=2.-2.*trace+dot(a,a)+dot(b,b);
    float scatter=.176+.052*lod;
    float variance=scatter*scatter;
    float fold=variance/(variance*(stretch+variance+.42)+J*J)
              -variance/(variance*(2.42+variance)+1.);
    float diffuse=trace*inversesqrt(1.+trace*trace);
    float local=1.+.515*diffuse+2.22*fold;
    return mix(flux*local,1.,smoothstep(.4,2.86,lod));
  }

  float filmFresnel(float v){
    float t=sqrt(.43722+.56278*v*v);
    float rs=(v-1.333*t)/(v+1.333*t);
    float rp=(t-1.333*v)/(t+1.333*v);
    return .5*(rs*rs+rp*rp);
  }

  void main(){
    vec2 p=world.xz;
    vec3 V=normalize(eye-world);
    vec2 macro=texture2D(normalSampler,p/swell).rg-.5;
    vec2 q=p+.16*macro;
    vec2 micro=texture2D(normalSampler,q/chop).ba-.5;
    mat2 rotation=mat2(.891,.454,-.454,.891);
    vec2 fine=texture2D(normalSampler,rotation*(q+.061*micro)/.96).ba-.5;
    vec2 capillary=.31*micro+.21*transpose(rotation)*fine;
    vec2 slope=(.40*macro+capillary+contact(p).xy)*mix(.17,1.,shelter(p));
    vec3 N=normalize(vec3(slope.x,1.,slope.y));
    vec3 ray=refract(-V,N,.7502);
    // Clip the ray to the wall before shading the pebble bed.
    vec2 offset=p-centre;
    float b=dot(offset,ray.xz);
    float c=max(0.,radius*radius-dot(offset,offset));
    float a=max(.00001,dot(ray.xz,ray.xz));
    float wall=(-b+sqrt(b*b+a*c))/a;
    float h=1.23-.72*smoothstep(2.0,4.6,length(offset))+world.y-.49;
    float path=min(wall,h/max(.1,-ray.y));
    vec2 bed=p+path*ray.xz;
    float depth=-ray.y*path;
    float focus=bedFocus(bed,depth,sunDirection);
    vec3 gravel=texture2D(pebbles,bed*.51).rgb;
    float edge=smoothstep(1.66,4.58,length(bed-centre));
    vec3 base=gravel*vec3(.31,.58,.55)*(.078+.92*edge*edge);
    base=mix(vec3(.014,.052,.059),base,smoothstep(h-.06,h,depth));
    vec3 tau=vec3(.298,.058,.044)*(path+depth*1.14)+.22*path+.03*depth;
    vec3 through=base*focus*exp(-tau)+vec3(.004,.056,.078)*(1.-exp(-.42*path));
    float nv=clamp(dot(V,N),0.,1.);
    float fresnel=filmFresnel(nv);
    vec2 uv=mirrorCoord.xy/mirrorCoord.w;
    vec2 tilt=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy;
    vec2 shift=vec2(tilt.x*.29,-tilt.y*.42);
    float margin=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    vec3 mirror=texture2D(mirrorSampler,uv+shift*smoothstep(0.,.08,margin)).rgb;
    vec3 H=normalize(V+sunDirection);
    float nh=clamp(dot(H,N),0.,1.);
    vec3 sx=dFdx(N),sy=dFdy(N);
    float width=.00048+min(.0034,.039*(dot(sx,sx)+dot(sy,sy)));
    float dn=1.-nh*nh*(1.-width);
    float glint=min(5.,.0017*width/(dn*dn*max(.19,nv)));
    gl_FragColor=vec4(mix(through,mirror,fresnel)+vec3(1.,.88,.72)*glint,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function createPool() {
  const wind = createSpectrum()
  const bed = colorMap(import.meta.env.BASE_URL + 'pebbles.webp')
  bed.wrapS = bed.wrapT = T.RepeatWrapping
  const pond = new Water(new T.RingGeometry(0, 4.6, 160, 52), {
    textureWidth: 1024,
    textureHeight: 576,
    waterNormals: wind.normals,
    sunDirection: new T.Vector3(0.17, 0.68, -0.71).normalize(),
  })
  pond.rotation.x = -Math.PI / 2
  pond.position.set(0, 0.49, -7.7)
  const { material } = pond
  material.name = 'Atrium water'
  material.lights = false
  material.vertexShader = vertexShader
  material.fragmentShader = fragmentShader
  const impacts = Array.from({ length: 4 }, () => new T.Vector4(0, 0, -100, 0))
  const { uniforms } = material
  uniforms.impacts = { value: impacts }
  uniforms.windHeight = { value: wind.height }
  uniforms.pebbles = { value: bed }
  // Only advance the spectrum when the main camera actually sees the pool.
  material.onBeforeRender = () => wind.update(uniforms.time.value)
  let next = 0
  pond.ripple = (x, z, strength = 0.019) => {
    impacts[next].set(x, z, uniforms.time.value, strength)
    next = (next + 1) % impacts.length
  }
  return pond
}
