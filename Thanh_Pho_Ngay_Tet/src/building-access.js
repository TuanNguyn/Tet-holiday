import {streets,shoreX} from './maps/bay-layout.js';

export const districts=[
  {name:'Khu tài chính Sen Vàng',short:'SEN VÀNG',x:-29,z:-66,color:'d2dfd7'},
  {name:'Khu căn hộ Vườn Xanh',short:'VƯỜN XANH',x:-140,z:-62,color:'d4e1c4'},
  {name:'Khu cao ốc Quốc Tế',short:'QUỐC TẾ',x:-67,z:-146,color:'d3deeb'},
  {name:'Khu thương mại Đại Lộ',short:'ĐẠI LỘ',x:-122,z:-199,color:'ead8c5'}
];

export function districtAt(x,z){
  return districts.reduce((a,b)=>Math.hypot(x-a.x,z-a.z)<Math.hypot(x-b.x,z-b.z)?a:b);
}

function ribbon(m,points,width,color,y){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i],length=Math.hypot(a-x,b-z);
    if(length<.001)continue;
    const dx=-(b-z)/length*width/2,dz=(a-x)/length*width/2;
    m.quad([x+dx,y,z+dz],[a+dx,y,b+dz],[a-dx,y,b-dz],[x-dx,y,z-dz],color);
  }
}

// One multi-source flood connects each building to the same public road network.
export function connectBuildings(m,buildings,collisions){
  const step=2.5,cols=156,rows=172,west=-325,north=-240;
  const count=cols*rows,parent=new Int32Array(count).fill(-1),queue=[];
  const point=id=>[west+(id%cols)*step,north+Math.floor(id/cols)*step];
  const blocked=(x,z,pad)=>x+pad>shoreX(z)-2||collisions.some(b=>
    Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad);
  const cells=new Uint8Array(count);
  // A cell has room for the full width of a driveway, including its corners.
  for(let id=0;id<count;id++)cells[id]=blocked(...point(id),4.8)?1:0;
  const index=(x,z)=>Math.round((z-north)/step)*cols+Math.round((x-west)/step);
  for(const road of streets)for(const [x,z] of road.points){
    const id=index(x,z);
    if(id<0||id>=count||cells[id]||parent[id]!==-1)continue;
    parent[id]=id;queue.push(id);
  }
  for(let head=0;head<queue.length;head++){
    const id=queue[head],col=id%cols;
    const next=[id-cols,id+cols];
    if(col>0)next.push(id-1);
    if(col<cols-1)next.push(id+1);
    for(const n of next){
      if(n<0||n>=count||cells[n]||parent[n]!==-1)continue;
      parent[n]=id;queue.push(n);
    }
  }
  const clearSegment=(a,b)=>{
    const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.5);
    for(let i=0;i<=steps;i++){
      const t=steps?i/steps:0;
      if(blocked(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,2.8))return false;
    }
    return true;
  };
  const paths=[];
  for(const b of buildings){
    const {x,z,w,d}=b,district=districtAt(x,z);
    b.district=district.name;
    const ring=[
      [x-w/2-3,z-d/2-3],[x+w/2+3,z-d/2-3],
      [x+w/2+3,z+d/2+3],[x-w/2-3,z+d/2+3],[x-w/2-3,z-d/2-3]
    ];
    ribbon(m,ring,2.6,district.color,.08);
    b.perimeter=ring;
    // Try the lobby side first; alternate sides also allow access from a rear street.
    const candidates=[[x,z+d/2+6],[x+w/2+6,z],[x,z-d/2-6],[x-w/2-6,z]];
    let start,id;
    for(const candidate of candidates){
      const cell=index(...candidate);
      if(cell>=0&&cell<count&&parent[cell]!==-1&&clearSegment(candidate,point(cell))){
        start=candidate;id=cell;break;
      }
    }
    if(!start)throw new Error('Không tìm được đường vào tòa nhà tại '+x+', '+z);
    const points=[start,point(id)];
    while(parent[id]!==id){id=parent[id];points.push(point(id));}
    // Extend the final segment from the safe grid cell to the actual road.
    const last=points.at(-1);
    const targets=streets.flatMap(road=>road.points).filter(p=>Math.hypot(p[0]-last[0],p[1]-last[1])<5);
    const target=targets.find(p=>clearSegment(last,p));
    if(!target)throw new Error('Lối vào chưa nối được với đường chính');
    points.push(target);
    ribbon(m,points,7,'ded6c2',.075);
    ribbon(m,points,5.8,'b3babb',.083);
    paths.push(points);
    b.entrance=start;
    // Four accessible porches meet the ring path around each tower.
    for(const side of [-1,1]){
      m.box(x,.03,z+side*(d/2+.12),2.7,2.5,.18,'769fa9');
      m.box(x,2.55,z+side*(d/2+1.15),3.8,.16,2.6,'dce4d9');
      m.box(x,.06,z+side*(d/2+1.9),3,.06,3.4,district.color);
      m.box(x+side*(w/2+.12),.03,z,.18,2.5,2.7,'769fa9');
      m.box(x+side*(w/2+1.15),2.55,z,2.6,.16,3.8,'dce4d9');
    }
  }
  return paths;
}

export function nearAccess(x,z,paths){
  return paths.some(points=>points.some(([a,b])=>Math.hypot(x-a,z-b)<5.2));
}
