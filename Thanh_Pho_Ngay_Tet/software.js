import {view,mix,clamp,makeSign,Mesh} from './engine.js';

const TAU=Math.PI*2;
const focal=1/Math.tan(53*Math.PI/360);
const byte=n=>clamp(Math.round(n*255),0,255);
const rgba=(r,g,b)=>`rgb(${byte(r)},${byte(g)},${byte(b)})`;
const pixel=(r,g,b)=>(255<<24)|(byte(b)<<16)|(byte(g)<<8)|byte(r);
const near=.32;

function screenVertex(x,y,z,u=0,v=0){return {x,y,z,u,v};}

export class CanvasRenderer {
  constructor(canvas) {
    this.canvas=canvas;
    this.maxEdge=980;
    this.averageCost=30;
    this.frames=0;
    this.ctx=canvas.getContext('2d',{alpha:false});
    if(!this.ctx)throw new Error('Canvas 2D is unavailable.');
    this.layer=document.createElement('canvas');
    this.layerContext=this.layer.getContext('2d');
    this.clouds=Array.from({length:15},(_,i)=>({angle:i/15*TAU+.12*Math.sin(i*73),height:.089+.26*((i*41)%17)/17,
      width:.07+.17*((i*38)%13)/13,variant:i%4}));
    this.clouds.push({angle:-.94,height:.16,width:.13,variant:2},{angle:-.57,height:.11,width:.088,variant:1});
    const wave=new Mesh();
    for(let i=0;i<770;i++){
      const x=60+(i*3571%1193)/10,z=-155+(i*739%2453)/10;
      const len=.47+(i*177%71)/22,w=.045+(i*79%13)/95;
      const tint=i%4===0?'a5dfe0':i%4===1?'77bfc9':'8cced3';
      wave.quad([x,-.104,z-w],[x,-.104,z+w],[x+len,-.104,z+w+.07],[x+len,-.104,z-w+.06],tint,.06);
    }
    this.waves=this.mesh(wave);
  }
  mesh(mesh){
    if(mesh.data.length<280000)return {chunks:[this.encode(mesh.data)]};
    const tiles=new Map();
    const terrain=[];
    for(let i=0;i<mesh.data.length;i+=30){
      const a=mesh.data;
      const wide=Math.max(Math.abs(a[i]-a[i+10]),Math.abs(a[i]-a[i+20]),Math.abs(a[i+2]-a[i+12]),Math.abs(a[i+2]-a[i+22]))>32;
      if(wide){
        for(let j=i;j<i+30;j++)terrain.push(a[j]);
        continue;
      }
      const x=Math.floor((a[i]+a[i+10]+a[i+20])/57);
      const z=Math.floor((a[i+2]+a[i+12]+a[i+22])/57);
      const tile=x+','+z;
      if(!tiles.has(tile))tiles.set(tile,[]);
      const target=tiles.get(tile);
      for(let j=i;j<i+30;j++)target.push(a[j]);
    }
    return {chunks:[this.encode(terrain),...Array.from(tiles.values(),data=>this.encode(data,true))]};
  }
  encode(data,partitioned=false){
    const positions=[], indices=[], attributes=[], index=new Map();
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(let offset=0;offset<data.length;offset+=30){
      for(let n=0;n<3;n++){
        const at=offset+n*10;
        const x=data[at],y=data[at+1],z=data[at+2];
        const key=x+','+y+','+z;
        let found=index.get(key);
        if(found===undefined){
          found=positions.length/3;positions.push(x,y,z);index.set(key,found);
          for(const [i,v] of [[0,x],[1,y],[2,z]]){low[i]=Math.min(low[i],v);high[i]=Math.max(high[i],v);}
        }
        indices.push(found);
      }
      for(let j=3;j<10;j++)attributes.push(data[offset+j]);
    }
    return {positions:new Float32Array(positions),indices:new Uint32Array(indices),attributes:new Float32Array(attributes),
      cameraSpace:new Float32Array(positions.length),screen:new Float32Array(positions.length),
      bounds:partitioned?{center:low.map((v,i)=>(v+high[i])/2),radius:Math.hypot(...low.map((v,i)=>(high[i]-v)/2))}:null};
  }
  sign(options){
    const {data,surface}=makeSign(options);
    const texture={width:surface.width,height:surface.height,pixels:new Uint32Array(surface.getContext('2d').getImageData(0,0,surface.width,surface.height).data.buffer)};
    const vertices=Array.from({length:6},(_,i)=>data.slice(i*5,i*5+5));
    return {texture,vertices};
  }
  resize(){
    const width=this.canvas.clientWidth,height=this.canvas.clientHeight;
    const ratio=Math.min(1,this.maxEdge/Math.max(width,height),Math.sqrt(800000/Math.max(1,width*height)));
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
    if(w===this.width&&h===this.height)return;
    this.width=this.canvas.width=this.layer.width=w;
    this.height=this.canvas.height=this.layer.height=h;
    this.image=this.layerContext.createImageData(w,h);
    this.pixels=new Uint32Array(this.image.data.buffer);
    this.depth=new Float32Array(w*h);
    this.scale=h*.5*focal;
  }
  cameraPoint(x,y,z,u=0,v=0){
    const [a,b,c]=this.eye,{right,up,forward}=this.camera;
    const dx=x-a,dy=y-b,dz=z-c;
    return screenVertex(dx*right[0]+dy*right[1]+dz*right[2],
      dx*up[0]+dy*up[1]+dz*up[2],dx*forward[0]+dy*forward[1]+dz*forward[2],u,v);
  }
  worldPoint(p){
    const iz=1/p.z;
    return [this.width*.5+p.x*this.scale*iz,this.height*.5-p.y*this.scale*iz,iz,p.u*iz,p.v*iz];
  }
  project(x,y,z){
    const p=this.cameraPoint(x,y,z);
    if(p.z<near)return null;
    const [sx,sy]=this.worldPoint(p),w=this.width,h=this.height;
    if(sx<0||sx>w||sy<0||sy>h)return null;
    return [sx/w*this.canvas.clientWidth,sy/h*this.canvas.clientHeight];
  }
  frame(eye,target,state,scene,actors){
    const start=performance.now();
    this.resize();
    this.eye=eye;
    this.camera=view(eye,target);
    this.state=state;
    this.drawSky();
    this.pixels.fill(0);
    this.depth.fill(0);
    this.drawMesh(scene.mesh,0,0,0,0);
    if(!state.indoor)this.drawMesh(this.waves,0,0,0,0);
    for(const {mesh,x=0,y=0,z=0,angle=0} of actors)this.drawMesh(mesh,x,y,z,angle);
    for(const sign of scene.signs)this.drawSign(sign);
    this.layerContext.putImageData(this.image,0,0);
    this.ctx.drawImage(this.layer,0,0);
    const cost=performance.now()-start;
    this.averageCost=mix(this.averageCost,cost,.12);
    if(++this.frames%22===0){
      if(this.averageCost>45)this.maxEdge=Math.max(620,this.maxEdge-110);
      if(this.averageCost<23)this.maxEdge=Math.min(1180,this.maxEdge+50);
    }
  }
  drawSky(){
    const {ctx,width:w,height:h,scale:s,state}=this;
    const {indoor,zenith,horizon,daylight,wet,clock,sunDirection}=state;
    const pitch=Math.asin(-this.camera.forward[1]);
    const horizonY=h*.5-Math.tan(pitch)*s;
    const gradient=ctx.createLinearGradient(0,0,0,Math.max(h*.19,horizonY));
    if(indoor){
      gradient.addColorStop(0,'#fbefd9');gradient.addColorStop(1,'#d1c2ab');
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);return;
    }
    gradient.addColorStop(0,rgba(...zenith));
    gradient.addColorStop(1,rgba(...horizon));
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
    const pos=this.cameraPoint(this.eye[0]+sunDirection[0]*180,this.eye[1]+sunDirection[1]*180,this.eye[2]+sunDirection[2]*180);
    if(pos.z>15&&sunDirection[1]>-.04&&wet<.84){
      const [x,y]=this.worldPoint(pos);
      const r=clamp(h*.078,24,74);
      const halo=ctx.createRadialGradient(x,y,0,x,y,r*2.4);
      halo.addColorStop(0,`rgba(255,233,179,${(1-wet)*.8})`);
      halo.addColorStop(1,'rgba(255,232,184,0)');
      ctx.fillStyle=halo;ctx.fillRect(x-2.4*r,y-2.4*r,4.8*r,4.8*r);
      ctx.fillStyle=`rgba(255,240,192,${(1-wet)*.91})`;
      ctx.beginPath();ctx.arc(x,y,r*.31,0,TAU);ctx.fill();
    }
    if(daylight<.32&&wet<.74){
      ctx.fillStyle=`rgba(250,241,232,${(.38-daylight)*1.85*(1-wet)})`;
      for(let i=0;i<125;i++){
        const a=(i*2317%1001)/1001*TAU,k=.11+((i*193)%101)/111;
        const p=this.cameraPoint(this.eye[0]+Math.cos(a)*290,this.eye[1]+k*290,this.eye[2]+Math.sin(a)*290);
        if(p.z<60)continue;
        const [x,y]=this.worldPoint(p);ctx.fillRect(x,y,i%7===0?2:1.2,i%7===0?2:1.2);
      }
    }
    for(const cloud of this.clouds){
      const a=cloud.angle+clock*.0021, k=cloud.height+wet*.055;
      const p=this.cameraPoint(this.eye[0]+Math.cos(a)*250,this.eye[1]+k*250,this.eye[2]+Math.sin(a)*250);
      if(p.z<100)continue;
      const [x,y]=this.worldPoint(p),cw=cloud.width*s*260/p.z, ch=cw*(.10+cloud.variant*.022+wet*.08);
      if(x+cw<0||x-cw>w||y+ch<0)continue;
      ctx.fillStyle=rgba(mix(.30,.984,daylight)-wet*.12,mix(.34,.988,daylight)-wet*.105,mix(.50,.975,daylight)-wet*.07);
      ctx.globalAlpha=.65+wet*.19;
      ctx.beginPath();
      ctx.moveTo(x-cw,y+ch*.13);
      ctx.bezierCurveTo(x-cw*.91,y-ch*.3,x-cw*.74,y-ch*.45,x-cw*.60,y-ch*.28);
      ctx.bezierCurveTo(x-cw*.52,y-ch*1.27,x-cw*.22,y-ch*1.68,x-cw*.06,y-ch*.66);
      ctx.bezierCurveTo(x+cw*.10,y-ch*1.12,x+cw*.30,y-ch*.95,x+cw*.43,y-ch*.45);
      ctx.bezierCurveTo(x+cw*.58,y-ch*.60,x+cw*.68,y-ch*.18,x+cw,y+ch*.36);
      ctx.bezierCurveTo(x+cw*.55,y+ch*.84,x-cw*.62,y+ch*.83,x-cw,y+ch*.13);
      ctx.fill();
      ctx.globalAlpha=1;
    }
  }
  drawMesh(mesh,x,y,z,angle){
    for(const chunk of mesh.chunks){
      if(chunk.bounds){
        const {center,radius}=chunk.bounds;
        const p=this.cameraPoint(center[0]+x,center[1]+y,center[2]+z);
        const right=p.z*this.width/(this.scale*2),up=p.z*this.height/(this.scale*2);
        if(p.z+radius<near||Math.abs(p.x)>right+radius*1.44||Math.abs(p.y)>up+radius*1.19)continue;
      }
      this.drawChunk(chunk,x,y,z,angle);
    }
  }
  drawChunk(mesh,x,y,z,angle){
    const {right,up,forward}=this.camera,eye=this.eye;
    const {positions,indices,attributes,cameraSpace,screen}=mesh;
    const r=Math.cos(angle),s=Math.sin(angle);
    const dx=eye[0]-x,dy=eye[1]-y,dz=eye[2]-z;
    const lx=dx*r-dz*s,lz=dx*s+dz*r;
    const w=this.width,h=this.height,scale=this.scale;
    for(let j=0;j<positions.length;j+=3){
      const px=positions[j]*r+positions[j+2]*s-dx,py=positions[j+1]-dy,pz=-positions[j]*s+positions[j+2]*r-dz;
      const a=px*right[0]+py*right[1]+pz*right[2],b=px*up[0]+py*up[1]+pz*up[2],d=px*forward[0]+py*forward[1]+pz*forward[2];
      cameraSpace[j]=a;cameraSpace[j+1]=b;cameraSpace[j+2]=d;
      if(d>=near){
        const iz=1/d;
        screen[j]=w*.5+a*scale*iz;screen[j+1]=h*.5-b*scale*iz;screen[j+2]=iz;
      }
    }
    const {daylight,wet,fog,sunDirection,indoor}=this.state;
    const lightX=sunDirection[0]*r-sunDirection[2]*s,lightZ=sunDirection[0]*s+sunDirection[2]*r;
    const lightY=sunDirection[1],darkness=mix(.39,.87,daylight),sunScale=.25*mix(.25,1,daylight);
    const hazeScale=indoor?0:.000014+wet*.000018;
    const tintScaleR=mix(.76,1,daylight)*(1-wet*.0495),tintScaleG=mix(.85,1,daylight)*(1-wet*.0275);
    const tintScaleB=mix(1.1,1,daylight)*(1+wet*.011);
    for(let j=0,a=0;j<indices.length;j+=3,a+=7){
      const i=indices[j]*3,k=indices[j+1]*3,l=indices[j+2]*3;
      const za=cameraSpace[i+2],zb=cameraSpace[k+2],zc=cameraSpace[l+2];
      if(Math.max(za,zb,zc)<near)continue;
      const nx=attributes[a],ny=attributes[a+1],nz=attributes[a+2],glow=attributes[a+6];
      const flat=Math.abs(nx)+Math.abs(nz)<.01;
      const normalLength=Math.abs(nx)+Math.abs(ny)+Math.abs(nz);
      if(!flat&&normalLength<.01)continue;
      if((lx-positions[i])*nx+(dy-positions[i+1])*ny+(lz-positions[i+2])*nz<0)continue;
      if(za>=near&&zb>=near&&zc>=near){
        const x1=screen[i],x2=screen[k],x3=screen[l],y1=screen[i+1],y2=screen[k+1],y3=screen[l+1];
        if((x1<0&&x2<0&&x3<0)||(x1>w&&x2>w&&x3>w)||(y1<0&&y2<0&&y3<0)||(y1>h&&y2>h&&y3>h))continue;
      }
      const ground=flat&&ny>.8&&positions[i+1]<.04&&positions[i+1]>-.16&&
        (Math.abs(positions[i]-positions[k])+Math.abs(positions[i+2]-positions[l+2])>50);
      const centerDist=(za+zb+zc)/3;
      const haze=ground?0:1-Math.exp(-1*Math.max(0,centerDist)**2*hazeScale);
      const light=darkness+Math.max(0,nx*lightX+ny*lightY+nz*lightZ)*sunScale;
      const cr=attributes[a+3],cg=attributes[a+4],cb=attributes[a+5];
      let red,green,blue;
      if(glow<-.5){
        red=cr*mix(.24,.92,daylight);
        green=cg*mix(.37,1.04,daylight);
        blue=cb*mix(.58,1.08,daylight);
      }else{
        const luminous=1+(.65*(1-daylight))*Math.max(0,glow), amount=Math.abs(glow)*.84;
        red=mix(cr*light*tintScaleR,cr*luminous,amount);
        green=mix(cg*light*tintScaleG,cg*luminous,amount);
        blue=mix(cb*light*tintScaleB,cb*luminous,amount);
      }
      const ink=pixel(mix(red,fog[0],haze),mix(green,fog[1],haze),mix(blue,fog[2],haze));
      if(za>=near&&zb>=near&&zc>=near){
        this.raster(screen[i],screen[i+1],screen[i+2],screen[k],screen[k+1],screen[k+2],screen[l],screen[l+1],screen[l+2],ink);
      }else{
        this.clipAndDraw([i,k,l].map(n=>screenVertex(cameraSpace[n],cameraSpace[n+1],cameraSpace[n+2])),ink);
      }
    }
  }
  drawSign(sign){
    const p=sign.vertices.map(v=>this.cameraPoint(...v));
    const brightness=mix(.54,1,this.state.daylight);
    this.clipAndDraw(p.slice(0,3),0,sign.texture,brightness);
    this.clipAndDraw(p.slice(3),0,sign.texture,brightness);
  }
  clipAndDraw(vertices,ink,texture,brightness){
    const clipped=[];
    for(let i=0;i<vertices.length;i++){
      const a=vertices[i],b=vertices[(i+1)%vertices.length];
      if(a.z>=near)clipped.push(a);
      if((a.z<near)!==(b.z<near)){
        const t=(near-a.z)/(b.z-a.z);
        clipped.push(screenVertex(mix(a.x,b.x,t),mix(a.y,b.y,t),near,mix(a.u,b.u,t),mix(a.v,b.v,t)));
      }
    }
    if(clipped.length<3)return;
    const screen=clipped.map(p=>this.worldPoint(p));
    for(let j=1;j<screen.length-1;j++){
      const [a,b,c]=[screen[0],screen[j],screen[j+1]];
      this.raster(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2],ink,texture,
        brightness,a[3],b[3],c[3],a[4],b[4],c[4]);
    }
  }
  raster(ax,ay,az,bx,by,bz,cx,cy,cz,ink,texture,brightness,au,bu,cu,av,bv,cv){
    const w=this.width,h=this.height;
    const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),maxX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),maxY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(minX>maxX||minY>maxY)return;
    const dx1=bx-ax,dy1=by-ay,dx2=cx-ax,dy2=cy-ay;
    const det=dx1*dy2-dx2*dy1;
    if(Math.abs(det)<.035)return;
    const inv=1/det;
    const pd=(dy2*(bz-az)-dy1*(cz-az))*inv,qd=(dx1*(cz-az)-dx2*(bz-az))*inv;
    const {depth,pixels}=this;
    const U=texture?(dy2*(bu-au)-dy1*(cu-au))*inv:0,V=texture?(dy2*(bv-av)-dy1*(cv-av))*inv:0;
    const Uy=texture?(dx1*(cu-au)-dx2*(bu-au))*inv:0,Vy=texture?(dx1*(cv-av)-dx2*(bv-av))*inv:0;
    for(let y=minY;y<=maxY;y++){
      const f=y+.5, ya=f-ay,yb=f-by,yc=f-cy;
      let low=Infinity,high=-Infinity;
      if((ya<0)!==(yb<0)){const t=ax+dx1*ya/dy1;low=Math.min(low,t);high=Math.max(high,t);}
      if((ya<0)!==(yc<0)){const t=ax+dx2*ya/dy2;low=Math.min(low,t);high=Math.max(high,t);}
      if((yb<0)!==(yc<0)){const t=bx+(cx-bx)*yb/(cy-by);low=Math.min(low,t);high=Math.max(high,t);}
      if(low>high)continue;
      const first=Math.max(minX,Math.ceil(low-.5)),last=Math.min(maxX,Math.floor(high-.5));
      const xd=first+.5-ax;
      let d=az+xd*pd+ya*qd, index=y*w+first;
      if(texture){
        let u=au+xd*U+ya*Uy,v=av+xd*V+ya*Vy;
        for(let x=first;x<=last;x++,index++,d+=pd,u+=U,v+=V){
          if(d<=depth[index])continue;
          const tx=clamp(Math.floor(u/d*texture.width),0,texture.width-1);
          const ty=clamp(Math.floor(v/d*texture.height),0,texture.height-1);
          const c=texture.pixels[ty*texture.width+tx];
          if((c>>>24)<40)continue;
          pixels[index]=0xff000000 | ((c&255)*brightness) | (((c>>>8&255)*brightness)<<8) | (((c>>>16&255)*brightness)<<16);
          depth[index]=d;
        }
      }else{
        for(let x=first;x<=last;x++,index++,d+=pd){
          if(d>depth[index]){depth[index]=d;pixels[index]=ink;}
        }
      }
    }
  }
}
