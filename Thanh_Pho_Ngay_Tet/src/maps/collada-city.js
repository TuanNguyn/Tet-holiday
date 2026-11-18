import {Mesh} from '../core/engine.js';
import {compactCity} from './compact-city.js';
const numbers=s=>s.trim().split(/\s+/).map(Number);
const children=(e,name)=>[...e.children].filter(c=>c.localName===name);
const identity=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const multiply=(a,b)=>Array.from({length:16},(_,i)=>{const r=i%4,c=Math.floor(i/4);return a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3];});
const transform=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);

export async function loadColladaCity(renderer,homes){
  const response=await fetch(new URL('../../assets/models/phan-rang.dae', import.meta.url));
  if(!response.ok)throw new Error('Không đọc được mô hình Phan Rang DAE.');
  const doc=new DOMParser().parseFromString(await response.text(),'application/xml');
  if(doc.querySelector('parsererror'))throw new Error('Mô hình DAE không hợp lệ.');
  const ids=new Map([...doc.querySelectorAll('[id]')].map(e=>[e.id||e.getAttribute('id'),e]));
  const resolve=url=>ids.get(url?.replace(/^#/,''));
  const unit=Number(doc.querySelector('asset unit')?.getAttribute('meter')||1);
  const up=doc.querySelector('asset up_axis')?.textContent.trim();
  const triangles=[];
  const geometryCache=new Map();
  function geometry(element){
    if(geometryCache.has(element))return geometryCache.get(element);
    const result=[];
    for(const group of element.querySelectorAll('mesh > triangles')){
      const inputs=[...group.querySelectorAll('input')];
      const vertex=inputs.find(e=>e.getAttribute('semantic')==='VERTEX');
      const source=resolve(resolve(vertex.getAttribute('source')).querySelector('input[semantic="POSITION"]').getAttribute('source'));
      const data=numbers(source.querySelector('float_array').textContent),stride=Number(source.querySelector('accessor').getAttribute('stride')||3);
      const indexes=numbers(group.querySelector('p').textContent),step=Math.max(...inputs.map(e=>Number(e.getAttribute('offset')||0)))+1,offset=Number(vertex.getAttribute('offset')||0);
      for(let i=0;i<indexes.length;i+=step*3)result.push({points:[0,1,2].map(j=>data.slice(indexes[i+j*step+offset]*stride,indexes[i+j*step+offset]*stride+3)),material:group.getAttribute('material')});
    }
    geometryCache.set(element,result);return result;
  }
  function visit(node,parent){
    let matrix=parent;
    for(const child of node.children){
      if(child.localName==='matrix'){
        const rows=numbers(child.textContent);
        matrix=multiply(matrix,Array.from({length:16},(_,i)=>rows[(i%4)*4+Math.floor(i/4)]));
      }
      else if(['translate','rotate','scale'].includes(child.localName))throw new Error('Phép biến đổi DAE chưa được hỗ trợ: '+child.localName);
    }
    for(const instance of children(node,'instance_geometry')){
      const bindings=new Map([...instance.querySelectorAll('instance_material')].map(e=>[e.getAttribute('symbol'),e.getAttribute('target')]));
      for(const triangle of geometry(resolve(instance.getAttribute('url')))){
        const material=resolve(bindings.get(triangle.material)||'#'+triangle.material);
        const effect=resolve(material?.querySelector('instance_effect')?.getAttribute('url'));
        const color=numbers(effect?.querySelector('diffuse color')?.textContent||'.7 .7 .7 1').slice(0,3);
        triangles.push({color,points:triangle.points.map(p=>{const v=transform(matrix,p).map(n=>n*unit);return up==='Z_UP'?[v[0],v[2],-v[1]]:v;})});
      }
    }
    for(const child of children(node,'node'))visit(child,matrix);
  }
  const visual=resolve(doc.querySelector('scene instance_visual_scene')?.getAttribute('url'))||doc.querySelector('visual_scene');
  for(const node of children(visual,'node'))visit(node,identity());
  if(!triangles.length)throw new Error('DAE không có tam giác hiển thị.');
  compactCity(triangles);
  const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const t of triangles)for(const p of t.points)for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i]);}
  // Coordinates are already metres after applying asset.unit and node matrices.
  // Recenter only; do not shrink a whole city relative to a human-sized avatar.
  const scale=1,cx=(min[0]+max[0])/2,cz=(min[2]+max[2])/2;
  const mesh=new Mesh(),grid=new Map(),walls=new Map(),cell=Math.max(20,Math.max(max[0]-min[0],max[2]-min[2])/160);
  const tint=c=>c.map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('');
  for(const t of triangles){
    t.points=t.points.map(p=>[(p[0]-cx)*scale,(p[1]-min[1])*scale,(p[2]-cz)*scale]);
    mesh.face(...t.points,tint(t.color));
    const [a,b,c]=t.points;t.area=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);
    t.water=t.color[2]>t.color[0]*1.5&&t.color[2]>t.color[1]*1.3;
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const normalLength=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
    t.walkable=Math.abs(t.area)/Math.max(normalLength,.00001)>.7;
    const bucket=Math.abs(t.area)<.00001?walls:grid;
    for(let x=Math.floor(Math.min(a[0],b[0],c[0])/cell);x<=Math.floor(Math.max(a[0],b[0],c[0])/cell);x++)
      for(let z=Math.floor(Math.min(a[2],b[2],c[2])/cell);z<=Math.floor(Math.max(a[2],b[2],c[2])/cell);z++){
        const key=x+','+z;if(!bucket.has(key))bucket.set(key,[]);bucket.get(key).push(t);
      }
  }
  function surface(x,z,ceiling=Infinity){
    let best=null;
    for(const t of grid.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]){
      const [a,b,c]=t.points,u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/t.area,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/t.area;
      if(u<-.001||v<-.001||u+v>1.001)continue;
      const y=u*a[1]+v*b[1]+(1-u-v)*c[1];if(y<=ceiling&&(!best||y>best.y))best={y,water:t.water,walkable:t.walkable};
    }return best;
  }
  function wallAt(x,z,y){
    const candidates=new Set();
    for(const dx of [-.35,.35])for(const dz of [-.35,.35])for(const t of walls.get(Math.floor((x+dx)/cell)+','+Math.floor((z+dz)/cell))||[])candidates.add(t);
    return [...candidates].some(t=>{
      if(Math.max(...t.points.map(p=>p[1]))<=y+.25||Math.min(...t.points.map(p=>p[1]))>=y+1.8)return false;
      return t.points.some((a,i)=>{const b=t.points[(i+1)%3],dx=b[0]-a[0],dz=b[2]-a[2],length=dx*dx+dz*dz;if(length<.00001)return false;const f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/length));return Math.hypot(x-a[0]-f*dx,z-a[2]-f*dz)<.35;});
    });
  }
  const candidates=triangles.filter(t=>t.walkable&&Math.abs(t.area)>20&&!t.water&&t.color.every(c=>c>.45)&&Math.max(...t.points.map(p=>p[1]))-Math.min(...t.points.map(p=>p[1]))<.25)
    .map(t=>({x:t.points.reduce((s,p)=>s+p[0],0)/3,z:t.points.reduce((s,p)=>s+p[2],0)/3,y:t.points.reduce((s,p)=>s+p[1],0)/3}))
    .filter(p=>!wallAt(p.x,p.z,p.y)&&!surface(p.x,p.z,p.y-.5))
    .sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
  const chosen=[];
  for(const h of homes){const p=candidates.find(p=>chosen.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>20));if(!p)throw new Error('Không tìm đủ mặt bằng cho nhân vật.');Object.assign(h,p);chosen.push(p);}
  let spawn={...chosen[0],angle:0};
  for(const [dx,dz] of [[0,3],[3,0],[0,-3],[-3,0]]){
    const x=chosen[0].x+dx,z=chosen[0].z+dz,floor=surface(x,z,chosen[0].y+.3);
    if(floor?.walkable&&!floor.water&&Math.abs(floor.y-chosen[0].y)<.3&&!wallAt(x,z,floor.y)){
      spawn={x,z,y:floor.y,angle:0};break;
    }
  }
  const bounds=[(min[0]-cx)*scale,(max[0]-cx)*scale,(min[2]-cz)*scale,(max[2]-cz)*scale];
  const map=document.createElement('canvas');map.width=1200;map.height=Math.round(1200*(bounds[3]-bounds[2])/(bounds[1]-bounds[0]));const ctx=map.getContext('2d');
  ctx.fillStyle='#b7d8df';ctx.fillRect(0,0,map.width,map.height);
  for(const t of [...triangles].sort((a,b)=>a.points[0][1]-b.points[0][1])){
    ctx.fillStyle='#'+tint(t.color);ctx.beginPath();t.points.forEach((p,i)=>{const x=(p[0]-bounds[0])/(bounds[1]-bounds[0])*map.width,z=(p[2]-bounds[2])/(bounds[3]-bounds[2])*map.height;i?ctx.lineTo(x,z):ctx.moveTo(x,z);});ctx.fill();
  }
  function drawLocalMap(context,b){
    const visible=new Set();
    for(let x=Math.floor(b[0]/cell);x<=Math.floor(b[1]/cell);x++)for(let z=Math.floor(b[2]/cell);z<=Math.floor(b[3]/cell);z++)for(const t of grid.get(x+','+z)||[])visible.add(t);
    for(const t of [...visible].sort((a,b)=>a.points[0][1]-b.points[0][1])){
      context.fillStyle='#'+tint(t.color);context.beginPath();t.points.forEach((p,i)=>{const x=(p[0]-b[0])/(b[1]-b[0])*context.canvas.width,z=(p[2]-b[2])/(b[3]-b[2])*context.canvas.height;i?context.lineTo(x,z):context.moveTo(x,z);});context.fill();
    }
  }
  return {mesh:renderer.mesh(mesh),signs:[],collisions:[],modelCity:true,surface,wallAt,map,drawLocalMap,bounds,spawn,landmarks:[],triangleCount:triangles.length,metresPerUnit:1,dimensions:max.map((v,i)=>v-min[i])};
}
