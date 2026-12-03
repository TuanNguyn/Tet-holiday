// The profiles are stylised for the scale of the playable streets.
const palettes=[
  ['6799aa','83b6c0','b4d9d4','dae8d8'],
  ['7197ad','9abacd','c1d2db','eddbc2'],
  ['688b93','88ada7','adcdbd','e0debf'],
  ['978e9e','b3a8b3','d9c3ba','e9dbc8']
];

// Stack polygonal floor plates; rotating or offsetting each ring changes the silhouette.
function shell(m,x,z,r,h,sides,profile,glass){
  let previous;
  const floors=Math.max(3,Math.round(h/3.3));
  for(let floor=0;floor<=floors;floor++){
    const t=floor/floors;
    const [scale,angle,shift,depth,lobe=0]=profile(t);
    const ring=Array.from({length:sides},(_,i)=>{
      const a=2*Math.PI*i/sides;
      const radius=r*scale*(1+lobe*Math.cos(3*a));
      const u=radius*Math.cos(a),v=radius*depth*Math.sin(a);
      return [x+r*shift+u*Math.cos(angle)-v*Math.sin(angle),1+h*t,z+u*Math.sin(angle)+v*Math.cos(angle)];
    });
    if(previous){
      for(let i=0;i<sides;i++){
        const j=(i+1)%sides;
        const low=previous[i], next=previous[j],top=ring[i],end=ring[j];
        const sill=(a,b)=>b.map((v,k)=>v+(a[k]-v)*.07);
        m.quad(next,low,top,end,glass[i%3]);
        m.quad(sill(next,end),sill(low,top),top,end,glass[3]);
        m.beam(low,top,.065,glass[3]);
      }
    }
    previous=ring;
  }
  for(let i=1;i<sides-1;i++)m.face(previous[0],previous[i+1],previous[i],glass[3]);
}

function spire(m,x,y,z,r,h){
  m.cylinder(x,y,z,r,.055,h,'cdd8d5',8);
  m.sphere(x,y+h,z,.12,.15,.12,'ffae8b',3,6,.7);
}

export function buildTower(m,x,z,r,h,style,palette){
  const glass=palettes[palette];
  m.box(x,0,z,r*1.5,1,r*1.5,'d7d2be');
  switch(style){
    case 'lotus': // Bitexco: asymmetric bud and cantilevered helipad.
      shell(m,x,z,r,h,16,t=>[.75+.28*Math.sin(t*Math.PI)-.43*t*t,0,.32*t*t,.85],glass);
      m.beam([x+r*.40,1+h*.56,z],[x+r*1.21,1+h*.65,z],r*.37,glass[1]);
      m.cylinder(x+r*1.02,1+h*.65,z,r*.55,r*.64,1,glass[3],18);
      break;
    case 'bundle': // Landmark 81: a bundle of vertical shafts with staggered crowns.
      for(const [a,b,f] of [[-.43,-.43,.62],[.1,-.45,.82],[.47,-.04,.7],[-.46,.12,.74],[.09,.43,.56],[0,0,1]]){
        const bx=x+a*r,bz=z+b*r,w=r*.72;
        m.box(bx,1,bz,w,h*f,w,glass[1],0,glass[3]);
        for(const side of [-1,1])m.box(bx+side*w*.43,1,bz,w*.08,h*f,w*1.02,glass[2]);
      }
      spire(m,x,h+1,z,r*.13,h*.13);break;
    case 'twist': // Shanghai Tower: rounded triangular floor plates rotate as they rise.
      shell(m,x,z,r,h,15,t=>[1-.4*t,t*2.15,.03*t,.86,.095],glass);break;
    case 'needle': // Burj Khalifa: three wings recede in stages towards a slender spire.
      for(let i=0;i<7;i++){
        const rr=r*(1-i*.123),level=h*i/7;
        m.cylinder(x,1+level,z,rr*.59,rr*.54,h/7+.02,glass[i%3],12);
        for(let j=0;j<3;j++){
          const a=2*Math.PI*j/3+i*.12;
          m.cylinder(x+Math.cos(a)*rr*.43,1+level,z+Math.sin(a)*rr*.43,
            rr*.44,rr*.38,h/7+.02,glass[j],8);
        }
      }
      spire(m,x,h+1,z,r*.14,h*.19);break;
    case 'terrace':
      for(let i=0;i<4;i++){
        const w=r*(1.45-i*.20), bx=x+i*r*.07;
        m.box(bx,1+i*h/4,z,w,h/4+.03,w*.87,glass[i%3],0,'a6c3a5');
        for(let k=1;k<=3;k++)m.box(bx,1+(i+k/4)*h/4,z,w+.09,.19,w*.87+.09,glass[3]);
      }
      break;
    case 'lens':shell(m,x,z,r,h,10,t=>[.82+.2*Math.sin(t*3.14),.3,.13*t,.69],glass);break;
    default:shell(m,x,z,r,h,6,t=>[1-.26*t,.52,0,.87],glass);
  }
}

// Low-poly canopies for closely spaced street trees.
export function streetTree(m,x,z,s,tint){
  m.cylinder(x,0,z,.21*s,.12*s,2.6*s,'8d765e',6);
  m.sphere(x,3.4*s,z,1.45*s,1.58*s,1.28*s,tint,4,7);
  m.sphere(x+.52*s,3.92*s,z-.18*s,.94*s,1.06*s,.96*s,'a4c69c',3,6);
}
