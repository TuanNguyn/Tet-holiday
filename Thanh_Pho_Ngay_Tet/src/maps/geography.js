import {Mesh} from '../core/engine.js';

// Uniform local projection: north is -Z; 1 game unit represents 20 metres.
const origin = {lon:109.0, lat:11.58};
const scale = 111320 / 20;
export const project = (lon,lat) => [(lon-origin.lon)*scale*Math.cos(origin.lat*Math.PI/180), (origin.lat-lat)*scale];
const bounds = [...project(108.93,11.63), ...project(109.06,11.53)];
export const mapBounds = [bounds[0],bounds[2],bounds[1],bounds[3]];
const cacheKey = 'phan-rang-osm-v1';
const bbox = '11.53,108.93,11.63,109.06';
const query = `[out:json][timeout:18];(way[highway~"^(primary|secondary|tertiary|trunk|residential|unclassified|primary_link|secondary_link|trunk_link)$"](${bbox});way[waterway=river](${bbox});way[natural=coastline](${bbox});nwr[name~"16 Tháng 4|16 tháng 4|Klong|Klông|Ninh Chữ|Ninh Chu|Đông Hải|Dong Hai|Tháp Chàm",i](${bbox}););out geom;`;

export function decodeMap(raw) {
  if (!Array.isArray(raw?.elements)) throw new Error('Dữ liệu OSM không hợp lệ.');
  const paths=raw.elements.filter(e=>e.type==='way'&&e.geometry?.length>1).map(e=>({
    id:e.id, name:e.tags?.name||'', tags:e.tags||{},
    points:e.geometry.map(p=>project(p.lon,p.lat))
  }));
  if(paths.some(p=>p.points.some(point=>!point.every(Number.isFinite))))throw new Error('Tọa độ bản đồ không hợp lệ.');
  const roads=paths.filter(p=>p.tags.highway), coast=paths.filter(p=>p.tags.natural==='coastline');
  const rivers=paths.filter(p=>p.tags.waterway==='river');
  if(roads.length<10||!coast.length||!rivers.length)throw new Error('Thiếu đường, bờ biển hoặc sông trong dữ liệu.');
  if(!roads.some(p=>p.points.some(([x,z])=>x>mapBounds[0]&&x<mapBounds[1]&&z>mapBounds[2]&&z<mapBounds[3])))throw new Error('Dữ liệu không nằm trong vùng Phan Rang–Tháp Chàm.');
  const places=raw.elements.filter(e=>e.tags?.name&&!e.tags.highway&&!e.tags.waterway&&e.tags.natural!=='coastline')
    .map(e=>{
      const geometry=e.geometry||[];
      const p=e.center||(geometry.length?{lon:geometry.reduce((sum,p)=>sum+p.lon,0)/geometry.length,lat:geometry.reduce((sum,p)=>sum+p.lat,0)/geometry.length}:e);
      return {name:e.tags.name, point:project(p.lon,p.lat)};
    })
    .filter(e=>e.point.every(Number.isFinite));
  return {roads,coast,rivers,places};
}

export function importGeography(text) {
  let raw;
  if(text.trimStart().startsWith('<')){
    const xml=new DOMParser().parseFromString(text,'application/xml');
    if(xml.querySelector('parsererror')||xml.documentElement.tagName!=='osm')throw new Error('Tệp OSM XML không hợp lệ.');
    const nodes=new Map([...xml.querySelectorAll('osm > node')].map(n=>[n.getAttribute('id'),{lon:Number(n.getAttribute('lon')),lat:Number(n.getAttribute('lat'))}]));
    raw={elements:[...xml.querySelectorAll('osm > node, osm > way')].map(e=>{
      const tags=Object.fromEntries([...e.querySelectorAll('tag')].map(t=>[t.getAttribute('k'),t.getAttribute('v')]));
      if(e.tagName==='node')return {type:'node',id:e.getAttribute('id'),tags,...nodes.get(e.getAttribute('id'))};
      const refs=[...e.querySelectorAll('nd')].map(n=>n.getAttribute('ref'));
      if(refs.some(ref=>!nodes.has(ref)))throw new Error('Tệp OSM thiếu các điểm nút của đường. Hãy xuất đầy đủ dữ liệu.');
      return {type:'way',id:e.getAttribute('id'),tags,geometry:refs.map(ref=>nodes.get(ref))};
    })};
  }else{raw=JSON.parse(text);}
  // Keep only the layers used by the game, especially for full OSM XML exports.
  raw={elements:raw.elements?.filter(e=>e.tags&&(e.tags.highway||e.tags.waterway==='river'||e.tags.natural==='coastline'||e.tags.name&&/16.*4|Klong|Klông|Ninh Chữ|Ninh Chu|Đông Hải|Tháp Chàm/i.test(e.tags.name)))};
  decodeMap(raw);
  try{localStorage.setItem(cacheKey,JSON.stringify(raw));}catch{throw new Error('Không đủ dung lượng lưu bản đồ trong trình duyệt.');}
}

export async function loadGeography() {
  try { const saved=localStorage.getItem(cacheKey); if(saved)return decodeMap(JSON.parse(saved)); } catch(error) { console.warn('OSM cache:',error); }
  for(const endpoint of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']) {
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),22000);
    try {
      const response=await fetch(endpoint+'?data='+encodeURIComponent(query),{signal:controller.signal});
      if(!response.ok)throw new Error('OSM HTTP '+response.status);
      const raw=await response.json(), data=decodeMap(raw);
      try {localStorage.setItem(cacheKey,JSON.stringify(raw));}catch(error){console.warn('Không lưu được OSM:',error);}
      return data;
    }catch(error){console.warn('Không tải được OSM:',error);}finally{clearTimeout(timer);}
  }
  return null;
}

export function distanceToPath(x,z,points) {
  let best=Infinity;
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    best=Math.min(best,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return best;
}

// OSM coastlines have land on their left. Ray casting starts on the eastern sea edge.
function seaAt(x,z,coast) {
  let crossings=0;
  for(const path of coast)for(let i=1;i<path.points.length;i++){
    const [a,b]=path.points[i-1],[c,d]=path.points[i];
    if((b>z)!==(d>z)&&a+(c-a)*(z-b)/(d-b)>x)crossings++;
  }
  return crossings%2===0;
}
export function waterAt(data,x,z) {
  if(seaAt(x,z,data.coast))return true;
  return data.rivers.some(p=>distanceToPath(x,z,p.points)<Math.max(2,Number(p.tags.width||80)/40))
    &&!data.roads.some(p=>distanceToPath(x,z,p.points)<roadWidth(p)/2);
}
export const roadWidth = path => /trunk|primary/.test(path.tags.highway)?2.4:/secondary|tertiary/.test(path.tags.highway)?1.7:1;

function ribbon(mesh,points,width,tint,y) {
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i],len=Math.hypot(a-x,b-z);
    if(!len)continue;
    const nx=-(b-z)/len*width/2,nz=(a-x)/len*width/2;
    mesh.quad([x+nx,y,z+nz],[a+nx,y,b+nz],[a-nx,y,b-nz],[x-nx,y,z-nz],tint);
  }
}

export function buildGeographicCity(renderer,data,homes) {
  const mesh=new Mesh(),collisions=[],signs=[];
  const [west,east,north,south]=mapBounds;
  // Scanline strips follow actual coastline geometry without assuming a straight coast.
  for(let z=north;z<south;z+=3){
    const hits=[];
    for(const p of data.coast)for(let i=1;i<p.points.length;i++){
      const [a,b]=p.points[i-1],[c,d]=p.points[i];
      if((b>z+1.5)!==(d>z+1.5))hits.push(a+(c-a)*(z+1.5-b)/(d-b));
    }
    const cuts=[west,...hits.filter(x=>x>west&&x<east).sort((a,b)=>a-b),east];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],b=cuts[i],sea=seaAt((a+b)/2,z+1.5,data.coast);
      mesh.quad([a,0,z+3],[b,0,z+3],[b,0,z],[a,0,z],sea?'80c8d1':'d5d8b7',sea?-1:0);
    }
  }
  for(const p of data.coast)ribbon(mesh,p.points,3,'eed6a8',.015);
  for(const p of data.rivers)ribbon(mesh,p.points,Math.max(4,Number(p.tags.width||80)/20),'80c8d1',.025);
  for(const p of data.roads){
    ribbon(mesh,p.points,roadWidth(p)+.5,'e8dfc4',.04);
    ribbon(mesh,p.points,roadWidth(p),'a5b2b0',.055);
  }
  // Decorative blocks are fictional, never presented as surveyed OSM building footprints.
  let count=0;
  for(const road of data.roads){
    if(count>650)break;
    for(let i=1;i<road.points.length;i+=3){
      if(count>650)break;
      const [x,z]=road.points[i];
      for(const side of [-1,1]){
        const bx=x+side*4.2,bz=z-3;
        if(bx<west+5||bx>east-5||bz<north+5||bz>south-5||waterAt(data,bx,bz))continue;
        if(data.roads.some(p=>distanceToPath(bx,bz,p.points)<3))continue;
        if(collisions.some(p=>Math.abs(p.x-bx)<4&&Math.abs(p.z-bz)<4))continue;
        const h=1.5+(count%5)*.55;
        mesh.box(bx,.07,bz,2.5,h,2.6,['e5c6a6','ead9bd','cbd4bc'][count%3]);
        mesh.roof(bx,h+.07,bz,2.8,2.9,.8,'b97863');
        collisions.push({x:bx,z:bz,w:2.5,d:2.6,h:h+.9});count++;
      }
    }
  }
  const major=data.roads.filter(p=>p.name&&/primary|secondary|tertiary/.test(p.tags.highway));
  const anchor=major.find(p=>/16.*4/.test(p.name))||major[0]||data.roads[0];
  const candidates=major.flatMap(p=>p.points).filter(([x,z])=>x>west+8&&x<east-8&&z>north+8&&z<south-8&&!waterAt(data,x,z));
  const spawnPoint=anchor.points.find(([x,z])=>candidates.some(p=>p[0]===x&&p[1]===z))||candidates[0];
  if(!spawnPoint)throw new Error('Không tìm được điểm xuất phát trên đất liền.');
  const landmarks=data.places.filter(p=>/Klong|Klông|16.*4|Ninh Chữ|Ninh Chu|Đông Hải|Tháp Chàm/i.test(p.name))
    .filter((p,i,all)=>all.findIndex(q=>q.name===p.name)===i).slice(0,12)
    .map(p=>({name:p.name,short:p.name,x:p.point[0],z:p.point[1],color:'#ae654e'}));
  if(!landmarks.length)landmarks.push({name:anchor.name||'Phan Rang',short:'PHAN RANG',x:spawnPoint[0],z:spawnPoint[1],color:'#ae654e'});
  // Keep the Tết hosts accessible beside actual streets; these are not real addresses.
  const chosen=[];
  for(let i=0;i<homes.length;i++){
    const p=i===0?spawnPoint:candidates.find(([x,z])=>chosen.every(q=>Math.hypot(q[0]-x,q[1]-z)>25));
    if(!p)throw new Error('Không đủ vị trí chúc Tết trên đường.');
    chosen.push(p);
    const house=homes[i];house.x=p[0];house.z=p[1];
    signs.push({x:p[0],y:3.4,z:p[1]-2,w:5,h:1,title:house.house,sub:'ĐIỂM CHÚC TẾT HƯ CẤU'});
    mesh.cylinder(p[0],.08,p[1],1.4,1.4,.05,'eac381',12);
  }
  // A stylized tower only at a named, geolocated OSM landmark.
  for(const p of landmarks.filter(p=>/Klong|Klông/i.test(p.name))){
    mesh.box(p.x,0,p.z,5,8,5,'b86c47');
    for(let k=0;k<4;k++)mesh.box(p.x,8+k*1.5,p.z,4-k*.8,1.5,4-k*.8,'b86c47');
    collisions.push({x:p.x,z:p.z,w:5,d:5,h:14});
  }
  return {mesh:renderer.mesh(mesh),signs:signs.map(s=>renderer.sign(s)),collisions,geography:data,landmarks,spawn:{x:spawnPoint[0],z:spawnPoint[1],angle:0}};
}

const mapLayers=new WeakMap();
export function drawGeography(ctx,data,X,Z,large) {
  const key=ctx.canvas.width+':'+ctx.canvas.height+':'+large;
  let layers=mapLayers.get(data);
  if(!layers){layers=new Map();mapLayers.set(data,layers);}
  if(layers.has(key)){ctx.drawImage(layers.get(key),0,0);return;}
  const destination=ctx;
  const layer=document.createElement('canvas');layer.width=ctx.canvas.width;layer.height=ctx.canvas.height;
  ctx=layer.getContext('2d');
  const [west,east,north,south]=mapBounds;
  for(let z=north;z<south;z+=3)for(let x=west;x<east;x+=5){
    ctx.fillStyle=seaAt(x+2.5,z+1.5,data.coast)?'#9bd3db':'#d9dfbe';
    ctx.fillRect(X(x),Z(z),X(x+5)-X(x)+1,Z(z+3)-Z(z)+1);
  }
  const draw=(path,tint,width)=>{ctx.beginPath();ctx.strokeStyle=tint;ctx.lineWidth=width;
    path.points.forEach(([x,z],i)=>i?ctx.lineTo(X(x),Z(z)):ctx.moveTo(X(x),Z(z)));ctx.stroke();};
  for(const p of data.rivers)draw(p,'#9bd3db',large?7:3);
  for(const p of data.roads)draw(p,'#a5b2b0',large?2.5:1);
  if(large)for(const p of data.roads.filter(p=>p.name&&/primary|secondary/.test(p.tags.highway))
    .filter((p,i,all)=>all.findIndex(q=>q.name===p.name)===i)){
    const [x,z]=p.points[Math.floor(p.points.length/2)];ctx.font='11px Arial';ctx.textAlign='center';
    ctx.fillStyle='#52615c';ctx.fillText(p.name,X(x),Z(z));
  }
  layers.set(key,layer);destination.drawImage(layer,0,0);
}
