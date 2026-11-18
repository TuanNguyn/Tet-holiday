const TAU = Math.PI * 2;
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const mix = (a, b, t) => a + (b - a) * t;

export function color(hex) {
  return [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16) / 255);
}

function shade(hex, normal, glow) {
  const c = typeof hex === 'string' ? color(hex) : hex;
  return [...normal, ...c, glow];
}

function normal(a, b, c) {
  const u = b.map((v, i) => v - a[i]);
  const v = c.map((v, i) => v - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  return n.map(v => v / l);
}

export class Mesh {
  data = [];
  constructor(origin = [0, 0, 0], angle = 0) {
    this.origin = origin;
    this.angle = angle;
  }
  point(p) {
    const s = Math.sin(this.angle), c = Math.cos(this.angle);
    return [p[0]*c + p[2]*s + this.origin[0], p[1]+this.origin[1], -p[0]*s+p[2]*c+this.origin[2]];
  }
  face(a, b, c, tint, glow = 0) {
    const pts = [a,b,c].map(p => this.point(p));
    const attributes = shade(tint, normal(...pts), glow);
    for (const p of pts) this.data.push(...p, ...attributes);
  }
  quad(a,b,c,d,tint,glow = 0) {
    this.face(a,b,c,tint,glow);
    this.face(a,c,d,tint,glow);
  }
  box(x,y,z,w,h,d,tint,glow = 0,top = tint) {
    const a = x-w/2, b = x+w/2, k = z-d/2, l = z+d/2, u = y+h;
    this.quad([a,y,l],[b,y,l],[b,u,l],[a,u,l],tint,glow);
    this.quad([b,y,k],[a,y,k],[a,u,k],[b,u,k],tint,glow);
    this.quad([a,y,k],[a,y,l],[a,u,l],[a,u,k],tint,glow);
    this.quad([b,y,l],[b,y,k],[b,u,k],[b,u,l],tint,glow);
    this.quad([a,u,l],[b,u,l],[b,u,k],[a,u,k],top,glow);
  }
  cylinder(x,y,z,bottom,top,h,tint,segments = 12,glow = 0) {
    for(let i=0;i<segments;i++){
      const a = i/segments*TAU, b = (i+1)/segments*TAU;
      const p = (t,r,f) => [x+Math.cos(t)*r, f, z+Math.sin(t)*r];
      this.quad(p(b,bottom,y),p(a,bottom,y),p(a,top,y+h),p(b,top,y+h),tint,glow);
      this.face([x,y+h,z],p(b,top,y+h),p(a,top,y+h),tint,glow);
    }
  }
  sphere(x,y,z,rx,ry,rz,tint,rings = 5,segments = 9,glow = 0) {
    const p = (i,j) => {
      const a=i/rings*Math.PI, b=j/segments*TAU;
      return [x+Math.sin(a)*Math.cos(b)*rx,y+Math.cos(a)*ry,z+Math.sin(a)*Math.sin(b)*rz];
    };
    for(let i=0;i<rings;i++) for(let j=0;j<segments;j++){
      if(i===0) this.face(p(i,j),p(i+1,j+1),p(i+1,j),tint,glow);
      else if(i===rings-1) this.face(p(i,j),p(i,j+1),p(i+1,j),tint,glow);
      else this.quad(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),tint,glow);
    }
  }
  roof(x,y,z,w,d,h,tint) {
    const a=x-w/2,b=x+w/2,k=z-d/2,l=z+d/2;
    this.quad([a,y,l],[b,y,l],[b,y+h,z],[a,y+h,z],tint);
    this.quad([b,y,k],[a,y,k],[a,y+h,z],[b,y+h,z],tint);
    this.face([a,y,k],[a,y,l],[a,y+h,z],tint);
    this.face([b,y,l],[b,y,k],[b,y+h,z],tint);
  }
  beam(a,b,w,tint,glow = 0) {
    const [dx,dy,dz] = b.map((v,i)=>v-a[i]);
    const length=Math.hypot(dx,dy,dz);
    if(length < .001) return;
    const v=[dx/length,dy/length,dz/length];
    let cross=Math.hypot(v[0],v[2]);
    const n=cross > 0.0001 ? [v[2]/cross,0,-v[0]/cross] : [1,0,0];
    const m=[v[1]*n[2]-v[2]*n[1],v[2]*n[0]-v[0]*n[2],v[0]*n[1]-v[1]*n[0]];
    const p=(o,j,k)=>o.map((c,i)=>c+(n[i]*j+m[i]*k)*w/2);
    for (const [j,k,u,t] of [[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]]) {
      this.quad(p(a,j,k),p(b,j,k),p(b,u,t),p(a,u,t),tint,glow);
    }
  }
  add(mesh) {
    for(const n of mesh.data) this.data.push(n);
  }
}

function normalize(a) {
  const length = Math.hypot(...a);
  return a.map(v => v / length);
}
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a.reduce((sum,v,i) => sum+v*b[i],0);

export function view(eye, target) {
  const forward = normalize(target.map((v,i)=>v-eye[i]));
  const right = normalize(cross(forward,[0,1,0]));
  const up = cross(right,forward);
  return {forward,right,up,matrix:[
    right[0],up[0],-forward[0],0,right[1],up[1],-forward[1],0,right[2],up[2],-forward[2],0,
    -dot(right,eye),-dot(up,eye),dot(forward,eye),1
  ]};
}

function multiply(a,b) {
  const out = new Float32Array(16);
  for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let k=0;k<4;k++) out[i*4+j]+=a[k*4+j]*b[i*4+k];
  return out;
}

const vertex = `#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec3 c;
layout(location=3) in float g;
uniform mat4 vp;
uniform vec4 model;
out vec3 world;
out vec3 norm;
out vec3 tint;
out float glow;
void main(){
  float s=sin(model.w), t=cos(model.w);
  mat3 rotation=mat3(t,0.,-s,0.,1.,0.,s,0.,t);
  world=rotation*p+model.xyz;
  norm=rotation*n;
  tint=c; glow=g;
  gl_Position=vp*vec4(world,1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 world,norm,tint;
in float glow;
uniform vec3 eye, fog, sunDirection;
uniform float daylight, wet, clock, indoor;
out vec4 pixel;
void main(){
  float light=max(0.,dot(normalize(norm),sunDirection));
  float darkness=mix(.39,.87,daylight);
  vec3 rgb=tint*(darkness+light*.25*mix(.25,1.,daylight));
  rgb=mix(rgb*vec3(.76,.85,1.1),rgb,daylight);
  rgb=mix(rgb,rgb*vec3(.91,.95,1.02),wet*.55);
  rgb=mix(rgb,tint*(1.0+(.65*(1.-daylight))*max(0.,glow)),abs(glow)*.84);
  if(glow < -.5){
    vec2 p=world.xz;
    float waves=sin(p.x*.26+p.y*.66+clock*1.4)*.52+sin(p.x*.81-p.y*1.3-clock*1.6)*.31;
    float marks=smoothstep(.68,.82,waves+.12*sin(p.y*.22+p.x*.2));
    float lines=sin(p.x*1.3+p.y*.44-clock*.78);
    rgb=tint*mix(vec3(.24,.37,.58),vec3(.92,1.04,1.08),daylight)+waves*.04;
    rgb=mix(rgb,vec3(.81,.99,.98),marks*smoothstep(-.4,.95,lines)*.35*daylight);
  }
  float dist=distance(world.xz,eye.xz);
  float haze=(1.-exp(-dist*dist*(.000014+wet*.000018)))*(1.-indoor);
  pixel=vec4(mix(rgb,fog,haze),1.);
}`;

const screenVertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p*2.-1.;
  gl_Position=vec4(uv,1.,1.);
}`;

const skyFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 forward,right,up,zenith,horizon,sunDirection;
uniform vec2 lens;
uniform float daylight,wet,clock,indoor;
out vec4 pixel;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec3 ray=normalize(forward+right*uv.x*lens.x+up*uv.y*lens.y);
  float h=max(0.,ray.y);
  vec3 c=mix(horizon,zenith,pow(clamp(h*2.3,0.,1.),.57));
  float s=pow(max(0.,dot(ray,sunDirection)),12.);
  c+=vec3(.29,.133,.04)*s*(1.-wet)*(.38+daylight*.35);
  float disk=smoothstep(.99925,.9997,dot(ray,sunDirection));
  c=mix(c,vec3(1.,.93,.69),disk*(1.-wet)*smoothstep(-.03,.08,sunDirection.y));
  vec2 stars=vec2(atan(ray.z,ray.x),asin(ray.y))*88.;
  float star=smoothstep(.965,.998,hash(floor(stars)))*(1.-smoothstep(.05,.24,length(fract(stars)-.5)));
  c+=star*vec3(.78,.84,1.)*(1.-daylight)*smoothstep(.02,.2,h)*(1.-wet);
  vec2 cloud=ray.xz/max(.12,ray.y+.19)*vec2(2.1,3.)+vec2(clock*.014,.4);
  float f=noise(cloud)*.65+noise(cloud*2.13)*.24+noise(cloud*4.2)*.11;
  float cover=smoothstep(.53-wet*.16,.64-wet*.16,f)*smoothstep(.015,.16,h);
  vec3 cloudColor=mix(vec3(.23,.28,.42),vec3(1.,.98,.94),daylight);
  c=mix(c,cloudColor,cover*.86);
  if(indoor>.5)c=mix(vec3(.83,.78,.70),vec3(.99,.93,.84),smoothstep(-.9,1.,uv.y));
  pixel=vec4(c,1.);
}`;

const signVertex=`#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec2 tex;
uniform mat4 vp;
out vec2 uv;
void main(){ uv=tex; gl_Position=vp*vec4(p,1.); }
`;
const signFragment=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D picture;
uniform float daylight;
out vec4 pixel;
void main(){vec4 c=texture(picture,uv);if(c.a<.15) discard;pixel=vec4(c.rgb*mix(.54,1.,daylight),c.a);}
`;

export function makeSign({x,y,z,w,h,title,sub,base='ae4549',ink='fff0c3',angle=0}) {
  const face=new Mesh([x,y,z],angle);
  const corners=[[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]];
  const uv=[[0,1],[1,1],[1,0],[0,0]];
  const data=[0,1,2,0,2,3].flatMap(i=>[...face.point(corners[i]),...uv[i]]);
  const surface=document.createElement('canvas');
  surface.width=512; surface.height=Math.max(100,Math.round(512*h/w));
  const ctx=surface.getContext('2d'), H=surface.height;
  ctx.fillStyle='#'+base; ctx.fillRect(0,0,512,H);
  ctx.strokeStyle='#'+ink; ctx.lineWidth=4; ctx.strokeRect(11,10,490,H-20);
  ctx.fillStyle='#'+ink; ctx.textAlign='center'; ctx.textBaseline='middle';
  let size=Math.floor(H*(sub?.34:.48));
  do{ctx.font='bold '+size+'px Georgia';size--;}while(ctx.measureText(title).width>459);
  ctx.fillText(title,256,H*(sub?.39:.54));
  if(sub){
    ctx.font='bold '+Math.floor(H*.19)+'px sans-serif';
    ctx.fillText(sub,256,H*.72);
  }
  return {data,surface};
}

export class Renderer {
  constructor(canvas,gl) {
    this.canvas=canvas;
    this.gl=gl;
    this.worldProgram=this.program(vertex,fragment,['vp','model','eye','fog','sunDirection','daylight','wet','clock','indoor']);
    this.skyProgram=this.program(screenVertex,skyFragment,['forward','right','up','zenith','horizon','sunDirection','lens','daylight','wet','clock','indoor']);
    this.signProgram=this.program(signVertex,signFragment,['vp','picture','daylight']);
    this.empty=gl.createVertexArray();
  }
  program(vs,fs,names) {
    const gl=this.gl;
    const program=gl.createProgram();
    for(const [source,type] of [[vs,gl.VERTEX_SHADER],[fs,gl.FRAGMENT_SHADER]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    return {program,u:Object.fromEntries(names.map(name=>[name,gl.getUniformLocation(program,name)]))};
  }
  upload(data,layout) {
    const gl=this.gl;
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    const stride=layout.reduce((a,b)=>a+b,0)*4;
    let offset=0;
    layout.forEach((n,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,offset);
      offset+=n*4;
    });
    return {vao,count:data.length/(stride/4)};
  }
  mesh(mesh){return this.upload(mesh.data,[3,3,3,1]);}
  sign({x,y,z,w,h,title,sub,base='ae4549',ink='fff0c3',angle=0}){
    const {data,surface}=makeSign({x,y,z,w,h,title,sub,base,ink,angle});
    const gl=this.gl, texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface);
    gl.generateMipmap(gl.TEXTURE_2D);
    return {...this.upload(data,[3,2]),texture};
  }
  frame(eye,target,state,scene,actors) {
    const gl=this.gl,{canvas}=this;
    const ratio=Math.min(window.devicePixelRatio||1,1.65,1700/canvas.clientWidth);
    const width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,width,height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    const camera=view(eye,target), focal=1/Math.tan(53*Math.PI/360), aspect=width/height;
    const near=.15, far=scene.modelCity?12000:640;
    this.vp=multiply([focal/aspect,0,0,0,0,focal,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],camera.matrix);
    gl.disable(gl.DEPTH_TEST);
    let {program,u}=this.skyProgram;
    gl.useProgram(program);
    gl.uniform3fv(u.forward,camera.forward);gl.uniform3fv(u.right,camera.right);gl.uniform3fv(u.up,camera.up);
    gl.uniform2f(u.lens,aspect/focal,1/focal);
    for(const key of ['zenith','horizon','sunDirection'])gl.uniform3fv(u[key],state[key]);
    for(const key of ['daylight','wet','clock','indoor'])gl.uniform1f(u[key],state[key]);
    gl.bindVertexArray(this.empty);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.DEPTH_TEST);
    ({program,u}=this.worldProgram);
    gl.useProgram(program);
    gl.uniformMatrix4fv(u.vp,false,this.vp);gl.uniform3fv(u.eye,eye);
    for(const key of ['fog','sunDirection'])gl.uniform3fv(u[key],state[key]);
    for(const key of ['daylight','wet','clock','indoor'])gl.uniform1f(u[key],state[key]);
    for(const {mesh,x=0,y=0,z=0,angle=0} of [{mesh:scene.mesh},...actors]){
      gl.uniform4f(u.model,x,y,z,angle);
      gl.bindVertexArray(mesh.vao);gl.drawArrays(gl.TRIANGLES,0,mesh.count);
    }
    ({program,u}=this.signProgram);
    gl.useProgram(program);
    gl.uniformMatrix4fv(u.vp,false,this.vp);gl.uniform1f(u.daylight,state.daylight);
    for(const sign of scene.signs){
      gl.bindTexture(gl.TEXTURE_2D,sign.texture);
      gl.bindVertexArray(sign.vao);gl.drawArrays(gl.TRIANGLES,0,sign.count);
    }
  }
  project(x,y,z) {
    const a=this.vp;
    const w=a[3]*x+a[7]*y+a[11]*z+a[15];
    if(w<=0)return null;
    const px=(a[0]*x+a[4]*y+a[8]*z+a[12])/w;
    const py=(a[1]*x+a[5]*y+a[9]*z+a[13])/w;
    if(Math.abs(px)>1.06||Math.abs(py)>1.08)return null;
    return [(px+1)*this.canvas.clientWidth/2,(1-py)*this.canvas.clientHeight/2];
  }
}
